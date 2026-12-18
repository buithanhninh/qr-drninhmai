// Helpers for the organiser-only event API. Every management call carries the account
// token (guest sessions cannot own events), and the pages turn 401/404 into proper screens.
import { getAccountToken } from '@/utils/session';

export class EventApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** fetch() with the signed-in account's bearer token. */
export function eventFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getAccountToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(url, { ...init, headers });
}

/** Calls the API and returns parsed JSON, throwing EventApiError (with the server message) on failure. */
export async function eventJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await eventFetch(url, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      res.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : res.status === 403 ? 'Tài khoản khách không thể quản lý sự kiện. Vui lòng đăng nhập.'
      : res.status === 404 ? 'Không tìm thấy sự kiện'
      : (data && typeof data.message === 'string' ? data.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    throw new EventApiError(res.status, message);
  }
  return data as T;
}

/** 401 = token missing/expired, 403 = guest token: both mean "sign in with a real account". */
export function needsLogin(err: unknown): boolean {
  return err instanceof EventApiError && (err.status === 401 || err.status === 403);
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Lỗi kết nối máy chủ';
}

export function loginHref(path: string): string {
  return `/login?next=${encodeURIComponent(path)}`;
}
