import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, InputHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { ARTWORK_ASSETS } from '../data/platformData';
import { MOTION_EASE } from '../utils/motionPresets';
import { ApiError, authApi, saveSession } from '../auth/authApi';
import { qrLogin, qrRegister } from '../api/qrAuthApi';
import type { QrSession } from '../api/qrAuthApi';
import QrAuth from '../components/QrAuth';
import RudravekshWordmark from '../components/RudravekshWordmark';

interface LoginSectionProps {
  onLoginSuccess: () => void;
}

type EyeMood = 'idle' | 'watching' | 'closed' | 'open';
type Step = 'form' | 'otp' | 'totp' | 'qr';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const EMPTY_OTP = Array<string>(OTP_LENGTH).fill('');

const STRENGTH_LABELS = ['Too short', 'Weak', 'Good', 'Strong'];
const STRENGTH_COLORS = ['#57534e', '#ef4444', '#f59e0b', '#34d399'];

const INPUT_CLASS =
  'w-full rounded-lg border border-stone-700/80 bg-[#14090c]/90 py-3 pl-10 text-sm text-stone-100 placeholder:text-stone-500 transition-all focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.18)] focus:outline-none';

// Password ki strength check karne ka simple function (0 se 3 tak)
function checkPasswordStrength(password: string): number {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10 && /\d/.test(password)) score++;
  if (/[A-Z]/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

// "varun@gmail.com" -> "v****@gmail.com" (safe if '@' is missing)
function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  return `${name[0]}${'*'.repeat(Math.max(name.length - 1, 2))}@${domain}`;
}

// Trinetra (Third Eye) jo typing ke hisab se react karti hai
function TrinetraEye({ mood, lookOffset }: { mood: EyeMood; lookOffset: number }) {
  const eyeOpenScale = { idle: 0.55, watching: 0.8, closed: 0.06, open: 1 }[mood];

  return (
    <svg viewBox="-40 -18 80 36" className="mx-auto h-9 w-20" aria-hidden="true">
      <motion.g animate={{ scaleY: eyeOpenScale }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
        <path d="M -34 0 Q 0 -22 34 0 Q 0 22 -34 0 Z" fill="#12070a" stroke="#ef4444" strokeWidth="2" />
        <motion.g
          animate={{ x: mood === 'watching' ? lookOffset : 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        >
          <circle r="8.5" fill="#ef4444" style={{ filter: `drop-shadow(0 0 ${mood === 'open' ? 10 : 5}px #fb923c)` }} />
          <circle r="3" fill="#fff4e6" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

// Icon wala input box
type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  icon: LucideIcon;
  children?: ReactNode;
};

function Field({ id, icon: Icon, children, ...inputProps }: FieldProps) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {inputProps.placeholder}
      </label>
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input id={id} {...inputProps} className={`${INPUT_CLASS} ${children ? 'pr-10' : 'pr-4'}`} />
      {children}
    </div>
  );
}

// 6 chhote boxes: auto-next, backspace aur paste teeno kaam karte hain
interface OtpBoxesProps {
  digits: string[];
  onChange: (digits: string[]) => void;
  focusKey: number;
  disabled: boolean;
}

function OtpBoxes({ digits, onChange, focusKey, disabled }: OtpBoxesProps) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    boxes.current[0]?.focus();
  }, [focusKey]);

  const setDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next);
    if (digit && index < OTP_LENGTH - 1) boxes.current[index + 1]?.focus();
  };

  const handleBackspace = (index: number, e: KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) boxes.current[index - 1]?.focus();
  };

  const handlePaste = (e: ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    onChange(Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? ''));
    boxes.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            boxes.current[index] = el;
          }}
          value={digit}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          onChange={(e) => setDigit(index, e.target.value)}
          onKeyDown={(e) => handleBackspace(index, e)}
          onFocus={(e) => e.target.select()}
          className="h-12 w-11 rounded-lg border border-stone-700/80 bg-[#14090c] text-center text-xl font-semibold text-white transition-all focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.2)] focus:outline-none disabled:opacity-60"
        />
      ))}
    </div>
  );
}

export default function LoginSection({ onLoginSuccess }: LoginSectionProps) {
  // Form fields
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // OTP / TOTP / QR step
  const [step, setStep] = useState<Step>('form');
  const [otpDigits, setOtpDigits] = useState<string[]>(EMPTY_OTP);
  const [tempToken, setTempToken] = useState<string | undefined>(undefined);
  const [qrSession, setQrSession] = useState<QrSession | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // UI state
  const [focusedField, setFocusedField] = useState<'text' | 'pass' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);

  const reduceMotion = useReducedMotion();

  // Trinetra ka mood
  let eyeMood: EyeMood = 'idle';
  if (step === 'otp' || step === 'totp' || step === 'qr') eyeMood = 'open';
  else if (focusedField === 'pass') eyeMood = showPassword ? 'open' : 'closed';
  else if (focusedField === 'text') eyeMood = 'watching';

  const typedLength = isRegisterMode ? email.length : identifier.length;
  const eyeLookOffset = Math.min(typedLength * 0.9, 18) - 9;
  const passwordStrength = checkPasswordStrength(password);

  // Resend ka countdown (sirf email OTP step ke liye)
  useEffect(() => {
    if (resendCooldown <= 0 || step !== 'otp') return;
    const timer = setTimeout(() => setResendCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown, step]);

  // Saare 6 digit bharte hi code khud verify ho jaata hai
  useEffect(() => {
    const code = otpDigits.join('');
    if ((step === 'otp' || step === 'totp') && code.length === OTP_LENGTH && !isLoading) {
      verifyCode(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpDigits]);

  const showError = (message: string) => {
    setErrorMessage(message);
    setShakeCount((count) => count + 1);
  };

  const getErrorMessage = (error: unknown) =>
    error instanceof Error ? error.message : 'Something went wrong. Please try again.';

  const validateForm = (): string => {
    if (isRegisterMode) {
      if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) return 'Username must be 3-30 letters, numbers or underscores.';
      if (!/^\S+@\S+\.\S+$/.test(email)) return 'Enter a valid email address.';
      if (password.length < 6) return 'Password must be at least 6 characters.';
    } else if (!identifier.trim() || password.length < 6) {
      return 'Enter your email or username and a password of at least 6 characters.';
    }
    return '';
  };

  const goToOtpStep = (emailForCode: string, message: string) => {
    setEmail(emailForCode);
    setOtpDigits(EMPTY_OTP);
    setResendCooldown(RESEND_SECONDS);
    setInfoMessage(message);
    setErrorMessage('');
    setStep('otp');
  };

  // Login ya Register button (QR Auth flow)
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoMessage('');

    const problem = validateForm();
    if (problem) return showError(problem);

    setErrorMessage('');
    setIsLoading(true);
    try {
      const session = isRegisterMode
        ? await qrRegister(username, email, password)
        : await qrLogin(identifier.trim(), password);
      setQrSession(session);
      setStep('qr');
    } catch (error) {
      const detail = error instanceof ApiError ? (error.detail as { code?: string; email?: string }) : null;
      if (detail?.code === 'EMAIL_NOT_VERIFIED' && detail.email) {
        goToOtpStep(detail.email, `Your email is not verified yet. We sent a code to ${maskEmail(detail.email)}.`);
      } else {
        showError(getErrorMessage(error));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const verifyCode = async (code: string) => {
    setErrorMessage('');
    setIsLoading(true);
    try {
      const result =
        step === 'totp'
          ? await authApi.verifyTotpLogin(code, tempToken)
          : await authApi.verifyOtp(email, code);

      saveSession(result.access_token, rememberMe);
      onLoginSuccess();
    } catch (error) {
      showError(getErrorMessage(error));
      setOtpDigits(EMPTY_OTP);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setErrorMessage('');
    try {
      await authApi.resendOtp(email);
      setResendCooldown(RESEND_SECONDS);
      setInfoMessage(`A new code was sent to ${maskEmail(email)}.`);
    } catch (error) {
      showError(getErrorMessage(error));
    }
  };

  const backToForm = () => {
    setStep('form');
    setQrSession(null);
    setOtpDigits(EMPTY_OTP);
    setTempToken(undefined);
    setErrorMessage('');
    setInfoMessage('');
  };

  // NOTE: abhi Google/GitHub button sirf demo hai
  const handleSocialLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess();
    }, 500);
  };

  const toggleMode = () => {
    setErrorMessage('');
    setInfoMessage('');
    setIsRegisterMode((prev) => !prev);
  };

  const cardTitle =
    step === 'qr'
      ? 'Scan to verify'
      : step === 'totp'
        ? 'Two-Factor Auth'
        : step === 'otp'
          ? 'Verify your email'
          : isRegisterMode
            ? 'Create Account'
            : 'Welcome Back';

  const cardSubtitle =
    step === 'qr'
      ? 'Confirm with your Google account'
      : step === 'totp'
        ? 'Enter the code from your authenticator app'
        : step === 'otp'
          ? 'Enter the code to activate your account'
          : isRegisterMode
            ? 'Register to start analyzing Android APKs'
            : 'Sign in to continue your journey';

  return (
    <section
      id="login"
      className="relative flex min-h-[calc(100vh-14rem)] items-center overflow-hidden bg-[#060405] py-16 lg:py-24"
    >
      {/* Background Image & Gradient */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <img
          src={ARTWORK_ASSETS.cyberWarrior}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-left opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060405]/50 via-[#060405]/80 to-[#060405]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060405] via-transparent to-[#060405]/60" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-4 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Side: Branding aur Mantra Chakra */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.65, ease: MOTION_EASE }}
            className="relative text-center lg:col-span-7"
          >
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 opacity-40 sm:h-[520px] sm:w-[520px]"
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
            >
              <defs>
                <path id="mantra-ring" d="M200,200 m-170,0 a170,170 0 1,1 340,0 a170,170 0 1,1 -340,0" />
              </defs>
              <circle cx="200" cy="200" r="185" fill="none" stroke="#7f1d1d" strokeDasharray="2 8" />
              <circle cx="200" cy="200" r="150" fill="none" stroke="#7f1d1d" strokeWidth="0.6" />
              <text fill="#ef4444" fontSize="17" letterSpacing="6">
                <textPath href="#mantra-ring">
                  ॐ नमः शिवाय · ॐ नमः शिवाय · ॐ नमः शिवाय · ॐ नमः शिवाय ·
                </textPath>
              </text>
            </motion.svg>

            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-red-500/70" />
              <span className="text-sm font-medium tracking-wider text-red-300/90">|| हर हर महादेव ||</span>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-red-500/70" />
            </div>

            <div className="mt-2 flex justify-center">
              <RudravekshWordmark variant="login" />
            </div>

            <h2 className="mt-4 font-display text-2xl font-bold leading-snug text-white sm:text-3xl [text-wrap:balance]">
              Join the Secure Side <br />
              of the Digital World
            </h2>

            <p className="mt-4 text-sm font-medium tracking-[0.14em] text-stone-300">
              Detect <span className="mx-1.5 text-red-500">·</span> Analyze{' '}
              <span className="mx-1.5 text-red-500">·</span> Investigate
            </p>
          </motion.div>

          {/* Right Side: Login / Register / QR / OTP / TOTP card */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: MOTION_EASE }}
            className="lg:col-span-5"
          >
            <motion.div
              key={shakeCount}
              animate={shakeCount && !reduceMotion ? { x: [0, -10, 10, -6, 6, 0] } : undefined}
              transition={{ duration: 0.4 }}
              className="relative mx-auto max-w-md overflow-hidden rounded-2xl p-px"
            >
              {/* Animated Fire Border */}
              <motion.span
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[200%] w-[200%] -translate-x-1/2 -translate-y-1/2"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, #ef4444 60deg, #fb923c 90deg, transparent 150deg, transparent 360deg)',
                }}
                animate={reduceMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
              />

              <div className="relative rounded-2xl bg-[#0c0608]/95 p-6 shadow-[0_0_60px_rgba(220,38,38,0.25)] backdrop-blur-md sm:p-8">
                <TrinetraEye mood={eyeMood} lookOffset={eyeLookOffset} />

                <div className="mt-2 text-center">
                  <AnimatePresence mode="wait">
                    <motion.h3
                      key={cardTitle}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="font-display text-2xl font-bold text-white"
                    >
                      {cardTitle}
                    </motion.h3>
                  </AnimatePresence>
                  <p className="mt-1 text-xs text-stone-400">{cardSubtitle}</p>
                </div>

                {step === 'qr' && qrSession ? (
                  <QrAuth
                    session={qrSession}
                    onBack={backToForm}
                    onSuccess={(token) => {
                      saveSession(token, rememberMe);
                      onLoginSuccess();
                    }}
                  />
                ) : step === 'otp' || step === 'totp' ? (
                  /* ───────── Step 2: Email OTP or TOTP ───────── */
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-4">
                    {infoMessage && (
                      <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-3 py-2 text-center text-xs text-stone-200">
                        {infoMessage}
                      </p>
                    )}

                    <OtpBoxes digits={otpDigits} onChange={setOtpDigits} focusKey={shakeCount} disabled={isLoading} />

                    <AnimatePresence>
                      {errorMessage && (
                        <motion.p
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          role="alert"
                          className="text-center text-xs text-red-400"
                        >
                          {errorMessage}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <motion.button
                      type="button"
                      disabled={isLoading || otpDigits.join('').length < OTP_LENGTH}
                      onClick={() => verifyCode(otpDigits.join(''))}
                      whileTap={{ scale: 0.98 }}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 to-red-500 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)] disabled:opacity-60"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Verifying…</span>
                        </>
                      ) : (
                        <>
                          <span>Verify &amp; continue</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </motion.button>

                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={backToForm}
                        className="flex items-center gap-1 text-stone-400 hover:text-stone-200"
                      >
                        <ArrowLeft className="h-3 w-3" /> Back
                      </button>

                      {step === 'otp' &&
                        (resendCooldown > 0 ? (
                          <span className="text-stone-500">Resend code in {resendCooldown}s</span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleResend}
                            className="font-medium text-red-400 hover:text-red-300"
                          >
                            Resend code
                          </button>
                        ))}
                    </div>
                  </motion.div>
                ) : (
                  /* ───────── Step 1: Login / Register form ───────── */
                  <>
                    <form onSubmit={handleFormSubmit} className="mt-6 space-y-4" noValidate>
                      {isRegisterMode ? (
                        <>
                          <Field
                            id="register-username"
                            icon={User}
                            placeholder="Username"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onFocus={() => setFocusedField('text')}
                            onBlur={() => setFocusedField(null)}
                          />
                          <Field
                            id="register-email"
                            icon={Mail}
                            type="email"
                            placeholder="Email address"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onFocus={() => setFocusedField('text')}
                            onBlur={() => setFocusedField(null)}
                          />
                        </>
                      ) : (
                        <Field
                          id="login-identifier"
                          icon={User}
                          placeholder="Email or Username"
                          autoComplete="username"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          onFocus={() => setFocusedField('text')}
                          onBlur={() => setFocusedField(null)}
                        />
                      )}

                      <div>
                        <Field
                          id="login-password"
                          icon={Lock}
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Password"
                          autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onFocus={() => setFocusedField('pass')}
                          onBlur={() => setFocusedField(null)}
                        >
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </Field>

                        {/* Password Strength Indicator (Tripundra lines) */}
                        {isRegisterMode && password && (
                          <div className="mt-2 flex items-center gap-3" aria-live="polite">
                            <div className="flex flex-1 flex-col gap-[3px]">
                              {[0, 1, 2].map((index) => (
                                <motion.span
                                  key={index}
                                  className="block h-[3px] origin-left rounded-full"
                                  animate={{
                                    scaleX: index < passwordStrength ? 1 : 0.15,
                                    backgroundColor:
                                      index < passwordStrength ? STRENGTH_COLORS[passwordStrength] : '#292524',
                                  }}
                                />
                              ))}
                            </div>
                            <span
                              className="w-16 text-right text-[11px]"
                              style={{ color: STRENGTH_COLORS[passwordStrength] }}
                            >
                              {STRENGTH_LABELS[passwordStrength]}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Remember Me & Forgot Password */}
                      <div className="flex items-center justify-between text-xs">
                        <label className="flex cursor-pointer items-center gap-2 text-stone-300">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-3.5 w-3.5 accent-red-600"
                          />
                          <span>Remember me</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setErrorMessage('');
                            setInfoMessage('Password reset instructions can be requested via support@rudraveksh.in.');
                          }}
                          className="font-medium text-red-400 hover:text-red-300"
                        >
                          Forgot password?
                        </button>
                      </div>

                      {/* Error & Info Messages */}
                      <AnimatePresence>
                        {errorMessage && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            role="alert"
                            className="text-xs text-red-400"
                          >
                            {errorMessage}
                          </motion.p>
                        )}
                      </AnimatePresence>

                      {infoMessage && (
                        <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-stone-200">
                          {infoMessage}
                        </p>
                      )}

                      {/* Submit Button */}
                      <motion.button
                        type="submit"
                        disabled={isLoading}
                        whileHover={{ y: -1, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-red-700 to-red-500 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(220,38,38,0.45)] disabled:opacity-80"
                      >
                        {!reduceMotion && !isLoading && (
                          <motion.span
                            aria-hidden="true"
                            className="absolute inset-y-0 w-10 -skew-x-12 bg-white/25 blur-sm"
                            animate={{ left: ['-20%', '120%'] }}
                            transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2.4 }}
                          />
                        )}

                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Generating QR…</span>
                          </>
                        ) : (
                          <>
                            <span className="relative">{isRegisterMode ? 'Create account' : 'Login'}</span>
                            <ArrowRight className="relative h-4 w-4" />
                          </>
                        )}
                      </motion.button>
                    </form>

                    {/* Divider */}
                    <div className="my-5 flex items-center gap-3 text-xs text-stone-500">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-stone-700" />
                      <span>or</span>
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-stone-700" />
                    </div>

                    {/* Social Login Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      {['Google', 'GitHub'].map((provider) => (
                        <motion.button
                          key={provider}
                          type="button"
                          disabled={isLoading}
                          whileHover={{ y: -2 }}
                          onClick={handleSocialLogin}
                          className="rounded-lg border border-stone-700/80 bg-[#14090c] px-3 py-2.5 text-xs font-medium text-stone-200 transition-colors hover:border-red-500/60 hover:text-white hover:shadow-[0_0_14px_rgba(220,38,38,0.25)] disabled:opacity-60"
                        >
                          Continue with {provider}
                        </motion.button>
                      ))}
                    </div>

                    {/* Toggle Login / Register */}
                    <p className="mt-5 text-center text-xs text-stone-400">
                      {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}{' '}
                      <button
                        type="button"
                        onClick={toggleMode}
                        className="font-semibold text-red-400 hover:text-red-300"
                      >
                        {isRegisterMode ? 'Login' : 'Register now'}
                      </button>
                    </p>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
