import {
  BrainCircuit,
  FileText,
  Globe,
  SearchCode,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ARTWORK_ASSETS, FEATURES_LIST } from '../data/platformData';
import {
  MOTION_EASE,
  ROW_SLIDE_VARIANTS,
  SECTION_HEADER_VARIANTS,
  STAGGER_CONTAINER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

const FEATURE_ICONS = [
  SearchCode,
  BrainCircuit,
  FileText,
  Globe,
  ShieldCheck,
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      {/* Background Holographic Phone Trishul Artwork (Watermark-Cleaned) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.06, opacity: 0.7 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1.1, ease: MOTION_EASE }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <img
          src={ARTWORK_ASSETS.mobileScanner}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/84 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/50" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8">
        <div className="max-w-xl">
          <motion.div
            variants={SECTION_HEADER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
          >
            <div className="mb-3 flex items-center gap-3">
              <span className="text-xs font-semibold tracking-[0.2em] text-red-400">
                INTELLIGENCE CORE
              </span>
              <motion.span
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.7, delay: 0.15, ease: MOTION_EASE }}
                className="h-px w-20 origin-left bg-gradient-to-r from-red-500/75 to-transparent"
              />
            </div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Powerful <span className="text-red-500">Features</span>
            </h2>
            <p className="mt-2 text-sm text-stone-300 sm:text-base">
              Built for Deep Security and Smart Analysis
            </p>
          </motion.div>

          {/* 5 Vertical Feature Rows */}
          <motion.div
            variants={STAGGER_CONTAINER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="mt-8 space-y-3.5"
          >
            {FEATURES_LIST.map((feature, idx) => {
              const Icon = FEATURE_ICONS[idx];
              return (
                <motion.div
                  key={feature.id}
                  variants={ROW_SLIDE_VARIANTS}
                  whileHover={{ x: 6 }}
                  className="rudra-card flex items-center gap-4 rounded-xl px-4 py-3.5"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-red-500/50 bg-red-600/15 text-red-400 shadow-[0_0_18px_rgba(220,38,38,0.22)] shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white sm:text-lg">
                      {feature.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-400 sm:text-sm">
                      {feature.subtitle}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
