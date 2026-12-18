import type { Metadata } from 'next';
import Link from 'next/link';
import { QrCode, Home, FolderOpen } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Không tìm thấy trang',
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="relative min-h-[calc(100vh-64px)] overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />
      <div data-page-shell className="app-page-shell relative flex min-h-[calc(100vh-64px)] items-center justify-center py-12">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[var(--accent)]/10 to-[var(--purple)]/10">
            <QrCode className="h-9 w-9 text-[var(--accent)]" />
          </div>
          <p className="mb-2 text-[13px] font-semibold tracking-widest text-[var(--accent)]">LỖI 404</p>
          <h1 className="mb-3 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--foreground)] sm:text-[34px]">
            Không tìm thấy <span className="gradient-text-animated">trang này</span>
          </h1>
          <p className="mb-8 text-[14px] leading-relaxed text-[var(--muted)] sm:text-[15px]">
            Đường dẫn có thể đã bị đổi, mã QR đã bị xoá hoặc vô hiệu hoá. Vui lòng kiểm tra lại hoặc quay về trang chủ.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href="/" className="apple-btn apple-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px]">
              <Home className="h-4 w-4" /> Về trang chủ
            </Link>
            <Link href="/dashboard" className="apple-btn apple-btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px]">
              <FolderOpen className="h-4 w-4" /> Dự án của tôi
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
