import { ArrowRight, Menu, User, X } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useState } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';
import type { SectionId } from '../types/rudraveksh';

interface NavbarProps {
  activeSection: SectionId;
  isLoginPage: boolean;
  onNavigateSection: (section: Exclude<SectionId, 'login'>) => void;
  onNavigateLogin: () => void;
}

const NAV_LINKS: { id: Exclude<SectionId, 'login'>; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar({
  activeSection,
  isLoginPage,
  onNavigateSection,
  onNavigateLogin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progressScaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const handleSection = (id: Exclude<SectionId, 'login'>) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  const handleLogin = () => {
    setMobileOpen(false);
    onNavigateLogin();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-red-950/60 bg-[#070405]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-8">
        {/* Brand Logo Lockup */}
        <motion.a
          href="#home"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={(e) => {
            e.preventDefault();
            handleSection('home');
          }}
          className="group flex items-center gap-3 whitespace-nowrap shrink-0"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/45 bg-gradient-to-b from-[#1d080d] to-[#090305] p-1 shadow-[0_0_18px_rgba(220,38,38,0.35)] transition-transform duration-150 group-hover:scale-105">
            <img
              src={ARTWORK_ASSETS.trishulLogo}
              alt="RUDRAVEKSH Crest"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain drop-shadow-[0_0_8px_rgba(239,68,68,0.85)]"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-[0.14em] text-stone-100">
              RUDRA<span className="text-red-500">VEKSH</span>
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-stone-400">
              Android Malware Intelligence
            </span>
          </div>
        </motion.a>

        {/* Single-Line Navigation with Animated Active Pill & Bottom Line */}
        <nav className="hidden items-center gap-3 text-sm font-medium lg:flex">
          {NAV_LINKS.map((item) => {
            const isActive = !isLoginPage && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSection(item.id)}
                className={`relative whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 transition-colors ${
                  isActive ? 'text-white' : 'text-stone-300 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-md border border-red-500/45 bg-red-600/15 shadow-[0_0_16px_rgba(220,38,38,0.22)]"
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleLogin}
            className={`hidden items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:inline-flex ${
              isLoginPage
                ? 'border-red-500/60 bg-red-600/20 text-white'
                : 'border-stone-700/80 text-stone-200 hover:border-red-500/50 hover:bg-white/5'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Login</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handleSection('how-it-works')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-red-700 to-red-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(220,38,38,0.45)] transition-colors hover:from-red-600 hover:to-red-500"
          >
            <span>Get Started</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-800 text-stone-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Live Scroll Progress Line along the Bottom Edge of the Navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2.5px] bg-red-950/35"
      >
        <motion.div
          style={{ scaleX: progressScaleX }}
          className="h-full w-full origin-left bg-gradient-to-r from-red-800 via-red-500 to-rose-300 shadow-[0_0_12px_rgba(239,68,68,0.95)]"
        />
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="border-t border-red-950/60 bg-[#090507] px-4 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSection(item.id)}
                className="rounded-lg px-3 py-2 text-left text-stone-100 hover:bg-red-950/30"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleLogin}
              className="mt-2 rounded-lg border border-stone-800 px-3 py-2 text-left text-stone-200"
            >
              Login
            </button>
          </div>
        </motion.div>
      )}
    </header>
  );
}
