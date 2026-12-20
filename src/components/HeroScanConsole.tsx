import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CINZEL } from './RudravekshWordmark';

/* Demo samples (fictional apps) — cycle to show what a scan reveals */
const SAMPLES = [
  {
    file: 'BankSecure-Update.apk',
    score: 94,
    verdict: 'Malicious',
    family: 'Banking trojan',
    tone: 'red',
    findings: ['Intercepts SMS OTPs', 'Abuses accessibility service', 'Beacons to unknown C2 server'],
  },
  {
    file: 'FlashLight-Pro.apk',
    score: 71,
    verdict: 'Suspicious',
    family: 'Hidden dropper',
    tone: 'amber',
    findings: ['Encrypted DEX loaded at runtime', '14 dangerous permissions', 'Installs packages silently'],
  },
  {
    file: 'NotesLite.apk',
    score: 6,
    verdict: 'Clean',
    family: 'No threats found',
    tone: 'emerald',
    findings: ['Valid developer signature', 'Minimal permissions', 'No suspicious network calls'],
  },
] as const;

const STAGES = ['Unpacking DEX', 'Checking permissions', 'Verifying certificate', 'Sandbox behaviour'];

const TONES = {
  red: { text: 'text-red-400', stroke: '#ef4444', dot: 'bg-red-500' },
  amber: { text: 'text-amber-300', stroke: '#f59e0b', dot: 'bg-amber-400' },
  emerald: { text: 'text-emerald-300', stroke: '#34d399', dot: 'bg-emerald-400' },
};

const SCAN_MS = 3200;
const HOLD_MS = 2600;

/* Same cut-corner frame as the feature strip */
const BEVEL =
  'polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0 calc(100% - 14px), 0 14px)';

export default function HeroScanConsole() {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(100);
      return;
    }
    let raf = 0;
    let hold = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const r = Math.min((now - start) / SCAN_MS, 1);
      setProgress(Math.round(r * 100));
      if (r < 1) raf = requestAnimationFrame(tick);
      else
        hold = window.setTimeout(() => {
          setProgress(0);
          setIndex((i) => (i + 1) % SAMPLES.length);
        }, HOLD_MS);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hold);
    };
  }, [index]);

  const s = SAMPLES[index];
  const tone = TONES[s.tone];
  const done = progress >= 100;
  const stage = STAGES[Math.min(Math.floor((progress / 100) * STAGES.length), STAGES.length - 1)];
  const score = Math.round((progress / 100) * s.score);
  const findingIdx = Math.min(Math.floor((progress / 100) * s.findings.length), s.findings.length - 1);
  const C = 2 * Math.PI * 22;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.7 }}
      className="mt-8 max-w-xl"
    >
      {/* Gradient crimson border via 1px padded wrapper */}
      <div
        className="bg-gradient-to-r from-red-500/80 via-red-900/50 to-red-500/30 p-px shadow-[0_0_40px_rgba(220,38,38,0.25)]"
        style={{ clipPath: BEVEL }}
      >
        <div
          role="status"
          aria-label="Example APK scan"
          className="relative flex items-center gap-4 overflow-hidden bg-[#0a0305]/90 px-5 py-3.5 backdrop-blur-md"
          style={{ clipPath: BEVEL }}
        >
          {/* Trinetra sweep */}
          {!done && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-red-500/20 to-transparent"
              animate={{ left: ['-20%', '110%'] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            />
          )}

          {/* Risk ring */}
          <div className="relative h-14 w-14 shrink-0">
            <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="28" cy="28" r="22" fill="none" stroke="#2a1215" strokeWidth="4" />
              <circle
                cx="28"
                cy="28"
                r="22"
                fill="none"
                stroke={tone.stroke}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress / 100)}
                style={{ filter: `drop-shadow(0 0 5px ${tone.stroke})` }}
              />
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center text-base font-bold tabular-nums ${done ? tone.text : 'text-white'}`}>
              {score}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={s.file}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="min-w-0 flex-1"
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] tracking-[0.12em] text-red-400" style={{ fontFamily: CINZEL }}>
                  Trinetra scan
                </span>
                <span className="h-px flex-1 bg-gradient-to-r from-red-500/50 to-transparent" />
                <span className="text-[10px] text-stone-500">Live demo</span>
              </div>

              <p className="mt-0.5 truncate text-sm font-semibold text-white">{s.file}</p>

              <div className="mt-0.5 flex items-center gap-2 text-xs">
                {done ? (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`font-semibold ${tone.text}`}>
                    {s.verdict} <span className="font-normal text-stone-400">— {s.family}</span>
                  </motion.span>
                ) : (
                  <>
                    <span className="text-stone-300">{stage}…</span>
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={findingIdx}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="hidden min-w-0 items-center gap-1.5 truncate text-stone-400 sm:flex"
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tone.dot}`} />
                        {s.findings[findingIdx]}
                      </motion.span>
                    </AnimatePresence>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
