import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';

interface PreloaderProps {
  onComplete: () => void;
}

/* ───────── Mahadev palette ───────── */
const NEELKANTH = '#1b3a5c';
const GANGA = '#38bdf8';
const VIBHUTI = '#cfc8bb';
const RUDRAKSHA = '#5a2a16';
const AGNI = '#ef4444';
const EMBER = '#fb923c';

const BEADS = 108;
const MANTRA = ['ॐ', 'न', 'मः', 'शि', 'वा', 'य'];
const R = 128;

const PHASES = [
  { at: 0, text: 'Lighting the dhuni' },
  { at: 18, text: 'Unpacking APK layers' },
  { at: 38, text: 'Reading permissions' },
  { at: 58, text: 'Tracing malware signatures' },
  { at: 78, text: 'Matching threat families' },
  { at: 94, text: 'Opening the third eye' },
];

/* ───────── Performance tiers ─────────
   full : desktop / strong device (all effects)
   lite : phones / touch devices (fewer particles, no rain, no radar, no parallax)
   min  : low-end or data-saver devices (almost static, only the essentials) */
type Tier = 'full' | 'lite' | 'min';

const CONFIG = {
  full: { rain: 8, ash: 24, sparks: 16, radar: true, yantra: true, spinMala: true, waves: 2, parallax: true, glow: true, duration: 3000 },
  lite: { rain: 0, ash: 8, sparks: 8, radar: false, yantra: true, spinMala: true, waves: 1, parallax: false, glow: false, duration: 2600 },
  min: { rain: 0, ash: 0, sparks: 6, radar: false, yantra: false, spinMala: false, waves: 0, parallax: false, glow: false, duration: 2400 },
} as const;

function detectTier(): Tier {
  if (typeof window === 'undefined') return 'full';
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const small = window.matchMedia('(max-width: 767px)').matches;
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const lowCpu = (nav.hardwareConcurrency || 8) <= 4;
  const lowMem = (nav.deviceMemory ?? 8) <= 4;
  const saveData = nav.connection?.saveData === true;

  if (saveData || (lowCpu && lowMem)) return 'min';
  if (small || touch || lowCpu || lowMem) return 'lite';
  return 'full';
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* Bead positions are constant, so compute them once */
const BEAD_POS = Array.from({ length: BEADS }, (_, i) => {
  const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
  return { x: Math.cos(a) * R, y: Math.sin(a) * R };
});

/* Decorative loops run as CSS keyframes (compositor only, zero JS per frame) */
const CSS = `
@keyframes pl-spin { to { transform: rotate(360deg); } }
@keyframes pl-spin-rev { to { transform: rotate(-360deg); } }
@keyframes pl-rise {
  0% { transform: translate3d(0,0,0); opacity: 0; }
  15% { opacity: .7; }
  100% { transform: translate3d(var(--drift),-105vh,0); opacity: 0; }
}
@keyframes pl-fall { from { transform: translate3d(0,-60%,0); } to { transform: translate3d(0,100vh,0); } }
@keyframes pl-flow { from { transform: translate3d(0,0,0); } to { transform: translate3d(-33.3333%,0,0); } }
@keyframes pl-flow-rev { from { transform: translate3d(-33.3333%,0,0); } to { transform: translate3d(0,0,0); } }
@keyframes pl-beat {
  0%, 100% { transform: scale(1); }
  12% { transform: scale(1.08); }
  25% { transform: scale(1); }
  37% { transform: scale(1.05); }
}
@keyframes pl-breathe {
  0%, 100% { transform: scale(1); opacity: .6; }
  50% { transform: scale(1.2); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .pl-anim, .pl-anim * { animation: none !important; }
}
`;

/* ───────── Static backdrop: rendered once, never re-renders on progress ───────── */
const Backdrop = memo(function Backdrop({ tier }: { tier: Tier }) {
  const cfg = CONFIG[tier];

  const rain = useMemo(
    () =>
      Array.from({ length: cfg.rain }, (_, i) => ({
        id: i,
        left: (i / cfg.rain) * 100 + rand(0, 4),
        dur: rand(9, 16),
        delay: rand(0, 8),
        text: Array.from({ length: 16 }, () =>
          Math.floor(Math.random() * 256)
            .toString(16)
            .padStart(2, '0'),
        ).join('\n'),
      })),
    [cfg.rain],
  );

  const ash = useMemo(
    () =>
      Array.from({ length: cfg.ash }, (_, i) => ({
        id: i,
        left: rand(0, 100),
        size: rand(1.5, 3),
        delay: rand(0, 8),
        dur: rand(5, 9),
        drift: rand(-30, 30),
      })),
    [cfg.ash],
  );

  const waveCount = Math.max(1, cfg.waves);
  const animateWaves = cfg.waves > 0;

  return (
    <>
      {/* Hex code rain (desktop only) */}
      {rain.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {rain.map((c) => (
            <pre
              key={c.id}
              className="pl-anim absolute top-0 m-0 text-[10px] leading-4"
              style={{
                left: `${c.left}%`,
                color: GANGA,
                opacity: 0.09,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                willChange: 'transform',
                animation: `pl-fall ${c.dur}s linear ${-c.delay}s infinite`,
              }}
            >
              {c.text}
            </pre>
          ))}
          {/* Static fade instead of a moving mask (cheaper) */}
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to bottom, #070a12 0%, transparent 25%, transparent 70%, #070a12 100%)' }}
          />
        </div>
      )}

      {/* Rising vibhuti ash */}
      {ash.length > 0 && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {ash.map((p) => (
            <span
              key={p.id}
              className="pl-anim absolute bottom-0 rounded-full"
              style={
                {
                  left: `${p.left}%`,
                  width: p.size,
                  height: p.size,
                  background: VIBHUTI,
                  opacity: 0,
                  willChange: 'transform, opacity',
                  '--drift': `${p.drift}px`,
                  animation: `pl-rise ${p.dur}s linear ${-p.delay}s infinite`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Ganga at the bottom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden sm:h-28">
        {Array.from({ length: waveCount }, (_, i) => (
          <svg
            key={i}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="pl-anim absolute bottom-0 h-full w-[200%]"
            style={{
              opacity: i === 0 ? 0.35 : 0.18,
              willChange: animateWaves ? 'transform' : undefined,
              animation: animateWaves
                ? `${i === 0 ? 'pl-flow' : 'pl-flow-rev'} ${i === 0 ? 9 : 14}s linear infinite`
                : undefined,
            }}
          >
            <path
              d="M0 60 Q 100 20 200 60 T 400 60 T 600 60 T 800 60 T 1000 60 T 1200 60 V120 H0 Z"
              fill={i === 0 ? GANGA : NEELKANTH}
            />
          </svg>
        ))}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, #030305 5%, transparent)' }} />
      </div>
    </>
  );
});

/* ───────── Mala: only re-renders when a new bead lights up ───────── */
const Mala = memo(function Mala({ lit, spin }: { lit: number; spin: boolean }) {
  return (
    <svg
      viewBox="-150 -150 300 300"
      className="pl-anim absolute inset-0 h-full w-full"
      aria-hidden="true"
      style={spin ? { willChange: 'transform', animation: 'pl-spin 40s linear infinite' } : undefined}
    >
      <path d="M -14 -146 A 16 16 0 1 0 14 -146 A 12 12 0 1 1 -14 -146 Z" fill={VIBHUTI} opacity={0.85} />
      {BEAD_POS.map((b, i) => {
        const isLit = i < lit;
        const isHead = isLit && i === lit - 1;
        return (
          <g key={i}>
            {/* Cheap glow: only on the last 3 lit beads, no SVG filters */}
            {isLit && i >= lit - 3 && <circle cx={b.x} cy={b.y} r={6} fill={AGNI} opacity={0.3} />}
            <circle
              cx={b.x}
              cy={b.y}
              r={i === 0 ? 4.2 : 2.6}
              fill={isLit ? (isHead ? '#fff4e6' : AGNI) : RUDRAKSHA}
            />
          </g>
        );
      })}
    </svg>
  );
});

export default function Preloader({ onComplete }: PreloaderProps) {
  const tier = useMemo(detectTier, []);
  const cfg = CONFIG[tier];

  const [progress, setProgress] = useState(0);
  const [awakened, setAwakened] = useState(false);
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  /* Parallax is desktop-only; on phones no pointer handling at all */
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 14 });
  const sy = useSpring(py, { stiffness: 60, damping: 14 });
  const emblemX = useTransform(sx, [-1, 1], [-14, 14]);
  const emblemY = useTransform(sy, [-1, 1], [-14, 14]);
  const ringX = useTransform(sx, [-1, 1], [8, -8]);
  const ringY = useTransform(sy, [-1, 1], [8, -8]);

  const onPointerMove = cfg.parallax
    ? (e: ReactPointerEvent) => {
        px.set((e.clientX / window.innerWidth) * 2 - 1);
        py.set((e.clientY / window.innerHeight) * 2 - 1);
      }
    : undefined;

  const sparks = useMemo(
    () =>
      Array.from({ length: cfg.sparks }, (_, i) => {
        const a = (i / cfg.sparks) * Math.PI * 2 + rand(-0.15, 0.15);
        const d = rand(110, 240);
        return { id: i, x: Math.cos(a) * d, y: Math.sin(a) * d, s: rand(3, 5) };
      }),
    [cfg.sparks],
  );

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgress(100);
    setExiting(true);
    window.setTimeout(onComplete, 400);
  }, [onComplete]);

  /* Lock page scroll while the preloader is on screen */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setProgress(100);
      setExiting(true);
      const t = window.setTimeout(onComplete, 180);
      return () => clearTimeout(t);
    }

    const start = performance.now();
    let rafId = 0;
    let last = -1;
    const timers: number[] = [];

    const tick = (now: number) => {
      if (doneRef.current) return;
      const ratio = Math.min((now - start) / cfg.duration, 1);
      const eased = 1 - Math.pow(1 - ratio, 2.4);
      const next = Math.round(eased * 100);

      // Only touch React state when the visible value actually changes
      if (next !== last) {
        last = next;
        setProgress(next);
      }

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setAwakened(true);
        timers.push(window.setTimeout(() => setExiting(true), 1000));
        timers.push(
          window.setTimeout(() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onComplete();
            }
          }, 1450),
        );
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
    };
  }, [onComplete, cfg.duration]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finish]);

  const litBeads = Math.round((progress / 100) * BEADS);
  const mantraShown = Math.ceil((progress / 100) * MANTRA.length);
  const phase = [...PHASES].reverse().find((p) => progress >= p.at) ?? PHASES[0];
  const eyeScale = awakened ? 1 : progress > 85 ? 0.35 : 0.08;

  return (
    <div
      role="status"
      aria-label={`Loading RUDRAVEKSH, ${progress} percent`}
      onPointerMove={onPointerMove}
      className={`pl-anim fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-6 transition-opacity duration-500 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background: `radial-gradient(ellipse at 50% 40%, ${NEELKANTH}66 0%, #070a12 55%, #030305 100%)`,
        contain: 'paint',
        touchAction: 'none',
      }}
    >
      <style>{CSS}</style>

      <Backdrop tier={tier} />

      {/* Third-eye awakening: a viewport-sized gradient layer (no giant scaled element) */}
      <AnimatePresence>
        {awakened && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 50%, #fff 0%, ${EMBER} 5%, ${AGNI}99 14%, transparent 42%)`,
                willChange: 'transform, opacity',
              }}
              initial={{ scale: 0.15, opacity: 0.95 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
            />
            {sparks.map((s) => (
              <motion.span
                key={s.id}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 rounded-full"
                style={{ width: s.s, height: s.s, background: EMBER, willChange: 'transform, opacity' }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              />
            ))}
          </>
        )}
      </AnimatePresence>

      <div className="relative flex w-full max-w-sm flex-col items-center">
        {/* Mala ring + emblem (scales down on small phones) */}
        <div className="relative h-[260px] w-[260px] sm:h-[300px] sm:w-[300px]">
          {/* Outer yantra rings */}
          {cfg.yantra && (
            <motion.div aria-hidden="true" className="absolute inset-[-22px] sm:inset-[-26px]" style={{ x: ringX, y: ringY }}>
              <svg
                viewBox="-170 -170 340 340"
                className="pl-anim h-full w-full"
                style={{ willChange: 'transform', animation: 'pl-spin-rev 70s linear infinite' }}
              >
                <circle r="160" fill="none" stroke={VIBHUTI} strokeOpacity="0.18" strokeDasharray="2 10" />
                <circle r="150" fill="none" stroke={GANGA} strokeOpacity="0.22" strokeDasharray="30 18 4 18" />
                <polygon points="0,-150 130,75 -130,75" fill="none" stroke={AGNI} strokeOpacity="0.2" />
                <polygon points="0,150 130,-75 -130,-75" fill="none" stroke={EMBER} strokeOpacity="0.14" />
              </svg>
            </motion.div>
          )}

          {/* Radar sweep (desktop only: masks are costly on phones) */}
          {cfg.radar && (
            <div
              aria-hidden="true"
              className="pl-anim absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(from 0deg, transparent 0deg, transparent 300deg, ${AGNI}00 300deg, ${AGNI}55 360deg)`,
                maskImage: 'radial-gradient(circle, transparent 52%, #000 54%, #000 100%)',
                WebkitMaskImage: 'radial-gradient(circle, transparent 52%, #000 54%, #000 100%)',
                opacity: awakened ? 0 : 1,
                transition: 'opacity 300ms',
                willChange: 'transform',
                animation: 'pl-spin 2.2s linear infinite',
              }}
            />
          )}

          <Mala lit={litBeads} spin={cfg.spinMala} />

          {/* Halo: radial-gradient instead of blur-3xl (blur is very heavy on phones) */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2"
            style={{ transform: `translate(-50%, -50%) scale(${awakened ? 1.6 : 1})`, transition: 'transform 500ms' }}
          >
            <div
              className="pl-anim h-full w-full rounded-full"
              style={{
                background: `radial-gradient(circle, ${AGNI}44 0%, ${AGNI}18 40%, transparent 70%)`,
                willChange: 'transform, opacity',
                animation: awakened || tier === 'min' ? undefined : 'pl-breathe 2.2s ease-in-out infinite',
                opacity: awakened ? 1 : tier === 'min' ? 0.8 : undefined,
              }}
            />
          </div>

          {/* Third eye (Trinetra): plain CSS transition instead of JS animation */}
          <svg viewBox="-30 -14 60 28" className="absolute left-1/2 top-[17%] h-7 w-14 -translate-x-1/2" aria-hidden="true">
            <g
              style={{
                transform: `scaleY(${eyeScale})`,
                transformBox: 'fill-box',
                transformOrigin: 'center',
                transition: `transform ${awakened ? 350 : 600}ms ease-out`,
              }}
            >
              <path d="M -26 0 Q 0 -16 26 0 Q 0 16 -26 0 Z" fill="#12070a" stroke={AGNI} strokeWidth="1.6" />
              <circle r="6.5" fill={AGNI} />
              <circle r="2.4" fill="#fff4e6" />
            </g>
          </svg>

          {/* Trishul: CSS heartbeat, parallax only on desktop */}
          <motion.div
            className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-[38%]"
            style={cfg.parallax ? { x: emblemX, y: emblemY } : undefined}
          >
            <div
              className="pl-anim h-full w-full"
              style={{
                transform: awakened ? 'scale(1.15)' : undefined,
                transition: 'transform 400ms',
                willChange: 'transform',
                animation: awakened || tier === 'min' ? undefined : 'pl-beat 1.1s ease-in-out infinite',
              }}
            >
              <img
                src={ARTWORK_ASSETS.trishulLogo}
                alt=""
                aria-hidden="true"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
                style={cfg.glow ? { filter: `drop-shadow(0 0 20px ${AGNI}d0)` } : undefined}
              />
            </div>
          </motion.div>

          {/* Tripundra: three ash lines */}
          <div aria-hidden="true" className="absolute bottom-[23%] left-1/2 flex -translate-x-1/2 flex-col gap-[3px]">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="block h-[2px] rounded-full"
                style={{ background: VIBHUTI, width: 46, transformOrigin: 'center' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }}
              />
            ))}
          </div>
        </div>

        {/* Mantra: opacity + translate only (no blur filter) */}
        <div
          lang="sa"
          className="mt-2 flex h-8 items-end gap-1 text-2xl"
          style={{
            color: VIBHUTI,
            textShadow: awakened && cfg.glow ? `0 0 18px ${EMBER}` : undefined,
            transition: 'text-shadow 400ms',
          }}
        >
          {MANTRA.map((s, i) => (
            <span
              key={i}
              className={i === 0 ? 'mr-2' : ''}
              style={{
                opacity: i < mantraShown ? 1 : 0,
                transform: i < mantraShown ? 'translateY(0)' : 'translateY(8px)',
                transition: 'opacity 450ms, transform 450ms',
                ...(i === 0 ? { color: EMBER } : null),
              }}
            >
              {s}
            </span>
          ))}
        </div>

        {/* Wordmark */}
        <div className="mt-3 font-display text-2xl font-bold tracking-[0.22em] sm:text-3xl">
          <span className="rudra-silver-text">RUDRA</span>
          <span className="rudra-crimson-text">VEKSH</span>
        </div>

        {/* Status line */}
        <div className="mt-3 flex h-5 items-center justify-center text-xs" style={{ color: `${VIBHUTI}bb` }}>
          <AnimatePresence mode="wait">
            <motion.span
              key={awakened ? 'done' : phase.text}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              style={awakened ? { color: EMBER, fontWeight: 600 } : undefined}
              lang={awakened ? 'hi' : undefined}
            >
              {awakened ? 'हर हर महादेव' : `${phase.text}…`}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Progress bar: moves with transform, not width (no layout work per frame) */}
        <div
          aria-hidden="true"
          className="mt-3 h-[3px] w-56 overflow-hidden rounded-full"
          style={{ background: `${VIBHUTI}1f` }}
        >
          <div
            className="h-full w-full rounded-full"
            style={{
              transform: `translate3d(${progress - 100}%,0,0)`,
              willChange: 'transform',
              background: `linear-gradient(90deg, ${NEELKANTH}, ${GANGA}, ${EMBER}, ${AGNI})`,
            }}
          />
        </div>

        <div className="mt-3 flex items-center gap-3 text-xs" style={{ color: `${VIBHUTI}99` }}>
          <span>Android Malware Intelligence</span>
          <span className="h-3 w-px" style={{ background: `${VIBHUTI}44` }} />
          <span className="tabular-nums" style={{ color: AGNI }}>
            {litBeads}/{BEADS}
          </span>
        </div>

        <button
          type="button"
          onClick={finish}
          className="mt-4 rounded-full px-4 py-2 text-[11px] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ color: `${VIBHUTI}99`, outlineColor: AGNI, touchAction: 'manipulation' }}
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}