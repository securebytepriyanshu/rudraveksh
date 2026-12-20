import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';

interface PreloaderProps {
  onComplete: () => void;
}

/* ───────── Mahadev palette ───────── */
const NEELKANTH = '#1b3a5c'; // throat-blue of Shiva
const GANGA = '#38bdf8'; // Ganga water glow
const VIBHUTI = '#cfc8bb'; // sacred ash
const RUDRAKSHA = '#5a2a16'; // unlit bead
const AGNI = '#ef4444'; // third-eye fire
const EMBER = '#fb923c';

const BEADS = 108; // one mala = 108 rudraksha
const MANTRA = ['ॐ', 'न', 'मः', 'शि', 'वा', 'य'];
const DURATION = 3000;
const R = 128;

/* Status lines — change as the scan progresses */
const PHASES = [
  { at: 0, text: 'Lighting the dhuni' },
  { at: 18, text: 'Unpacking APK layers' },
  { at: 38, text: 'Reading permissions' },
  { at: 58, text: 'Tracing malware signatures' },
  { at: 78, text: 'Matching threat families' },
  { at: 94, text: 'Opening the third eye' },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export default function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [awakened, setAwakened] = useState(false); // third eye opens
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  /* ── Parallax: emblem follows pointer softly ── */
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 14 });
  const sy = useSpring(py, { stiffness: 60, damping: 14 });
  const emblemX = useTransform(sx, [-1, 1], [-14, 14]);
  const emblemY = useTransform(sy, [-1, 1], [-14, 14]);
  const ringX = useTransform(sx, [-1, 1], [8, -8]);
  const ringY = useTransform(sy, [-1, 1], [8, -8]);

  const onPointerMove = (e: React.PointerEvent) => {
    px.set((e.clientX / window.innerWidth) * 2 - 1);
    py.set((e.clientY / window.innerHeight) * 2 - 1);
  };

  /* ── Vibhuti ash rising from the dhuni ── */
  const ash = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: rand(0, 100),
        size: rand(1, 3),
        delay: rand(0, 3),
        dur: rand(4, 8),
        drift: rand(-30, 30),
      })),
    []
  );

  /* ── Hex "code rain" — the malware-intel layer ── */
  const rain = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        id: i,
        left: (i / 12) * 100 + rand(0, 4),
        dur: rand(9, 16),
        delay: rand(0, 5),
        text: Array.from({ length: 22 }, () =>
          Math.floor(Math.random() * 256)
            .toString(16)
            .padStart(2, '0')
        ).join('\n'),
      })),
    []
  );

  /* ── Sparks that shoot out when the third eye opens ── */
  const sparks = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + rand(-0.15, 0.15);
        const d = rand(150, 300);
        return { id: i, x: Math.cos(a) * d, y: Math.sin(a) * d, s: rand(3, 6) };
      }),
    []
  );

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgress(100);
    setExiting(true);
    window.setTimeout(onComplete, 400);
  }, [onComplete]);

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
    const timers: number[] = [];

    const tick = (now: number) => {
      if (doneRef.current) return;
      const ratio = Math.min((now - start) / DURATION, 1);
      const eased = 1 - Math.pow(1 - ratio, 2.4);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setAwakened(true); // Trinetra opens
        timers.push(window.setTimeout(() => setExiting(true), 1100));
        timers.push(
          window.setTimeout(() => {
            if (!doneRef.current) {
              doneRef.current = true;
              onComplete();
            }
          }, 1550)
        );
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
    };
  }, [onComplete]);

  /* Esc / Enter / Space also skip */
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

  return (
    <div
      role="status"
      aria-label={`Loading RUDRAVEKSH, ${progress} percent`}
      onPointerMove={onPointerMove}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-6 transition-opacity duration-500 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background: `radial-gradient(ellipse at 50% 40%, ${NEELKANTH}66 0%, #070a12 55%, #030305 100%)`,
      }}
    >
      {/* Hex code rain (very faint) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {rain.map((c) => (
          <motion.pre
            key={c.id}
            className="absolute top-0 m-0 text-[10px] leading-4"
            style={{
              left: `${c.left}%`,
              color: GANGA,
              opacity: 0.1,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              maskImage: 'linear-gradient(to bottom, transparent, #000 40%, transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 40%, transparent)',
            }}
            initial={{ y: '-60%' }}
            animate={{ y: '100vh' }}
            transition={{ duration: c.dur, delay: c.delay, repeat: Infinity, ease: 'linear' }}
          >
            {c.text}
          </motion.pre>
        ))}
      </div>

      {/* Rising vibhuti ash */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {ash.map((p) => (
          <motion.span
            key={p.id}
            className="absolute bottom-0 rounded-full"
            style={{
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              background: VIBHUTI,
              boxShadow: `0 0 6px ${VIBHUTI}`,
            }}
            initial={{ y: 0, x: 0, opacity: 0 }}
            animate={{ y: '-105vh', x: p.drift, opacity: [0, 0.7, 0] }}
            transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: 'linear' }}
          />
        ))}
      </div>

      {/* Ganga flowing at the bottom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden">
        {[0, 1].map((i) => (
          <motion.svg
            key={i}
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 h-full w-[200%]"
            style={{ opacity: i === 0 ? 0.35 : 0.18 }}
            initial={{ x: i === 0 ? '0%' : '-50%' }}
            animate={{ x: i === 0 ? '-50%' : '0%' }}
            transition={{ duration: i === 0 ? 9 : 14, repeat: Infinity, ease: 'linear' }}
          >
            <path
              d="M0 60 Q 100 20 200 60 T 400 60 T 600 60 T 800 60 T 1000 60 T 1200 60 V120 H0 Z"
              fill={i === 0 ? GANGA : NEELKANTH}
            />
          </motion.svg>
        ))}
        <div
          className="absolute inset-x-0 bottom-0 h-full"
          style={{ background: `linear-gradient(to top, #030305 5%, transparent)` }}
        />
      </div>

      {/* Third-eye awakening flash */}
      <AnimatePresence>
        {awakened && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: `radial-gradient(circle, #fff 0%, ${EMBER} 25%, ${AGNI} 50%, transparent 70%)`,
              }}
              initial={{ scale: 0, opacity: 0.9 }}
              animate={{ scale: 90, opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}
            />
            {sparks.map((s) => (
              <motion.span
                key={s.id}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 rounded-full"
                style={{
                  width: s.s,
                  height: s.s,
                  background: EMBER,
                  boxShadow: `0 0 10px ${AGNI}`,
                }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.2 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
              />
            ))}
          </>
        )}
      </AnimatePresence>

      <div className="relative flex w-full max-w-sm flex-col items-center">
        {/* Mala ring + emblem */}
        <div className="relative h-[300px] w-[300px]">
          {/* Outer yantra rings, counter-rotating, with parallax */}
          <motion.div aria-hidden="true" className="absolute inset-[-26px]" style={{ x: ringX, y: ringY }}>
            <motion.svg
              viewBox="-170 -170 340 340"
              className="h-full w-full"
              animate={{ rotate: -360 }}
              transition={{ duration: 70, repeat: Infinity, ease: 'linear' }}
            >
              <circle r="160" fill="none" stroke={VIBHUTI} strokeOpacity="0.18" strokeDasharray="2 10" />
              <circle r="150" fill="none" stroke={GANGA} strokeOpacity="0.22" strokeDasharray="30 18 4 18" />
              {/* Upward + downward triangles: Shiva–Shakti yantra */}
              <polygon points="0,-150 130,75 -130,75" fill="none" stroke={AGNI} strokeOpacity="0.2" />
              <polygon points="0,150 130,-75 -130,-75" fill="none" stroke={EMBER} strokeOpacity="0.14" />
            </motion.svg>
          </motion.div>

          {/* Radar sweep: the "scanning" feel */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{
              background: `conic-gradient(from 0deg, transparent 0deg, transparent 300deg, ${AGNI}00 300deg, ${AGNI}55 360deg)`,
              maskImage: 'radial-gradient(circle, transparent 52%, #000 54%, #000 100%)',
              WebkitMaskImage: 'radial-gradient(circle, transparent 52%, #000 54%, #000 100%)',
              opacity: awakened ? 0 : 1,
              transition: 'opacity 300ms',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          />

          {/* Mala */}
          <motion.svg
            viewBox="-150 -150 300 300"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          >
            {/* Crescent moon (Chandra) at the crown */}
            <path
              d="M -14 -146 A 16 16 0 1 0 14 -146 A 12 12 0 1 1 -14 -146 Z"
              fill={VIBHUTI}
              opacity={0.85}
            />
            {Array.from({ length: BEADS }, (_, i) => {
              const a = (i / BEADS) * Math.PI * 2 - Math.PI / 2;
              const lit = i < litBeads;
              return (
                <circle
                  key={i}
                  cx={Math.cos(a) * R}
                  cy={Math.sin(a) * R}
                  r={i === 0 ? 4.2 : 2.6}
                  fill={lit ? (i === litBeads - 1 ? '#fff4e6' : AGNI) : RUDRAKSHA}
                  style={{
                    filter: lit ? `drop-shadow(0 0 3px ${AGNI})` : 'none',
                    transition: 'fill 200ms',
                  }}
                />
              );
            })}
          </motion.svg>

          {/* Breathing halo behind trishul */}
          <motion.div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{ background: `${AGNI}33` }}
            animate={{ scale: awakened ? 1.6 : [1, 1.2, 1], opacity: awakened ? 1 : [0.6, 1, 0.6] }}
            transition={{ duration: awakened ? 0.5 : 2.2, repeat: awakened ? 0 : Infinity }}
          />

          {/* Third eye (Trinetra) */}
          <svg
            viewBox="-30 -14 60 28"
            className="absolute left-1/2 top-[52px] h-7 w-14 -translate-x-1/2"
            aria-hidden="true"
          >
            <motion.g
              initial={{ scaleY: 0.08 }}
              animate={{ scaleY: awakened ? 1 : progress > 85 ? 0.35 : 0.08 }}
              transition={{ duration: awakened ? 0.35 : 0.6, ease: 'easeOut' }}
            >
              <path d="M -26 0 Q 0 -16 26 0 Q 0 16 -26 0 Z" fill="#12070a" stroke={AGNI} strokeWidth="1.6" />
              <circle r="6.5" fill={AGNI} style={{ filter: `drop-shadow(0 0 6px ${EMBER})` }} />
              <circle r="2.4" fill="#fff4e6" />
            </motion.g>
          </svg>

          {/* Trishul with damru heartbeat, floats with pointer */}
          <motion.div
            className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-[38%]"
            style={{ x: emblemX, y: emblemY }}
          >
            <motion.img
              src={ARTWORK_ASSETS.trishulLogo}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: 1,
                scale: awakened ? 1.15 : [1, 1.08, 1, 1.05, 1],
              }}
              transition={{
                opacity: { duration: 0.6 },
                scale: awakened
                  ? { duration: 0.4 }
                  : { duration: 1.1, repeat: Infinity, times: [0, 0.12, 0.25, 0.37, 1] },
              }}
              className="h-full w-full object-contain"
              style={{ filter: `drop-shadow(0 0 22px ${AGNI}d0)` }}
            />
          </motion.div>

          {/* Tripundra: three ash lines */}
          <div aria-hidden="true" className="absolute bottom-[70px] left-1/2 flex -translate-x-1/2 flex-col gap-[3px]">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="block h-[2px] rounded-full"
                style={{ background: VIBHUTI, width: 46 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3 + i * 0.15, duration: 0.5 }}
              />
            ))}
          </div>
        </div>

        {/* Mantra reveals syllable by syllable, then glows once complete */}
        <motion.div
          lang="sa"
          className="mt-2 flex h-8 items-end gap-1 text-2xl"
          style={{ color: VIBHUTI }}
          animate={awakened ? { textShadow: `0 0 18px ${EMBER}` } : { textShadow: '0 0 0px transparent' }}
        >
          {MANTRA.map((s, i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }}
              animate={
                i < mantraShown
                  ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, y: 8, filter: 'blur(6px)' }
              }
              transition={{ duration: 0.45 }}
              className={i === 0 ? 'mr-2' : ''}
              style={i === 0 ? { color: EMBER, textShadow: `0 0 14px ${AGNI}` } : undefined}
            >
              {s}
            </motion.span>
          ))}
        </motion.div>

        {/* Wordmark */}
        <div className="mt-3 font-display text-2xl font-bold tracking-[0.22em] sm:text-3xl">
          <span className="rudra-silver-text">RUDRA</span>
          <span className="rudra-crimson-text">VEKSH</span>
        </div>

        {/* Live status line + subtitle swap on awakening */}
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

        {/* Progress bar */}
        <div
          aria-hidden="true"
          className="mt-3 h-[3px] w-56 overflow-hidden rounded-full"
          style={{ background: `${VIBHUTI}1f` }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${NEELKANTH}, ${GANGA}, ${EMBER}, ${AGNI})`,
              boxShadow: `0 0 10px ${AGNI}`,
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
          className="mt-5 rounded-full px-3 py-1 text-[11px] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ color: `${VIBHUTI}77`, outlineColor: AGNI }}
        >
          Skip intro
        </button>
      </div>
    </div>
  );
}