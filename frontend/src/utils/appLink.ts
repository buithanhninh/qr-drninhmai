// Smart app-link helpers: one QR code that sends iPhone/iPad users to the
// App Store and Android users to Google Play.
//
// Static (guest) QR codes encode only store identifiers, never arbitrary URLs:
//   https://qr.drninhmai.io.vn/a?i=<appleNumericId>&p=<androidPackage>
// so the /a landing page can only ever redirect to apps.apple.com or
// play.google.com (no open redirect).

export const APP_LINK_ORIGIN = 'https://qr.drninhmai.io.vn';

const APPLE_ID_RE = /^\d{5,12}$/;
// Android package name: at least two dot-separated segments, each starting with a letter.
const ANDROID_PKG_RE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

/** Accepts "id123456789", "123456789" or any apps.apple.com / itunes.apple.com URL. */
export function parseAppleId(input: string | undefined | null): string | null {
  const value = (input ?? '').trim();
  if (!value) return null;
  const bare = value.replace(/^id/i, '');
  if (APPLE_ID_RE.test(bare)) return bare;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host !== 'apps.apple.com' && host !== 'itunes.apple.com') return null;
    const fromPath = url.pathname.match(/\/id(\d{5,12})(?:\/|$)/i);
    if (fromPath) return fromPath[1];
    const fromQuery = url.searchParams.get('id');
    if (fromQuery && APPLE_ID_RE.test(fromQuery)) return fromQuery;
  } catch {
    /* not a URL */
  }
  return null;
}

/** Accepts "com.example.app" or a play.google.com/store/apps/details?id=... URL / market:// link. */
export function parseAndroidPackage(input: string | undefined | null): string | null {
  const value = (input ?? '').trim();
  if (!value) return null;
  if (ANDROID_PKG_RE.test(value)) return value;
  try {
    const url = new URL(value);
    const isPlay = url.hostname.toLowerCase() === 'play.google.com';
    const isMarket = url.protocol === 'market:';
    if (!isPlay && !isMarket) return null;
    const id = url.searchParams.get('id');
    if (id && ANDROID_PKG_RE.test(id)) return id;
  } catch {
    /* not a URL */
  }
  return null;
}

export function appStoreUrl(appleId: string): string {
  return `https://apps.apple.com/app/id${appleId}`;
}

export function playStoreUrl(pkg: string): string {
  return `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}`;
}

/** Only http(s) URLs are allowed as a fallback website. */
export function safeHttpUrl(input: string | undefined | null): string | null {
  const value = (input ?? '').trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Builds the stateless smart link encoded in a static QR code. */
export function buildStaticAppLink(data: { iosUrl?: string; androidUrl?: string }): string | null {
  const appleId = parseAppleId(data.iosUrl);
  const pkg = parseAndroidPackage(data.androidUrl);
  if (!appleId && !pkg) return null;
  const params = new URLSearchParams();
  if (appleId) params.set('i', appleId);
  if (pkg) params.set('p', pkg);
  return `${APP_LINK_ORIGIN}/a?${params.toString()}`;
}

export type MobilePlatform = 'ios' | 'android' | 'other';

/** User-Agent based detection, usable on the server. iPadOS 13+ looks like a Mac here ("other"). */
export function detectPlatformFromUserAgent(userAgent: string | null | undefined): MobilePlatform {
  const ua = userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  return 'other';
}

export function detectPlatform(): MobilePlatform {
  if (typeof navigator === 'undefined') return 'other';
  const fromUa = detectPlatformFromUserAgent(navigator.userAgent);
  if (fromUa !== 'other') return fromUa;
  // iPadOS 13+ reports itself as desktop Safari ("Macintosh") but has touch.
  if (/macintosh/i.test(navigator.userAgent || '') && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1) {
    return 'ios';
  }
  return 'other';
}

/**
 * True for an iPhone/iPad web view inside another app (Zalo, Facebook, Messenger, Instagram,
 * TikTok, Line, ...). These views cannot follow apps.apple.com's redirect to the App Store
 * (itms-appss://), so the visitor would only see "Không thể truy cập trang".
 * Safari, Chrome/Firefox/Edge for iOS and SFSafariViewController all include "Safari/".
 */
export function isIosInAppBrowser(userAgent: string | null | undefined): boolean {
  const ua = userAgent || '';
  if (!/iphone|ipad|ipod/i.test(ua)) return false;
  if (/Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|musical_ly|TikTok|BytedanceWebview|MicroMessenger|KAKAOTALK|Telegram|LinkedInApp|Snapchat|Pinterest/i.test(ua)) return true;
  return !/Safari\//.test(ua);
}
