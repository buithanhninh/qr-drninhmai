'use client';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useGoogleLogin } from '@react-oauth/google';

// Sign-in only asks Google for name + email (no warning screen, one click).
// Drive / Gmail permissions are requested separately, only when a feature needs them.

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

const TOKEN_KEY = 'google_access_token';
const SCOPE_KEY = 'google_access_scope';
const EXPIRY_KEY = 'google_access_expiry';

/** A cached Google access token that is still valid and covers `scope`, else null. */
export function getGoogleAccessToken(scope: string): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const scopes = (localStorage.getItem(SCOPE_KEY) || '').split(' ');
    const expiry = Number(localStorage.getItem(EXPIRY_KEY) || 0);
    // Keep a minute of margin so a request does not start with a token about to expire.
    if (!token || !scopes.includes(scope) || Date.now() > expiry - 60_000) return null;
    return token;
  } catch {
    return null;
  }
}

const CHANGE_EVENT = 'google-access-change';

export function clearGoogleAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SCOPE_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  // Expiry is time based, so re-check periodically.
  const timer = window.setInterval(onChange, 30_000);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.clearInterval(timer);
  };
}

/**
 * Asks Google for one extra permission (e.g. Drive) in a popup. `connect()` must be
 * called from a click handler so the popup is not blocked.
 */
export function useGoogleAccess(scope: string) {
  // null during SSR/hydration, the cached token afterwards.
  const token = useSyncExternalStore(subscribe, () => getGoogleAccessToken(scope), () => null);
  const [error, setError] = useState<string | null>(null);

  const login = useGoogleLogin({
    scope,
    include_granted_scopes: true,
    onSuccess: (res) => {
      if (!res.scope?.split(' ').includes(scope)) {
        setError('Bạn chưa cấp quyền cần thiết. Vui lòng thử lại và chọn "Cho phép".');
        return;
      }
      localStorage.setItem(TOKEN_KEY, res.access_token);
      localStorage.setItem(SCOPE_KEY, res.scope);
      localStorage.setItem(EXPIRY_KEY, String(Date.now() + (res.expires_in ?? 3600) * 1000));
      setError(null);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    onError: () => setError('Kết nối Google thất bại. Vui lòng thử lại.'),
  });

  const connect = useCallback(() => {
    setError(null);
    login();
  }, [login]);

  const reset = useCallback(() => clearGoogleAccessToken(), []);

  return { token, connect, reset, error };
}
