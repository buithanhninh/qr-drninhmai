// What a QR code actually encodes, plus human-readable summaries of a saved project.
// Shared by the generator (home page) and "Dự án của tôi" so a re-download is
// byte-for-byte the same code that was printed.

import { buildStaticAppLink } from './appLink';
import { QR_TYPES } from '@/components/QRTypeMenu';

export const SITE_ORIGIN = 'https://qr.drninhmai.io.vn';
const FALLBACK = SITE_ORIGIN;

/* eslint-disable @typescript-eslint/no-explicit-any */
export type QRContent = Record<string, any>;

const URL_TYPES = new Set([
  'URL', 'MAPS', 'YOUTUBE', 'BOOKING', 'INSTAGRAM', 'FACEBOOK', 'TELEGRAM', 'LINKLIST', 'MULTIURL', 'TIKTOK',
  'VIDEO', 'FORMS', 'PCR', 'TWITTER', 'SNAPCHAT', 'SPOTIFY', 'GOOGLEDOC', 'REVIEW', 'SHEETS', 'PAYMENT', 'LOGO',
  'OFFICE365', 'SHAPED', 'PAYPAL', 'ETSY', 'LINKEDIN', 'CRYPTO', 'CALENDAR', 'SOCIAL', 'REDDIT', 'MENU', 'TICKETS',
  'EXCEL', 'VENMO', 'AMAZON', '2DBARCODE', 'UPI', 'ATTENDANCE', 'WECHAT', 'LINE', 'KAKAOTALK',
  'PDF', 'PNG', 'FILE', 'IMAGE',
]);

export function dynamicLink(shortCode: string): string {
  return `${SITE_ORIGIN}/q/${shortCode}`;
}

export function buildVCard(d: QRContent): string {
  const parts = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${d.lastName || ''};${d.firstName || ''};;;`,
    `FN:${[d.lastName, d.firstName].filter(Boolean).join(' ')}`,
  ];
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

/** The data a static QR code encodes for a given type. */
export function buildStaticPayload(type: string, d: QRContent): string {
  const t = (type || '').toUpperCase();
  // Codes saved before the smart app link stored a single { url } and encoded it directly.
  if (t === 'STORE') return buildStaticAppLink(d) || d.url || FALLBACK;
  if (URL_TYPES.has(t)) return d.url || FALLBACK;
  switch (t) {
    case 'TEXT': return d.text || 'Nhập văn bản...';
    case 'WIFI': return `WIFI:S:${d.ssid || ''};T:${d.encryption || 'WPA'};P:${d.password || ''};;`;
    case 'VCARD': return buildVCard(d);
    case 'PHONE': return `tel:${d.phone || ''}`;
    case 'SMS': return `SMSTO:${d.phone || ''}:${d.message || ''}`;
    case 'EMAIL': return `mailto:${d.email || ''}?subject=${encodeURIComponent(d.subject || '')}&body=${encodeURIComponent(d.message || '')}`;
    case 'WHATSAPP': return `https://wa.me/${d.phone || ''}?text=${encodeURIComponent(d.message || '')}`;
    // Same as the generator has always done for types without a payload rule (e.g. AUDIO, PPTX).
    default: return '';
  }
}

/** What a saved project's QR encodes: the short link for dynamic codes, the content otherwise. */
export function projectPayload(p: { type: string; isDynamic: boolean; shortCode: string; content: QRContent }): string {
  return p.isDynamic && p.shortCode ? dynamicLink(p.shortCode) : buildStaticPayload(p.type, p.content);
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
      add('Họ tên', fullName(d));
      add('Chức danh', d.title);
      add('Công ty', d.company);
      add('Di động', d.mobile || d.phone, `tel:${d.mobile || d.phone}`);
      add('Điện thoại công ty', d.workPhone, `tel:${d.workPhone}`);
      add('Email', d.email, `mailto:${d.email}`);
      add('Website', d.website, d.website);
      add('Địa chỉ', d.address);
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
