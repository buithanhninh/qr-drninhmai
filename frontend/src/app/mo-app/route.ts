import type { NextRequest } from 'next/server';
import { appStoreUrl, parseAppleId } from '@/utils/appLink';

// /mo-app?i=<appleId> — App Store hand-off for iPhone web views inside other apps (Zalo,
// Facebook, ...). Those views fail on apps.apple.com's redirect to the App Store app, so instead
// of a blank "Không thể truy cập trang" we try the App Store scheme directly and show a small
// page with the app, an "open App Store" button and how to open the link in Safari.
// Only an Apple numeric id is accepted, so this cannot be used as an open redirect.

interface AppInfo { name: string | null; icon: string | null; seller: string | null }

async function lookupApp(appleId: string): Promise<AppInfo> {
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${appleId}&country=vn`, {
      signal: AbortSignal.timeout(1500),
      next: { revalidate: 86400 },
    });
    const json = await res.json();
    const app = json?.results?.[0];
    return {
      name: typeof app?.trackName === 'string' ? app.trackName : null,
      icon: typeof app?.artworkUrl100 === 'string' && app.artworkUrl100.startsWith('https://') ? app.artworkUrl100 : null,
      seller: typeof app?.sellerName === 'string' ? app.sellerName : null,
    };
  } catch {
    return { name: null, icon: null, seller: null };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function GET(request: NextRequest) {
  const appleId = parseAppleId(request.nextUrl.searchParams.get('i'));
  if (!appleId) return new Response('Liên kết không hợp lệ', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

  const info = await lookupApp(appleId);
  const webUrl = appStoreUrl(appleId);
  const schemeUrl = `itms-apps://apps.apple.com/app/id${appleId}`;
  const name = info.name ?? 'Ứng dụng';

  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${esc(name)} – App Store</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#f5f5f7;color:#1d1d1f;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 16px}
.hint{position:fixed;top:8px;right:12px;display:flex;align-items:center;gap:6px;font-size:13px;color:#6e6e73}
.hint b{font-size:20px;line-height:1;color:#1d1d1f}
.card{width:100%;max-width:360px;background:#fff;border-radius:20px;padding:28px 20px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.icon{width:96px;height:96px;border-radius:22px;margin:0 auto 14px;display:block;box-shadow:0 0 0 1px rgba(0,0,0,.06)}
h1{font-size:20px;margin:0 0 4px}.seller{font-size:14px;color:#6e6e73;margin:0 0 20px}
.btn{display:block;width:100%;padding:14px;border-radius:12px;background:#0071e3;color:#fff;font-size:17px;font-weight:600;text-decoration:none;border:0}
.btn2{display:block;width:100%;margin-top:10px;padding:12px;border-radius:12px;background:#f5f5f7;color:#0071e3;font-size:15px;font-weight:500;border:0}
.steps{margin:22px 0 0;padding:14px 16px;background:#f5f5f7;border-radius:12px;text-align:left;font-size:14px;line-height:1.5;color:#424245}
</style></head><body>
<div class="hint" aria-hidden="true">Mở bằng trình duyệt <b>↗</b></div>
<main class="card">
${info.icon ? `<img class="icon" src="${esc(info.icon)}" alt="">` : ''}
<h1>${esc(name)}</h1>
<p class="seller">${info.seller ? esc(info.seller) + ' · ' : ''}App Store</p>
<a class="btn" href="${schemeUrl}">Mở trong App Store</a>
<button class="btn2" type="button" id="copy">Sao chép liên kết</button>
<div class="steps">Nếu App Store không mở: bấm <b>⋯</b> ở góc trên bên phải, chọn <b>Mở bằng trình duyệt</b> (Safari).</div>
</main>
<script>
(function(){
  var web=${JSON.stringify(webUrl)};
  setTimeout(function(){location.href=${JSON.stringify(schemeUrl)}},50);
  document.getElementById('copy').onclick=function(){
    var b=this;function ok(){b.textContent='Đã sao chép'}
    if(navigator.clipboard)navigator.clipboard.writeText(web).then(ok,function(){prompt('Sao chép liên kết:',web)});else prompt('Sao chép liên kết:',web);
  };
})();
</script>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
