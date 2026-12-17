import type { NextRequest } from 'next/server';
import { isIosInAppBrowser, parseAppleId } from '@/utils/appLink';

// Dynamic QR codes encode https://qr.drninhmai.io.vn/q/{shortCode}. Forward the scan to the
// backend (which logs analytics and picks the target, e.g. App Store vs Google Play) and pass
// its redirect straight back, so the scanner lands on the destination without seeing a page.
const BACKEND_URL = process.env.BACKEND_URL
  ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'http://backend:8080');

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(request: NextRequest, ctx: { params: Promise<{ shortCode: string }> }) {
  const { shortCode } = await ctx.params;
  const forwarded: Record<string, string> = {};
  for (const name of ['user-agent', 'accept-language', 'x-forwarded-for', 'cf-connecting-ip', 'cf-ipcountry', 'x-real-ip']) {
    const value = request.headers.get(name);
    if (value) forwarded[name] = value;
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${BACKEND_URL}/api/q/${encodeURIComponent(shortCode)}`, {
      headers: forwarded,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch {
    return htmlMessage(502, 'Máy chủ đang bận', 'Không thể mở mã QR lúc này. Vui lòng thử lại sau ít phút.');
  }

  const location = upstream.headers.get('location');
  if (upstream.status >= 300 && upstream.status < 400 && location) {
    // Relative targets (/a/{code}, /vcard/{code}) stay on the site; absolute ones go straight out.
    // Zalo/Facebook/... web views on iPhone cannot follow apps.apple.com into the App Store.
    const appleId = isIosInAppBrowser(request.headers.get('user-agent')) ? appleIdFromStoreUrl(location) : null;
    if (appleId) return new Response(null, { status: 302, headers: { Location: `/mo-app?i=${appleId}`, ...NO_STORE } });
    const target = /^[a-z][a-z0-9+.-]*:/i.test(location) ? location : location.startsWith('/') ? location : `/${location}`;
    return new Response(null, { status: 302, headers: { Location: target, ...NO_STORE } });
  }

  if (upstream.status === 404) {
    return htmlMessage(404, 'Không tìm thấy mã QR', 'Mã QR không tồn tại hoặc đã bị vô hiệu hoá.');
  }

  // Types without a redirect target: return the backend payload as before.
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'text/plain; charset=utf-8', ...NO_STORE },
  });
}

function appleIdFromStoreUrl(location: string): string | null {
  try {
    const host = new URL(location).hostname.toLowerCase();
    return host === 'apps.apple.com' || host === 'itunes.apple.com' ? parseAppleId(location) : null;
  } catch {
    return null;
  }
}

function htmlMessage(status: number, title: string, message: string) {
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>`
    + `<body style="font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:16px;text-align:center;background:#f8f9fa;color:#171717">`
    + `<div><h1 style="font-size:20px">${title}</h1><p style="color:#6b7280">${message}</p><a href="/" style="color:#6366f1">QR.DrNinhMai</a></div></body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', ...NO_STORE } });
}
