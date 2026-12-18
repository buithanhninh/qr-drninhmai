'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Check, Copy, Share2, UserPlus } from 'lucide-react';

const subscribeNoop = () => () => {};

/** null on the server; the user agent in the browser (a stable string). */
function useUserAgent() {
  return useSyncExternalStore(subscribeNoop, () => navigator.userAgent, () => null);
}

function inAppName(ua: string): string | null {
  if (/Zalo/i.test(ua)) return 'Zalo';
  if (/FBAN|FBAV|FB_IAB|FB4A|FBIOS/i.test(ua)) return 'Facebook';
  if (/Messenger/i.test(ua)) return 'Messenger';
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return 'TikTok';
  if (/MicroMessenger/i.test(ua)) return 'WeChat';
  if (/Line\//i.test(ua)) return 'Line';
  if (/Telegram/i.test(ua)) return 'Telegram';
  if (/Android/i.test(ua) && /; wv\)/.test(ua)) return 'ứng dụng này';
  if (/iphone|ipad|ipod/i.test(ua) && !/Safari\//.test(ua)) return 'ứng dụng này';
  return null;
}

export function SaveContactButton({ shortCode, color, textColor, autoSave }: { shortCode: string; color: string; textColor: string; autoSave: boolean }) {
  const ua = useUserAgent();
  const href = `/vcard/${encodeURIComponent(shortCode)}/vcf`;
  const inApp = ua ? inAppName(ua) : null;
  const mobile = ua ? /iphone|ipad|ipod|android/i.test(ua) : false;
  const android = ua ? /android/i.test(ua) : false;
  const [copied, setCopied] = useState(false);

  // Open the "add contact" sheet once per visit on phones (not inside Zalo/Facebook, where it fails).
  useEffect(() => {
    if (!autoSave || !ua || !mobile || inApp) return;
    const key = `vcard-auto:${shortCode}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      return;
    }
    // A file download (.vcf), not a page: a plain navigation is what opens the contacts sheet.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    const t = window.setTimeout(() => { window.location.href = href; }, 900);
    return () => window.clearTimeout(t);
  }, [autoSave, ua, mobile, inApp, shortCode, href]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Sao chép liên kết:', window.location.href);
    }
  };

  return (
    <div className="space-y-2">
      <a
        href={href}
        className="flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold shadow-lg transition active:scale-[0.98]"
        style={{ background: color, color: textColor }}
      >
        <UserPlus className="h-5 w-5" /> Lưu vào danh bạ
      </a>
      {inApp && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-left text-[12.5px] leading-relaxed text-amber-950">
          <b>{inApp} có thể chặn việc lưu danh bạ.</b>{' '}
          {android ? (
            <>Bấm <a className="font-semibold underline" href={`intent://${typeof window !== 'undefined' ? window.location.host + window.location.pathname : ''}#Intent;scheme=https;package=com.android.chrome;end`}>Mở bằng Chrome</a> rồi bấm “Lưu vào danh bạ”.</>
          ) : (
            <>Bấm <b>⋯</b> ở góc màn hình → <b>Mở bằng trình duyệt</b> (Safari), rồi bấm “Lưu vào danh bạ”.</>
          )}
          <button type="button" onClick={copyLink} className="mt-2 flex items-center gap-1.5 font-semibold text-amber-900">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Đã sao chép' : 'Sao chép liên kết'}
          </button>
        </div>
      )}
    </div>
  );
}

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled: fall back to copying */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Sao chép liên kết:', url);
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-[14px] font-semibold text-slate-800 transition active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? 'Đã sao chép liên kết' : 'Chia sẻ danh thiếp'}
    </button>
  );
}

export function CopyValue({ value, label, children, className }: { value: string; label: string; children: React.ReactNode; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      title={`Sao chép ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt(`${label}:`, value);
        }
      }}
    >
      {children}
      <span className="mt-0.5 block text-[10.5px] opacity-80">{copied ? 'Đã sao chép ID' : 'Chạm để chép ID'}</span>
    </button>
  );
}
