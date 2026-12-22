import { useRef } from 'react';
import { ArrowRight, Cpu, FileCheck2, Radar, Upload } from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ARTWORK_ASSETS, HOW_IT_WORKS_STEPS } from '../data/platformData';

const STEP_ICONS = [Upload, Cpu, Radar, FileCheck2];

const STEP_DETAILS: Record<string, string[]> = {
  '1': ['APK / AAB intake', 'SHA-256 & cert check'],
  '2': ['DEX & Smali parsing', 'Manifest & JNI audit'],
  '3': ['AI heuristic scoring', 'C2 & overlay signatures'],
  '4': ['Risk score & verdict', 'Evidence-based IOCs'],
};

const PIPELINE_SPECS = [
  { label: 'Turnaround', value: '< 30 Seconds' },
  { label: 'Inspection Depth', value: 'Static + Dynamic + AI' },
  { label: 'Execution Environment', value: 'Isolated Micro-VM' },
  { label: 'Forensic Output', value: 'IOCs & Threat Dossier' },
];

// Entry direction: left, bottom, top, right
const FROM = [
  { x: -160, y: 0 },
  { x: 0, y: 130 },
  { x: 0, y: -100 },
  { x: 160, y: 0 },
];

type Step = (typeof HOW_IT_WORKS_STEPS)[number];

function StepCard({ step, index, flow }: { step: Step; index: number; flow: MotionValue<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const Icon = STEP_ICONS[index];
  const from = reduce ? { x: 0, y: 0 } : FROM[index % FROM.length];

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'start 0.7'] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 22 });
  const x = useTransform(p, [0, 1], [from.x, 0]);
  const y = useTransform(p, [0, 1], [from.y, 0]);
  const rotateY = useTransform(p, [0, 1], [reduce ? 0 : 60, 0]);
  const opacity = useTransform(p, [0, 0.8], [0, 1]);

  // Card lights up when the pipeline beam reaches it
  const lit = useTransform(flow, [index * 0.25, index * 0.25 + 0.15], [0, 1]);

  return (
    <div ref={ref}>
      <motion.div style={{ x, y, rotateY, opacity, transformPerspective: 1000 }} className="h-full">
        <motion.div
          whileHover="hover"
          whileTap="hover"
          variants={{ hover: { y: -10, scale: 1.03 } }}
          className="rudra-card relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6"
        >
          <motion.div
            aria-hidden="true"
            style={{ opacity: lit }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-red-500 shadow-[inset_0_0_40px_rgba(220,38,38,0.35)]"
          />
          {/* Scan line on hover */}
          <motion.div
            aria-hidden="true"
            variants={{
              hover: {
                top: ['0%', '100%'],
                opacity: [0, 1, 0],
                transition: { duration: 1.4, repeat: Infinity, ease: 'linear' },
              },
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-red-400 opacity-0 shadow-[0_0_14px_3px_rgba(239,68,68,0.7)]"
          />
          <div className="relative">
            <div className="flex items-center justify-between">
              <motion.div
                variants={{ hover: { rotate: 360, scale: 1.15 } }}
                transition={{ duration: 0.6 }}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/55 bg-red-600/20 text-red-400 shadow-[0_0_24px_rgba(220,38,38,0.28)]"
              >
                <Icon className="h-5 w-5" />
              </motion.div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold tabular-nums text-red-400">0{step.number}</span>
                {index < HOW_IT_WORKS_STEPS.length - 1 && (
                  <motion.span
                    animate={reduce ? undefined : { x: [0, 6, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, delay: index * 0.25 }}
                    className="hidden lg:inline-flex"
                  >
                    <ArrowRight aria-hidden="true" className="h-4 w-4 text-red-500/70" />
                  </motion.span>
                )}
              </div>
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-white">{step.title}</h3>
            <p className="mt-1.5 text-sm text-stone-300">{step.description}</p>
          </div>
          <div className="relative mt-5 space-y-1.5 border-t border-red-950/60 pt-4 text-xs text-stone-400">
            {(STEP_DETAILS[step.number] ?? []).map((line, i) => (
              <motion.p
                key={line}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.2 }}
              >
                {line}
              </motion.p>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const bgY = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['-8%', '8%']);
  const headScale = useTransform(p, [0, 0.28], [reduce ? 1 : 1.6, 1]);
  const headOpacity = useTransform(p, [0, 0.22], [0, 1]);

  const { scrollYProgress: gridProgress } = useScroll({
    target: gridRef,
    offset: ['start 0.8', 'end 0.6'],
  });
  const flow = useSpring(gridProgress, { stiffness: 100, damping: 24 });
  const packet = useTransform(flow, [0, 1], ['0%', '100%']);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="section-divider relative overflow-hidden bg-[#080305] py-20 lg:py-24"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <motion.img
          src={ARTWORK_ASSETS.crimsonTemple}
          alt=""
          referrerPolicy="no-referrer"
          style={{ y: bgY, scale: 1.2 }}
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(127, 29, 29, 0.28) 0%, rgba(6, 3, 4, 0.82) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060405] via-[#060405]/55 to-[#060405]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <motion.div style={{ scale: headScale, opacity: headOpacity }} className="text-center">
          <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-red-400">ANALYSIS WORKFLOW</p>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            How It <span className="text-red-500">Works</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-stone-300 sm:text-base">
            From binary intake to actionable threat intelligence in four structured inspection stages.
          </p>
        </motion.div>

        {/* Pipeline beam with a moving data packet */}
        <div aria-hidden="true" className="relative mt-10 h-0.5 bg-red-950/70">
          <motion.div
            style={{ scaleX: flow }}
            className="h-full origin-left bg-gradient-to-r from-red-700 to-red-400 shadow-[0_0_12px_rgba(239,68,68,0.9)]"
          />
          <motion.span
            style={{ left: packet }}
            className="absolute -top-[5px] -ml-1.5 h-3 w-3 rounded-full bg-white shadow-[0_0_16px_6px_rgba(239,68,68,0.8)]"
          />
        </div>

        <div ref={gridRef} className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((step, idx) => (
            <StepCard key={step.number} step={step} index={idx} flow={flow} />
          ))}
        </div>

        {/* Specs bar */}
        <div className="rudra-card mt-8 grid grid-cols-2 divide-y divide-red-950/60 overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {PIPELINE_SPECS.map((spec, i) => (
            <motion.div
              key={spec.label}
              initial={{ opacity: 0, y: 30, rotateX: -90 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              whileHover={{ backgroundColor: 'rgba(127,29,29,0.3)' }}
              className="px-5 py-4 text-center"
            >
              <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">{spec.label}</p>
              <p className="mt-1 font-display text-sm font-bold text-white sm:text-base">{spec.value}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}