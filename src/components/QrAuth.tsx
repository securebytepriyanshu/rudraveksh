import { ArrowLeft, Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { qrConfirm, qrStatus } from '../api/qrAuthApi';
import type { QrSession } from '../api/qrAuthApi';

interface QrAuthProps {
  session: QrSession;
  onSuccess: (accessToken: string) => void;
  onBack: () => void;
}

export default function QrAuth({ session, onSuccess, onBack }: QrAuthProps) {
  const [status, setStatus] = useState('pending');
  const [otp, setOtp] = useState('');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status !== 'pending') return;
    const id = setInterval(async () => {
      const r = await qrStatus(session.session_id);
      setStatus(r.status);
      if (r.otp) setOtp(r.otp);
    }, 2000);
    return () => clearInterval(id);
  }, [session.session_id, status]);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const r = await qrConfirm(session.session_id, input);
      onSuccess(r.access_token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setInput('');
    } finally {
      setLoading(false);
    }
  };

  // Phone ko laptop ka address chahiye, localhost nahi. .env mein VITE_PUBLIC_URL do.
  const base = import.meta.env.VITE_PUBLIC_URL ?? window.location.origin;
  const url = `${base}/qr-verify?token=${session.qr_token}`;

  return (
    <div className="mt-6 space-y-4 text-center">
      {status === 'pending' && (
        <>
          <div className="mx-auto w-fit rounded-xl bg-white p-3">
            <QRCodeSVG value={url} size={190} />
          </div>
          <p className="text-xs text-stone-300">
            Phone se scan karo aur usi Google account se sign in karo jisse register kiya tha.
          </p>
        </>
      )}

      {status === 'rejected' && (
        <p className="text-sm text-red-400">Galat Google account. Wapas jaakar naya QR banao.</p>
      )}
      {status === 'expired' && <p className="text-sm text-red-400">QR expire ho gaya. Dobara try karo.</p>}

      {status === 'verified' && (
        <>
          <p className="text-xs text-stone-300">Google verify ho gaya. Ye code daalo:</p>
          <p className="font-display text-3xl font-bold tracking-[0.4em] text-white">{otp}</p>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit code"
            className="w-full rounded-lg border border-stone-700/80 bg-[#14090c] py-3 text-center text-lg tracking-widest text-white focus:border-red-500 focus:outline-none"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button
            type="button"
            disabled={loading || input.length < 6}
            onClick={submit}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 to-red-500 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & continue'}
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-xs text-stone-400 hover:text-stone-200"
      >
        <ArrowLeft className="h-3 w-3" /> Back
      </button>
    </div>
  );
}