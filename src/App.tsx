import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { clearSession, getToken } from './auth/authApi';
import AboutSection from './components/AboutSection';
import ChatbotWidget from './components/ChatbotWidget';
import ContactSection from './components/ContactSection';
import Dashboard from './components/Dashboard';
import FeaturesSection from './components/FeaturesSection';
import Footer from './components/Footer';
import HeroSection from './components/HeroSection';
import HowItWorksSection from './components/HowItWorksSection';
import LoginSection from './auth/LoginSection';
import Navbar from './components/Navbar';
import ParticleBackdrop from './components/ParticleBackdrop';
import Preloader from './components/Preloader';
import QrScanPage from './components/QrScanPage';
import ServicesSection from './components/ServicesSection';
import type { SectionId } from './types/rudraveksh';

type PageName = 'home' | 'login' | 'dashboard' | 'qr-verify';
type HomeSection = Exclude<SectionId, 'login'>;

const ALL_HOME_SECTIONS: HomeSection[] = [
  'home',
  'about',
  'services',
  'features',
  'how-it-works',
  'contact',
];

const TAB_TITLES: Record<PageName, string> = {
  home: 'RUDRAVEKSH — Android Malware Intelligence',
  login: 'Login — RUDRAVEKSH',
  dashboard: 'Dashboard — RUDRAVEKSH',
  'qr-verify': 'QR Verify — RUDRAVEKSH',
};

function checkCurrentPage(): PageName {
  const path = window.location.pathname;
  const hash = window.location.hash;

  if (path === '/qr-verify' || hash === '#qr-verify') return 'qr-verify';
  if (path === '/login' || hash === '#login') return 'login';
  if (path === '/dashboard' || hash === '#dashboard') return 'dashboard';
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageName>(checkCurrentPage);
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [showPreloader, setShowPreloader] = useState(true);

  useEffect(() => {
    const handleBrowserBack = () => setCurrentPage(checkCurrentPage());

    window.addEventListener('popstate', handleBrowserBack);
    window.addEventListener('hashchange', handleBrowserBack);

    return () => {
      window.removeEventListener('popstate', handleBrowserBack);
      window.removeEventListener('hashchange', handleBrowserBack);
    };
  }, []);

  useEffect(() => {
    document.title = TAB_TITLES[currentPage];
  }, [currentPage]);

  // Dashboard khulne par agar token na ho to login par bhej dein
  useEffect(() => {
    if (currentPage === 'dashboard' && !getToken()) {
      openPage('login');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  useEffect(() => {
    if (currentPage !== 'home') return;

    const handleScroll = () => {
      const triggerPoint = window.innerHeight * 0.4;

      for (let i = ALL_HOME_SECTIONS.length - 1; i >= 0; i--) {
        const sectionId = ALL_HOME_SECTIONS[i];
        const element = document.getElementById(sectionId);

        if (element && element.getBoundingClientRect().top <= triggerPoint) {
          setActiveSection(sectionId);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentPage]);

  const openPage = (page: PageName) => {
    const newUrl = page === 'home' ? '/' : `/${page}`;
    window.history.pushState({}, '', newUrl);
    setCurrentPage(page);

    if (page === 'login') {
      setActiveSection('login');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = () => {
    clearSession();
    openPage('login');
  };

  const scrollToSection = (section: HomeSection) => {
    if (currentPage === 'home') {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    openPage('home');
    setActiveSection(section);

    setTimeout(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  if (currentPage === 'qr-verify') {
    return (
      <MotionConfig reducedMotion="user">
        <QrScanPage />
      </MotionConfig>
    );
  }

  if (currentPage === 'dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        {showPreloader && <Preloader onComplete={() => setShowPreloader(false)} />}
        <Dashboard onSignOut={handleSignOut} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#060405] text-stone-100">
        <ParticleBackdrop />

        {showPreloader && <Preloader onComplete={() => setShowPreloader(false)} />}

        <Navbar
          activeSection={activeSection}
          isLoginPage={currentPage === 'login'}
          onNavigateSection={scrollToSection}
          onNavigateLogin={() => openPage('login')}
        />

        <main className="flex-1">
          {currentPage === 'login' ? (
            <LoginSection onLoginSuccess={() => openPage('dashboard')} />
          ) : (
            <>
              <HeroSection />
              <AboutSection />
              <ServicesSection />
              <FeaturesSection />
              <HowItWorksSection />
              <ContactSection />
            </>
          )}
        </main>

        <Footer
          onNavigateSection={scrollToSection}
          onNavigateLogin={() => openPage('login')}
        />

        <ChatbotWidget />
      </div>
    </MotionConfig>
  );
}
