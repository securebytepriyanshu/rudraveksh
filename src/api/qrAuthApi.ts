const BASE = import.meta.env.BACKEND_URL ?? 'https://rudraveksh-backend.onrender.com';

export interface QrSession {
  session_id: string;
  qr_token: string;
  expires_in: number;
}

async function post(path: string, body: unknown) {
  const r = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const d = data.detail;
    throw new Error(typeof d === 'string' ? d : d?.[0]?.msg ?? 'Something went wrong.');
  }
  return data;
}

export const qrRegister = (username: string, email: string, password: string): Promise<QrSession> =>
  post('/qr/register', { username, email, password });
export const qrLogin = (identifier: string, password: string): Promise<QrSession> =>
  post('/qr/login', { identifier, password });
export const qrScan = (token: string, id_token: string) => post('/qr/scan', { token, id_token });
export const qrConfirm = (session_id: string, otp: string): Promise<{ access_token: string }> =>
  post('/qr/confirm', { session_id, otp });
export const qrStatus = async (sid: string): Promise<{ status: string; otp?: string }> =>
  (await fetch(`${BASE}/qr/status/${sid}`)).json();