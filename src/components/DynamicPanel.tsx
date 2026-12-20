import { Loader2, Play, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getToken } from '../auth/authApi';
import { dynamicApi } from '../api/dynamicApi';
import type { DynamicReport, DynamicRun, SandboxEnvironment } from '../api/dynamicApi';
import ReportButton from './ReportButton';

const SEV: Record<string, string> = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#60a5fa', info: '#a8a29e' };
const VERDICT: Record<string, string> = { MALICIOUS: '#ef4444', SUSPICIOUS: '#f59e0b', SAFE: '#22c55e' };
const SUB_TABS = ['Summary', 'API Calls', 'Network', 'Files', 'Processes', 'Persistence', 'Timeline'] as const;
type SubTab = (typeof SUB_TABS)[number];

const kb = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n > 1024 ? `${(n / 1024).toFixed(1)} KB` : `${n} B`);

function Grid({ head, rows, empty }: { head: string[]; rows: (string | number)[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-stone-500">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-stone-800 text-stone-400">
            {head.map((h) => (
              <th key={h} className="px-2 py-1.5 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-stone-900/70 align-top">
              {r.map((c, j) => (
                <td key={j} className="max-w-[360px] break-words px-2 py-1.5 text-stone-200">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Report({ r, tab }: { r: DynamicReport; tab: SubTab }) {
  if (tab === 'Summary')
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold tabular-nums text-white">{r.risk.score}<span className="text-lg text-stone-400">/100</span></span>
          <span className="rounded-lg border px-3 py-1 text-xs font-semibold" style={{ color: VERDICT[r.risk.verdict], borderColor: `${VERDICT[r.risk.verdict]}88` }}>
            {r.risk.verdict}
          </span>
          <span className="text-xs text-stone-500">
            Android {r.meta.android_version} · {r.meta.duration_seconds}s · Frida {r.meta.frida_active ? `on (${r.meta.hooks_installed} hooks)` : 'off'}
          </span>
        </div>
        {!r.meta.frida_active && <p className="text-xs text-amber-400">API monitoring inactive: {r.meta.frida_note}</p>}
        {r.risk.findings.length === 0 ? (
          <p className="text-sm text-stone-400">No suspicious runtime behaviour observed.</p>
        ) : (
          <ul className="space-y-2">
            {r.risk.findings.map((f) => (
              <li key={f.title} className="rounded-xl border border-stone-800/80 bg-black/20 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldAlert className="h-4 w-4" style={{ color: SEV[f.severity] }} />
                  {f.title}
                  <span className="ml-auto text-[10px] uppercase" style={{ color: SEV[f.severity] }}>{f.severity}{f.mitre && ` · ${f.mitre}`}</span>
                </p>
                {f.detail && <p className="mt-1 text-xs text-stone-400">{f.detail}</p>}
                {f.evidence.length > 0 && <p className="mt-1 break-all font-mono text-[11px] text-stone-500">{f.evidence.slice(0, 3).join(' | ')}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    );

  if (tab === 'API Calls')
    return (
      <Grid head={['API', 'Calls', 'Sample arguments']} empty="API monitoring was not active or no sensitive APIs were called."
        rows={Object.entries(r.api_calls.by_api).map(([api, n]) => [api, n, (r.api_calls.samples[api] ?? []).join(' ; ').slice(0, 160)])} />
    );

  if (tab === 'Network')
    return (
      <div className="space-y-4">
        <p className="text-xs text-stone-400">{r.network.packets} packets · sent {kb(r.network.bytes_sent)} · received {kb(r.network.bytes_received)} {r.network.note && `· ${r.network.note}`}</p>
        <Grid head={['Domain', 'DNS', 'TLS', 'IPs']} empty="No external domains contacted."
          rows={r.network.domains.filter((d) => !d.noise).map((d) => [d.domain, d.dns_queries, d.tls_hellos, d.resolved_ips.join(', ')])} />
        <Grid head={['Method', 'Host', 'Path']} empty="No cleartext HTTP requests." rows={r.network.http_requests.map((h) => [h.method, h.host, h.path])} />
        <Grid head={['Proto', 'Remote', 'Port', 'Domain']} empty="No outbound sockets observed."
          rows={r.network.connections.map((c) => [c.proto, c.ip, c.port, c.domain])} />
      </div>
    );

  if (tab === 'Files')
    return (
      <div className="space-y-4">
        <p className="text-xs text-stone-400">Created {r.filesystem.counts.created} · modified {r.filesystem.counts.modified} · deleted {r.filesystem.counts.deleted}</p>
        <Grid head={['Dropped payload', 'Type', 'Size']} empty="No executable payloads dropped." rows={r.filesystem.payloads.map((p) => [p.path, p.type, kb(p.size)])} />
        <Grid head={['Recovered file', 'SHA-256']} empty="" rows={r.filesystem.dropped_files.map((d) => [d.path, d.sha256])} />
        <Grid head={['Created file', 'Size']} empty="No files created." rows={r.filesystem.created.slice(0, 40).map((c) => [c.path, kb(c.size)])} />
      </div>
    );

  if (tab === 'Processes')
    return (
      <div className="space-y-4">
        <Grid head={['PID', 'Process', 'First seen', 'Peak RSS']} empty="No process data." rows={r.processes.processes.map((p) => [p.pid, p.name, `${p.first_seen}s`, kb(p.peak_rss_kb * 1024)])} />
        <Grid head={['Child process', 'PID']} empty="No child processes spawned." rows={r.processes.children.map((c) => [c.name, c.pid])} />
        <Grid head={['Service', 'Foreground', 'Background']} empty="No services observed."
          rows={r.services.services.map((s) => [s.name, s.foreground ? 'yes' : 'no', s.survived_background ? 'yes' : 'no'])} />
        <Grid head={['Capability used (AppOps)', 'Last access']} empty="No sensitive capability used." rows={r.permissions.ops_used.map((o) => [o.label, o.last_access])} />
      </div>
    );

  if (tab === 'Persistence')
    return (
      <div className="space-y-4">
        <ul className="grid gap-1 text-sm text-stone-300 sm:grid-cols-2">
          <li>Repeating alarms: <b className="text-white">{r.persistence.alarms.repeating}</b></li>
          <li>Scheduled jobs: <b className="text-white">{r.persistence.jobs}</b></li>
          <li>Launcher icon hidden: <b className="text-white">{r.persistence.icon_hidden ? 'yes' : 'no'}</b></li>
          <li>Respawned after kill: <b className="text-white">{String(r.persistence.respawned_after_kill ?? 'n/a')}</b></li>
          {Object.entries(r.permissions.special_access).map(([k, v]) => (
            <li key={k}>{k.replace(/_/g, ' ')}: <b className="text-white">{v ? 'yes' : 'no'}</b></li>
          ))}
        </ul>
        <Grid head={['Trigger', 'Component', 'Meaning']} empty="No boot / trigger receivers."
          rows={r.persistence.boot_receivers.map((b) => [b.action.split('.').pop() ?? '', b.component, b.meaning])} />
      </div>
    );

  return (
    <Grid head={['Time', 'Source', 'Event']} empty="Timeline is empty."
      rows={r.timeline.slice(0, 120).map((e) => [`${e.t}s`, e.source, e.title + (e.detail ? ` — ${e.detail}` : '')])} />
  );
}

export default function DynamicPanel({ scanId }: { scanId: string }) {
  const [run, setRun] = useState<DynamicRun | null>(null);
  const [env, setEnv] = useState<SandboxEnvironment | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<SubTab>('Summary');
  const fileRef = useRef<HTMLInputElement>(null);

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : 'Something went wrong.');

  const refresh = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      setRun(await dynamicApi.latest(scanId, token));
    } catch (e) {
      fail(e);
    }
  }, [scanId]);

  useEffect(() => {
    setRun(null);
    setError('');
    setTab('Summary');
    refresh();
    const token = getToken();
    if (token) dynamicApi.environment(token).then(setEnv).catch(() => {});
  }, [scanId, refresh]);

  // Poll while the run is queued/running
  useEffect(() => {
    if (!run || (run.status !== 'queued' && run.status !== 'running')) return;
    const id = window.setTimeout(refresh, 3000);
    return () => window.clearTimeout(id);
  }, [run, refresh]);

  const start = async (file?: File) => {
    const token = getToken();
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      setRun(file ? await dynamicApi.startWithFile(scanId, file, token) : await dynamicApi.start(scanId, token));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setError(`${e.message} Use "Start with APK file" below.`);
      else fail(e);
    } finally {
      setBusy(false);
    }
  };

  const active = run?.status === 'queued' || run?.status === 'running';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || active}
          onClick={() => start()}
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50"
        >
          {busy || active ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {run?.status === 'queued' ? 'Waiting for sandbox…' : active ? 'Sandbox running…' : run?.status === 'completed' ? 'Run again' : 'Run dynamic analysis'}
        </button>
        <input ref={fileRef} type="file" accept=".apk" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f); e.target.value = ''; }} />
        <button type="button" disabled={busy || active} onClick={() => fileRef.current?.click()} className="text-xs text-stone-400 underline hover:text-stone-200 disabled:opacity-50">
          Start with APK file
        </button>
        <ReportButton scanId={scanId} className="ml-auto" />
      </div>

      {env && !env.worker_online && (
        <div className="rounded-xl border border-sky-800/60 bg-sky-950/30 p-3 text-xs text-sky-300">
          The sandbox is offline right now. You can still start a run: it waits in the queue and starts automatically
          when the sandbox is turned on. Static analysis and the PDF report work as usual.
        </div>
      )}
      {env?.worker_online && env.problems.length > 0 && (
        <div className="rounded-xl border border-amber-800/60 bg-amber-950/30 p-3 text-xs text-amber-300">
          Sandbox warnings: {env.problems.join(' · ')}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

      {active && run && (
        <div>
          {run.status === 'queued' && (
            <button type="button" className="mb-2 text-xs text-stone-400 underline hover:text-stone-200"
              onClick={async () => { const t = getToken(); if (t) { await dynamicApi.cancel(scanId, t).catch(fail); refresh(); } }}>
              Cancel queued run
            </button>
          )}
          <div className="flex justify-between text-xs text-stone-400"><span>{run.stage}</span><span>{run.progress}%</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-800">
            <div className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-400 transition-all" style={{ width: `${run.progress}%` }} />
          </div>
        </div>
      )}
      {run?.status === 'failed' && <p className="text-sm text-red-400">Dynamic run failed: {run.error}</p>}
      {!run && !error && <p className="text-sm text-stone-500">No dynamic run yet. The APK is executed inside an isolated Android emulator for about {env?.analysis_seconds ?? 90}s.</p>}

      {run?.status === 'completed' && run.report && (
        <>
          <div className="flex flex-wrap gap-1 border-b border-red-950/70">
            {SUB_TABS.map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)}
                className={`px-3 py-2 text-xs ${tab === t ? 'border-b-2 border-red-500 font-semibold text-white' : 'text-stone-400 hover:text-stone-200'}`}>
                {t}
              </button>
            ))}
          </div>
          <Report r={run.report} tab={tab} />
        </>
      )}
    </div>
  );
}