import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MessageCircle, Mail, MessageSquare, Phone, Type, Wifi, QrCode } from 'lucide-react';
import { cleanPhone, mailtoLink, whatsappLink } from '@/utils/qrPayload';
import { CopyButton } from './CopyButton';

// Landing page for dynamic codes whose content is not a web link (text, Wi-Fi, phone, SMS,
// email, WhatsApp). The backend scan redirect (/q/{code} -> /api/q/{code}) sends them here.
const BACKEND_URL = process.env.BACKEND_URL
  ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'http://backend:8080');

export const metadata: Metadata = {
  title: 'Nội dung mã QR',
  robots: { index: false, follow: false },
};

type Content = Record<string, unknown>;

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Older backends don't send X-QR-Type: guess the type from the fields. */
function inferType(c: Content): string {
  if (str(c.ssid)) return 'WIFI';
  if (str(c.email)) return 'EMAIL';
  if (str(c.text)) return 'TEXT';
  if (str(c.phone) && str(c.message)) return 'SMS';
  if (str(c.phone)) return 'PHONE';
  return 'UNKNOWN';
}

async function loadCode(shortCode: string): Promise<{ type: string; content: Content } | 'error'> {
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/api/q/data/${encodeURIComponent(shortCode)}`, { cache: 'no-store' });
  } catch {
    return 'error';
  }
  if (res.status === 404) notFound();
  if (!res.ok) return 'error';
  let content: Content = {};
  try {
    const parsed = JSON.parse(await res.text());
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) content = parsed;
  } catch { /* not JSON */ }
  const type = (res.headers.get('x-qr-type') || inferType(content)).toUpperCase();
  return { type, content };
}

export default async function DynamicContentPage({ params }: { params: Promise<{ shortCode: string }> }) {
  const { shortCode } = await params;
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(shortCode)) notFound();
  const loaded = await loadCode(shortCode);

  if (loaded === 'error') {
    return (
      <Shell icon={<QrCode className="w-7 h-7" />} title="Máy chủ đang bận">
        <p className="text-sm text-[var(--muted)]">Không thể mở mã QR lúc này. Vui lòng thử lại sau ít phút.</p>
      </Shell>
    );
  }

  const { type, content: c } = loaded;
  const phone = cleanPhone(c.phone);
  const message = str(c.message);

  switch (type) {
    case 'TEXT': {
      const text = typeof c.text === 'string' ? c.text : '';
      if (!text.trim()) break;
      return (
        <Shell icon={<Type className="w-7 h-7" />} title="Nội dung văn bản">
          <div className="mb-4 max-h-[55vh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--surface)] p-4 text-left text-[15px] leading-relaxed text-[var(--foreground)]">
            {text}
          </div>
          <CopyButton value={text} label="Sao chép văn bản" />
        </Shell>
      );
    }
    case 'PHONE':
      if (!phone) break;
      return (
        <Shell icon={<Phone className="w-7 h-7" />} title="Gọi điện">
          <p className="mb-5 text-2xl font-semibold tracking-wide text-[var(--foreground)]">{str(c.phone)}</p>
          <div className="flex flex-col gap-3">
            <ActionLink href={`tel:${phone}`} icon={<Phone className="w-5 h-5" />}>Gọi ngay</ActionLink>
            <CopyButton value={str(c.phone)} label="Sao chép số điện thoại" className="!bg-transparent !text-[var(--foreground)] border border-[var(--border)]" />
          </div>
        </Shell>
      );
    case 'SMS':
      if (!phone) break;
      return (
        <Shell icon={<MessageSquare className="w-7 h-7" />} title="Gửi tin nhắn SMS">
          <p className="mb-1 text-sm text-[var(--muted)]">Tới số</p>
          <p className="mb-4 text-xl font-semibold text-[var(--foreground)]">{str(c.phone)}</p>
          {message && <Quote>{message}</Quote>}
          <ActionLink href={`sms:${phone}${message ? `?&body=${encodeURIComponent(message)}` : ''}`} icon={<MessageSquare className="w-5 h-5" />}>
            Mở ứng dụng tin nhắn
          </ActionLink>
        </Shell>
      );
    case 'EMAIL': {
      const email = str(c.email);
      if (!email) break;
      return (
        <Shell icon={<Mail className="w-7 h-7" />} title="Gửi email">
          <p className="mb-1 text-sm text-[var(--muted)]">Tới</p>
          <p className="mb-4 break-all text-lg font-semibold text-[var(--foreground)]">{email}</p>
          {str(c.subject) && <p className="mb-2 text-sm text-[var(--foreground)]"><span className="text-[var(--muted)]">Tiêu đề: </span>{str(c.subject)}</p>}
          {message && <Quote>{message}</Quote>}
          <ActionLink href={mailtoLink(c)} icon={<Mail className="w-5 h-5" />}>Soạn email</ActionLink>
        </Shell>
      );
    }
    case 'WHATSAPP':
      if (!phone) break;
      return (
        <Shell icon={<MessageCircle className="w-7 h-7" />} title="Nhắn tin WhatsApp">
          <p className="mb-4 text-xl font-semibold text-[var(--foreground)]">{str(c.phone)}</p>
          {message && <Quote>{message}</Quote>}
          <ActionLink href={whatsappLink(c)} icon={<MessageCircle className="w-5 h-5" />} className="!bg-[#25D366] !text-white">
            Mở WhatsApp
          </ActionLink>
        </Shell>
      );
    case 'WIFI': {
      const ssid = str(c.ssid);
      if (!ssid) break;
      const password = typeof c.password === 'string' ? c.password : '';
      const open = c.encryption === 'nopass' || !password;
      return (
        <Shell icon={<Wifi className="w-7 h-7" />} title="Kết nối Wi-Fi">
          <div className="mb-4 rounded-xl bg-[var(--surface)] p-4 text-left">
            <p className="text-xs text-[var(--muted)]">Tên mạng (SSID)</p>
            <p className="mb-3 break-all text-lg font-semibold text-[var(--foreground)]">{ssid}</p>
            <p className="text-xs text-[var(--muted)]">Mật khẩu</p>
            <p className="break-all font-mono text-[15px] text-[var(--foreground)]">{open ? 'Không có mật khẩu' : password}</p>
          </div>
          {!open && <CopyButton value={password} label="Sao chép mật khẩu" />}
          <ol className="mt-5 list-decimal space-y-1.5 pl-5 text-left text-[13px] leading-relaxed text-[var(--muted)]">
            {!open && <li>Bấm <strong>Sao chép mật khẩu</strong> ở trên.</li>}
            <li>Mở <strong>Cài đặt</strong> → <strong>Wi-Fi</strong> trên điện thoại.</li>
            <li>Chọn mạng <strong className="text-[var(--foreground)]">{ssid}</strong>{open ? '.' : ', dán mật khẩu rồi bấm Kết nối.'}</li>
          </ol>
        </Shell>
      );
    }
    case 'VCARD':
      // Normally redirected straight to the business card page by the backend.
      return (
        <Shell icon={<QrCode className="w-7 h-7" />} title="Danh thiếp điện tử">
          <ActionLink href={`/vcard/${encodeURIComponent(shortCode)}`} icon={<QrCode className="w-5 h-5" />}>Xem danh thiếp</ActionLink>
        </Shell>
      );
  }

  return (
    <Shell icon={<QrCode className="w-7 h-7" />} title="Mã QR chưa có nội dung">
      <p className="text-sm text-[var(--muted)]">Chủ sở hữu chưa nhập nội dung hợp lệ cho mã QR này.</p>
    </Shell>
  );
}

function Shell({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-64px)] bg-[var(--background)]">
      <div data-page-shell className="app-page-shell flex min-h-[calc(100vh-64px)] items-center justify-center py-10">
        <div className="w-full max-w-md text-center bg-white dark:bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)]/40 apple-shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center mx-auto mb-4">
            {icon}
          </div>
          <h1 className="mb-4 text-xl font-semibold text-[var(--foreground)]">{title}</h1>
          {children}
          <p className="mt-8 text-xs text-[var(--muted)]">Tạo bởi <Link href="/" className="text-[var(--accent)] hover:underline">QR.DrNinhMai</Link></p>
        </div>
      </div>
    </div>
  );
}

function ActionLink({ href, icon, children, className = '' }: { href: string; icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} rel="noopener noreferrer" className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-white py-3 px-4 text-[15px] font-medium hover:opacity-90 transition-opacity ${className}`}>
      {icon} {children}
    </a>
  );
}

function Quote({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 whitespace-pre-wrap break-words rounded-xl bg-[var(--surface)] p-3 text-left text-[14px] text-[var(--foreground)]">
      {children}
    </div>
  );
}
