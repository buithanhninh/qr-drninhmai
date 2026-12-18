// Digital business card (type VCARD): data model, social networks and the .vcf builder.
// Shared by the form, the static QR payload, the /vcard landing page and its .vcf download.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type VCardContent = Record<string, any>;

export interface VCardProduct {
  name?: string;
  price?: string;
  description?: string;
  image?: string;
  url?: string;
}

export interface SocialNetwork {
  key: string;
  label: string;
  color: string;
  placeholder: string;
  /** Turns what the user typed (username, phone, link) into a link that opens the app. */
  toUrl: (value: string) => string | null;
}

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const digits = (v: string) => v.replace(/[^\d+]/g, '');
const isUrl = (v: string) => /^https?:\/\//i.test(v);
const handle = (v: string) => v.replace(/^@/, '').replace(/\s+/g, '');

/** Vietnamese phone number in international form without "+" (0912… → 84912…). */
export function phoneIntl(raw: string): string {
  let p = digits(raw).replace(/^\+/, '');
  if (p.startsWith('0')) p = `84${p.slice(1)}`;
  return p;
}

function fromHandle(base: string) {
  return (v: string) => {
    const s = clean(v);
    if (!s) return null;
    if (isUrl(s)) return s;
    if (/^[\w.-]+\.[a-z]{2,}\//i.test(s)) return `https://${s}`;
    return `${base}${encodeURIComponent(handle(s))}`;
  };
}

export const SOCIAL_NETWORKS: SocialNetwork[] = [
  {
    key: 'zalo', label: 'Zalo', color: '#0068FF', placeholder: 'Số điện thoại Zalo, VD: 0912345678',
    toUrl: v => {
      const s = clean(v);
      if (!s) return null;
      if (isUrl(s)) return s;
      const p = digits(s);
      return p.length >= 8 ? `https://zalo.me/${p.replace(/^\+84/, '0')}` : `https://zalo.me/${encodeURIComponent(s)}`;
    },
  },
  { key: 'facebook', label: 'Facebook', color: '#1877F2', placeholder: 'facebook.com/ten-cua-ban hoặc tên người dùng', toUrl: fromHandle('https://facebook.com/') },
  { key: 'messenger', label: 'Messenger', color: '#0084FF', placeholder: 'Tên người dùng Facebook', toUrl: fromHandle('https://m.me/') },
  { key: 'tiktok', label: 'TikTok', color: '#111111', placeholder: '@ten_tiktok', toUrl: fromHandle('https://www.tiktok.com/@') },
  { key: 'youtube', label: 'YouTube', color: '#FF0000', placeholder: '@kenh-youtube hoặc link kênh', toUrl: v => {
    const s = clean(v);
    if (!s) return null;
    return isUrl(s) ? s : `https://www.youtube.com/@${encodeURIComponent(handle(s))}`;
  } },
  { key: 'instagram', label: 'Instagram', color: '#E1306C', placeholder: '@ten_instagram', toUrl: fromHandle('https://instagram.com/') },
  { key: 'linkedin', label: 'LinkedIn', color: '#0A66C2', placeholder: 'linkedin.com/in/ten-cua-ban', toUrl: fromHandle('https://www.linkedin.com/in/') },
  { key: 'telegram', label: 'Telegram', color: '#26A5E4', placeholder: '@ten_telegram', toUrl: fromHandle('https://t.me/') },
  {
    key: 'whatsapp', label: 'WhatsApp', color: '#25D366', placeholder: 'Số WhatsApp, VD: 0912345678',
    toUrl: v => {
      const s = clean(v);
      if (!s) return null;
      return isUrl(s) ? s : `https://wa.me/${phoneIntl(s)}`;
    },
  },
  {
    // WeChat has no public profile links: show the ID with a copy button instead.
    key: 'wechat', label: 'WeChat', color: '#07C160', placeholder: 'WeChat ID', toUrl: v => {
      const s = clean(v);
      return s && isUrl(s) ? s : null;
    },
  },
  { key: 'x', label: 'X (Twitter)', color: '#000000', placeholder: '@ten_x', toUrl: fromHandle('https://x.com/') },
  { key: 'shopee', label: 'Shopee', color: '#EE4D2D', placeholder: 'Link gian hàng Shopee', toUrl: v => (isUrl(clean(v)) ? clean(v) : null) },
];

export const THEME_COLORS = ['#4F46E5', '#0EA5E9', '#059669', '#DC2626', '#D97706', '#DB2777', '#7C3AED', '#0F172A'];

export function socialEntries(d: VCardContent) {
  const socials = (d.socials && typeof d.socials === 'object' ? d.socials : {}) as Record<string, unknown>;
  return SOCIAL_NETWORKS.map(n => {
    const value = clean(socials[n.key]);
    return value ? { ...n, value, url: n.toUrl(value) } : null;
  }).filter(Boolean) as (SocialNetwork & { value: string; url: string | null })[];
}

export function vcardProducts(d: VCardContent): VCardProduct[] {
  return Array.isArray(d.products)
    ? (d.products as VCardProduct[]).filter(p => p && (clean(p.name) || clean(p.image)))
    : [];
}

export function vcardFullName(d: VCardContent): string {
  return [d.prefix, d.lastName, d.firstName].map(clean).filter(Boolean).join(' ');
}

/** The photo to show: an uploaded (compressed) image, or a link typed by the user. */
export function vcardAvatar(d: VCardContent): string | null {
  const v = clean(d.avatar) || clean(d.avatarUrl);
  return v && (v.startsWith('data:image/') || isUrl(v)) ? v : null;
}

/** Escape a vCard text value (RFC 6350 §3.4). */
export function vcEscape(v: unknown): string {
  return String(v ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

/** Fold lines longer than 75 octets (RFC 6350 §3.2), never splitting a UTF-8 character. */
function fold(line: string): string {
  // Pure ASCII (e.g. the base64 photo): split by characters, fast even for large lines.
  if (/^[\x00-\x7f]*$/.test(line)) {
    if (line.length <= 75) return line;
    const out = [line.slice(0, 75)];
    for (let i = 75; i < line.length; i += 74) out.push(line.slice(i, i + 74));
    return out.join('\r\n ');
  }
  const bytes = (cp: number) => (cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4);
  const out: string[] = [];
  let cur = '';
  let size = 0;
  for (const ch of line) {
    const n = bytes(ch.codePointAt(0) ?? 0);
    if (size + n > (out.length === 0 ? 75 : 74)) {
      out.push(cur);
      cur = '';
      size = 0;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export interface BuildVCardOptions {
  /** Base64 JPEG/PNG to embed as the contact photo. */
  photo?: { base64: string; type: 'JPEG' | 'PNG' } | null;
  /** Link back to the online card. */
  cardUrl?: string | null;
  /** Static QR codes must stay small: skip long fields. */
  compact?: boolean;
}

/** vCard 3.0 understood by the iPhone and Android contact apps. */
export function buildVCardText(d: VCardContent, opts: BuildVCardOptions = {}): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];
  const add = (l: string) => lines.push(l);
  const full = vcardFullName(d) || clean(d.company) || 'Liên hệ';
  add(`N:${vcEscape(d.lastName)};${vcEscape(d.firstName)};;${vcEscape(d.prefix)};`);
  add(`FN:${vcEscape(full)}`);
  if (clean(d.company) || clean(d.department)) add(`ORG:${vcEscape(d.company)}${clean(d.department) ? `;${vcEscape(d.department)}` : ''}`);
  if (clean(d.title)) add(`TITLE:${vcEscape(d.title)}`);
  const mobile = clean(d.mobile) || clean(d.phone);
  if (mobile) add(`TEL;TYPE=CELL,VOICE:${digits(mobile)}`);
  if (clean(d.workPhone)) add(`TEL;TYPE=WORK,VOICE:${digits(d.workPhone)}`);
  if (clean(d.email)) add(`EMAIL;TYPE=INTERNET,WORK:${clean(d.email)}`);
  if (clean(d.email2)) add(`EMAIL;TYPE=INTERNET,HOME:${clean(d.email2)}`);
  const site = clean(d.website);
  if (site) add(`URL;TYPE=WORK:${/^[a-z][a-z0-9+.-]*:/i.test(site) ? site : `https://${site}`}`);
  if (clean(d.address)) add(`ADR;TYPE=WORK:;;${vcEscape(d.address)};;;;`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean(d.birthday))) add(`BDAY:${clean(d.birthday)}`);

  let item = 0;
  const idsWithoutLink: string[] = [];
  for (const s of socialEntries(d)) {
    if (!s.url) {
      idsWithoutLink.push(`${s.label}: ${s.value}`);
      continue;
    }
    if (opts.compact && item >= 4) continue;
    item++;
    add(`item${item}.URL:${s.url}`);
    add(`item${item}.X-ABLabel:${vcEscape(s.label)}`);
    if (!opts.compact) add(`X-SOCIALPROFILE;TYPE=${s.key}:${s.url}`);
  }
  if (opts.cardUrl) {
    item++;
    add(`item${item}.URL:${opts.cardUrl}`);
    add(`item${item}.X-ABLabel:Danh thiếp`);
  }

  const note = [clean(d.bio), clean(d.notes), idsWithoutLink.join('\n')].filter(Boolean).join('\n\n');
  if (note) add(`NOTE:${vcEscape(opts.compact ? note.slice(0, 160) : note)}`);
  if (opts.photo) add(`PHOTO;ENCODING=b;TYPE=${opts.photo.type}:${opts.photo.base64}`);
  add('END:VCARD');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** File name for the downloaded contact. */
export function vcfFileName(d: VCardContent): string {
  const base = (vcardFullName(d) || clean(d.company) || 'lien-he')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return `${base || 'lien-he'}.vcf`;
}

/** Shrinks an image file in the browser and returns a JPEG/PNG data URL. */
export function compressImage(file: File, maxSide: number, quality = 0.82, square = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp này không phải ảnh hợp lệ.'));
      img.onload = () => {
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (square) {
          const side = Math.min(sw, sh);
          sx = (sw - side) / 2;
          sy = (sh - side) / 2;
          sw = sh = side;
        }
        const scale = Math.min(1, maxSide / Math.max(sw, sh));
        const w = Math.max(1, Math.round(sw * scale));
        const h = Math.max(1, Math.round(sh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
