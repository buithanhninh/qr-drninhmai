// Session helpers shared by every page that talks to the API.
//
// Visitors do not need an account: the first time they save a QR code we create an
// anonymous "guest" account and keep its long-lived token in this browser
// (qr_guest_token). Signing in later moves those projects into the real account.
//
// Tokens are JWTs; their `exp` is read here so an expired token counts as signed out.
// Both kinds slide: a token close to expiry is exchanged for a fresh one (once per page load).

export const TOKEN_KEY = 'qr_token';
export const USER_KEY = 'qr_user';
export const GUEST_TOKEN_KEY = 'qr_guest_token';
/** Set when this browser's guest session stopped working, so the UI can say so. */
export const GUEST_EXPIRED_KEY = 'qr_guest_expired';
/** Read by the dashboard to show "signed in, N projects moved". */
const MERGED_KEY = 'qr_merged';
export const SESSION_CHANGE_EVENT = 'qr-session-change';

const DAY = 24 * 60 * 60 * 1000;
/** Refresh when less than this is left (and less than half of the token's lifetime). */
const REFRESH_WINDOW = 30 * DAY;

export interface SessionUser {
  id: number;
  email?: string;
  name: string;
  role: string;
}

/** 'none': never had a guest session; 'active': usable; 'expired': it ran out or was rejected. */
export type GuestSessionState = 'none' | 'active' | 'expired';

export interface Session {
  /** The signed-in account, or null (guests and visitors). */
  user: SessionUser | null;
  token: string | null;
  guest: GuestSessionState;
}

/** localStorage read that never throws (null when unavailable). */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode, blocked): the session just does not persist */
  }
}

function notify() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

interface JwtTimes { exp: number | null; iat: number | null }

/** `exp` / `iat` of a JWT in milliseconds (no signature check: the server does that). */
function jwtTimes(token: string): JwtTimes {
  try {
    const part = token.split('.')[1];
    if (!part) return { exp: null, iat: null };
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    const payload = JSON.parse(json) as { exp?: unknown; iat?: unknown; nbf?: unknown };
    const ms = (v: unknown) => (typeof v === 'number' ? v * 1000 : null);
    return { exp: ms(payload.exp), iat: ms(payload.iat) ?? ms(payload.nbf) };
  } catch {
    return { exp: null, iat: null };
  }
}

/** True when the token is malformed or past its expiry. */
export function isTokenExpired(token: string, now = Date.now()): boolean {
  const { exp } = jwtTimes(token);
  return exp === null || exp <= now;
}

export function getAccountToken(): string | null {
  const token = readStorage(TOKEN_KEY);
  if (!token || !readStorage(USER_KEY) || isTokenExpired(token)) return null;
  return token;
}

export function getAccountUser(): SessionUser | null {
  if (!getAccountToken()) return null;
  try {
    return JSON.parse(readStorage(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

/** The guest token if it is still valid. */
export function getGuestToken(): string | null {
  const token = readStorage(GUEST_TOKEN_KEY);
  return token && !isTokenExpired(token) ? token : null;
}

/**
 * Whether this browser has a working guest session. 'expired' means the projects saved
 * as a guest can no longer be opened from here: show a clear notice instead of an empty list.
 */
export function getGuestSessionState(): GuestSessionState {
  if (getGuestToken()) return 'active';
  if (readStorage(GUEST_TOKEN_KEY) || readStorage(GUEST_EXPIRED_KEY)) return 'expired';
  return 'none';
}

/** Call when the API answers 401 to the guest token: drops it and remembers it for the notice. */
export function markGuestSessionExpired() {
  write(GUEST_TOKEN_KEY, null);
  write(GUEST_EXPIRED_KEY, new Date().toISOString());
  notify();
}

/** Hides the "guest session expired" notice (after the user has seen it or signed in). */
export function dismissGuestExpired() {
  write(GUEST_EXPIRED_KEY, null);
  notify();
}

/** The token to send with /api/qrcodes calls: the signed-in account, else the guest session. */
export function getAuthToken(): string | null {
  return getAccountToken() ?? getGuestToken();
}

export function isGuestSession(): boolean {
  return !getAccountToken() && !!getGuestToken();
}

export function clearAccount() {
  write(TOKEN_KEY, null);
  write(USER_KEY, null);
  notify();
}

export function clearGuest() {
  write(GUEST_TOKEN_KEY, null);
  notify();
}

let pendingGuest: Promise<string | null> | null = null;

/** Returns a token for saving, creating a guest session on first use. */
export async function ensureAuthToken(): Promise<string | null> {
  const existing = getAuthToken();
  if (existing) return existing;
  pendingGuest ??= (async () => {
    try {
      // A stored but expired guest token is replaced: keep the notice that it expired.
      if (readStorage(GUEST_TOKEN_KEY)) write(GUEST_EXPIRED_KEY, new Date().toISOString());
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      if (!res.ok) return null;
      const data = await res.json();
      if (typeof data?.token !== 'string') return null;
      write(GUEST_TOKEN_KEY, data.token);
      notify();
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
 * Stores a successful login (any method) and moves any guest projects into the account.
 * Leaves the result in sessionStorage 'qr_merged' for the dashboard banner.
 * Returns how many projects were moved.
 */
export async function completeLogin(data: { token: string; user: SessionUser }): Promise<number> {
  write(TOKEN_KEY, data.token);
  write(USER_KEY, JSON.stringify(data.user));
  // Signing in is the answer to "your guest session expired".
  write(GUEST_EXPIRED_KEY, null);
  notify();
  const merged = await mergeGuestInto(data.token);
  try {
    sessionStorage.setItem(MERGED_KEY, String(merged));
  } catch {
    /* banner only */
  }
  return merged;
}

/** Signs the account out on every device (all its tokens stop working), then locally. */
export async function logoutEverywhere(): Promise<boolean> {
  const token = getAccountToken();
  if (!token) return false;
  try {
    const res = await fetch('/api/auth/logout-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok && res.status !== 401) return false;
  } catch {
    return false;
  }
  clearAccount();
  return true;
}

function shouldRefresh(token: string, now: number): boolean {
  const { exp, iat } = jwtTimes(token);
  if (exp === null || exp <= now) return false;
  const span = iat !== null ? Math.min(REFRESH_WINDOW, (exp - iat) / 2) : REFRESH_WINDOW;
  return exp - now < span;
}

async function exchange(token: string): Promise<{ token: string; user: SessionUser } | 'rejected' | null> {
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) return 'rejected';
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return typeof data?.token === 'string' ? data : null;
  } catch {
    return null;
  }
}

let refreshStarted = false;

/**
 * Sliding sessions: once per page load, swaps a token that is close to expiry for a fresh one.
 * A token the server rejects (revoked, account gone) is dropped; a rejected guest token
 * switches the guest state to 'expired'.
 */
export async function refreshSessionIfNeeded(): Promise<void> {
  if (refreshStarted || typeof window === 'undefined') return;
  refreshStarted = true;
  const now = Date.now();

  const account = readStorage(TOKEN_KEY);
  if (account && readStorage(USER_KEY) && shouldRefresh(account, now)) {
    const result = await exchange(account);
    // Only apply if nothing changed meanwhile (e.g. a login in another tab).
    if (readStorage(TOKEN_KEY) === account) {
      if (result === 'rejected') clearAccount();
      else if (result) {
        write(TOKEN_KEY, result.token);
        write(USER_KEY, JSON.stringify(result.user));
        notify();
      }
    }
  }

  const guest = readStorage(GUEST_TOKEN_KEY);
  if (guest && shouldRefresh(guest, now)) {
    const result = await exchange(guest);
    if (readStorage(GUEST_TOKEN_KEY) === guest) {
      if (result === 'rejected') markGuestSessionExpired();
      else if (result) {
        write(GUEST_TOKEN_KEY, result.token);
        notify();
      }
    }
  }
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
