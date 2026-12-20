import { useEffect, useRef } from 'react';

interface GoogleId {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

/** Official "Sign in with Google" button. Calls onCredential with the Google ID token. */
export default function GoogleSignInButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const latest = useRef(onCredential);
  latest.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return;
    const render = () => {
      const google = window.google?.accounts.id;
      if (!google || !holder.current) return;
      google.initialize({ client_id: CLIENT_ID, callback: (r) => latest.current(r.credential) });
      google.renderButton(holder.current, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 300 });
    };
    if (window.google?.accounts.id) {
      render();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = render;
    document.head.appendChild(script);
  }, []);

  if (!CLIENT_ID) {
    return <p className="text-center text-xs text-stone-500">Google sign-in is not configured (VITE_GOOGLE_CLIENT_ID).</p>;
  }
  return <div ref={holder} className="flex min-h-[44px] justify-center" />;
}
