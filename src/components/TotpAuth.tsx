import { Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { ApiError, saveSession } from '../auth/authApi';
import { totpApi } from '../api/totpApi';
import type { SignupResponse } from '../api/totpApi';
import GoogleSignInButton from './GoogleSignInButton';

type Step = 'login' | 'signup' | 'scan' | 'recovery';

const input =
  'w-full rounded-xl border border-stone-800/90 bg-[#0d0709]/80 px-4 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-red-500/80 focus:outline-none';
const primary =
  'flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60';

function goToDashboard() {
  window.history.pushState({}, '', '/dashboard'); // change if your dashboard route has another path
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** Login + Sign-up with an authenticator app, plus "Continue with Google". Use it on your /login page. */
export default function TotpAuth({ onSuccess = goToDashboard }: { onSuccess?: () => void }) {
  const [step, setStep] = useState<Step>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [setup, setSetup] = useState<SignupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const switchTo = (next: Step) => {
    setStep(next);
    setError('');
    setCode('');
    setPassword('');
  };

  const login = () =>
    run(async () => {
      const result = await totpApi.login(identifier.trim(), password, code.trim());
      saveSession(result.access_token, remember);
      onSuccess();
    });

  const signup = () =>
    run(async () => {
      setSetup(await totpApi.signup(username.trim(), email.trim(), password));
      switchTo('scan');
    });

  const confirm = () =>
    run(async () => {
      const result = await totpApi.confirm(email.trim(), code.trim());
      saveSession(result.access_token, remember);
      setRecoveryCodes(result.recovery_codes);
      switchTo('recovery');
    });

  const google = (credential: string) =>
    run(async () => {
      const result = await totpApi.google(credential);
      saveSession(result.access_token, remember);
      onSuccess();
    });

  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl border border-red-900/40 bg-[#0c0608]/80 p-6 text-stone-200 backdrop-blur-md">
      <h1 className="font-display text-xl font-bold text-white">
        {step === 'signup' ? 'Create account' : step === 'scan' ? 'Set up your authenticator' : step === 'recovery' ? 'Save your recovery codes' : 'Welcome back'}
      </h1>

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-800/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {step === 'login' && (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); login(); }}>
          <input className={input} placeholder="Username or email" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          <input className={input} type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <input className={input} inputMode="numeric" placeholder="6-digit code from your app (or recovery code)" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <label className="flex items-center gap-2 text-xs text-stone-400">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
          </label>
          <button className={primary} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Sign in</button>
        </form>
      )}

      {step === 'signup' && (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); signup(); }}>
          <input className={input} placeholder="Username (letters, numbers, _)" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          <input className={input} type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={input} type="password" placeholder="Password (min 8 characters)" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className={primary} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Continue</button>
        </form>
      )}

      {step === 'scan' && setup && (
        <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
          <p className="text-xs text-stone-400">
            1. Install Google Authenticator (or Authy / Microsoft Authenticator) on your phone.<br />
            2. Scan this QR code, or type the key by hand.<br />
            3. Enter the 6-digit code the app shows.
          </p>
          <div className="mx-auto w-fit rounded-xl bg-white p-3">
            <QRCodeSVG value={setup.otpauth_uri} size={168} />
          </div>
          <p className="break-all text-center font-mono text-[11px] text-stone-400">{setup.secret}</p>
          <input className={input} inputMode="numeric" placeholder="6-digit code" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <button className={primary} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Verify & create account</button>
        </form>
      )}

      {step === 'recovery' && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-stone-400">
            If you lose your phone, each of these one-time codes lets you sign in once. They are shown only now. Save them somewhere safe.
          </p>
          <ul className="grid grid-cols-2 gap-2 rounded-xl border border-stone-800 bg-black/30 p-3 font-mono text-sm text-white">
            {recoveryCodes.map((c) => (<li key={c}>{c}</li>))}
          </ul>
          <button type="button" className="text-xs text-red-400 underline" onClick={() => navigator.clipboard?.writeText(recoveryCodes.join('\n'))}>Copy all</button>
          <label className="flex items-center gap-2 text-xs text-stone-300">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I have saved these codes
          </label>
          <button className={primary} disabled={!saved} onClick={onSuccess}>Go to dashboard</button>
        </div>
      )}

      {(step === 'login' || step === 'signup') && (
        <>
          <div className="my-4 flex items-center gap-3 text-[11px] uppercase text-stone-600">
            <span className="h-px flex-1 bg-stone-800" />or<span className="h-px flex-1 bg-stone-800" />
          </div>
          <GoogleSignInButton onCredential={google} />
          <p className="mt-4 text-center text-xs text-stone-400">
            {step === 'login' ? (
              <>New here? <button className="text-red-400 underline" onClick={() => switchTo('signup')}>Create an account</button></>
            ) : (
              <>Already have an account? <button className="text-red-400 underline" onClick={() => switchTo('login')}>Sign in</button></>
            )}
          </p>
        </>
      )}
    </div>
  );
}
