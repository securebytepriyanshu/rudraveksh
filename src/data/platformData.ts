import type {
  ApkSamplePreset,
  FeatureItem,
  ServiceItem,
  WorkflowStep,
} from '../types/rudraveksh';

export const ARTWORK_ASSETS = {
  heroShiva: '/assets/cleaned/hero-shiva-sanctuary.jpg',
  trishulAltar: '/assets/cleaned/trishul-shiva-altar.jpg',
  cyberWarrior: '/assets/cleaned/cyber-warrior-cliff.jpg',
  mobileScanner: '/assets/cleaned/mobile-trishul-scanner.jpg',
  crimsonTemple: '/assets/cleaned/crimson-temple-moon.jpg',
  trishulLogo: '/assets/cleaned/rudraveksh-trishul.png',
} as const;

export const HERO_HIGHLIGHTS = [
  { id: 'adv', title: 'Advanced Analysis' },
  { id: 'intel', title: 'Threat Intelligence' },
  { id: 'sec', title: 'Secure & Reliable' },
] as const;

export const ABOUT_VALUES = [
  { id: 'mission', title: 'Our Mission', subtitle: 'Build a safer digital world' },
  { id: 'vision', title: 'Our Vision', subtitle: 'Cybersecurity for all' },
  { id: 'values', title: 'Our Values', subtitle: 'Truth · Security · Progress' },
] as const;

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'apk-analysis',
    title: 'APK Analysis',
    description: 'Static & Dynamic Analysis',
  },
  {
    id: 'malware-detection',
    title: 'Malware Detection',
    description: 'Identify Threats with AI',
  },
  {
    id: 'permission-audit',
    title: 'Permission Audit',
    description: 'Check Dangerous Permissions',
  },
  {
    id: 'dex-inspection',
    title: 'DEX Inspection',
    description: 'Analyze Android Bytecode',
  },
  {
    id: 'certificate-analysis',
    title: 'Certificate Analysis',
    description: 'Verify Signatures & Integrity',
  },
  {
    id: 'threat-intelligence',
    title: 'Threat Intelligence',
    description: 'Get Insights from Global Database',
  },
];

export const FEATURES_LIST: FeatureItem[] = [
  {
    id: 'deep-apk',
    title: 'Deep APK Analysis',
    subtitle: 'Inspect every layer of your app',
  },
  {
    id: 'ai-detection',
    title: 'AI-Powered Detection',
    subtitle: 'Identify unknown threats',
  },
  {
    id: 'detailed-reports',
    title: 'Detailed Reports',
    subtitle: 'Get comprehensive insights',
  },
  {
    id: 'threat-intel',
    title: 'Threat Intelligence',
    subtitle: 'Powered by global data',
  },
  {
    id: 'secure-sandbox',
    title: 'Secure Sandbox',
    subtitle: 'Analyze in isolated environment',
  },
];

export const HOW_IT_WORKS_STEPS: WorkflowStep[] = [
  {
    number: '1',
    title: 'Upload',
    description: 'Upload your APK file',
  },
  {
    number: '2',
    title: 'Analyze',
    description: 'Our engine inspects the file',
  },
  {
    number: '3',
    title: 'Detect',
    description: 'Identify threats & risks',
  },
  {
    number: '4',
    title: 'Report',
    description: 'Get detailed report',
  },
];

export const APK_SAMPLE_PRESETS: ApkSamplePreset[] = [
  {
    id: 'banker',
    fileName: 'UPI_Rewards_Update_v4.2.apk',
    packageName: 'com.rewards.verify.overlay',
    sizeLabel: '6.4 MB',
    sha256: '8f4c19a2d3e0b6a77c4e91f52b8d10c3e7a46b2f1908c3d4e5a1b2c3d4e5f601',
    verdict: 'Malicious',
    riskScore: 96,
    family: 'Android.Banker.AnubisDropper',
    indicators: [
      'Abuses AccessibilityService for credential overlay injection',
      'Dynamically unpacks encrypted secondary DEX payload',
      'Attempts outbound SMS interception to external C2 server',
    ],
  },
  {
    id: 'spyware',
    fileName: 'System_Battery_Optimizer.apk',
    packageName: 'org.device.power.guard',
    sizeLabel: '4.1 MB',
    sha256: '3a7b92c4e1f08d6b5c4a2e1f9d8c7b6a5e4f3d2c1b0a9f8e7d6c5b4a3f2e1d09',
    verdict: 'Suspicious',
    riskScore: 74,
    family: 'PUP.Monitor.SilentTracker',
    indicators: [
      'Requests call log and background location without justification',
      'Conceals launcher shortcut after boot broadcast',
    ],
  },
  {
    id: 'clean',
    fileName: 'VaultNote_Offline_v3.1.apk',
    packageName: 'io.vaultnote.encrypted',
    sizeLabel: '9.8 MB',
    sha256: 'c2e90f1a4b8d7c6e5f4a3b2c1d0e9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e',
    verdict: 'Clean',
    riskScore: 4,
    family: 'Verified Release Build',
    indicators: [
      'Valid v2/v3 APK signature verified against release certificate',
      'Strict TLS cleartextTrafficPermitted=false enforced in manifest',
    ],
  },
];
