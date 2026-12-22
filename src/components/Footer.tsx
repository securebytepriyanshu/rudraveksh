import { useRef } from 'react';
import { ArrowUp, Mail, MapPin, Send, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ARTWORK_ASSETS } from '../data/platformData';
import type { SectionId } from '../types/rudraveksh';

interface FooterProps {
  onNavigateSection: (section: Exclude<SectionId, 'login'>) => void;
  onNavigateLogin: () => void;
}

type Section = Exclude<SectionId, 'login'>;

const NAV: [string, Section][] = [
  ['Home', 'home'],
  ['About', 'about'],
  ['Services', 'services'],
  ['Features', 'features'],
];

const CONTACTS = [
  { Icon: Mail, text: 'support@rudraveksh.in' },
  { Icon: Send, text: '@RudraVeksh' },
  { Icon: MapPin, text: 'India' },
];

const COLUMN = {
  hidden: { opacity: 0, y: 60, rotateX: -50 },
  visible: { opacity: 1, y: 0, rotateX: 0, transition: { type: 'spring' as const, stiffness: 90, damping: 14 } },
};

function FooterLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <li>
      <motion.button
        type="button"
        onClick={onClick}
        initial="rest"
        whileHover="hover"
        whileFocus="hover"
        variants={{ rest: { x: 0 }, hover: { x: 8 } }}
        className="relative transition-colors hover:text-red-400"
      >
        {label}
        <motion.span
          aria-hidden="true"
          variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
          className="absolute -bottom-1 left-0 h-px w-full origin-left bg-red-500"
        />
      </motion.button>
    </li>
  );
}

const HEADING = 'font-display text-xs font-bold uppercase tracking-[0.16em] text-white';

export default function Footer({ onNavigateSection, onNavigateLogin }: FooterProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 100, damping: 24 });
  const wordX = useTransform(p, [0, 1], reduce ? ['0%', '0%'] : ['-30%', '0%']);
  const lineScale = useTransform(p, [0, 0.9], [0, 1]);

  return (
    <footer ref={ref} className="relative overflow-hidden border-t border-red-950/70 bg-[#050203] text-stone-300">
      {/* Top line drawn by scroll */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: lineScale }}
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_14px_rgba(239,68,68,0.9)]"
      />
      {/* Giant brand name sliding with scroll */}
      <motion.div
        aria-hidden="true"
        style={{ x: wordX }}
        className="pointer-events-none absolute bottom-6 left-0 whitespace-nowrap font-display text-[16vw] font-bold leading-none text-red-500/[0.07]"
      >
        RUDRAVEKSH
      </motion.div>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        transition={{ staggerChildren: 0.15 }}
        variants={{ hidden: {}, visible: {} }}
        className="relative z-10 mx-auto max-w-[1380px] px-4 py-12 sm:px-8 lg:py-14"
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <motion.div variants={COLUMN} className="md:col-span-4">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('home');
              }}
              className="group inline-flex items-center gap-3 leading-none"
            >
              <motion.div
                animate={
                  reduce
                    ? undefined
                    : { boxShadow: ['0 0 8px rgba(220,38,38,0.2)', '0 0 28px rgba(220,38,38,0.8)', '0 0 8px rgba(220,38,38,0.2)'] }
                }
                transition={{ duration: 2.6, repeat: Infinity }}
                whileHover={{ rotateY: 360 }}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/45 bg-gradient-to-b from-[#1d080d] to-[#090305] p-1"
              >
                <img
                  src={ARTWORK_ASSETS.trishulLogo}
                  alt="RUDRAVEKSH Crest"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain drop-shadow-[0_0_8px_rgba(239,68,68,0.85)]"
                />
              </motion.div>
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-bold tracking-[0.16em] text-white">
                  RUDRA<span className="text-red-500">VEKSH</span>
                </span>
                <span className="mt-1 text-xs font-medium text-stone-400">Android Malware Intelligence</span>
              </div>
            </a>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-stone-400 sm:text-sm">
              Next-generation Android APK malware analysis platform uniting deep static and dynamic inspection with
              divine cyber vigilance.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-medium text-red-400">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Detect · Analyze · Investigate</span>
            </div>
          </motion.div>

          <motion.div variants={COLUMN} className="md:col-span-2">
            <h3 className={HEADING}>Navigation</h3>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              {NAV.map(([label, id]) => (
                <FooterLink key={id} label={label} onClick={() => onNavigateSection(id)} />
              ))}
            </ul>
          </motion.div>

          <motion.div variants={COLUMN} className="md:col-span-3">
            <h3 className={HEADING}>Platform</h3>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              <FooterLink label="How It Works" onClick={() => onNavigateSection('how-it-works')} />
              <FooterLink label="Contact Support" onClick={() => onNavigateSection('contact')} />
              <FooterLink label="Analyst Login" onClick={onNavigateLogin} />
              <FooterLink label="APK Inspection Sandbox" onClick={() => onNavigateSection('how-it-works')} />
            </ul>
          </motion.div>

          <motion.div variants={COLUMN} className="md:col-span-3">
            <h3 className={HEADING}>Command Desk</h3>
            <ul className="mt-4 space-y-3 text-xs text-stone-400">
              {CONTACTS.map(({ Icon, text }) => (
                <motion.li key={text} whileHover={{ x: 8, color: '#fca5a5' }} className="flex items-center gap-2.5">
                  <motion.span whileHover={{ rotate: 360, scale: 1.4 }}>
                    <Icon className="h-3.5 w-3.5 shrink-0 text-red-500" />
                  </motion.span>
                  <span>{text}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        <motion.div
          variants={COLUMN}
          className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-red-950/60 pt-6 text-xs text-stone-400"
        >
          <span>© {new Date().getFullYear()} RUDRAVEKSH. All rights reserved.</span>
          <span className="font-medium text-stone-300">
            Developed by <span className="font-semibold text-red-400">Priyanshu Ranjan</span>
          </span>
          <motion.button
            type="button"
            aria-label="Back to top"
            onClick={() => onNavigateSection('home')}
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            whileHover={{ scale: 1.2 }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-red-500/50 bg-red-600/15 text-red-400"
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        </motion.div>
      </motion.div>
    </footer>
  );
}