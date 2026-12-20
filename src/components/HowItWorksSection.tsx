import { ArrowRight, Cpu, FileCheck2, Radar, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { ARTWORK_ASSETS, HOW_IT_WORKS_STEPS } from '../data/platformData';
import {
  CARD_RISE_VARIANTS,
  MOTION_EASE,
  SECTION_HEADER_VARIANTS,
  STAGGER_CONTAINER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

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

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="section-divider relative overflow-hidden bg-[#080305] py-20 lg:py-24"
    >
      {/* Rich Crimson Temple & Blood Moon Artwork (Watermark-Cleaned) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.05, opacity: 0.7 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1.1, ease: MOTION_EASE }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <img
          src={ARTWORK_ASSETS.crimsonTemple}
          alt=""
          referrerPolicy="no-referrer"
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
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-8">
        <motion.div
          variants={SECTION_HEADER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="text-center"
        >
          <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-red-400">
            ANALYSIS WORKFLOW
          </p>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            How It <span className="text-red-500">Works</span>
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-stone-300 sm:text-base">
            From binary intake to actionable threat intelligence in four structured
            inspection stages.
          </p>
        </motion.div>

        {/* Richly Filled 4-Step Pipeline */}
        <motion.div
          variants={STAGGER_CONTAINER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HOW_IT_WORKS_STEPS.map((step, idx) => {
            const Icon = STEP_ICONS[idx];
            const details = STEP_DETAILS[step.number] ?? [];
            return (
              <motion.div
                key={step.number}
                variants={CARD_RISE_VARIANTS}
                whileHover={{ y: -5, scale: 1.015 }}
                className="rudra-card group relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
              >
                {/* Top Crimson Accent Line */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-red-500/75 to-transparent"
                />

                <div>
                  <div className="flex items-center justify-between">
                    <motion.div
                      whileHover={{ rotate: 8, scale: 1.1 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/55 bg-red-600/20 text-red-400 shadow-[0_0_24px_rgba(220,38,38,0.28)]"
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold tabular-nums text-red-400">
                        0{step.number}
                      </span>
                      {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                        <motion.span
                          animate={{ x: [0, 4, 0] }}
                          transition={{
                            duration: 1.8,
                            repeat: Infinity,
                            delay: idx * 0.25,
                            ease: 'easeInOut',
                          }}
                          className="hidden lg:inline-flex"
                        >
                          <ArrowRight
                            aria-hidden="true"
                            className="h-4 w-4 text-red-500/70"
                          />
                        </motion.span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-stone-300">{step.description}</p>
                </div>

                <div className="mt-5 space-y-1.5 border-t border-red-950/60 pt-4 text-xs text-stone-400">
                  {details.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Filled Pipeline Telemetry Bar (Zero Buttons) */}
        <motion.div
          variants={CARD_RISE_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="rudra-card mt-8 grid grid-cols-2 divide-y divide-red-950/60 rounded-2xl sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {PIPELINE_SPECS.map((spec) => (
            <div key={spec.label} className="px-5 py-4 text-center">
              <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                {spec.label}
              </p>
              <p className="mt-1 font-display text-sm font-bold text-white sm:text-base">
                {spec.value}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
