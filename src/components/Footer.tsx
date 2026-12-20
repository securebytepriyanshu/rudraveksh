import { Mail, MapPin, Send, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { ARTWORK_ASSETS } from '../data/platformData';
import type { SectionId } from '../types/rudraveksh';
import {
  SECTION_HEADER_VARIANTS,
  VIEWPORT_ONCE,
} from '../utils/motionPresets';

interface FooterProps {
  onNavigateSection: (section: Exclude<SectionId, 'login'>) => void;
  onNavigateLogin: () => void;
}

export default function Footer({ onNavigateSection, onNavigateLogin }: FooterProps) {
  return (
    <footer className="relative border-t border-red-950/70 bg-[#050203] text-stone-300">
      <motion.div
        variants={SECTION_HEADER_VARIANTS}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="relative z-10 mx-auto max-w-[1380px] px-4 py-12 sm:px-8 lg:py-14"
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('home');
              }}
              className="group inline-flex items-center gap-3 leading-none"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/45 bg-gradient-to-b from-[#1d080d] to-[#090305] p-1 shadow-[0_0_20px_rgba(220,38,38,0.32)] transition-transform duration-150 group-hover:scale-105">
                <img
                  src={ARTWORK_ASSETS.trishulLogo}
                  alt="RUDRAVEKSH Crest"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain drop-shadow-[0_0_8px_rgba(239,68,68,0.85)]"
                />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display text-lg font-bold tracking-[0.16em] text-white">
                  RUDRA<span className="text-red-500">VEKSH</span>
                </span>
                <span className="mt-1 text-xs font-medium text-stone-400">
                  Android Malware Intelligence
                </span>
              </div>
            </a>

            <p className="mt-4 max-w-sm text-xs leading-relaxed text-stone-400 sm:text-sm">
              Next-generation Android APK malware analysis platform uniting deep static
              and dynamic inspection with divine cyber vigilance.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-medium text-red-400">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Detect · Analyze · Investigate</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-white">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('home')}
                  className="transition-colors hover:text-red-400"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('about')}
                  className="transition-colors hover:text-red-400"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('services')}
                  className="transition-colors hover:text-red-400"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('features')}
                  className="transition-colors hover:text-red-400"
                >
                  Features
                </button>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('how-it-works')}
                  className="transition-colors hover:text-red-400"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('contact')}
                  className="transition-colors hover:text-red-400"
                >
                  Contact Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="transition-colors hover:text-red-400"
                >
                  Analyst Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('how-it-works')}
                  className="transition-colors hover:text-red-400"
                >
                  APK Inspection Sandbox
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.16em] text-white">
              Command Desk
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-stone-400">
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 text-red-500 shrink-0" />
                <span>support@rudraveksh.in</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Send className="h-3.5 w-3.5 text-red-500 shrink-0" />
                <span>@RudraVeksh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-3.5 w-3.5 text-red-500 shrink-0" />
                <span>India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Developer Credit */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-red-950/60 pt-6 text-xs text-stone-400">
          <span>
            © {new Date().getFullYear()} RUDRAVEKSH. All rights reserved.
          </span>
          <span className="font-medium text-stone-300">
            Developed by{' '}
            <span className="font-semibold text-red-400">Priyanshu Ranjan</span>
          </span>
        </div>
      </motion.div>
    </footer>
  );
}
