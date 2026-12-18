import type { NextRequest } from 'next/server';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { buildVCardText, vcardAvatar, vcfFileName } from '@/utils/vcard';
import { getCard } from '../cardData';

// The contact file behind "Lưu vào danh bạ". iPhone shows the contact sheet for an inline
// text/vcard response; Android downloads the .vcf and opens it in the Contacts app.
const SITE = 'https://qr.drninhmai.io.vn';

export async function GET(request: NextRequest, ctx: { params: Promise<{ shortCode: string }> }) {
  const { shortCode } = await ctx.params;
  const card = await getCard(shortCode);
  if (!card) return new Response('Không tìm thấy danh thiếp.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

  const photo = await loadPhoto(vcardAvatar(card));
  const text = buildVCardText(card, { photo, cardUrl: `${SITE}/vcard/${encodeURIComponent(shortCode)}` });
  const ua = request.headers.get('user-agent') || '';
  const ios = /iphone|ipad|ipod/i.test(ua);
  const name = vcfFileName(card);
  return new Response(text, {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `${ios ? 'inline' : 'attachment'}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/** The contact photo as base64: an uploaded data URL, or a public https image (≤ 1 MB). */
async function loadPhoto(src: string | null): Promise<{ base64: string; type: 'JPEG' | 'PNG' } | null> {
  if (!src) return null;
  const m = /^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/.exec(src);
  if (m) return { base64: m[2], type: m[1] === 'png' ? 'PNG' : 'JPEG' };
  try {
    const url = new URL(src);
    // Only public https hosts, never internal services: check what the name resolves to.
    if (url.protocol !== 'https:' || isIP(url.hostname.replace(/^\[|\]$/g, ''))) return null;
    const addrs = await lookup(url.hostname, { all: true });
    if (!addrs.length || addrs.some(a => isPrivateAddress(a.address))) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), redirect: 'manual', cache: 'no-store' });
    const type = res.headers.get('content-type') || '';
    if (res.status !== 200 || !/^image\/(jpeg|png)/.test(type) || !res.body) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > 300_000) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return { base64: Buffer.concat(chunks).toString('base64'), type: type.includes('png') ? 'PNG' : 'JPEG' };
  } catch {
    return null;
  }
}

function isPrivateAddress(ip: string): boolean {
  if (ip.includes(':')) {
    const v = ip.toLowerCase();
    if (v.startsWith('::ffff:')) return isPrivateAddress(v.slice(7));
    return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}
