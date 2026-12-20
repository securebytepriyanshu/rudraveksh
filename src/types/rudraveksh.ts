export type SectionId =
  | 'home'
  | 'about'
  | 'services'
  | 'features'
  | 'how-it-works'
  | 'contact'
  | 'login';

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
}

export interface FeatureItem {
  id: string;
  title: string;
  subtitle: string;
}

export interface WorkflowStep {
  number: string;
  title: string;
  description: string;
}

export interface ApkSamplePreset {
  id: string;
  fileName: string;
  packageName: string;
  sizeLabel: string;
  sha256: string;
  verdict: 'Malicious' | 'Suspicious' | 'Clean';
  riskScore: number;
  family: string;
  indicators: string[];
}

export interface ScanReport {
  fileName: string;
  packageName: string;
  sizeLabel: string;
  sha256: string;
  verdict: 'Malicious' | 'Suspicious' | 'Clean';
  riskScore: number;
  family: string;
  indicators: string[];
}
