'use client';
// Small presentational pieces shared by the dashboard list and the project detail dialog.

import { createElement, useState } from 'react';
import { Zap } from 'lucide-react';
import { typeIcon, typeLabel, type QRContent } from '@/utils/qrPayload';
import { vcardAvatar, vcardFullName } from '@/utils/vcard';

const dateFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const fmtDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : '—');
export const fmtDateTime = (iso: string | null) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');

export function relativeTime(iso: string | null): string {
  if (!iso) return 'Chưa có';
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'Vừa xong';
  if (min < 60) return `${min} phút trước`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return fmtDate(iso);
}

export const selectClass = 'min-h-11 rounded-xl border border-[var(--border)] bg-white px-3 text-[13px] font-medium text-[var(--foreground)] outline-none focus:border-[var(--accent)] md:min-h-10 dark:bg-[var(--surface)]';
export const cardBtn = 'inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--surface)] px-2 text-[12.5px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--accent-light)] hover:text-[var(--accent)] disabled:opacity-60 dark:bg-black/20 md:min-h-9';
export const sectionTitle = 'mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]';

export function KindBadge({ dynamic }: { dynamic: boolean }) {
  return dynamic ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--indigo)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--indigo)]">
      <Zap className="h-3 w-3" /> Động
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">Tĩnh</span>
  );
}

export function TypeBadge({ type }: { type: string }) {
  const icon = typeIcon(type);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-light)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
      {icon && createElement(icon, { className: 'h-3 w-3' })} {typeLabel(type)}
    </span>
  );
}

export function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition md:h-9 md:w-9 ${danger ? 'text-[var(--muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40' : 'text-[var(--muted)] hover:bg-[var(--accent-light)] hover:text-[var(--accent)]'}`}>
      {children}
    </button>
  );
}

export function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-[var(--surface)]/60 px-3 py-2">
      <p className="text-[11.5px] text-[var(--muted)]">{label}</p>
      <p className="mt-0.5 break-words font-medium text-[var(--foreground)]">{value}</p>
    </div>
  );
}

/** An image source that is safe to show in <img>: an http(s) URL or a raster data: URL. */
export function safeImage(value: unknown): string | null {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s) || /^https?:\/\//i.test(s) ? s : null;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Name, title/company and avatar of a vCard project. */
export function vcardIdentity(d: QRContent) {
  const name = vcardFullName(d);
  const company = str(d.company);
  const title = str(d.title);
  return {
    name,
    company,
    role: [title, company].filter(Boolean).join(' · '),
    avatar: safeImage(vcardAvatar(d)),
    initials: (name || company || '?').split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase(),
  };
}

/** Round avatar (photo, or initials when there is none or it does not load). */
export function Avatar({ src, initials, size }: { src: string | null; initials: string; size: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return src && failedSrc !== src ? (
    // Data URLs and arbitrary hosts: next/image adds nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailedSrc(src)}
      className="shrink-0 rounded-full border border-[var(--border)]/60 bg-white object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-light)] font-semibold text-[var(--accent)]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {initials}
    </span>
  );
}
