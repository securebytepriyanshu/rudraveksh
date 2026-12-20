import { motion } from 'motion/react';
import { MOTION_EASE } from '../utils/motionPresets';

export const CINZEL = '"Cinzel", Georgia, serif';

interface RudravekshWordmarkProps {
  variant?: 'hero' | 'login';
}

export default function RudravekshWordmark({
  variant = 'hero',
}: RudravekshWordmarkProps) {
  const isHero = variant === 'hero';

  return (
    <div
      className={
        isHero
          ? 'relative inline-flex flex-col pt-2 sm:pt-3'
          : 'relative inline-flex flex-col items-center pt-2'
      }
    >
      {/* Subtle Radial Crimson Aura Behind Wordmark */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: [0.45, 0.8, 0.45],
          scale: [0.96, 1.05, 0.96],
        }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className={
          isHero
            ? 'pointer-events-none absolute left-1/2 top-1/2 h-24 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600/25 blur-2xl sm:h-28 sm:w-80'
            : 'pointer-events-none absolute left-1/2 top-1/2 h-16 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600/25 blur-2xl'
        }
      />

      {/* Clean Forged Silver & Molten Crimson Display Wordmark */}
      <div
        className={
          isHero
            ? 'relative z-10 inline-flex items-baseline font-display text-[2.35rem] font-extrabold leading-none tracking-[0.07em] sm:text-[3.75rem] lg:text-[4.65rem]'
            : 'relative z-10 inline-flex items-baseline font-display text-[2.1rem] font-extrabold leading-none tracking-[0.08em] sm:text-[3rem]'
        }
      >
        <motion.span
          initial={{ opacity: 0, x: -22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: MOTION_EASE }}
          className="rudra-silver-text select-none"
        >
          RUDRA
        </motion.span>
        <motion.span
          initial={{ opacity: 0, x: 22 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: MOTION_EASE }}
          className="rudra-crimson-text select-none"
        >
          VEKSH
        </motion.span>
      </div>

      {/* Forged Horizon Blade Divider */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.65, delay: 0.2, ease: MOTION_EASE }}
        className={
          isHero
            ? 'relative z-10 mt-3.5 flex origin-center items-center gap-4 sm:mt-4 sm:gap-5'
            : 'relative z-10 mt-3 flex w-full origin-center items-center gap-4 sm:mt-4'
        }
      >
        <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-red-500/80 to-red-500 shadow-[0_0_12px_rgba(239,68,68,0.75)]" />
        <span className="h-2 w-2 rotate-45 border border-red-300/85 bg-red-500/85 shadow-[0_0_14px_rgba(239,68,68,1)]" />
        <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent via-red-500/80 to-red-500 shadow-[0_0_12px_rgba(239,68,68,0.75)]" />
      </motion.div>
    </div>
  );
}
