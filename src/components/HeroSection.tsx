import { AlertTriangle, ArrowDown, ArrowRight, Play, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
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
const TAGLINE_MS = 4200;

const HIGHLIGHT_ICONS = [Sparkles, AlertTriangle, ShieldCheck];
const HIGHLIGHT_SUBS = ['Static & dynamic inspection', 'Real-time campaign insights', 'Isolated micro-VM sandboxing'];

const BEVEL = 'polygon(18px 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 18px 100%, 0 50%)';

const DEMO_VIDEO_SRC = '/assets/demo.mp4';

/* Decorative loops run as CSS (GPU), not JS */
const HERO_CSS = `
@keyframes hero-ember {
  0% { transform: translate3d(0,0,0); opacity: 0; }
  15% { opacity: 1; }
  100% { transform: translate3d(var(--drift),-90vh,0); opacity: 0; }
}
@keyframes hero-shine {
  0% { transform: translateX(-150%) skewX(-12deg); }
  32%, 100% { transform: translateX(700%) skewX(-12deg); }
}
@media (prefers-reduced-motion: reduce) {
  .hero-anim { animation: none !important; }
}
`;

function useIsMobile() {
  const [mobile, setMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setMobile(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return mobile;
}

/* Button gently follows the cursor (desktop mouse only) */
function Magnetic({ children, enabled, className }: { children: ReactNode; enabled: boolean; className?: string }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mxs = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const mys = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  if (!enabled) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      style={{ x: mxs, y: mys }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
        y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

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
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [demoOpen, setDemoOpen] = useState(false);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const sectionRef = useRef<HTMLElement>(null);

  /* Scroll-linked motion: values update outside React, so no re-renders while scrolling */
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const artFrac = isMobile ? 0.04 : 0.1;
  const artScrollY = useTransform(scrollYProgress, [0, 1], ['0%', `${artFrac * 100}%`]);
  const artScale = useTransform(scrollYProgress, [0, 1], [1, 1 + artFrac * 2]);
  const artFade = useTransform(scrollYProgress, [0, 0.85], [1, 0.3]);
  const fgScrollY = useTransform(scrollYProgress, [0, 1], [0, isMobile ? -36 : -90]);
  const fgFade = useTransform(scrollYProgress, [0, 0.75], [1, 0.1]);
  const cueFade = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

  /* Page scroll progress line at the very top */
  const { scrollYProgress: pageRaw } = useScroll();
  const pageProgress = useSpring(pageRaw, { stiffness: 120, damping: 30, restDelta: 0.001 });

  /* Cursor spotlight (desktop) */
  const spotX = useMotionValue(-400);
  const spotY = useMotionValue(-400);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${spotX}px ${spotY}px, rgba(239,68,68,0.14), transparent 65%)`;

  /* Mouse parallax: desktop only */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const artX = useTransform(sx, (v) => v * -18);
  const artY = useTransform(sy, (v) => v * -12);
  const fgX = useTransform(sx, (v) => v * 6);
  const fgY = useTransform(sy, (v) => v * 4);

  const handlePointer = (e: ReactPointerEvent) => {
    if (reduced || isMobile || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
    spotX.set(e.clientX - r.left);
    spotY.set(e.clientY - r.top);
  };

  /* Demo modal: Esc to close + lock page scroll */
  useEffect(() => {
    if (!demoOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDemoOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [demoOpen]);

  /* Rising embers: fewer on phones, spread across the full width */
  const embers = useMemo(
    () =>
      Array.from({ length: isMobile ? 8 : 18 }, (_, i) => ({
        id: i,
        left: isMobile ? Math.random() * 100 : 40 + Math.random() * 60,
        size: 2 + Math.random() * 2.5,
        dur: 5 + Math.random() * 5,
        delay: Math.random() * 6,
        drift: (Math.random() - 0.5) * 80,
      })),
    [isMobile],
  );

  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => setTaglineIndex((p) => (p + 1) % HERO_TAGLINES.length), TAGLINE_MS);
    return () => clearInterval(t);
  }, [reduced, taglineIndex]);

  /* Rain + lightning canvas */
  useEffect(() => {
    const canvas = rainCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.matchMedia('(max-width: 767px)').matches;

    let width = 0;
    let height = 0;
    let drops: RainDrop[] = [];
    let strike: Strike | null = null;
    let countdown = 0.65;
    let rafId = 0;
    let running = false;
    let last = performance.now();
    let lastFlashSent = 0;
    let lastFlash = 0;

    const init = () => {
      width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.parentElement?.clientHeight || 720;
      const dpr = mobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = mobile ? Math.min(Math.floor(width / 7), 50) : Math.min(Math.floor(width / 10), 130);
      drops = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 14 + Math.random() * 22,
        speed: 480 + Math.random() * 420,
        alpha: 0.12 + Math.random() * 0.22,
        crimson: i % 3 === 0,
      }));
    };

    const draw = (now: number) => {
      // Phones: ~30fps is plenty for rain and saves battery
      if (mobile && running && now - last < 30) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);
      let fs = 0;

      if (!prm) {
        if (!strike && (countdown -= dt) <= 0 && width > 0) {
          strike = buildLightningStrike(width, height);
          countdown = (mobile ? 3.4 : 2.6) + Math.random() * 3;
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

      /* Wordmark glow is written straight to the DOM (no React re-render of the whole hero) */
      if (!mobile && now - lastFlashSent > 60 && Math.abs(fs - lastFlash) > 0.04) {
        lastFlashSent = now;
        lastFlash = fs;
        const el = titleRef.current;
        if (el) {
          el.style.filter = `drop-shadow(0 0 ${8 + fs * 28}px rgba(239,68,68,${0.25 + fs * 0.6})) brightness(${1 + fs * 0.35})`;
        }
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

  const hover = isMobile ? undefined : { y: -2, scale: 1.03 };

  return (
    <section
      id="home"
      ref={sectionRef}
      onPointerMove={handlePointer}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-between overflow-hidden bg-[#0a0204] pb-6 pt-8 sm:pb-8 sm:pt-10 lg:pt-14"
    >
      <style>{HERO_CSS}</style>

      {/* Scroll progress line */}
      {!reduced && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-red-700 via-red-500 to-orange-400"
          style={{ scaleX: pageProgress }}
        />
      )}

      {/* Artwork */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.div
          className="absolute inset-0"
          style={reduced ? undefined : { y: artScrollY, scale: artScale, opacity: artFade }}
        >
        <motion.img
          src={ARTWORK_ASSETS.trishulAltar}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          style={isMobile ? undefined : { x: artX, y: artY }}
          animate={reduced || isMobile ? undefined : { scale: [1.06, 1.1, 1.06] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-full object-cover object-[72%_center] md:object-center"
        />
        </motion.div>
        {/* Phone: even dark wash so text stays readable over the artwork */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060405]/60 via-[#060405]/55 to-[#060405]/90 md:hidden" />
        {/* Desktop: left-side fade */}
        <div className="absolute inset-y-0 left-0 hidden w-[52%] bg-gradient-to-r from-[#060405]/80 via-[#060405]/30 to-transparent md:block" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#060405] via-[#060405]/70 to-transparent" />
        <canvas ref={rainCanvasRef} className="absolute inset-0 h-full w-full opacity-75" />

        {!reduced &&
          embers.map((e) => (
            <span
              key={e.id}
              className="hero-anim absolute bottom-0 rounded-full bg-orange-400"
              style={
                {
                  left: `${e.left}%`,
                  width: e.size,
                  height: e.size,
                  opacity: 0,
                  boxShadow: isMobile ? undefined : '0 0 8px 2px rgba(239,68,68,0.8)',
                  willChange: 'transform, opacity',
                  '--drift': `${e.drift}px`,
                  animation: `hero-ember ${e.dur}s ease-out ${-e.delay}s infinite`,
                } as CSSProperties
              }
            />
          ))}
      </div>

      {/* Cursor spotlight (desktop only) */}
      {!reduced && !isMobile && (
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]" style={{ background: spotlight }} />
      )}

      {/* Foreground: drifts up and fades as the page scrolls */}
      <motion.div style={reduced ? undefined : { y: fgScrollY, opacity: fgFade }} className="relative z-10">
      <motion.div
        style={isMobile ? undefined : { x: fgX, y: fgY }}
        className="relative z-10 mx-auto w-full max-w-[1380px] px-5 sm:px-8"
      >
        <div className="mx-auto max-w-2xl pt-1 text-center sm:mx-0 sm:text-left lg:pt-3">
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: MOTION_EASE }}
            className="mb-3 flex items-center justify-center gap-3 sm:mb-2 sm:justify-start"
          >
            <span
              className="text-sm font-medium tracking-wider text-red-200"
              style={{ textShadow: '0 0 12px rgba(239,68,68,0.8)' }}
            >
              || हर हर महादेव ||
            </span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, delay: 0.15, ease: MOTION_EASE }}
              className="hidden h-px w-28 origin-left bg-gradient-to-r from-red-500/85 to-transparent sm:block"
            />
          </motion.div>

          {/* Wordmark: glow is updated through titleRef during lightning */}
          <h1
            ref={titleRef}
            aria-label="RUDRAVEKSH"
            className="flex max-w-full justify-center leading-none sm:justify-start"
            style={{ filter: 'drop-shadow(0 0 8px rgba(239,68,68,0.25))' }}
          >
            <RudravekshWordmark variant="hero" />
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.25, ease: MOTION_EASE }}
            className="mt-5 flex items-center gap-2.5 sm:max-w-lg sm:gap-3"
          >
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, delay: 0.45, ease: MOTION_EASE }}
              className="h-px flex-1 origin-right bg-gradient-to-r from-transparent via-red-500/60 to-red-500/85"
            />
            <span
              className="whitespace-nowrap text-[13px] font-semibold tracking-[0.06em] text-stone-100 min-[400px]:text-sm sm:text-xl sm:tracking-[0.08em]"
              style={{ fontFamily: CINZEL }}
            >
              Android Malware Intelligence
            </span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, delay: 0.45, ease: MOTION_EASE }}
              className="h-px flex-1 origin-left bg-gradient-to-l from-transparent via-red-500/60 to-red-500/85"
            />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.34, ease: MOTION_EASE }}
            className="mt-2.5 text-center text-xs font-medium tracking-[0.14em] text-stone-200 min-[400px]:text-sm sm:max-w-lg"
            style={{ fontFamily: CINZEL }}
          >
            Detect <span className="mx-1 text-red-500 sm:mx-1.5">·</span> Analyze <span className="mx-1 text-red-500 sm:mx-1.5">·</span> Investigate
          </motion.p>

          {/* Rotating tagline + progress dashes */}
          <div className="mx-auto mt-5 max-w-xl sm:mx-0">
            <div className="min-h-[7rem] sm:min-h-[5rem]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={taglineIndex}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: MOTION_EASE }}
                  className="text-[15px] leading-relaxed text-stone-200/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] sm:text-base"
                >
                  {HERO_TAGLINES[taglineIndex]}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className="flex justify-center gap-1 sm:justify-start">
              {HERO_TAGLINES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Show tagline ${i + 1}`}
                  onClick={() => setTaglineIndex(i)}
                  className="group flex items-center px-0.5 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500"
                >
                  <span className="relative block h-1 w-8 overflow-hidden rounded-full bg-stone-700/70">
                    {i === taglineIndex && (
                      <motion.span
                        key={taglineIndex}
                        className="absolute inset-y-0 left-0 bg-red-500"
                        initial={{ width: reduced ? '100%' : '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: TAGLINE_MS / 1000, ease: 'linear' }}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Buttons: stacked full-width on phones, inline on larger screens */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.5, ease: MOTION_EASE }}
            className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
          >
            <Magnetic enabled={!isMobile && !reduced} className="w-full sm:w-auto">
            <motion.button
              type="button"
              whileHover={hover}
              whileTap={{ scale: 0.97 }}
              onClick={() => scrollTo('how-it-works')}
              className="relative inline-flex w-full items-center justify-center gap-2.5 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-r from-red-700 via-red-600 to-red-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_26px_rgba(220,38,38,0.55)] sm:w-auto sm:shrink-0"
            >
              {!reduced && !isMobile && (
                <span
                  aria-hidden="true"
                  className="hero-anim absolute inset-y-0 left-0 w-10 bg-white/30"
                  style={{ willChange: 'transform', animation: 'hero-shine 3.7s ease-in-out infinite' }}
                />
              )}
              <ShieldCheck className="relative h-4 w-4" />
              <span className="relative">Scan APK Now</span>
              <ArrowRight className="relative h-4 w-4" />
            </motion.button>
            </Magnetic>

            <Magnetic enabled={!isMobile && !reduced} className="w-full sm:w-auto">
            <motion.button
              type="button"
              whileHover={hover}
              whileTap={{ scale: 0.97 }}
              onClick={() => setDemoOpen(true)}
              className="group inline-flex w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-red-900/65 bg-black/65 px-7 py-3.5 text-sm font-semibold text-stone-100 transition-colors hover:border-red-500/75 hover:bg-red-950/40 sm:w-auto sm:shrink-0"
            >
              <span className="relative flex h-5 w-5 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-red-500/40 motion-reduce:hidden" />
                <Play className="relative h-4 w-4 text-red-500" />
              </span>
              <span>Watch Demo</span>
            </motion.button>
            </Magnetic>
          </motion.div>

          <div className="text-left">
            <HeroScanConsole />
          </div>
        </div>
      </motion.div>
      </motion.div>

      {/* Feature strip */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: MOTION_EASE }}
        className="relative z-10 mx-auto mt-8 w-full max-w-[1220px] px-5 sm:mt-12 sm:px-8"
      >
        <div
          className="rounded-2xl bg-gradient-to-r from-red-500/70 via-red-900/40 to-red-500/70 p-px md:rounded-none md:[clip-path:var(--bevel)]"
          style={{ ['--bevel' as string]: BEVEL }}
        >
          <div
            className="grid grid-cols-1 divide-y divide-red-950/60 overflow-hidden rounded-[15px] bg-[#0a0305]/95 md:grid-cols-3 md:divide-x md:divide-y-0 md:rounded-none md:bg-[#0a0305]/90 md:backdrop-blur-md md:[clip-path:var(--bevel)]"
            style={{ ['--bevel' as string]: BEVEL }}
          >
            {HERO_HIGHLIGHTS.map((item, idx) => {
              const Icon = HIGHLIGHT_ICONS[idx];
              return (
                <motion.div
                  key={item.id}
                  whileHover={isMobile ? undefined : 'hover'}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.5, delay: 0.1 + idx * 0.12, ease: MOTION_EASE }}
                  className="group relative flex items-center justify-start gap-3.5 overflow-hidden px-5 py-3.5 md:justify-center md:px-8 md:py-5"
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
                  <div className="relative min-w-0">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-stone-400">{HIGHLIGHT_SUBS[idx]}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        <motion.div style={reduced ? undefined : { opacity: cueFade }} className="mt-4 flex justify-center sm:mt-5">
          <motion.button
            type="button"
            animate={reduced || isMobile ? undefined : { y: [0, 5, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            whileHover={isMobile ? undefined : { scale: 1.1 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => scrollTo('about')}
            aria-label="Scroll to About section"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-red-500/50 bg-[#0d0608] text-red-400 shadow-[0_0_16px_rgba(220,38,38,0.28)] transition-colors hover:border-red-400 hover:text-white sm:h-9 sm:w-9"
          >
            <ArrowDown className="h-4 w-4" />
          </motion.button>
        </motion.div>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-4 md:backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-red-500/45 bg-[#0b0507] shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(220,38,38,0.25)]"
            >
              <div className="flex items-center justify-between border-b border-red-950/70 px-4 py-2.5 sm:py-3">
                <p className="text-sm font-semibold tracking-wide text-white" style={{ fontFamily: CINZEL }}>
                  RUDRAVEKSH Platform Demo
                </p>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  aria-label="Close demo video"
                  className="rounded-lg p-2 text-stone-400 transition-colors hover:bg-red-950/60 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="aspect-video w-full bg-black">
                <video src={DEMO_VIDEO_SRC} controls autoPlay playsInline className="h-full w-full object-contain">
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