import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ApiError, getToken } from '../auth/authApi';
import { dynamicApi } from '../api/dynamicApi';

/** "Download PDF report" button. Use it in the Reports section, scan history rows and the Report tab. */
export default function ReportButton({ scanId, className = '' }: { scanId: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const download = async () => {
    const token = getToken();
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      await dynamicApi.downloadPdf(scanId, token);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Download failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className={`inline-flex items-center gap-2 rounded-lg border border-red-800/60 bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-200 transition-colors hover:bg-red-900/50 disabled:opacity-60 ${className}`}
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
        {busy ? 'Generating…' : 'PDF report'}
      </button>
      {error && <span className="mt-1 text-[11px] text-red-400">{error}</span>}
    </span>
  );
}