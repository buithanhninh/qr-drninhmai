// Event times travel as UTC ISO strings and are always shown in Vietnam time,
// whatever time zone the viewer's device is set to.
export const EVENT_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MINUTES = 7 * 60; // Vietnam has no daylight saving time.

/** Parses an API date. Values without an offset are UTC (older API responses). */
export function parseApiDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats an API date in Vietnam time, e.g. formatEventTime(s, { hour: '2-digit', minute: '2-digit' }). */
export function formatEventTime(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' },
  fallback = '—',
): string {
  const date = parseApiDate(value);
  if (!date) return fallback;
  return date.toLocaleString('vi-VN', { ...options, timeZone: EVENT_TIME_ZONE });
}

/** A <input type="datetime-local"> value, read as Vietnam wall-clock time, to a UTC ISO string for the API. */
export function vnInputToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  const utc = Date.UTC(+y, +mo - 1, +d, +h, +mi, s ? +s : 0) - VN_OFFSET_MINUTES * 60_000;
  return new Date(utc).toISOString();
}

/** UTC API date to a datetime-local value in Vietnam time (for pre-filling edit forms). */
export function isoToVnInput(value: string | null | undefined): string {
  const date = parseApiDate(value);
  if (!date) return '';
  return new Date(date.getTime() + VN_OFFSET_MINUTES * 60_000).toISOString().slice(0, 16);
}
