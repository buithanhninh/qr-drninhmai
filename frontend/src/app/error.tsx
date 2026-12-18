'use client'; // Error boundaries must be Client Components

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative min-h-[calc(100vh-64px)] overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />
      <div data-page-shell className="app-page-shell relative flex min-h-[calc(100vh-64px)] items-center justify-center py-12">
        <div className="w-full max-w-md text-center" role="alert">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/10">
            <AlertTriangle className="h-9 w-9 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <p className="mb-2 text-[13px] font-semibold tracking-widest text-amber-700 dark:text-amber-400">ĐÃ CÓ LỖI XẢY RA</p>
          <h1 className="mb-3 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--foreground)] sm:text-[34px]">
            Trang này tạm thời không hiển thị được
          </h1>
          <p className="mb-8 text-[14px] leading-relaxed text-[var(--muted)] sm:text-[15px]">
            Có thể do kết nối mạng chập chờn hoặc máy chủ đang bận. Dữ liệu của bạn không bị ảnh hưởng.
            Vui lòng thử lại, hoặc quay về trang chủ.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => retry()}
              className="apple-btn apple-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Thử lại
            </button>
            <Link href="/" className="apple-btn apple-btn-secondary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px]">
              <Home className="h-4 w-4" aria-hidden="true" /> Về trang chủ
            </Link>
          </div>
          {error.digest && (
            <p className="mt-6 text-[12px] text-[var(--muted)]">Mã lỗi: <code className="font-mono">{error.digest}</code></p>
          )}
        </div>
      </div>
    </div>
  );
}
