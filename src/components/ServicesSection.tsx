import {
  BrainCircuit,
  Bug,
  FileCode2,
  Globe,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ARTWORK_ASSETS, SERVICES_LIST } from '../data/platformData';
import {
  CARD_RISE_VARIANTS,
  MOTION_EASE,
  SECTION_HEADER_VARIANTS,
  STAGGER_CONTAINER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

const SERVICE_ICONS = [
  Bug,
  BrainCircuit,
  KeyRound,
  FileCode2,
  ShieldAlert,
  Globe,
];

export default function ServicesSection() {
  return (
    <section
      id="services"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      {/* Background Cyber Warrior on Cliff Artwork (Watermark-Cleaned) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.05, opacity: 0.7 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1.1, ease: MOTION_EASE }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <img
          src={ARTWORK_ASSETS.cyberWarrior}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-top opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#060405] via-[#060405]/78 to-[#060405]" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8">
        <motion.div
          variants={SECTION_HEADER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="max-w-xl"
        >
          <div className="mb-3 flex items-center gap-3">
            <span className="text-xs font-semibold tracking-[0.2em] text-red-400">
              CAPABILITY SUITE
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
            Our <span className="text-red-500">Services</span>
          </h2>
          <p className="mt-2 text-sm text-stone-300 sm:text-base">
            Comprehensive Android Security Solutions
          </p>
        </motion.div>

        {/* 6 Clean Cards in 3x2 Grid — No Buttons Inside Cards */}
        <motion.div
          variants={STAGGER_CONTAINER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {SERVICES_LIST.map((service, idx) => {
            const Icon = SERVICE_ICONS[idx];
            return (
              <motion.div
                key={service.id}
                variants={CARD_RISE_VARIANTS}
                whileHover={{ y: -5, scale: 1.015 }}
                className="rudra-card group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl px-6 py-8 text-center"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-red-500/65 to-transparent opacity-60 transition-opacity group-hover:opacity-100"
                />
                <motion.div
                  whileHover={{ rotate: 10, scale: 1.12 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="mb-4 flex h-13 w-13 items-center justify-center rounded-full border border-red-500/45 bg-red-600/15 text-red-400 shadow-[0_0_24px_rgba(220,38,38,0.22)]"
                >
                  <Icon className="h-5 w-5" />
                </motion.div>
                <h3 className="font-display text-lg font-bold text-white">
                  {service.title}
                </h3>
                <p className="mt-1.5 text-sm text-stone-400">{service.description}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
