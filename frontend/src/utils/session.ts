// Session helpers shared by every page that talks to /api/qrcodes.
//
// Visitors do not need an account: the first time they save a QR code we create an
// anonymous "guest" account and keep its long-lived token in this browser
// (qr_guest_token). Signing in later moves those projects into the real account.

const TOKEN_KEY = 'qr_token';
const USER_KEY = 'qr_user';
const GUEST_TOKEN_KEY = 'qr_guest_token';

export interface SessionUser {
  id: number;
  email?: string;
  name: string;
  role: string;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getAccountToken(): string | null {
  return read(TOKEN_KEY) && read(USER_KEY) ? read(TOKEN_KEY) : null;
}

export function getAccountUser(): SessionUser | null {
  if (!getAccountToken()) return null;
  try {
    return JSON.parse(read(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function getGuestToken(): string | null {
  return read(GUEST_TOKEN_KEY);
}

/** The token to send with /api/qrcodes calls: the signed-in account, else the guest session. */
export function getAuthToken(): string | null {
  return getAccountToken() ?? getGuestToken();
}

export function isGuestSession(): boolean {
  return !getAccountToken() && !!getGuestToken();
}

export function clearAccount() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function clearGuest() {
  localStorage.removeItem(GUEST_TOKEN_KEY);
}

let pendingGuest: Promise<string | null> | null = null;

/** Returns a token for saving, creating a guest session on first use. */
export async function ensureAuthToken(): Promise<string | null> {
  const existing = getAuthToken();
  if (existing) return existing;
  pendingGuest ??= (async () => {
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      if (!res.ok) return null;
      const data = await res.json();
      if (typeof data?.token !== 'string') return null;
      localStorage.setItem(GUEST_TOKEN_KEY, data.token);
      return data.token as string;
    } catch {
      return null;
    } finally {
      pendingGuest = null;
    }
  })();
  return pendingGuest;
}

/**
 * Stores a successful login and moves any guest projects into the account.
 * Returns how many projects were moved.
 */
/**
 * Moves the guest projects of this browser into the signed-in account.
 * Safe to call repeatedly; returns how many projects were moved.
 */
export async function mergeGuestInto(accountToken: string): Promise<number> {
  const guestToken = getGuestToken();
  if (!guestToken) return 0;
  try {
    const res = await fetch('/api/auth/merge-guest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accountToken}` },
      body: JSON.stringify({ guestToken }),
    });
    if (res.ok) {
      clearGuest();
      const body = await res.json().catch(() => null);
      return typeof body?.merged === 'number' ? body.merged : 0;
    }
    // An invalid/expired guest token can never be merged; drop it instead of retrying forever.
    if (res.status === 400) clearGuest();
  } catch {
    /* keep the guest token so a later visit retries */
  }
  return 0;
}

/**
 * Stores a successful login and moves any guest projects into the account.
 * Returns how many projects were moved.
 */
export async function completeLogin(data: { token: string; user: SessionUser }): Promise<number> {
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return mergeGuestInto(data.token);
}

/** Where to go after login: a same-origin path from ?next=, else the projects page. */
export function postLoginPath(): string {
  try {
    const next = new URLSearchParams(window.location.search).get('next');
    if (next && next.startsWith('/')) {
      // Resolve like the browser will (it strips tabs/newlines, so '/\t/evil.com' becomes '//evil.com').
      const url = new URL(next, window.location.origin);
      if (url.origin === window.location.origin) return url.pathname + url.search + url.hash;
    }
  } catch {
    /* ignore */
  }
  return '/dashboard';
}
