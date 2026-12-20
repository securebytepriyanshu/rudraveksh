import { AlertTriangle, ArrowDown, ArrowRight, Play, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ARTWORK_ASSETS, HERO_HIGHLIGHTS } from '../data/platformData';
import { MOTION_EASE } from '../utils/motionPresets';
import HeroScanConsole from './HeroScanConsole';
import RudravekshWordmark, { CINZEL } from './RudravekshWordmark';

const HERO_TAGLINES = [
  'A next-generation platform to analyze Android APKs, detect malware, uncover hidden threats and stay one step ahead in the cyber battlefield.',
  'Deep static DEX inspection and isolated micro-VM sandboxing built to expose banking trojans, spyware, and hidden droppers.',
  'Guided by divine vigilance and AI threat intelligence to audit risky permissions, verify certificates, and secure every build.',
  'From APK intake to forensic IOC dossiers in seconds—built for analysts, developers, and mobile defense teams.',
];
const TAGLINE_MS = 4200; // readable pace (1.8s was too fast to finish a line)

const HIGHLIGHT_ICONS = [Sparkles, AlertTriangle, ShieldCheck];
const HIGHLIGHT_SUBS = ['Static & dynamic inspection', 'Real-time campaign insights', 'Isolated micro-VM sandboxing'];

/* Cut-corner frame shared with the scan console */
const BEVEL =
  'polygon(18px 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 18px 100%, 0 50%)';

const DEMO_VIDEO_SRC = '/assets/demo.mp4';

interface RainDrop { x: number; y: number; len: number; speed: number; alpha: number; crimson: boolean }
interface Pt { x: number; y: number }
interface Branch { points: Pt[]; width: number; intensity: number }
interface Strike { branches: Branch[]; originX: number; originY: number; age: number; duration: number }

function buildLightningStrike(width: number, height: number): Strike {
  const originX = width * (0.38 + Math.random() * 0.52);
  const originY = height * (0.02 + Math.random() * 0.08);
  const targetY = height * (0.46 + Math.random() * 0.28);
  const steps = 14;
  const stepY = (targetY - originY) / steps;
  const main: Pt[] = [{ x: originX, y: originY }];
  const branches: Branch[] = [];
  let cx = originX;
  let cy = originY;

  for (let i = 1; i <= steps; i++) {
    cx += (Math.random() - 0.46) * 44;
    cy += stepY * (0.85 + Math.random() * 0.3);
    main.push({ x: cx, y: cy });
    if (i >= 2 && i <= steps - 3 && Math.random() < 0.45 && branches.length < 4) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const sub: Pt[] = [{ x: cx, y: cy }];
      let bx = cx;
      let by = cy;
      for (let s = 0; s < 4 + Math.floor(Math.random() * 4); s++) {
        bx += dir * (14 + Math.random() * 24) + (Math.random() - 0.5) * 14;
        by += 16 + Math.random() * 26;
        sub.push({ x: bx, y: by });
      }
      branches.push({ points: sub, width: 0.85 + Math.random() * 0.45, intensity: 0.65 + Math.random() * 0.25 });
    }
  }
  branches.unshift({ points: main, width: 1.7, intensity: 1 });
  return { branches, originX, originY, age: 0, duration: 0.42 + Math.random() * 0.18 };
}

function lightningEnvelope(p: number): number {
  if (p < 0.1) return p / 0.1;
  if (p < 0.22) return 1 - ((p - 0.1) / 0.12) * 0.72;
  if (p < 0.36) return 0.28 + ((p - 0.22) / 0.14) * 0.64;
  return Math.max(0, 0.92 * Math.pow(1 - (p - 0.36) / 0.64, 1.8));
}

export default function HeroSection() {
  const rainCanvasRef = useRef<HTMLCanvasElement>(null);
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [flash, setFlash] = useState(0); // lightning lights up the wordmark
  const [demoOpen, setDemoOpen] = useState(false);
  const reduced = useReducedMotion();

  /* Mouse parallax — artwork drifts opposite the cursor, content follows slightly */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const artX = useTransform(sx, (v) => v * -18);
  const artY = useTransform(sy, (v) => v * -12);
  const fgX = useTransform(sx, (v) => v * 6);
  const fgY = useTransform(sy, (v) => v * 4);

  const handlePointer = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  /* Close demo modal on Escape key */
  useEffect(() => {
    if (!demoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDemoOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [demoOpen]);

  /* Rising embers from the altar */
  const embers = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: 40 + Math.random() * 60,
        size: 2 + Math.random() * 3,
        dur: 5 + Math.random() * 5,
        delay: Math.random() * 6,
        drift: (Math.random() - 0.5) * 80,
      })),
    []
  );

  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => setTaglineIndex((p) => (p + 1) % HERO_TAGLINES.length), TAGLINE_MS);
    return () => clearInterval(t);
  }, [reduced, taglineIndex]);

  useEffect(() => {
    const canvas = rainCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];
    let strike: Strike | null = null;
    let countdown = 0.65;
    let rafId = 0;
    let running = false;
    let last = performance.now();
    let lastFlashSent = 0;

    const init = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drops = Array.from({ length: Math.min(Math.floor(width / 10), 130) }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 14 + Math.random() * 22,
        speed: 480 + Math.random() * 420,
        alpha: 0.12 + Math.random() * 0.22,
        crimson: i % 3 === 0,
      }));
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);
      let fs = 0;

      if (!prm) {
        if (!strike && (countdown -= dt) <= 0 && width > 0) {
          strike = buildLightningStrike(width, height);
          countdown = 2.6 + Math.random() * 3;
        }
        if (strike) {
          strike.age += dt;
          const p = strike.age / strike.duration;
          if (p >= 1) strike = null;
          else {
            fs = lightningEnvelope(p);
            const g = ctx.createRadialGradient(strike.originX, strike.originY + height * 0.08, 8, strike.originX, strike.originY + height * 0.08, Math.max(width, height) * 0.36);
            g.addColorStop(0, `rgba(255,228,230,${0.14 * fs})`);
            g.addColorStop(0.32, `rgba(239,68,68,${0.1 * fs})`);
            g.addColorStop(1, 'rgba(127,29,29,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, width, height);

            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const b of strike.branches) {
              const a = fs * b.intensity;
              for (const [color, w] of [[`rgba(239,68,68,${0.34 * a})`, 7.5], [`rgba(252,165,165,${0.72 * a})`, 2.8], [`rgba(255,245,245,${0.98 * a})`, 1]] as const) {
                ctx.beginPath();
                ctx.moveTo(b.points[0].x, b.points[0].y);
                for (let k = 1; k < b.points.length; k++) ctx.lineTo(b.points[k].x, b.points[k].y);
                ctx.strokeStyle = color;
                ctx.lineWidth = b.width * w;
                ctx.stroke();
              }
            }
            ctx.restore();
          }
        }
      }

      // Throttled: share flash strength with React so the wordmark glows with the storm
      if (now - lastFlashSent > 60) {
        lastFlashSent = now;
        setFlash((prev) => (Math.abs(prev - fs) > 0.04 ? fs : prev));
      }

      ctx.lineCap = 'round';
      const boost = 1 + fs * 0.85;
      for (const d of drops) {
        if (!prm) {
          d.y += d.speed * dt;
          d.x -= d.speed * 0.14 * dt;
          if (d.y > height + 30) {
            d.y = -d.len - Math.random() * 40;
            d.x = Math.random() * (width + 120);
          }
          if (d.x < -40) d.x = width + 20;
        }
        ctx.strokeStyle = d.crimson
          ? `rgba(248,113,113,${Math.min(0.65, d.alpha * 1.15 * boost)})`
          : `rgba(255,228,230,${Math.min(0.55, d.alpha * 0.85 * boost)})`;
        ctx.lineWidth = d.crimson ? 1.2 : 0.9;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.14, d.y + d.len);
        ctx.stroke();
      }
      if (running) rafId = requestAnimationFrame(draw);
    };

    // Animation sirf tab chale jab hero screen pe dikh raha ho
    const start = () => {
      if (running || prm) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };
    const onResize = () => {
      init();
      if (!running) draw(performance.now());
    };

    init();
    window.addEventListener('resize', onResize);
    let observer: IntersectionObserver | null = null;
    if (prm) draw(performance.now());
    else if (typeof IntersectionObserver !== 'undefined' && canvas.parentElement) {
      observer = new IntersectionObserver((e) => (e[0]?.isIntersecting ? start() : stop()), { threshold: 0.01 });
      observer.observe(canvas.parentElement);
    } else start();

    return () => {
      stop();
      observer?.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <section
      id="home"
      onPointerMove={handlePointer}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-between overflow-hidden bg-[#0a0204] pb-8 pt-10 lg:pt-14"
    >
      {/* Artwork with parallax + slow breathing zoom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.trishulAltar}
          alt=""
          referrerPolicy="no-referrer"
          style={{ x: artX, y: artY }}
          animate={reduced ? undefined : { scale: [1.06, 1.1, 1.06] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-[#060405]/80 via-[#060405]/30 to-transparent md:w-[52%]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#060405] via-[#060405]/70 to-transparent" />
        <canvas ref={rainCanvasRef} className="absolute inset-0 h-full w-full opacity-75" />

        {/* Rising embers */}
        {!reduced &&
          embers.map((e) => (
            <motion.span
              key={e.id}
              className="absolute bottom-0 rounded-full bg-orange-400"
              style={{ left: `${e.left}%`, width: e.size, height: e.size, boxShadow: '0 0 8px 2px rgba(239,68,68,0.8)' }}
              animate={{ y: ['0vh', '-90vh'], x: [0, e.drift], opacity: [0, 1, 0] }}
              transition={{ duration: e.dur, delay: e.delay, repeat: Infinity, ease: 'easeOut' }}
            />
          ))}
      </div>

      {/* Foreground */}
      <motion.div style={{ x: fgX, y: fgY }} className="relative z-10 mx-auto w-full max-w-[1380px] px-4 sm:px-8">
        <div className="max-w-2xl pt-1 lg:pt-3">
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: MOTION_EASE }}
            className="mb-2 flex items-center gap-3"
          >
            <motion.span
              animate={reduced ? undefined : { textShadow: ['0 0 8px rgba(239,68,68,0.5)', '0 0 18px rgba(239,68,68,0.95)', '0 0 8px rgba(239,68,68,0.5)'] }}
              transition={{ duration: 2.4, repeat: Infinity }}
              className="text-sm font-medium tracking-wider text-red-200"
            >
              || हर हर महादेव ||
            </motion.span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, delay: 0.15, ease: MOTION_EASE }}
              className="h-px w-28 origin-left bg-gradient-to-r from-red-500/85 to-transparent"
            />
          </motion.div>

          {/* Wordmark lights up with every lightning strike */}
          <h1
            aria-label="RUDRAVEKSH"
            className="leading-none transition-[filter] duration-75"
            style={{ filter: `drop-shadow(0 0 ${8 + flash * 28}px rgba(239,68,68,${0.25 + flash * 0.6})) brightness(${1 + flash * 0.35})` }}
          >
            <RudravekshWordmark variant="hero" />
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.25, ease: MOTION_EASE }}
            className="mt-5 flex items-center gap-2.5 sm:max-w-lg sm:gap-3"
          >
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent via-red-500/60 to-red-500/85" />
            <span className="whitespace-nowrap text-sm font-semibold tracking-[0.07em] text-stone-100 sm:text-xl sm:tracking-[0.08em]" style={{ fontFamily: CINZEL }}>
              Android Malware Intelligence
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent via-red-500/60 to-red-500/85" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.34, ease: MOTION_EASE }}
            className="mt-2.5 text-center text-sm font-medium tracking-[0.14em] text-stone-200 sm:max-w-lg"
            style={{ fontFamily: CINZEL }}
          >
            Detect <span className="mx-1.5 text-red-500">·</span> Analyze <span className="mx-1.5 text-red-500">·</span> Investigate
          </motion.p>

          {/* Rotating tagline + clickable progress dashes */}
          <div className="mt-5 max-w-xl">
            <div className="min-h-[4.75rem] sm:min-h-[3.5rem]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={taglineIndex}
                  initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                  transition={{ duration: 0.35, ease: MOTION_EASE }}
                  className="text-base leading-relaxed text-stone-200/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
                >
                  {HERO_TAGLINES[taglineIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className="mt-2 flex gap-1.5">
              {HERO_TAGLINES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show tagline ${i + 1}`}
                  onClick={() => setTaglineIndex(i)}
                  className="relative h-1 w-8 overflow-hidden rounded-full bg-stone-700/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500"
                >
                  {i === taglineIndex && (
                    <motion.span
                      key={taglineIndex}
                      className="absolute inset-y-0 left-0 bg-red-500"
                      initial={{ width: reduced ? '100%' : '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: TAGLINE_MS / 1000, ease: 'linear' }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.5, ease: MOTION_EASE }}
            className="mt-7 flex flex-wrap items-center gap-4"
          >
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => scrollTo('how-it-works')}
              className="relative inline-flex shrink-0 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-r from-red-700 via-red-600 to-red-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_rgba(220,38,38,0.6)]"
            >
              {/* Divine shine sweep */}
              {!reduced && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-y-0 w-10 -skew-x-12 bg-white/30 blur-sm"
                  animate={{ left: ['-20%', '120%'] }}
                  transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2.5 }}
                />
              )}
              <ShieldCheck className="relative h-4 w-4" />
              <span className="relative">Scan APK Now</span>
              <ArrowRight className="relative h-4 w-4" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setDemoOpen(true)}
              className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-red-900/65 bg-black/65 px-7 py-3.5 text-sm font-semibold text-stone-100 transition-colors hover:border-red-500/75 hover:bg-red-950/40"
            >
              <span className="relative flex h-5 w-5 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-red-500/40 motion-reduce:hidden" />
                <Play className="relative h-4 w-4 text-red-500" />
              </span>
              <span>Watch Demo</span>
            </motion.button>
          </motion.div>

          <HeroScanConsole />
        </div>
      </motion.div>

      {/* Feature strip — cut-corner crimson frame */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.58, ease: MOTION_EASE }}
        className="relative z-10 mx-auto mt-12 w-full max-w-[1220px] px-4 sm:px-8"
      >
        <div className="bg-gradient-to-r from-red-500/70 via-red-900/40 to-red-500/70 p-px md:[clip-path:var(--bevel)]" style={{ ['--bevel' as string]: BEVEL }}>
          <div
            className="grid grid-cols-1 divide-y divide-red-950/60 bg-[#0a0305]/90 backdrop-blur-md md:grid-cols-3 md:divide-x md:divide-y-0 md:[clip-path:var(--bevel)]"
            style={{ ['--bevel' as string]: BEVEL }}
          >
            {HERO_HIGHLIGHTS.map((item, idx) => {
              const Icon = HIGHLIGHT_ICONS[idx];
              return (
                <motion.div
                  key={item.id}
                  whileHover="hover"
                  className="group relative flex items-center justify-center gap-3.5 overflow-hidden px-8 py-5"
                >
                  <motion.span
                    aria-hidden="true"
                    variants={{ hover: { opacity: 1 } }}
                    initial={{ opacity: 0 }}
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.22),transparent_70%)]"
                  />
                  <motion.div
                    variants={{ hover: { rotate: [0, -8, 8, 0], scale: 1.12 } }}
                    transition={{ duration: 0.45 }}
                    className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-500/40 bg-red-600/20 text-red-400 shadow-[0_0_14px_rgba(220,38,38,0.35)]"
                  >
                    <Icon className="h-5 w-5" />
                  </motion.div>
                  <div className="relative">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-stone-400">{HIGHLIGHT_SUBS[idx]}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex justify-center">
          <motion.button
            type="button"
            animate={reduced ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => scrollTo('about')}
            aria-label="Scroll to About section"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-red-500/50 bg-[#0d0608] text-red-400 shadow-[0_0_16px_rgba(220,38,38,0.28)] transition-colors hover:border-red-400 hover:text-white"
          >
            <ArrowDown className="h-4 w-4" />
          </motion.button>
        </div>
      </motion.div>

      {/* Demo Video Modal */}
      <AnimatePresence>
        {demoOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="RUDRAVEKSH Demo Video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDemoOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-red-500/45 bg-[#0b0507] shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(220,38,38,0.25)]"
            >
              <div className="flex items-center justify-between border-b border-red-950/70 px-4 py-3">
                <p className="text-sm font-semibold tracking-wide text-white" style={{ fontFamily: CINZEL }}>
                  RUDRAVEKSH Platform Demo
                </p>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  aria-label="Close demo video"
                  className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-red-950/60 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="aspect-video w-full bg-black">
                <video
                  src={DEMO_VIDEO_SRC}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}