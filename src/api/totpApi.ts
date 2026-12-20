/* API calls for authenticator-app login and Google login. Put this file in src/auth/ (next to authApi.ts) */
import { request } from '../auth/authApi';
import type { AuthUser } from '../auth/authApi';

export interface SessionResponse {
  access_token: string;
  user: AuthUser;
}

export interface SignupResponse {
  email: string;
  secret: string;
  otpauth_uri: string;
}

export const totpApi = {
  signup: (username: string, email: string, password: string) =>
    request<SignupResponse>('/auth/totp/signup', { username, email, password }),

  /** Finishes sign-up with the first code from the authenticator app. recovery_codes are shown only once. */
  confirm: (email: string, code: string) =>
    request<SessionResponse & { recovery_codes: string[] }>('/auth/totp/confirm', { email, code }),

  /** `code` = 6-digit app code, or a recovery code */
  login: (identifier: string, password: string, code: string) =>
    request<SessionResponse>('/auth/totp/login', { identifier, password, code }),

  google: (credential: string) => request<SessionResponse>('/auth/google', { credential }),
};
