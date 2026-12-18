// What a QR code actually encodes, plus human-readable summaries of a saved project.
// Shared by the generator (home page) and "Dự án của tôi" so a re-download is
// byte-for-byte the same code that was printed.

import { buildStaticAppLink } from './appLink';
import { buildVCardText, socialEntries, vcardFullName, vcardProducts } from './vcard';
import { QR_TYPES } from '@/components/QRTypeMenu';

export const SITE_ORIGIN = 'https://qr.drninhmai.io.vn';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type QRContent = Record<string, any>;

export const URL_TYPES = new Set([
  'URL', 'MAPS', 'YOUTUBE', 'BOOKING', 'INSTAGRAM', 'FACEBOOK', 'TELEGRAM', 'LINKLIST', 'MULTIURL', 'TIKTOK',
  'VIDEO', 'FORMS', 'PCR', 'TWITTER', 'SNAPCHAT', 'SPOTIFY', 'GOOGLEDOC', 'REVIEW', 'SHEETS', 'PAYMENT', 'LOGO',
  'OFFICE365', 'SHAPED', 'PAYPAL', 'ETSY', 'LINKEDIN', 'CRYPTO', 'CALENDAR', 'SOCIAL', 'REDDIT', 'MENU', 'TICKETS',
  'EXCEL', 'VENMO', 'AMAZON', '2DBARCODE', 'UPI', 'ATTENDANCE', 'WECHAT', 'LINE', 'KAKAOTALK',
  'PDF', 'PNG', 'FILE', 'IMAGE',
]);

export function dynamicLink(shortCode: string): string {
  return `${SITE_ORIGIN}/q/${shortCode}`;
}

/** Content keys every type keeps (shown under the form for all types). */
export const COMMON_FIELDS = ['qrName', 'category', 'pv'] as const;

/** Content saved with this marker encodes with the current builders; older rows keep their printed payload. */
export const PAYLOAD_VERSION = 2;

/**
 * Content keys that belong to each type's form. When a project is saved only these
 * (plus COMMON_FIELDS) are sent, so fields left over from another type are dropped.
 * `null` means "keep every field" (VCARD: its form owns its own fields) except
 * LEFTOVER_FIELDS, which only other forms write. Types missing here keep `url`.
 */
export const FIELDS_BY_TYPE: Record<string, readonly string[] | null> = {
  STORE: ['appName', 'iosUrl', 'androidUrl', 'fallbackUrl'],
  TEXT: ['text'],
  WIFI: ['ssid', 'encryption', 'password'],
  PHONE: ['phone'],
  SMS: ['phone', 'message'],
  EMAIL: ['email', 'subject', 'message'],
  WHATSAPP: ['phone', 'message'],
  VCARD: null,
};

/** Fields other forms write that must not leak into a `null` (keep-all) type such as VCARD. */
export const LEFTOVER_FIELDS = ['url', 'uploading'] as const;

/** The form fields of a type: FIELDS_BY_TYPE, or `['url']` for the link-style types. */
export function fieldsForType(type: string): readonly string[] | null {
  const t = (type || '').toUpperCase();
  return t in FIELDS_BY_TYPE ? FIELDS_BY_TYPE[t] : ['url'];
}

/** Content to save for `type`: only its own fields (plus the common ones), no leftovers. */
export function pickContentFields(type: string, d: QRContent): QRContent {
  const fields = fieldsForType(type);
  if (fields === null) {
    const rest: QRContent = { ...d };
    for (const key of LEFTOVER_FIELDS) delete rest[key];
    return rest;
  }
  const out: QRContent = {};
  for (const key of [...fields, ...COMMON_FIELDS]) {
    if (d[key] !== undefined && d[key] !== null && d[key] !== '') out[key] = d[key];
  }
  return out;
}

/**
 * Normalises what a visitor typed as a web link: adds https:// when no scheme was given
 * ("google.com" -> "https://google.com"). Returns null for anything that is not a valid
 * http(s) URL with a real host name.
 */
export function normalizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let value = raw.trim();
  if (!value) return null;
  if (value.startsWith('//')) value = value.slice(2);
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value) && !/^(mailto|tel|sms|javascript|data):/i.test(value)) {
    value = `https://${value}`;
  }
  try {
    const u = new URL(value);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname || (!u.hostname.includes('.') && u.hostname !== 'localhost')) return null;
    if (/\s/.test(value)) return null;
    return value;
  } catch {
    return null;
  }
}

/** Escapes \ ; , : " for the WIFI: payload (ZXing / Android / iOS format). */
export function escapeWifi(value: unknown): string {
  return String(value ?? '').replace(/([\\;,:"])/g, '\\$1');
}

/** Field name -> Vietnamese error message; empty when the content can be generated. */
export type QRErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ().-]{3,20}$/;

/** Checks the required fields of a type before a code is generated. */
export function validateContent(type: string, d: QRContent): QRErrors {
  const t = (type || '').toUpperCase();
  const e: QRErrors = {};
  const blank = (v: unknown) => typeof v !== 'string' || v.trim() === '';
  if (t === 'PDF' || t === 'IMAGE') {
    if (blank(d.url)) e.url = t === 'PDF' ? 'Vui lòng tải tệp PDF lên.' : 'Vui lòng tải ảnh lên.';
    else if (!normalizeHttpUrl(d.url)) e.url = 'Liên kết tệp không hợp lệ.';
    return e;
  }
  if (URL_TYPES.has(t)) {
    if (blank(d.url)) e.url = 'Vui lòng nhập đường dẫn.';
    else if (!normalizeHttpUrl(d.url)) e.url = 'Đường dẫn không hợp lệ. Ví dụ: https://google.com';
    return e;
  }
  switch (t) {
    case 'STORE':
      if (!buildStaticAppLink(d) && !normalizeHttpUrl(d.iosUrl) && !normalizeHttpUrl(d.androidUrl) && !normalizeHttpUrl(d.url))
        e._form = 'Vui lòng nhập ít nhất một link App Store hoặc Google Play hợp lệ.';
      return e;
    case 'VCARD':
      if (blank(d.firstName) && blank(d.lastName) && blank(d.company)) e._form = 'Vui lòng nhập họ tên hoặc tên công ty.';
      return e;
    case 'TEXT':
      if (blank(d.text)) e.text = 'Vui lòng nhập nội dung văn bản.';
      return e;
    case 'WIFI':
      if (blank(d.ssid)) e.ssid = 'Vui lòng nhập tên mạng Wi-Fi.';
      if ((d.encryption || 'WPA') !== 'nopass' && blank(d.password)) e.password = 'Vui lòng nhập mật khẩu (hoặc chọn "Không có mật khẩu").';
      return e;
    case 'PHONE':
    case 'SMS':
    case 'WHATSAPP':
      if (blank(d.phone)) e.phone = 'Vui lòng nhập số điện thoại.';
      else if (!PHONE_RE.test(String(d.phone).trim())) e.phone = 'Số điện thoại không hợp lệ.';
      return e;
    case 'EMAIL':
      if (blank(d.email)) e.email = 'Vui lòng nhập email người nhận.';
      else if (!EMAIL_RE.test(String(d.email).trim())) e.email = 'Email không hợp lệ.';
      return e;
    default:
      e._form = 'Loại mã này chưa được hỗ trợ.';
      return e;
  }
}

/** Static vCard QR: contact details only (photos and products need a dynamic code). */
export function buildVCard(d: QRContent): string {
  return buildVCardText(d, { compact: true }).replace(/\r\n /g, '').replace(/\r\n$/, '').replace(/\r\n/g, '\n');
}

/** The data a static QR code encodes for a given type. */
export function buildStaticPayload(type: string, d: QRContent): string {
  const t = (type || '').toUpperCase();
  // Codes saved before the smart app link stored a single { url } and encoded it directly.
  if (t === 'STORE') return buildStaticAppLink(d) || normalizeHttpUrl(d.url) || '';
  if (URL_TYPES.has(t)) return normalizeHttpUrl(d.url) || '';
  switch (t) {
    case 'TEXT': return typeof d.text === 'string' && d.text.trim() ? d.text : '';
    case 'WIFI': {
      if (!d.ssid) return '';
      const enc = d.encryption || 'WPA';
      return enc === 'nopass'
        ? `WIFI:S:${escapeWifi(d.ssid)};T:nopass;;`
        : `WIFI:S:${escapeWifi(d.ssid)};T:${enc};P:${escapeWifi(d.password)};;`;
    }
    case 'VCARD': return buildVCard(d);
    case 'PHONE': return d.phone ? `tel:${cleanPhone(d.phone)}` : '';
    case 'SMS': return d.phone ? `SMSTO:${cleanPhone(d.phone)}:${d.message || ''}` : '';
    case 'EMAIL': return d.email ? mailtoLink(d) : '';
    case 'WHATSAPP': return d.phone ? whatsappLink(d) : '';
    // Types without a form (AUDIO, PPTX, ...) have nothing to encode: generation is blocked.
    default: return '';
  }
}

/** Phone number without spaces/dots/brackets (keeps a leading +). */
export function cleanPhone(phone: unknown): string {
  return String(phone ?? '').trim().replace(/[^\d+]/g, '');
}

export function mailtoLink(d: QRContent): string {
  const q: string[] = [];
  if (d.subject) q.push(`subject=${encodeURIComponent(d.subject)}`);
  if (d.message) q.push(`body=${encodeURIComponent(d.message)}`);
  return `mailto:${String(d.email || '').trim()}${q.length ? `?${q.join('&')}` : ''}`;
}

export function whatsappLink(d: QRContent): string {
  const digits = cleanPhone(d.phone).replace(/^\+/, '');
  return `https://wa.me/${digits}${d.message ? `?text=${encodeURIComponent(d.message)}` : ''}`;
}

/** What a saved project's QR encodes: the short link for dynamic codes, the content otherwise. */
export function projectPayload(p: { type: string; isDynamic: boolean; shortCode: string; content: QRContent }): string {
  if (p.isDynamic && p.shortCode) return dynamicLink(p.shortCode);
  // A re-download must be byte-for-byte the code that was printed.
  return p.content.pv === PAYLOAD_VERSION ? buildStaticPayload(p.type, p.content) : legacyStaticPayload(p.type, p.content);
}

/** Static payloads exactly as built before v1.8.0 (for projects saved before then). */
function legacyStaticPayload(type: string, d: QRContent): string {
  const t = (type || '').toUpperCase();
  if (t === 'STORE') return buildStaticAppLink(d) || d.url || SITE_ORIGIN;
  if (URL_TYPES.has(t)) return d.url || SITE_ORIGIN;
  switch (t) {
    case 'TEXT': return d.text || 'Nhập văn bản...';
    case 'WIFI': return `WIFI:S:${d.ssid || ''};T:${d.encryption || 'WPA'};P:${d.password || ''};;`;
    case 'VCARD': {
      const parts = ['BEGIN:VCARD', 'VERSION:3.0', `N:${d.lastName || ''};${d.firstName || ''};;;`, `FN:${[d.lastName, d.firstName].filter(Boolean).join(' ')}`];
      if (d.title) parts.push(`TITLE:${d.title}`);
      if (d.company) parts.push(`ORG:${d.company}`);
      if (d.mobile || d.phone) parts.push(`TEL;TYPE=CELL:${d.mobile || d.phone}`);
      if (d.workPhone) parts.push(`TEL;TYPE=WORK:${d.workPhone}`);
      if (d.email) parts.push(`EMAIL;TYPE=WORK,INTERNET:${d.email}`);
      if (d.website) parts.push(`URL:${d.website}`);
      if (d.address) parts.push(`ADR;TYPE=WORK:;;${d.address};;;;`);
      if (d.notes) parts.push(`NOTE:${d.notes}`);
      parts.push('END:VCARD');
      return parts.join('\n');
    }
    case 'PHONE': return `tel:${d.phone || ''}`;
    case 'SMS': return `SMSTO:${d.phone || ''}:${d.message || ''}`;
    case 'EMAIL': return `mailto:${d.email || ''}?subject=${encodeURIComponent(d.subject || '')}&body=${encodeURIComponent(d.message || '')}`;
    case 'WHATSAPP': return `https://wa.me/${d.phone || ''}?text=${encodeURIComponent(d.message || '')}`;
    default: return '';
  }
}

export function parseJsonObject(value: unknown): QRContent {
  if (value && typeof value === 'object') return value as QRContent;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function typeLabel(type: string): string {
  const t = (type || '').toUpperCase();
  return QR_TYPES.find(x => x.id === t)?.label ?? t;
}

export function typeIcon(type: string) {
  const t = (type || '').toUpperCase();
  return QR_TYPES.find(x => x.id === t)?.icon;
}

export interface DetailField {
  label: string;
  value: string;
  href?: string;
  secret?: boolean;
}

const fullName = (d: QRContent) => [d.lastName, d.firstName].filter(Boolean).join(' ').trim();

/** Ordered, labelled fields of a project's content for the detail view. */
export function contentFields(type: string, d: QRContent): DetailField[] {
  const t = (type || '').toUpperCase();
  const f: DetailField[] = [];
  const add = (label: string, value: unknown, href?: string, secret?: boolean) => {
    if (value === undefined || value === null || String(value).trim() === '') return;
    f.push({ label, value: String(value), href, secret });
  };
  switch (t) {
    case 'STORE':
      add('Tên ứng dụng', d.appName);
      add('App Store (iOS)', d.iosUrl, d.iosUrl);
      add('Google Play (Android)', d.androidUrl, d.androidUrl);
      add('Website dự phòng', d.fallbackUrl, d.fallbackUrl);
      if (!d.iosUrl && !d.androidUrl) add('Liên kết', d.url, d.url);
      break;
    case 'VCARD':
      add('Họ tên', vcardFullName(d));
      add('Chức danh', d.title);
      add('Phòng ban', d.department);
      add('Công ty', d.company);
      add('Giới thiệu', d.bio);
      add('Di động', d.mobile || d.phone, `tel:${d.mobile || d.phone}`);
      add('Điện thoại công ty', d.workPhone, `tel:${d.workPhone}`);
      add('Email', d.email, `mailto:${d.email}`);
      add('Email cá nhân', d.email2, `mailto:${d.email2}`);
      add('Website', d.website, d.website);
      add('Địa chỉ', d.address);
      add('Ngày sinh', typeof d.birthday === 'string' ? d.birthday.split('-').reverse().join('/') : '');
      for (const s of socialEntries(d)) add(s.label, s.value, s.url ?? undefined);
      if (vcardProducts(d).length) add('Sản phẩm', vcardProducts(d).map(p => p.name).filter(Boolean).join(', ') || `${vcardProducts(d).length} sản phẩm`);
      add('Ghi chú', d.notes);
      break;
    case 'WIFI':
      add('Tên mạng (SSID)', d.ssid);
      add('Bảo mật', d.encryption || 'WPA');
      add('Mật khẩu', d.password, undefined, true);
      break;
    case 'TEXT':
      add('Văn bản', d.text);
      break;
    case 'PHONE':
      add('Số điện thoại', d.phone, `tel:${d.phone}`);
      break;
    case 'SMS':
    case 'WHATSAPP':
      add('Số điện thoại', d.phone);
      add('Tin nhắn', d.message);
      break;
    case 'EMAIL':
      add('Email', d.email, `mailto:${d.email}`);
      add('Tiêu đề', d.subject);
      add('Nội dung', d.message);
      break;
    default:
      add('Liên kết', d.url, d.url);
      add('Văn bản', d.text);
  }
  return f;
}

/** One-line description of what the QR does, for list rows. */
export function contentSummary(type: string, d: QRContent): string {
  const t = (type || '').toUpperCase();
  switch (t) {
    case 'STORE': {
      const stores = [d.iosUrl && 'App Store', d.androidUrl && 'Google Play'].filter(Boolean).join(' + ');
      return [d.appName, stores].filter(Boolean).join(' · ') || d.url || d.fallbackUrl || 'Liên kết ứng dụng';
    }
    case 'VCARD':
      return [fullName(d), d.company, d.mobile || d.phone || d.email].filter(Boolean).join(' · ') || 'Danh thiếp';
    case 'WIFI': return d.ssid ? `Wi-Fi: ${d.ssid}` : 'Wi-Fi';
    case 'TEXT': return d.text || 'Văn bản';
    case 'PHONE': return d.phone || 'Cuộc gọi';
    case 'SMS': case 'WHATSAPP': return [d.phone, d.message].filter(Boolean).join(' · ') || typeLabel(t);
    case 'EMAIL': return [d.email, d.subject].filter(Boolean).join(' · ') || 'Email';
    default: return d.url || d.text || typeLabel(t);
  }
}

/** Display name: the saved name, else the name typed in the form, else a sensible default. */
export function projectTitle(p: { name?: string | null; type: string; content: QRContent }): string {
  const named = (p.name || p.content.qrName || '').trim();
  if (named) return named;
  const t = (p.type || '').toUpperCase();
  if (t === 'STORE' && p.content.appName) return p.content.appName;
  if (t === 'VCARD' && fullName(p.content)) return fullName(p.content);
  if (t === 'WIFI' && p.content.ssid) return `Wi-Fi ${p.content.ssid}`;
  const url = p.content.url;
  if (typeof url === 'string') {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      /* not a URL */
    }
  }
  return `Mã ${typeLabel(t)}`;
}

/** A file-system safe name for downloads. */
export function downloadName(title: string): string {
  const base = title
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `QR-${base || 'DrNinhMai'}`;
}
