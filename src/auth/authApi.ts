/* Talks to the FastAPI backend. Put this file in src/auth/ */

export const API_URL = (import.meta.env.VITE_API_URL ?? 'https://rudraveksh-backend.onrender.com').replace(/\/+$/, '');
const TOKEN_KEY = 'rudraveksh_token';

export interface AuthUser {
  id: string | number;
  username: string;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  user: AuthUser;
}

export interface TotpSetupResponse {
  email: string;
  secret: string;
  otpauth_uri: string;
}

export interface LoginStepResponse {
  access_token?: string;
  user?: AuthUser;
  requires_totp?: boolean;
  temp_token?: string;
  message?: string;
}

export interface QrSession {
  session_id: string;
  qr_token: string;
  expires_in: number;
}

/* /qr/login: verified user ko seedha token, warna QR session */
export type QrLoginResponse = AuthResponse | QrSession;

export interface QrStatus {
  status: 'pending' | 'verified' | 'rejected' | 'used' | 'expired';
  otp?: string;
}

interface ValidationErrorItem {
  msg?: string;
  loc?: Array<string | number>;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function extractErrorMessage(detail: unknown): string {
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = (detail as ValidationErrorItem[])
      .map((item) => {
        if (!item?.msg) return '';
        const field = Array.isArray(item.loc) && item.loc.length > 0 ? String(item.loc[item.loc.length - 1]) : '';
        return field && field !== 'body' ? `${field}: ${item.msg}` : item.msg;
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join(', ');
    }
  }

  if (detail && typeof detail === 'object' && 'message' in detail) {
    const msg = (detail as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) {
      return msg;
    }
  }

  return 'Please check the details you entered.';
}

export async function request<T>(
  path: string,
  body?: unknown,
  token?: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = body !== undefined ? 'POST' : 'GET',
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the backend running?', null);
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const detail = data && typeof data === 'object' && 'detail' in data ? (data as { detail?: unknown }).detail : data;
    const message = extractErrorMessage(detail);
    throw new ApiError(response.status, message, detail);
  }

  return data as T;
}

export const authApi = {
  // Email / OTP Auth
  register: (username: string, email: string, password: string) =>
    request<{ message: string; email: string }>('/auth/register', { username, email, password }),

  verifyOtp: (email: string, otp: string) =>
    request<AuthResponse>('/auth/verify-otp', { email, otp }),

  resendOtp: (email: string) =>
    request<{ message: string }>('/auth/resend-otp', { email }),

  login: (identifier: string, password: string) =>
    request<LoginStepResponse>('/auth/login', { identifier, password }),

  me: (token: string) =>
    request<AuthUser>('/auth/me', undefined, token, 'GET'),

  // Authenticator app (TOTP)
  totpSignup: (username: string, email: string, password: string) =>
    request<TotpSetupResponse>('/auth/totp/signup', { username, email, password }),

  totpConfirm: (email: string, code: string) =>
    request<AuthResponse & { recovery_codes: string[] }>('/auth/totp/confirm', { email, code }),

  totpLogin: (identifier: string, password: string, code: string) =>
    request<AuthResponse>('/auth/totp/login', { identifier, password, code }),

  // QR + Google verification
  qrRegister: (username: string, email: string, password: string) =>
    request<QrSession>('/qr/register', { username, email, password }),

  qrLogin: (identifier: string, password: string) =>
    request<QrLoginResponse>('/qr/login', { identifier, password }),

  qrScan: (token: string, id_token: string) =>
    request<{ ok: boolean }>('/qr/scan', { token, id_token }),

  qrStatus: (sessionId: string) =>
    request<QrStatus>(`/qr/status/${encodeURIComponent(sessionId)}`),

  qrConfirm: (session_id: string, otp: string) =>
    request<AuthResponse>('/qr/confirm', { session_id, otp }),

  // Google Sign-In
  googleLogin: (credential: string) =>
    request<AuthResponse>('/auth/google', { credential }),
};

/* Session: "Remember me" keeps the token after the browser closes, otherwise only this tab */
export function saveSession(token: string, remember: boolean) {
  clearSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}