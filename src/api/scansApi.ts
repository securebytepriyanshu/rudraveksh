/* Dashboard API calls. Put this file in src/api/ */
import { request } from '../auth/authApi';

export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export interface Finding {
  category: string;
  severity: Severity;
  title: string;
  detail: string;
  points: number;
  evidence: string[];
}

export interface Report {
  package: {
    hashes: { sha256: string; sha1: string; md5: string };
    dex_files: number;
    total_files: number;
    native_abis: string[];
    native_lib_count: number;
    embedded_payloads: string[];
  };
  manifest: {
    min_sdk: string;
    target_sdk: string;
    debuggable: boolean;
    test_only: boolean;
    allow_backup: boolean;
    cleartext_traffic: boolean;
    launcher_activities: string[];
    counts: Record<string, number>;
    exported_without_permission: string[];
  };
  permissions: {
    requested: { name: string; level: string; category: string; points: number; note: string }[];
    by_category: Record<string, string[]>;
  };
  certificate: {
    schemes: string[];
    certificates: {
      subject: string; issuer: string; self_signed: boolean; serial: string; valid_from: string; valid_to: string;
      expired: boolean; signature_hash: string; key_type: string; key_bits: number; sha256: string;
    }[];
  };
  code: { dex_files: string[]; string_count: number; obfuscation: { ratio: number; classes: number }; suspicious_apis: { name: string; count: number }[] };
  strings: { total: number; secrets: { type: string; count: number; sample: string }[]; keyword_groups: Record<string, string[]>; encoded_blobs: number };
  urls: { total: number; ignored_common: number; domains: string[]; endpoints: { url: string; domain: string; tags: string[] }[] };
  yara: { available: boolean; rules_checked?: number; matches: { rule: string; description: string; severity: Severity }[]; note?: string };
  risk: {
    score: number;
    verdict: string;
    total_points: number;
    categories: Record<string, number>;
    top_reasons: { title: string; severity: Severity; category: string }[];
    finding_counts: Record<Severity, number>;
  };
  findings: Finding[];
  notes: string[];
}

export interface Scan {
  id: string;
  file_name: string;
  sha256: string;
  file_size: number;
  app_name: string;
  package_name: string;
  version_name: string;
  version_code: string;
  min_sdk: string;
  target_sdk: string;
  permissions: string[];
  dangerous_permissions: string[];
  suspicious_apis: { name: string; count: number }[];
  endpoints: string[];
  dex_count: number;
  risk_score: number;
  verdict: 'SAFE' | 'SUSPICIOUS' | 'MALICIOUS';
  scan_seconds: number;
  created_at: string;
  /** Only present on upload and on get(): the list endpoint leaves it out to stay fast */
  report?: Report;
}

export interface Summary {
  total_scans: number;
  threats_detected: number;
  safe_apps: number;
  avg_scan_seconds: number;
  /** Change vs the previous 7 days in percent, or null if there is nothing to compare */
  deltas: Record<'total_scans' | 'threats_detected' | 'safe_apps' | 'avg_scan_seconds', number | null>;
}

export const scansApi = {
  summary: (token: string) => request<Summary>('/dashboard/summary', undefined, token),

  list: (token: string) => request<Scan[]>('/scans?limit=20', undefined, token),

  /** One scan with its full report */
  get: (id: string, token: string) => request<Scan>(`/scans/${id}`, undefined, token),

  upload: (file: File, token: string) => {
    const form = new FormData();
    form.append('file', file);
    return request<Scan>('/scans', form, token);
  },
};