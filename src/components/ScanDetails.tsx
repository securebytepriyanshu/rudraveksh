import { AlertTriangle, Download, Loader2, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Finding, Scan, Severity } from '../api/scansApi';

/* Content of the 8 analysis tabs. Put this file in src/components/ */

const SEVERITY_STYLE: Record<Severity, string> = {
  critical: 'border-red-500/70 bg-red-950/50 text-red-300',
  high: 'border-red-700/60 bg-red-950/40 text-red-300',
  medium: 'border-amber-600/50 bg-amber-950/30 text-amber-300',
  low: 'border-sky-700/50 bg-sky-950/30 text-sky-300',
  info: 'border-stone-700 bg-stone-900/50 text-stone-400',
};

const CATEGORY_LABEL: Record<string, string> = {
  package: 'Package', manifest: 'Manifest', permissions: 'Permissions', certificate: 'Certificate',
  code: 'Code', strings: 'Strings', urls: 'URLs', yara: 'YARA',
};

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ───── Small building blocks ───── */

function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-stone-400">{children}</p>;
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-stone-500">{label}</dt>
          <dd className="break-all font-semibold text-white">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">{title}</h3>
      {children}
    </div>
  );
}

function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${SEVERITY_STYLE[severity]}`}>{severity}</span>;
}

function FindingsList({ findings, empty }: { findings: Finding[]; empty: string }) {
  if (findings.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-emerald-400">
        <ShieldCheck className="h-4 w-4" /> {empty}
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {findings.map((f, index) => (
        <li key={`${f.title}-${index}`} className="rounded-lg border border-stone-800 bg-black/25 p-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-white">{f.title}</p>
            <SeverityBadge severity={f.severity} />
          </div>
          {f.detail && <p className="mt-1 text-xs leading-relaxed text-stone-400">{f.detail}</p>}
          {f.evidence.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {f.evidence.map((item) => (
                <code key={item} className="max-w-full break-all rounded bg-stone-900 px-1.5 py-0.5 text-[11px] text-stone-300">{item}</code>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/* ───── Main component ───── */

interface ScanDetailsProps {
  scan: Scan;
  tab: string;
  color: string; // verdict colour
}

export default function ScanDetails({ scan, tab, color }: ScanDetailsProps) {
  const report = scan.report;

  if (!report) {
    return (
      <p className="flex items-center gap-2 text-sm text-stone-400">
        <Loader2 className="h-4 w-4 animate-spin text-red-400" /> Loading full analysis…
      </p>
    );
  }

  const of = (...categories: string[]) => report.findings.filter((f) => categories.includes(f.category));

  switch (tab) {
    case 'Overview':
      return (
        <div>
          <Facts
            items={[
              ['App name', scan.app_name],
              ['Package', scan.package_name],
              ['Version', scan.version_name],
              ['File size', formatBytes(scan.file_size)],
              ['Min / target SDK', `API ${scan.min_sdk || '—'} / ${scan.target_sdk || '—'}`],
              ['Scan time', `${scan.scan_seconds}s`],
            ]}
          />

          <Section title="Why this verdict">
            {report.risk.top_reasons.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-emerald-400"><ShieldCheck className="h-4 w-4" /> Nothing risky was found.</p>
            ) : (
              <ul className="space-y-1.5">
                {report.risk.top_reasons.map((reason) => (
                  <li key={reason.title} className="flex items-center gap-2 text-sm text-stone-200">
                    <SeverityBadge severity={reason.severity} /> {reason.title}
                    <span className="text-xs text-stone-500">· {CATEGORY_LABEL[reason.category]}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Risk by area">
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {Object.entries(report.risk.categories).map(([name, value]) => (
                <div key={name} className="flex items-center gap-3 text-xs">
                  <span className="w-20 text-stone-400">{CATEGORY_LABEL[name]}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-800">
                    <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: value >= 50 ? '#ef4444' : value >= 25 ? '#f59e0b' : color }} />
                  </div>
                  <span className="w-8 text-right tabular-nums text-stone-300">{value}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      );

    case 'Permissions': {
      const requested = report.permissions.requested;
      const sensitive = requested.filter((p) => p.level === 'dangerous' || p.level === 'special');
      return (
        <div>
          <Muted>
            {requested.length} permissions requested, {sensitive.length} of them sensitive (dangerous or special).
          </Muted>
          <Section title="By area">
            <div className="space-y-2">
              {Object.entries(report.permissions.by_category).map(([category, names]) => (
                <div key={category} className="flex flex-wrap items-center gap-1.5">
                  <span className="w-32 shrink-0 text-xs text-stone-500">{category}</span>
                  {names.map((name) => {
                    const info = requested.find((p) => p.name === name);
                    const hot = info && (info.level === 'dangerous' || info.level === 'special');
                    return (
                      <span key={name} title={info?.note} className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${hot ? 'border-red-800/60 bg-red-950/40 text-red-200' : 'border-stone-800 bg-stone-900/50 text-stone-400'}`}>
                        {name}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </Section>
          <Section title="Findings">
            <FindingsList findings={of('permissions')} empty="No risky permission patterns." />
          </Section>
        </div>
      );
    }

    case 'Manifest': {
      const m = report.manifest;
      const yesNo = (value: boolean, bad: boolean) => <span className={value === bad ? 'text-amber-300' : 'text-emerald-400'}>{value ? 'Yes' : 'No'}</span>;
      return (
        <div>
          <Facts
            items={[
              ['Debuggable', yesNo(m.debuggable, true)],
              ['Allows unencrypted HTTP', yesNo(m.cleartext_traffic, true)],
              ['Backup allowed', yesNo(m.allow_backup, true)],
              ['Launcher screen', m.launcher_activities[0] ?? 'None (hidden app)'],
              ['Screens / services', `${m.counts.activities ?? 0} / ${m.counts.services ?? 0}`],
              ['Receivers / providers', `${m.counts.receivers ?? 0} / ${m.counts.providers ?? 0}`],
              ['SHA-256', report.package.hashes.sha256],
              ['Files in APK', String(report.package.total_files)],
              ['Native libraries', report.package.native_abis.join(', ') || 'None'],
            ]}
          />
          <Section title="Findings">
            <FindingsList findings={of('manifest', 'package')} empty="Manifest and package look normal." />
          </Section>
        </div>
      );
    }

    case 'DEX Analysis':
      return (
        <div>
          <Facts
            items={[
              ['DEX files', String(report.code.dex_files.length)],
              ['Strings read', report.code.string_count.toLocaleString()],
              ['Scrambled class names', `${Math.round(report.code.obfuscation.ratio * 100)}%`],
            ]}
          />
          {report.strings.secrets.length > 0 && (
            <Section title="Secrets found in the code">
              <ul className="space-y-1">
                {report.strings.secrets.map((s) => (
                  <li key={s.type} className="text-sm text-stone-200">{s.type} <code className="ml-1 rounded bg-stone-900 px-1.5 text-xs text-red-300">{s.sample}</code></li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="Findings">
            <FindingsList findings={of('code', 'strings')} empty="No suspicious behaviour found in the code." />
          </Section>
        </div>
      );

    case 'Network':
      return (
        <div>
          <Muted>
            {report.urls.total} address(es) found in the code{report.urls.ignored_common > 0 ? `, ${report.urls.ignored_common} common ones (Google, Android, schemas) hidden` : ''}. Nothing was contacted.
          </Muted>
          {report.urls.endpoints.length > 0 && (
            <Section title="Addresses">
              <ul className="space-y-1.5">
                {report.urls.endpoints.map((e) => (
                  <li key={e.url} className="flex flex-wrap items-center gap-2 rounded-md bg-black/30 px-3 py-1.5">
                    <code className="break-all text-xs text-stone-300">{e.url}</code>
                    {e.tags.map((tag) => (
                      <span key={tag} className="rounded border border-red-800/60 bg-red-950/40 px-1.5 text-[10px] uppercase text-red-300">{tag}</span>
                    ))}
                  </li>
                ))}
              </ul>
            </Section>
          )}
          <Section title="Findings">
            <FindingsList findings={of('urls')} empty="No risky addresses found." />
          </Section>
        </div>
      );

    case 'Certificate':
      return (
        <div>
          <Muted>Signing schemes: {report.certificate.schemes.join(' + ') || 'none'}</Muted>
          {report.certificate.certificates.map((c) => (
            <div key={c.sha256} className="mt-3 rounded-lg border border-stone-800 bg-black/25 p-4">
              <Facts
                items={[
                  ['Owner', c.subject],
                  ['Valid', `${c.valid_from} → ${c.valid_to}${c.expired ? ' (expired)' : ''}`],
                  ['Key', `${c.key_type} ${c.key_bits} bit · ${c.signature_hash.toUpperCase()}`],
                  ['Self-signed', c.self_signed ? 'Yes (normal for Android)' : 'No'],
                  ['Serial', c.serial],
                  ['SHA-256 fingerprint', c.sha256],
                ]}
              />
            </div>
          ))}
          <Section title="Findings">
            <FindingsList findings={of('certificate')} empty="Certificate looks fine." />
          </Section>
        </div>
      );

    case 'Behavior':
      return (
        <div>
          {!report.yara.available ? (
            <Muted>{report.yara.note ?? 'YARA scanning is not available on the server.'}</Muted>
          ) : (
            <Muted>{report.yara.rules_checked} behaviour rules checked, {report.yara.matches.length} matched.</Muted>
          )}
          <Section title="Matches">
            <FindingsList findings={of('yara')} empty="No behaviour rules matched." />
          </Section>
        </div>
      );

    case 'Report': {
      const download = () => {
        const blob = new Blob([JSON.stringify(scan, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${scan.package_name || 'scan'}-report.json`;
        link.click();
        URL.revokeObjectURL(link.href);
      };
      const counts = report.risk.finding_counts;
      return (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-stone-200">
              <AlertTriangle className="h-4 w-4" style={{ color }} />
              Score {scan.risk_score} · {scan.verdict} · {report.findings.length} findings
              <span className="text-xs text-stone-500">({counts.critical} critical, {counts.high} high, {counts.medium} medium, {counts.low} low)</span>
            </p>
            <button type="button" onClick={download} className="flex items-center gap-2 rounded-lg border border-red-800/60 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950/50">
              <Download className="h-3.5 w-3.5" /> Download JSON
            </button>
          </div>
          <Section title="All findings, worst first">
            <FindingsList findings={report.findings} empty="No findings at all." />
          </Section>
          {report.notes.length > 0 && <Muted>{report.notes.join(' ')}</Muted>}
        </div>
      );
    }

    default:
      return <Muted>Select a tab to see details.</Muted>;
  }
}
