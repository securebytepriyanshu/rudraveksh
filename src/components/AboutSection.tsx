import { ArrowRight, Compass, Eye, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { ABOUT_VALUES, ARTWORK_ASSETS } from '../data/platformData';
import {
  CARD_RISE_VARIANTS,
  MOTION_EASE,
  SECTION_HEADER_VARIANTS,
  STAGGER_CONTAINER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

const VALUE_ICONS = [Compass, Eye, ShieldCheck];

export default function AboutSection() {
  const scrollToServices = () => {
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="about"
      className="section-divider relative overflow-hidden bg-[#060405] py-20 lg:py-24"
    >
      {/* Background Shiva Sanctuary & Crimson Temple Artwork (Watermark-Cleaned) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.06, opacity: 0.7 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1.1, ease: MOTION_EASE }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        <img
          src={ARTWORK_ASSETS.heroShiva}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-right opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405] via-[#060405]/84 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/55" />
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
              DIVINE CYBER DEFENSE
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
            About <span className="text-red-500">RUDRAVEKSH</span>
          </h2>
          <p className="mt-2.5 text-base font-medium text-stone-200 sm:text-lg">
            More Than a Scanner — A Shield for Your Digital World
          </p>

          <p className="mt-5 text-sm leading-relaxed text-stone-300 sm:text-[15px]">
            RUDRAVEKSH is an advanced Android malware analysis platform inspired by the
            divine wisdom of Lord Shiva, built to detect, analyze and investigate
            malicious applications with unmatched precision.
          </p>

          <p className="mt-4 text-sm leading-relaxed text-stone-300 sm:text-[15px]">
            Our mission is to provide a powerful, intelligent and user-friendly security
            solution for individuals, developers and organizations.
          </p>

          <div className="mt-7">
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={scrollToServices}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full bg-gradient-to-r from-red-700 to-red-500 px-6 py-3 text-xs font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)]"
            >
              <span>Know More</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </motion.div>

        {/* Bottom 3-Column Strip: Our Mission / Our Vision / Our Values */}
        <motion.div
          variants={STAGGER_CONTAINER_VARIANTS}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="rudra-card mt-14 grid grid-cols-1 divide-y divide-red-950/60 rounded-2xl md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {ABOUT_VALUES.map((item, idx) => {
            const Icon = VALUE_ICONS[idx];
            return (
              <motion.div
                key={item.id}
                variants={CARD_RISE_VARIANTS}
                whileHover={{ y: -3 }}
                className="flex flex-col items-center px-6 py-7 text-center transition-colors hover:bg-red-950/20"
              >
                <motion.div
                  whileHover={{ rotate: 8, scale: 1.08 }}
                  className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-red-500/45 bg-red-600/15 text-red-400 shadow-[0_0_20px_rgba(220,38,38,0.22)]"
                >
                  <Icon className="h-5 w-5" />
                </motion.div>
                <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
                <p className="mt-1 text-xs text-stone-400">{item.subtitle}</p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
