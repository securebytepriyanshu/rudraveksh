import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { FormEvent, InputHTMLAttributes, ReactNode } from 'react';
import { qrRegister } from '../api/qrAuthApi';
import type { QrSession } from '../api/qrAuthApi';
import { totpApi } from '../api/totpApi';
import GoogleSignInButton from '../components/GoogleSignInButton';
import QrAuth from '../components/QrAuth';
import RudravekshWordmark from '../components/RudravekshWordmark';
import { ARTWORK_ASSETS } from '../data/platformData';
import { ApiError, authApi, saveSession } from './authApi';

// Flow: form -> (qr | totp) -> dashboard
type Step = 'form' | 'qr' | 'totp';

const HEADINGS = {
  login: ['Welcome Back', 'Sign in to continue your journey'],
  register: ['Create Account', 'Register to start analyzing Android APKs'],
  qr: ['Scan to verify', 'Confirm with your Google account'],
  totp: ['Two-Factor Auth', 'Enter the code from your authenticator app'],
};
const STRENGTH = ['Too short', 'Weak', 'Good', 'Strong'];
const BUTTON =
  'flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 to-red-500 py-3 text-sm font-semibold text-white disabled:opacity-60';

// Password strength 0 se 3
const strength = (p: string) =>
  Number(p.length >= 6) + Number(p.length >= 10 && /\d/.test(p)) + Number(/[A-Z]/.test(p) && /[^A-Za-z0-9]/.test(p));

// Icon wala input
type FieldProps = InputHTMLAttributes<HTMLInputElement> & { icon: LucideIcon; children?: ReactNode };

function Field({ icon: Icon, children, ...props }: FieldProps) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        aria-label={props.placeholder}
        {...props}
        className="w-full rounded-lg border border-stone-700/80 bg-[#14090c]/90 py-3 pl-10 pr-10 text-sm text-stone-100 placeholder:text-stone-500 focus:border-red-500 focus:outline-none"
      />
      {children}
    </div>
  );
}

export default function LoginSection({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [form, setForm] = useState({ identifier: '', username: '', email: '', password: '', code: '' });
  const [step, setStep] = useState<Step>('form');
  const [isRegister, setIsRegister] = useState(false);
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [qrSession, setQrSession] = useState<QrSession | null>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const reduceMotion = useReducedMotion();

  const [title, subtitle] = HEADINGS[step === 'form' ? (isRegister ? 'register' : 'login') : step];

  // input ka name hi state ki key hai
  const bind = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm((old) => ({ ...old, [name]: e.target.value })),
  });

  const finish = (token: string) => {
    saveSession(token, remember);
    onLoginSuccess();
  };

  // Har API call ke liye ek hi loading + error handling
  const run = async (task: () => Promise<void>) => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await task();
    } catch (e) {
      const code = e instanceof ApiError ? (e.detail as { code?: string } | null)?.code : undefined;
      if (code === 'TOTP_REQUIRED') setStep('totp');
      else setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  // Galti ho to message, warna ''
  const problem = () => {
    if (form.password.length < 6) return 'Password must be at least 6 characters.';
    if (!isRegister) return form.identifier.trim() ? '' : 'Enter your email or username.';
    if (!/^[A-Za-z0-9_]{3,30}$/.test(form.username)) return 'Username must be 3-30 letters, numbers or underscores.';
    return /^\S+@\S+\.\S+$/.test(form.email) ? '' : 'Enter a valid email address.';
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const message = problem();
    if (message) return setError(message);

    run(async () => {
      if (isRegister) {
        setQrSession(await qrRegister(form.username, form.email, form.password));
      } else {
        const res = await authApi.qrLogin(form.identifier.trim(), form.password);
        if ('access_token' in res) return finish(res.access_token); // verified user: seedha andar
        setQrSession(res as unknown as QrSession);
      }
      setStep('qr');
    });
  };

  // 6-digit code ya recovery code
  const verifyTotp = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const res = await totpApi.login(form.identifier.trim(), form.password, form.code.trim());
      finish(res.access_token);
    });
  };

  const google = (credential: string) =>
    run(async () => finish((await totpApi.google(credential)).access_token));

  const back = () => {
    setStep('form');
    setQrSession(null);
    setError('');
    setForm((old) => ({ ...old, code: '' }));
  };

  const toggleMode = () => {
    setIsRegister((old) => !old);
    setError('');
    setInfo('');
  };

  const errorText = error && <p role="alert" className="text-center text-xs text-red-400">{error}</p>;
  const spinner = loading && <Loader2 className="h-4 w-4 animate-spin" />;

  return (
    <section id="login" className="relative flex min-h-[calc(100vh-14rem)] items-center overflow-hidden bg-[#060405] py-16">
      <img src={ARTWORK_ASSETS.cyberWarrior} alt="" className="absolute inset-0 h-full w-full object-cover object-left opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060405]/50 via-[#060405]/80 to-[#060405]" />

      <div className="relative mx-auto grid w-full max-w-[1320px] items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
        <div className="relative isolate text-center lg:col-span-7">
          {/* Ghoomta hua mantra chakra */}
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-40 sm:h-[520px] sm:w-[520px]">
            <motion.svg
              viewBox="0 0 400 400"
              className="h-full w-full"
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
            >
              <defs>
                <path id="mantra-ring" d="M200,200 m-170,0 a170,170 0 1,1 340,0 a170,170 0 1,1 -340,0" />
              </defs>
              <circle cx="200" cy="200" r="185" fill="none" stroke="#7f1d1d" strokeDasharray="2 8" />
              <circle cx="200" cy="200" r="150" fill="none" stroke="#7f1d1d" strokeWidth="0.6" />
              <text fill="#ef4444" fontSize="17" letterSpacing="6">
                <textPath href="#mantra-ring">ॐ नमः शिवाय · ॐ नमः शिवाय · ॐ नमः शिवाय · ॐ नमः शिवाय ·</textPath>
              </text>
            </motion.svg>
          </div>

          <p className="text-sm tracking-wider text-red-300">|| हर हर महादेव ||</p>
          <div className="mt-2 flex justify-center">
            <RudravekshWordmark variant="login" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">
            Join the Secure Side <br /> of the Digital World
          </h2>
          <p className="mt-4 text-sm tracking-[0.14em] text-stone-300">Detect · Analyze · Investigate</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mx-auto w-full max-w-md overflow-hidden rounded-2xl p-px lg:col-span-5"
        >
          {/* Ghoomta hua fire border */}
          <div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[200%] w-[200%] -translate-x-1/2 -translate-y-1/2">
            <motion.div
              className="h-full w-full"
              style={{ background: 'conic-gradient(transparent 0deg, #ef4444 60deg, #fb923c 90deg, transparent 150deg)' }}
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            />
          </div>

          <div className="relative rounded-2xl bg-[#0c0608]/95 p-6 shadow-[0_0_60px_rgba(220,38,38,0.25)] sm:p-8">
          <h3 className="text-center font-display text-2xl font-bold text-white">{title}</h3>
          <p className="mt-1 text-center text-xs text-stone-400">{subtitle}</p>

          {step === 'qr' && qrSession && <QrAuth session={qrSession} onBack={back} onSuccess={finish} />}

          {step === 'totp' && (
            <form onSubmit={verifyTotp} className="mt-6 space-y-4">
              <Field icon={Lock} placeholder="6-digit code or recovery code" autoComplete="one-time-code" required {...bind('code')} />
              {errorText}
              <button type="submit" disabled={loading} className={BUTTON}>{spinner}Verify</button>
              <button type="button" onClick={back} className="flex items-center gap-1 text-xs text-stone-400">
                <ArrowLeft className="h-3 w-3" /> Back
              </button>
            </form>
          )}

          {step === 'form' && (
            <>
              <form onSubmit={submit} noValidate className="mt-6 space-y-4">
                {isRegister ? (
                  <>
                    <Field icon={User} placeholder="Username" autoComplete="username" {...bind('username')} />
                    <Field icon={Mail} type="email" placeholder="Email address" autoComplete="email" {...bind('email')} />
                  </>
                ) : (
                  <Field icon={User} placeholder="Email or Username" autoComplete="username" {...bind('identifier')} />
                )}

                <Field
                  icon={Lock}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  {...bind('password')}
                >
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((old) => !old)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </Field>
                {isRegister && form.password && (
                  <p className="text-right text-[11px] text-stone-400">{STRENGTH[strength(form.password)]}</p>
                )}

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-stone-300">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-red-600" />
                    Remember me
                  </label>
                  <button type="button" className="text-red-400" onClick={() => setInfo('Password reset: support@rudraveksh.in')}>
                    Forgot password?
                  </button>
                </div>

                {errorText}
                {info && <p className="text-xs text-stone-300">{info}</p>}

                <button type="submit" disabled={loading} className={BUTTON}>
                  {spinner}
                  {isRegister ? 'Create account' : 'Login'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="my-4 text-center text-xs text-stone-500">or</p>
              <GoogleSignInButton onCredential={google} />

              <p className="mt-5 text-center text-xs text-stone-400">
                {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                <button type="button" onClick={toggleMode} className="font-semibold text-red-400">
                  {isRegister ? 'Login' : 'Register now'}
                </button>
              </p>
            </>
          )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}