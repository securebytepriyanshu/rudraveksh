import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  Biohazard,
  Check,
  ChevronDown,
  Clock,
  FileText,
  FolderOpen,
  History,
  Home,
  Info,
  Loader2,
  LogOut,
  Radar,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { scansApi } from '../api/scansApi';
import type { Scan, Summary } from '../api/scansApi';
import { ApiError, authApi, clearSession, getToken } from '../auth/authApi';
import type { AuthUser } from '../auth/authApi';
import ScanDetails from './ScanDetails';
import DynamicPanel from './DynamicPanel';
import ReportButton from './ReportButton';

interface DashboardProps {
  onSignOut?: () => void;
}

/* Assets in /public/assets */
const ASSETS = {
  bg: '/assets/backgrounddashboard.png',
  trisul: '/assets/trisul.png',
  mahakal: '/assets/mahakal.png',
  hacker: '/assets/hacker.png',
  android: '/assets/android.png',
};

const NAV_ITEMS = [
  { label: 'Dashboard', icon: Home },
  { label: 'Scan APK', icon: ScanLine },
  { label: 'Scan History', icon: History },
  { label: 'Threat Intel', icon: Radar },
  { label: 'Reports', icon: FileText },
  { label: 'Settings', icon: Settings },
  { label: 'About', icon: Info },
];

const STAT_CARDS = [
  { key: 'total_scans', label: 'Total Scans', icon: ShieldCheck, color: '#3b82f6' },
  { key: 'threats_detected', label: 'Threats Detected', icon: Biohazard, color: '#ef4444' },
  { key: 'safe_apps', label: 'Safe Apps', icon: Check, color: '#22c55e' },
  { key: 'avg_scan_seconds', label: 'Avg Scan Time', icon: Clock, color: '#60a5fa', suffix: 's', decimals: 1 },
] as const;

const SCAN_STEPS = [
  'Extracting APK',
  'Analyzing manifest & permissions',
  'Scanning DEX files',
  'Checking suspicious APIs',
  'Calculating risk score',
];

const DETAIL_TABS = ['Overview', 'Permissions', 'Manifest', 'DEX Analysis', 'Network', 'Certificate', 'Behavior', 'Dynamic', 'Report'];
const MIN_SCAN_ANIMATION_MS = 1800;
const MAX_APK_BYTES = 100 * 1024 * 1024;

const VERDICT_COLORS: Record<string, string> = {
  MALICIOUS: '#ef4444',
  SUSPICIOUS: '#f59e0b',
  SAFE: '#22c55e',
};

const cardStyle =
  'rounded-2xl border border-red-900/40 bg-[#0c0608]/75 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.04)]';

/* ───────── Small helpers ───────── */

function useCountUp(target: number, durationMs = 1000) {
  const [value, setValue] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const begin = from.current;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const next = begin + (target - begin) * (1 - Math.pow(1 - progress, 3));
      from.current = next;
      setValue(next);
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, durationMs]);

  return value;
}

function CountUpNumber({ target, suffix = '', decimals = 0 }: { target: number; suffix?: string; decimals?: number }) {
  const value = useCountUp(target);
  return (
    <>
      {value.toFixed(decimals)}
      {suffix}
    </>
  );
}

function timeAgo(isoDate: string): string {
  const parsed = new Date(isoDate).getTime();
  if (Number.isNaN(parsed)) return 'recently';
  const minutes = Math.max(0, Math.round((Date.now() - parsed) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ───────── Dashboard ───────── */

export default function Dashboard({ onSignOut }: DashboardProps) {
  const prefersReducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const fetchingDetailRef = useRef<string | null>(null);

  // Backend data state
  const [user, setUser] = useState<AuthUser | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, Scan>>({});
  const [loadError, setLoadError] = useState('');
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // UI state
  const [activeNav, setActiveNav] = useState('Dashboard');
  const [activeTab, setActiveTab] = useState('Overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanningName, setScanningName] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const userName = user?.username ?? '';
  const scan = scans.find((item) => item.id === selectedScanId) ?? scans[0] ?? null;
  const detail = scan ? details[scan.id] : undefined;
  const verdictColor = scan ? (VERDICT_COLORS[scan.verdict] ?? '#ef4444') : '#57534e';
  const displayedRisk = useCountUp(isScanning || !scan ? 0 : scan.risk_score);

  const progressShown = isScanning ? scanProgress : scan ? 100 : 0;
  const completedSteps = Math.min(Math.floor((progressShown / 100) * SCAN_STEPS.length), SCAN_STEPS.length);

  const signOut = () => {
    clearSession();
    setProfileMenuOpen(false);
    if (onSignOut) {
      onSignOut();
    } else {
      window.history.pushState({}, '', '/login');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleApiError = (error: unknown): string => {
    if (error instanceof ApiError && error.status === 401) {
      signOut();
      return '';
    }
    return error instanceof Error ? error.message : 'Something went wrong.';
  };

  // Initial load: user profile, summary stats, and scan history
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setIsInitialLoading(false);
      signOut();
      return;
    }

    setIsInitialLoading(true);
    Promise.all([authApi.me(token), scansApi.summary(token), scansApi.list(token)])
      .then(([me, stats, history]) => {
        setUser(me);
        setSummary(stats);
        setScans(history);
      })
      .catch((error) => setLoadError(handleApiError(error)))
      .finally(() => setIsInitialLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close profile menu on outside click
  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  // Smooth progress curve while scanning
  useEffect(() => {
    if (!isScanning) return;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      setScanProgress(Math.round(92 * (1 - Math.exp(-(now - start) / 2200))));
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isScanning]);

  // Fetch full report when a scan is selected
  useEffect(() => {
    const token = getToken();
    if (!scan || details[scan.id] || fetchingDetailRef.current === scan.id || !token) return;

    fetchingDetailRef.current = scan.id;
    scansApi
      .get(scan.id, token)
      .then((full) => {
        setDetails((previous) => ({ ...previous, [full.id]: full }));
      })
      .catch((error) => {
        const msg = handleApiError(error);
        if (msg) setLoadError(msg);
      })
      .finally(() => {
        if (fetchingDetailRef.current === scan.id) {
          fetchingDetailRef.current = null;
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan?.id]);

  const handleNavClick = (label: string) => {
    if (label === 'Scan APK') {
      fileInputRef.current?.click();
      return;
    }
    setActiveNav(label);
    if (label === 'Scan History') {
      setShowAllHistory(true);
    } else if (label === 'Reports') {
      setActiveTab('Report');
    } else if (label === 'Dashboard') {
      setShowAllHistory(false);
    }
  };

  const handleFileSelect = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setUploadError('Please choose a valid .apk file.');
      return;
    }
    if (file.size > MAX_APK_BYTES) {
      setUploadError('File size must be under 100 MB.');
      return;
    }

    const token = getToken();
    if (!token) {
      signOut();
      return;
    }

    setUploadError('');
    setScanningName(file.name);
    setScanProgress(0);
    setIsScanning(true);
    const startedAt = Date.now();

    try {
      const result = await scansApi.upload(file, token);
      await wait(Math.max(0, MIN_SCAN_ANIMATION_MS - (Date.now() - startedAt)));
      setScanProgress(100);
      setScans((previous) => [result, ...previous.filter((item) => item.id !== result.id)]);
      setDetails((previous) => ({ ...previous, [result.id]: result }));
      setSelectedScanId(result.id);
      setActiveTab('Overview');
      scansApi
        .summary(token)
        .then(setSummary)
        .catch(() => {});
    } catch (error) {
      setScanProgress(0);
      setUploadError(handleApiError(error));
    } finally {
      setIsScanning(false);
    }
  };

  const filteredScans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scans;
    return scans.filter(
      (item) =>
        item.file_name.toLowerCase().includes(q) ||
        item.package_name.toLowerCase().includes(q) ||
        item.app_name.toLowerCase().includes(q) ||
        item.sha256.toLowerCase().includes(q)
    );
  }, [scans, searchQuery]);

  const historyItems = showAllHistory ? filteredScans : filteredScans.slice(0, 4);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060304] text-stone-200">
      {/* Background Artwork */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0">
        <img src={ASSETS.bg} alt="" className="h-full w-full scale-105 object-cover object-[70%_25%] opacity-65 mix-blend-lighten" />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 78% 22%, rgba(220, 38, 38, 0.18), transparent 48%)' }} />
        <div className="absolute inset-0 bg-gradient-to-br from-[#060304]/45 via-[#060304]/65 to-[#060304]/90" />
      </div>

      <div className="relative flex">
        {/* ───── Sidebar ───── */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-red-950/70 bg-[#080405]/85 backdrop-blur-lg lg:flex">
          <div className="flex items-center gap-3 px-5 py-5">
            <motion.img
              src={ASSETS.trisul}
              alt=""
              className="h-12 w-9 object-contain mix-blend-lighten drop-shadow-[0_0_12px_rgba(239,68,68,0.65)]"
              animate={prefersReducedMotion ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 3.2, repeat: Infinity }}
            />
            <div>
              <p className="font-display text-xl font-bold tracking-wide text-red-500">RUDRAVEKSH</p>
              <p className="text-[11px] text-stone-400">Android Malware Intelligence</p>
            </div>
          </div>

          <nav className="mt-2 space-y-1 px-3" aria-label="Main navigation">
            {NAV_ITEMS.map(({ label, icon: Icon }) => {
              const isSelected = activeNav === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleNavClick(label)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`relative flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors ${
                    isSelected ? 'text-white' : 'text-stone-400 hover:bg-red-950/30 hover:text-stone-100'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="active-nav-bg"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-700 to-red-600/75 shadow-[0_0_18px_rgba(220,38,38,0.4)]"
                    />
                  )}
                  <Icon className="relative h-4 w-4" />
                  <span className="relative font-medium">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-auto pt-4 text-center">
            <p lang="sa" className="text-base text-red-200/90">“सत्यमेव जयते”</p>
            <p className="text-[11px] tracking-wider text-red-400/90">Detect · Analyze · Investigate</p>
            <img
              src={ASSETS.mahakal}
              alt=""
              className="mx-auto mt-2 h-52 w-full object-cover object-top opacity-85 mix-blend-lighten [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
            />
          </div>
        </aside>

        {/* ───── Main ───── */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-7">
          {/* Top Bar */}
          <header className="flex items-center gap-4">
            <img src={ASSETS.trisul} alt="" className="h-9 w-7 object-contain mix-blend-lighten lg:hidden" />

            <label className="relative flex-1 sm:max-w-xl">
              <span className="sr-only">Search APK or hash</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for APK, hash or package name…"
                className="w-full rounded-xl border border-stone-800/90 bg-[#0d0709]/80 py-2.5 pl-11 pr-9 text-sm text-stone-100 placeholder:text-stone-500 transition-colors focus:border-red-500/80 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <button
              type="button"
              aria-label="Notifications"
              className="relative ml-auto rounded-full p-2 text-stone-300 transition-colors hover:bg-red-950/40 hover:text-white"
            >
              <Bell className="h-5 w-5" />
              {summary && summary.threats_detected > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />}
            </button>

            {/* Logged-in user + Sign Out */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-stone-800/80 bg-[#0d0709]/85 py-1 pl-1 pr-3 text-sm transition-colors hover:border-red-700/70"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-700 text-xs font-bold text-white">
                  {userName ? userName[0].toUpperCase() : '·'}
                </span>
                <span className="hidden sm:inline">{userName || (isInitialLoading ? 'Loading…' : 'Analyst')}</span>
                <ChevronDown className={`h-4 w-4 text-stone-400 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-red-900/50 bg-[#0d0608]/95 p-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.65)] backdrop-blur-md"
                  >
                    <div className="border-b border-stone-800/80 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-white">{userName || 'Analyst'}</p>
                      <p className="truncate text-[11px] text-stone-400">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={signOut}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-400 transition-colors hover:bg-red-950/50 hover:text-red-300"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </header>

          {loadError && (
            <p role="alert" className="mt-4 rounded-xl border border-red-800/60 bg-red-950/40 px-4 py-2.5 text-sm text-red-300">
              {loadError}
            </p>
          )}

          {/* Welcome Banner */}
          <section className="relative mt-5 flex min-h-[156px] items-center justify-between overflow-hidden rounded-2xl border border-red-900/50 bg-gradient-to-r from-[#14070b]/90 via-[#1b080d]/75 to-[#2a0910]/60 px-5 py-5 shadow-[0_0_35px_rgba(220,38,38,0.14)] sm:px-7">
            <div aria-hidden="true" className="pointer-events-none absolute -right-6 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-red-600/20 blur-2xl" />

            <div className="relative z-10 max-w-xl">
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Welcome back{userName ? `, ${userName}` : ''}
              </h1>
              <p className="mt-1.5 text-sm text-stone-300/90">Stay ahead of threats. Analyze your APK with RudraVeksh.</p>
            </div>

            <p className="relative z-10 hidden font-display text-base italic text-red-400/95 xl:block">“Every threat leaves a trace.”</p>

            <img
              src={ASSETS.hacker}
              alt=""
              className="pointer-events-none relative z-10 -my-4 hidden h-48 w-48 object-contain opacity-95 mix-blend-lighten drop-shadow-[0_0_22px_rgba(239,68,68,0.35)] [mask-image:radial-gradient(circle,black_70%,transparent_100%)] sm:block lg:h-52 lg:w-52"
            />
          </section>

          {/* Stats */}
          <section className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {STAT_CARDS.map((stat, index) => {
              const StatIcon = stat.icon;
              const delta = summary?.deltas[stat.key] ?? null;
              return (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  whileHover={{ y: -2 }}
                  className={`${cardStyle} flex items-center gap-4 p-4 transition-colors hover:border-red-800/60`}
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${stat.color}1f` }}>
                    <StatIcon className="h-6 w-6" style={{ color: stat.color }} />
                  </span>
                  <div>
                    <p className="text-xs text-stone-400">{stat.label}</p>
                    <p className="text-2xl font-bold tabular-nums text-white">
                      <CountUpNumber
                        target={summary?.[stat.key] ?? 0}
                        suffix={'suffix' in stat ? stat.suffix : ''}
                        decimals={'decimals' in stat ? stat.decimals : 0}
                      />
                    </p>
                    <p className={`mt-0.5 flex h-4 items-center gap-0.5 text-xs ${delta !== null && delta >= 0 ? 'text-emerald-400' : 'text-stone-400'}`}>
                      {delta !== null && (
                        <>
                          {delta >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                          {delta >= 0 ? '+' : ''}
                          {delta}% this week
                        </>
                      )}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </section>

          {/* Upload + Progress + Risk */}
          <section className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1.3fr_0.9fr]">
            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const droppedFile = e.dataTransfer.files[0];
                if (droppedFile) handleFileSelect(droppedFile);
              }}
              className={`${cardStyle} relative flex flex-col items-center justify-center p-5 text-center`}
            >
              <div
                className={`pointer-events-none absolute inset-3 rounded-xl border border-dashed transition-colors ${
                  isDragging ? 'border-red-400 bg-red-950/25' : 'border-red-800/50'
                }`}
              />

              <motion.img
                src={ASSETS.android}
                alt=""
                className="relative h-24 w-24 object-contain mix-blend-lighten [mask-image:radial-gradient(circle,black_68%,transparent_100%)]"
                animate={prefersReducedMotion ? undefined : { y: isDragging ? -6 : [0, -4, 0] }}
                transition={{ duration: 2.5, repeat: isDragging ? 0 : Infinity }}
              />

              <p className="relative mt-2 font-medium text-stone-100">Drag & drop your APK here</p>
              <p className="relative text-xs text-stone-500">or</p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                className="hidden"
                onChange={(e) => {
                  const chosenFile = e.target.files?.[0];
                  if (chosenFile) handleFileSelect(chosenFile);
                  e.target.value = '';
                }}
              />

              <motion.button
                type="button"
                disabled={isScanning}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => fileInputRef.current?.click()}
                className="relative mt-3 flex items-center gap-2 rounded-xl bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-colors hover:bg-red-500 disabled:opacity-60"
              >
                {isScanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
                {isScanning ? 'Scanning…' : 'Choose file'}
              </motion.button>

              <p className={`relative mt-2.5 text-xs ${uploadError ? 'text-red-400' : 'text-stone-500'}`} role={uploadError ? 'alert' : undefined}>
                {uploadError || 'Supports .apk files up to 100 MB'}
              </p>
            </div>

            {/* Scan Progress */}
            <div className={`${cardStyle} p-5`}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-white">Scan progress</h2>
                <span className="text-lg font-bold tabular-nums text-white">{progressShown}%</span>
              </div>
              <p className="mt-0.5 truncate text-xs text-stone-400">{isScanning ? scanningName : scan?.file_name ?? 'No file scanned yet'}</p>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-800/90">
                <div className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400 transition-all duration-150" style={{ width: `${progressShown}%` }} />
              </div>

              <ul className="mt-4 space-y-2.5">
                {SCAN_STEPS.map((step, index) => {
                  const isDone = index < completedSteps;
                  const isCurrent = index === completedSteps && isScanning;
                  return (
                    <li key={step} className={`flex items-center gap-3 text-sm ${isDone || isCurrent ? 'text-stone-100' : 'text-stone-500'}`}>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          isDone ? 'bg-red-600' : 'border border-stone-700'
                        }`}
                      >
                        {isDone ? <Check className="h-3 w-3 text-white" /> : isCurrent ? <Loader2 className="h-3 w-3 animate-spin text-red-400" /> : null}
                      </span>
                      <span>{step}…</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Risk Score */}
            <div className={`${cardStyle} flex flex-col items-center justify-center p-5`}>
              <h2 className="font-semibold text-white">Risk score</h2>

              <div className="relative mt-2 h-28 w-44">
                <svg viewBox="0 0 200 110" className="h-full w-full" aria-hidden="true">
                  <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#261014" strokeWidth="14" strokeLinecap="round" />
                  <path
                    d="M20 100 A80 80 0 0 1 180 100"
                    fill="none"
                    stroke={verdictColor}
                    strokeWidth="14"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="100"
                    strokeDashoffset={100 - displayedRisk}
                    style={{ transition: 'stroke 0.35s ease' }}
                  />
                </svg>
                <div className="absolute inset-x-0 bottom-0 text-center">
                  <p className="text-3xl font-bold tabular-nums text-white">
                    {Math.round(displayedRisk)}
                    <span className="text-lg text-stone-300">%</span>
                  </p>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={isScanning ? 'scanning' : scan?.verdict ?? 'empty'}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-3 text-center"
                >
                  {isScanning ? (
                    <p className="text-sm text-stone-400">Analyzing…</p>
                  ) : !scan ? (
                    <p className="text-sm text-stone-500">Upload an APK to begin</p>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      {scan.verdict !== 'SAFE' && <AlertTriangle className="h-4 w-4" style={{ color: verdictColor }} />}
                      <p className="rounded-lg border px-4 py-1 text-xs font-medium tracking-wide" style={{ borderColor: `${verdictColor}88`, color: verdictColor }}>
                        Verdict: <strong>{scan.verdict}</strong>
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Analysis Tabs + History */}
          <section className="mt-5 grid gap-4 lg:grid-cols-[1fr_320px]">
            <div className={`${cardStyle} overflow-hidden`}>
              <div className="flex overflow-x-auto border-b border-red-950/70 bg-black/20" role="tablist">
                {DETAIL_TABS.map((tabName) => {
                  const isTabActive = activeTab === tabName;
                  return (
                    <button
                      key={tabName}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => setActiveTab(tabName)}
                      className={`relative whitespace-nowrap px-4 py-3 text-sm transition-colors ${
                        isTabActive ? 'font-semibold text-white' : 'text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {isTabActive && <motion.span layoutId="active-detail-tab" className="absolute inset-x-0 bottom-0 h-0.5 bg-red-500" />}
                      <span className="relative">{tabName}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5" role="tabpanel">
                {!scan ? (
                  <p className="text-sm text-stone-400">Upload an APK to see its full analysis here.</p>
                ) : activeTab === 'Dynamic' ? (
                  <DynamicPanel scanId={scan.id} />
                ) : activeTab === 'Report' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-stone-300">
                        Export full analysis report for <strong className="text-white">{scan.file_name}</strong>
                      </p>
                      <ReportButton scanId={scan.id} />
                    </div>
                    <ScanDetails scan={detail ?? scan} tab={activeTab} color={verdictColor} />
                  </div>
                ) : (
                  <ScanDetails scan={detail ?? scan} tab={activeTab} color={verdictColor} />
                )}
              </div>
            </div>

            {/* Scan History */}
            <div className={`${cardStyle} p-5`}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-white">Scan history</h2>
                {filteredScans.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllHistory((open) => !open)}
                    className="flex items-center gap-1 text-xs font-medium text-red-400 transition-colors hover:text-red-300"
                  >
                    {showAllHistory ? 'Show less' : 'View all'}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {historyItems.length === 0 ? (
                <p className="mt-4 text-sm text-stone-500">
                  {searchQuery ? 'No matching scans found.' : 'Your scans will appear here.'}
                </p>
              ) : (
                <ol className="relative mt-4 space-y-3 border-l border-stone-800 pl-5">
                  {historyItems.map((item) => {
                    const isSafe = item.verdict === 'SAFE';
                    const isSelected = item.id === scan?.id;
                    return (
                      <li key={item.id} className="relative">
                        <span className={`absolute -left-[25px] top-4 h-2.5 w-2.5 rounded-full ${isSafe ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedScanId(item.id);
                            setActiveTab('Overview');
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-red-950/30 ${
                            isSelected ? 'bg-red-950/30' : ''
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              isSafe ? 'bg-emerald-950/60 text-emerald-400' : 'bg-red-950/60 text-red-400'
                            }`}
                          >
                            {isSafe ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                          </span>
                          <div className="min-w-0 text-sm">
                            <p className="truncate font-semibold text-white">{item.file_name}</p>
                            <p className="text-xs text-stone-500">
                              {item.verdict === 'MALICIOUS' ? 'Malicious' : item.verdict === 'SUSPICIOUS' ? 'Suspicious' : 'Safe'} ·{' '}
                              {timeAgo(item.created_at)}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}