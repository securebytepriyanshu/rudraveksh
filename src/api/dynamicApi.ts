/* Dynamic analysis + report API calls. Put this file in src/api/ (next to scansApi.ts) */
import { API_URL, ApiError, request } from '../auth/authApi';
import type { Severity } from './scansApi';

export interface DynamicIndicator {
  category: string;
  severity: Severity;
  title: string;
  detail: string;
  evidence: string[];
  mitre: string;
  points: number;
}

export interface DynamicReport {
  meta: {
    package: string; avd: string; android_version: string; api_level: string; abi: string; rooted: boolean;
    duration_seconds: number; frida_active: boolean; frida_note: string; hooks_installed: number;
    pcap_note: string; stimulation: string[];
  };
  risk: { score: number; verdict: 'SAFE' | 'SUSPICIOUS' | 'MALICIOUS'; findings: DynamicIndicator[]; counts: Record<string, number> };
  processes: {
    processes: { pid: number; name: string; first_seen: number; peak_rss_kb: number }[];
    children: { pid: number; name: string; user: string }[];
    peak_process_count: number;
  };
  filesystem: {
    counts: { created: number; modified: number; deleted: number };
    created: { path: string; size: number }[];
    payloads: { path: string; type: string; size: number }[];
    dropped_files: { path: string; sha256: string; type: string }[];
  };
  permissions: {
    granted: string[]; dangerous: string[];
    ops_used: { op: string; label: string; mode: string; last_access: string }[];
    special_access: Record<string, boolean>;
  };
  api_calls: { active: boolean; note: string; total: number; by_category: Record<string, number>; by_api: Record<string, number>; samples: Record<string, string[]> };
  network: {
    packets: number; bytes_sent: number; bytes_received: number; note: string;
    domains: { domain: string; dns_queries: number; tls_hellos: number; resolved_ips: string[]; noise: boolean }[];
    http_requests: { method: string; host: string; path: string; body_bytes: number }[];
    connections: { proto: string; ip: string; port: number; domain: string; first_seen: number }[];
  };
  services: { services: { name: string; foreground: boolean; survived_background: boolean }[] };
  persistence: {
    alarms: { repeating: number }; jobs: number; icon_hidden: boolean; respawned_after_kill: boolean | null;
    boot_receivers: { action: string; component: string; meaning: string }[];
  };
  behavior: { notable_logs: { level: string; tag: string; message: string }[] };
  timeline: { t: number; source: string; severity: Severity; title: string; detail: string }[];
}

export interface DynamicRun {
  id: string;
  scan_id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  stage: string;
  progress: number;
  error?: string | null;
  created_at: string;
  finished_at?: string | null;
  report?: DynamicReport;
}

export interface ReportRow {
  scan_id: string;
  file_name: string;
  app_name: string;
  package_name: string;
  verdict: string;
  risk_score: number;
  created_at: string | null;
  has_dynamic: boolean;
  dynamic_score: number | null;
  dynamic_verdict: string | null;
}

export interface SandboxEnvironment {
  ready: boolean;
  worker_online: boolean;
  problems: string[];
  analysis_seconds: number;
}

export const dynamicApi = {
  environment: (token: string) => request<SandboxEnvironment>('/dynamic/environment', undefined, token),

  /** Starts a run (uses the APK stored on the server) */
  start: (scanId: string, token: string) =>
    request<DynamicRun>(`/scans/${scanId}/dynamic`, undefined, token, 'POST'),

  /** Same, but re-uploads the APK (for scans made before dynamic analysis existed) */
  startWithFile: (scanId: string, file: File, token: string) => {
    const form = new FormData();
    form.append('file', file);
    return request<DynamicRun>(`/scans/${scanId}/dynamic/upload`, form, token);
  },

  /** Cancels a job that is still waiting for the sandbox */
  cancel: (scanId: string, token: string) =>
    request<{ cancelled: boolean }>(`/scans/${scanId}/dynamic`, undefined, token, 'DELETE'),

  latest: (scanId: string, token: string) => request<DynamicRun | null>(`/scans/${scanId}/dynamic`, undefined, token),

  /** Report history for the Reports section */
  reports: (token: string) => request<ReportRow[]>('/reports', undefined, token),

  /** Downloads the PDF (needs the Authorization header, so a plain <a href> would not work) */
  downloadPdf: async (scanId: string, token: string): Promise<void> => {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/scans/${scanId}/report.pdf`, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      throw new ApiError(0, 'Cannot reach the server. Is the backend running?', null);
    }
    if (!response.ok) throw new ApiError(response.status, 'Could not generate the PDF report.');
    const match = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '');
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = match?.[1] ?? 'RudraVeksh_report.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};