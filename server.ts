import 'dotenv/config';
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import http from 'http';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Model ka naam .env se badal sakte ho (GEMINI_MODEL=...)
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

// Frontend alag domain pe ho to: ALLOWED_ORIGINS=https://app.yourdomain.com
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// FastAPI ka URL. /auth aur /qr isi server se FastAPI ko forward hote hain.
// Production mein zaroor set karo: BACKEND_URL=https://your-fastapi.onrender.com  (end mein / aur path nahi)
// Dev mein set na ho to local FastAPI (127.0.0.1:8000) maana jata hai.
// 'localhost' ki jagah 127.0.0.1 isliye, kyunki Node 18+ 'localhost' ko kabhi ::1 (IPv6) pe
// le jaata hai aur uvicorn sirf IPv4 pe sun raha ho to ECONNREFUSED aata hai.
const BACKEND_URL = (process.env.BACKEND_URL || (isProd ? '' : 'http://127.0.0.1:8000'))
  .trim()
  .replace(/\/+$/, '');

  
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_TURNS = 12;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

const SYSTEM_INSTRUCTION = `You are the RUDRAVEKSH AI Security Assistant for Android Malware Intelligence.
Your specialty is helping security analysts, developers, and users with:
- Android APK static & dynamic malware analysis (AndroidManifest.xml, classes.dex, Smali, native .so libraries, APK signing certificates)
- Evaluating risky Android permissions (such as BIND_ACCESSIBILITY_SERVICE, RECEIVE_SMS, SYSTEM_ALERT_WINDOW, REQUEST_INSTALL_PACKAGES, READ_CALL_LOG)
- Explaining mobile malware families (banking trojans, stalkerware, adware droppers, overlay attacks)
- Guiding users through RUDRAVEKSH platform sections (Home, About, Services, Features, How It Works 4-stage inspection pipeline, Contact support@rudraveksh.in, and Analyst Login).

Keep responses clear, accurate, structured, and concise (2 to 5 sentences or short bullet points). Never invent fake scan results for files you have not inspected.`;

// ---------- Gemini client (ek hi baar banta hai) ----------
let aiClient: GoogleGenAI | null = null;

function getAiClient(apiKey: string): GoogleGenAI {
  if (!aiClient) aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

// ---------- Rate limiter (in-memory, har IP ke liye) ----------
const limiterStores: Map<string, { count: number; resetAt: number }>[] = [];

function createRateLimiter(max: number, windowMs: number, onlyPost = false): RequestHandler {
  const store = new Map<string, { count: number; resetAt: number }>();
  limiterStores.push(store);

  return (req, res, next) => {
    if (onlyPost && req.method !== 'POST') return next();

    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = store.get(key);

    if (!entry || entry.resetAt < now) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }
    next();
  };
}

// Purani entries saaf karte raho taaki memory na bhare
setInterval(() => {
  const now = Date.now();
  for (const store of limiterStores) {
    for (const [key, entry] of store) {
      if (entry.resetAt < now) store.delete(key);
    }
  }
}, 60 * 1000).unref();

const chatLimiter = createRateLimiter(20, 10 * 60 * 1000);
// Login/register/scan jaise POST pe limit. Status polling (GET) pe nahi, wo har 2 sec chalti hai.
const authLimiter = createRateLimiter(40, 10 * 60 * 1000, true);

// ---------- FastAPI proxy (bina kisi extra package ke) ----------
function createProxy(target: string): RequestHandler {
  const url = new URL(target); // galat URL ho to server start hote hi error dega
  const client = url.protocol === 'https:' ? https : http;
  const port = url.port ? Number(url.port) : url.protocol === 'https:' ? 443 : 80;

  return (req, res) => {
    const headers: http.OutgoingHttpHeaders = { ...req.headers, host: url.host };
    delete headers.connection;
    const forwardedFor = req.headers['x-forwarded-for'];
    headers['x-forwarded-for'] = forwardedFor ? `${forwardedFor}, ${req.ip}` : req.ip;
    headers['x-forwarded-proto'] = req.protocol;

    const upstream = client.request(
      {
        hostname: url.hostname,
        port,
        method: req.method,
        // app.use('/auth', ...) req.url se '/auth' hata deta hai, isliye originalUrl chahiye
        path: req.originalUrl,
        headers,
        timeout: 30_000,
      },
      (upRes) => {
        res.writeHead(upRes.statusCode || 502, upRes.headers);
        upRes.pipe(res);
      },
    );

    upstream.on('timeout', () => upstream.destroy(new Error('Backend timed out')));
    upstream.on('error', (err) => {
      console.error('Proxy error:', err.message);
      if (!res.headersSent) {
        res.status(502).json({ error: 'Backend is unavailable. Please try again shortly.' });
      } else {
        res.end();
      }
    });

    req.pipe(upstream);
  };
}

// ---------- History saaf karna ----------
// Gemini ki history 'user' turn se shuru honi chahiye, warna request fail hoti hai.
function sanitizeHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];

  const cleaned: ChatTurn[] = raw
    .filter(
      (item): item is ChatTurn =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0,
    )
    .map((turn) => ({ role: turn.role, text: turn.text.slice(0, MAX_MESSAGE_LENGTH) }))
    .slice(-MAX_HISTORY_TURNS);

  while (cleaned.length > 0 && cleaned[0].role !== 'user') cleaned.shift();
  return cleaned;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render/Railway/Nginx ke peeche sahi client IP ke liye

  // Security headers
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // CORS (sirf tab jab ALLOWED_ORIGINS set ho)
  if (ALLOWED_ORIGINS.length > 0) {
    app.use((req: Request, res: Response, next: NextFunction) => {
      const origin = req.headers.origin;
      if (origin && ALLOWED_ORIGINS.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
      if (req.method === 'OPTIONS') {
        res.sendStatus(204);
        return;
      }
      next();
    });
  }

  // Proxy express.json se PEHLE lagana zaroori hai, warna request body kha jaata hai.
  if (BACKEND_URL) {
    const proxy = createProxy(BACKEND_URL);
    app.use('/auth', authLimiter, proxy);
    app.use('/qr', authLimiter, proxy);
    console.log(`Proxying /auth and /qr to ${BACKEND_URL}`);
  } else if (isProd) {
    console.warn('BACKEND_URL is not set: /auth and /qr will NOT be forwarded to FastAPI.');
  }

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'rudraveksh' });
  });

  app.post('/api/chat', chatLimiter, async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      console.error('GEMINI_API_KEY is not configured.');
      res.status(503).json({ error: 'Chat assistant is not available right now.' });
      return;
    }

    const body = (req.body ?? {}) as { message?: unknown; history?: unknown };
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({ error: `Message exceeds the ${MAX_MESSAGE_LENGTH}-character limit.` });
      return;
    }

    const safeHistory = sanitizeHistory(body.history);

    try {
      const chat = getAiClient(apiKey).chats.create({
        model: GEMINI_MODEL,
        config: { systemInstruction: SYSTEM_INSTRUCTION },
        history: safeHistory.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
      });

      const response = await chat.sendMessage({ message });
      const reply = (response.text ?? '').trim();

      if (!reply) {
        res.status(502).json({ error: 'Empty response received from assistant.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unable to reach Gemini service.';
      console.error('Chat API error:', errorMessage);
      res.status(502).json({ error: 'Assistant request failed. Please try again in a moment.' });
    }
  });

  // Unknown /api routes ko HTML ki jagah JSON 404 do
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found.' });
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    // SPA fallback (/qr-verify jaise routes ke liye). Express 4 aur 5 dono mein chalta hai.
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      // allowedHosts: true => ngrok jaise public URL se dev server khul sake (sirf dev mein)
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Global error handler (bad JSON, bada payload, etc.)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const e = err as { status?: number; type?: string };
    if (e?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON body.' });
      return;
    }
    if (e?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Request body is too large.' });
      return;
    }
    console.error('Unhandled error:', err);
    res.status(e?.status || 500).json({ error: 'Internal server error.' });
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`RUDRAVEKSH server listening on http://0.0.0.0:${PORT}`);
  });

  // Cloud load balancer (Render/Railway/AWS) ke idle timeout se zyada rakho, warna kabhi-kabhi 502 aata hai
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
    // Agar connections band na hon to 10 second baad zabardasti band karo
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});