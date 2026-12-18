// Data layer of "Dự án của tôi": the authenticated fetch helper (one place that handles 401),
// the project model and the "__omitted__" placeholders the list API uses for large embedded images.

import {
  TOKEN_KEY, clearAccount, getAccountToken, getGuestToken, markGuestSessionExpired, readStorage,
} from '@/utils/session';
import { parseJsonObject, type QRContent } from '@/utils/qrPayload';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface Project {
  id: number;
  name: string | null;
  type: string;
  shortCode: string;
  isDynamic: boolean;
  createdAt: string;
  updatedAt: string | null;
  /** Content without omitted placeholders (safe to display and to build static payloads from). */
  content: QRContent;
  /** Design without omitted placeholders (a logo left out of the list is simply not drawn). */
  design: any;
  /** True when the list left out large values: load the full project before downloading, duplicating or copying. */
  partial: boolean;
  scans: number;
  scans7d: number;
  lastScanAt: string | null;
}

export const LOGIN_PATH = '/login?next=/dashboard';

/** What GET /api/qrcodes/mine puts in place of large data: URLs (QRCodesController.OmittedValue). */
export const OMITTED = '__omitted__';

/** True when `value` (any JSON) contains an omitted placeholder anywhere. */
export function hasOmitted(value: unknown): boolean {
  if (value === OMITTED) return true;
  if (Array.isArray(value)) return value.some(hasOmitted);
  if (value && typeof value === 'object') return Object.values(value).some(hasOmitted);
  return false;
}

/** Deep copy of `value` without omitted placeholders (object keys dropped, array items removed). */
export function withoutOmitted<T>(value: T): T {
  if (Array.isArray(value)) return value.filter(v => v !== OMITTED).map(withoutOmitted) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) if (v !== OMITTED) out[k] = withoutOmitted(v);
    return out as T;
  }
  return value;
}

export function toProject(raw: any, previous?: Project): Project {
  const content = parseJsonObject(raw.content);
  const design = parseJsonObject(raw.design);
  return {
    id: raw.id,
    name: raw.name ?? null,
    type: String(raw.type || '').toUpperCase(),
    shortCode: raw.shortCode,
    isDynamic: !!raw.isDynamic,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt ?? null,
    content: withoutOmitted(content),
    design: withoutOmitted(design),
    partial: hasOmitted(content) || hasOmitted(design),
    // GET mine/{id} and PUT do not return scan counts: keep the ones from the list.
    scans: raw.scans ?? previous?.scans ?? 0,
    scans7d: raw.scans7d ?? previous?.scans7d ?? 0,
    lastScanAt: raw.lastScanAt ?? previous?.lastScanAt ?? null,
  };
}

/** Thrown by api() after a 401 has been handled (redirect to login, or the guest-expired notice). */
export class SessionExpiredError extends Error {
  constructor() {
    super('Phiên đăng nhập đã hết hạn.');
    this.name = 'SessionExpiredError';
  }
}

export const isSessionExpired = (err: unknown) => err instanceof SessionExpiredError;

let redirecting = false;

function handleUnauthorized(kind: 'account' | 'guest') {
  if (kind === 'account') {
    // Signed-in session ended: sign in again and come back here. Guest data in this browser is kept.
    clearAccount();
    if (!redirecting) {
      redirecting = true;
      window.location.replace(new URL(LOGIN_PATH, window.location.origin).href);
    }
  } else {
    // The dashboard shows "Phiên khách đã hết hạn" with a Google sign-in button.
    markGuestSessionExpired();
  }
}

/**
 * fetch() with the session token. Every 401 is handled here the same way:
 * an account session redirects to /login?next=/dashboard, a guest session switches the
 * page to the "guest session expired" notice. Either way a SessionExpiredError is thrown,
 * which callers ignore (the page already tells the user what happened).
 */
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const account = getAccountToken();
  const token = account ?? getGuestToken();
  if (!token) {
    // The token ran out since the page loaded: same handling as a 401.
    handleUnauthorized(readStorage(TOKEN_KEY) ? 'account' : 'guest');
    throw new SessionExpiredError();
  }
  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  if (res.status === 401) {
    handleUnauthorized(account ? 'account' : 'guest');
    throw new SessionExpiredError();
  }
  return res;
}

/** The complete project (no omitted values) from GET /api/qrcodes/mine/{id}. */
export async function fetchFullProject(p: Project): Promise<Project> {
  const res = await api(`/api/qrcodes/mine/${p.id}`);
  if (!res.ok) throw new Error(String(res.status));
  const full = toProject(await res.json(), p);
  // A value still omitted here would be lost on save or duplicate: never treat it as complete.
  if (full.partial) throw new Error('incomplete');
  return full;
}
