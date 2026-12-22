import { useRef } from 'react';
import { BrainCircuit, FileText, Globe, SearchCode, ShieldCheck } from 'lucide-react';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ARTWORK_ASSETS, FEATURES_LIST } from '../data/platformData';

const FEATURE_ICONS = [SearchCode, BrainCircuit, FileText, Globe, ShieldCheck];
const TITLE = 'Powerful Features';

type Feature = (typeof FEATURES_LIST)[number];

// Heading letters appear one by one with scroll
function Letter({ char, index, progress }: { char: string; index: number; progress: MotionValue<number> }) {
  const start = 0.05 + index * 0.009;
  const opacity = useTransform(progress, [start, start + 0.06], [0, 1]);
  const y = useTransform(progress, [start, start + 0.06], [34, 0]);
  const rotateX = useTransform(progress, [start, start + 0.06], [-90, 0]);
  return (
    <motion.span style={{ opacity, y, rotateX }} className={`inline-block ${index > 8 ? 'text-red-500' : ''}`}>
      {char === ' ' ? '\u00A0' : char}
    </motion.span>
  );
}

function FeatureRow({ feature, index }: { feature: Feature; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const Icon = FEATURE_ICONS[index % FEATURE_ICONS.length];
  const side = index % 2 ? 1 : -1;

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'start 0.68'] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 22 });
  const x = useTransform(p, [0, 1], [reduce ? 0 : side * 180, 0]);
  const rotateY = useTransform(p, [0, 1], [reduce ? 0 : side * 45, 0]);
  const scale = useTransform(p, [0, 1], [reduce ? 1 : 0.82, 1]);
  const opacity = useTransform(p, [0, 0.8], [0, 1]);

  // The row near the middle of the screen lights up
  const active = useInView(ref, { margin: '-42% 0px -42% 0px' });

  return (
    <div ref={ref} className="relative pl-9">
      {/* Timeline node */}
      <motion.span
        aria-hidden="true"
        animate={{ scale: active ? 1.6 : 1, backgroundColor: active ? '#ef4444' : '#450a0a' }}
        className="absolute left-[5px] top-1/2 -mt-1.5 h-3 w-3 rounded-full border border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]"
      />
      <motion.div style={{ x, rotateY, scale, opacity, transformPerspective: 900 }}>
        <motion.div
          animate={{
            borderColor: active ? 'rgba(239,68,68,0.9)' : 'rgba(127,29,29,0.5)',
            boxShadow: active ? '0 0 30px rgba(220,38,38,0.45)' : '0 0 0px rgba(220,38,38,0)',
          }}
          whileHover={{ x: 10, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="relative flex items-center gap-4 overflow-hidden rounded-xl border bg-[#0b0607]/90 px-4 py-3.5"
        >
          {/* Light sweep on the active row */}
          {active && !reduce && (
            <motion.span
              aria-hidden="true"
              animate={{ x: ['-150%', '350%'] }}
              transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.8 }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-red-500/30 to-transparent"
            />
          )}
          <motion.div
            animate={{ rotate: active && !reduce ? 360 : 0, scale: active ? 1.12 : 1 }}
            transition={{ duration: 0.7 }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-500/50 bg-red-600/15 text-red-400 shadow-[0_0_18px_rgba(220,38,38,0.3)]"
          >
            <Icon className="h-5 w-5" />
          </motion.div>
          <div className="relative">
            <h3 className="font-display text-base font-bold text-white sm:text-lg">{feature.title}</h3>
            <p className="mt-0.5 text-xs text-stone-400 sm:text-sm">{feature.subtitle}</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const bgY = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['-8%', '8%']);
  const radarRotate = useTransform(p, [0, 1], reduce ? [0, 0] : [0, 540]);

  const { scrollYProgress: listProgress } = useScroll({
    target: listRef,
    offset: ['start 0.6', 'end 0.6'],
  });
  const beam = useSpring(listProgress, { stiffness: 100, damping: 24 });
  const dotTop = useTransform(beam, [0, 1], ['0%', '100%']);

  return (
    <section
      ref={sectionRef}
      id="features"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.mobileScanner}
          alt=""
          referrerPolicy="no-referrer"
          style={{ y: bgY, scale: 1.2 }}
          className="h-full w-full object-cover object-right opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/84 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/50" />
      </div>

      {/* Radar that spins with scroll */}
      <motion.div
        aria-hidden="true"
        style={{ rotate: radarRotate }}
        className="pointer-events-none absolute right-[8%] top-1/4 z-0 hidden h-96 w-96 rounded-full border border-red-500/30 bg-[conic-gradient(transparent_0deg,transparent_280deg,rgba(239,68,68,0.3)_360deg)] lg:block"
      >
        <div className="absolute inset-16 rounded-full border border-dashed border-red-500/40" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="max-w-xl">
          <span className="text-xs font-semibold tracking-[0.2em] text-red-400">INTELLIGENCE CORE</span>
          <h2 aria-label={TITLE} className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            {reduce
              ? TITLE
              : TITLE.split('').map((c, i) => <Letter key={i} char={c} index={i} progress={scrollYProgress} />)}
          </h2>
          <p className="mt-2 text-sm text-stone-300 sm:text-base">Built for Deep Security and Smart Analysis</p>

          <div ref={listRef} className="relative mt-10">
            {/* Timeline beam filled by scroll */}
            <div aria-hidden="true" className="absolute inset-y-0 left-[10px] w-0.5 bg-red-950/70">
              <motion.div
                style={{ scaleY: beam }}
                className="h-full w-full origin-top bg-gradient-to-b from-red-700 to-red-400 shadow-[0_0_12px_rgba(239,68,68,0.9)]"
              />
              <motion.span
                style={{ top: dotTop }}
                className="absolute -left-[5px] h-3 w-3 rounded-full bg-white shadow-[0_0_16px_6px_rgba(239,68,68,0.8)]"
              />
            </div>

            <div className="space-y-6">
              {FEATURES_LIST.map((feature, idx) => (
                <FeatureRow key={feature.id} feature={feature} index={idx} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}