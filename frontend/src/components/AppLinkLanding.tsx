'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { Smartphone, Apple, Play, Globe, Loader2 } from 'lucide-react';
import { detectPlatform, safeHttpUrl, type MobilePlatform } from '@/utils/appLink';

export interface AppLinkTargets {
  iosUrl?: string | null;
  androidUrl?: string | null;
  fallbackUrl?: string | null;
  appName?: string | null;
}

/**
 * Detects the visitor's OS and forwards iPhone/iPad users to the App Store and
 * Android users to Google Play. Desktop (or a platform with no link) sees both
 * store buttons, plus the optional website.
 */
export function AppLinkLanding({ targets, loading = false, error = false }: { targets: AppLinkTargets | null; loading?: boolean; error?: boolean }) {
  // null during SSR/hydration, the detected OS afterwards.
  const platform = useSyncExternalStore<MobilePlatform | null>(subscribeNoop, detectPlatform, () => null);

  const ios = safeHttpUrl(targets?.iosUrl);
  const android = safeHttpUrl(targets?.androidUrl);
  const fallback = safeHttpUrl(targets?.fallbackUrl);
  const destination = loading || !targets || platform === null
    ? null
    : platform === 'ios' ? ios : platform === 'android' ? android : fallback;

  useEffect(() => {
    if (destination) window.location.replace(destination);
  }, [destination]);

  if (loading || (targets && platform === null) || destination) {
    return (
      <Shell>
        <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)] mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-[var(--foreground)]">Đang mở cửa hàng ứng dụng...</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Vui lòng chờ trong giây lát.</p>
      </Shell>
    );
  }

  if (error || !targets || (!ios && !android && !fallback)) {
    return (
      <Shell>
        <div className="w-14 h-14 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">!</div>
        <h1 className="text-xl font-semibold text-[var(--foreground)]">Liên kết ứng dụng không hợp lệ</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Mã QR không tồn tại, đã bị khoá hoặc thiếu đường dẫn tới cửa hàng.</p>
      </Shell>
    );
  }

  const missingForDevice =
    (platform === 'ios' && !ios) || (platform === 'android' && !android);

  return (
    <Shell>
      <div className="w-14 h-14 rounded-2xl bg-[var(--accent-light)] text-[var(--accent)] flex items-center justify-center mx-auto mb-4">
        <Smartphone className="w-7 h-7" />
      </div>
      <h1 className="text-xl font-semibold text-[var(--foreground)]">
        {targets.appName ? `Tải ứng dụng ${targets.appName}` : 'Tải ứng dụng'}
      </h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        {missingForDevice
          ? `Ứng dụng hiện chưa có trên ${platform === 'ios' ? 'App Store' : 'Google Play'}.`
          : 'Chọn cửa hàng phù hợp với thiết bị của bạn.'}
      </p>
      <div className="mt-6 flex flex-col gap-3">
        {ios && (
          <a href={ios} rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-black text-white py-3 px-4 text-[15px] font-medium hover:opacity-90 transition-opacity">
            <Apple className="w-5 h-5" /> Tải trên App Store
          </a>
        )}
        {android && (
          <a href={android} rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#01875f] text-white py-3 px-4 text-[15px] font-medium hover:opacity-90 transition-opacity">
            <Play className="w-5 h-5" /> Tải trên Google Play
          </a>
        )}
        {fallback && (
          <a href={fallback} rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] text-[var(--foreground)] py-3 px-4 text-[15px] font-medium hover:bg-[var(--surface)] transition-colors">
            <Globe className="w-5 h-5" /> Truy cập website
          </a>
        )}
      </div>
    </Shell>
  );
}

const subscribeNoop = () => () => {};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div data-page-shell className="app-page-shell min-h-screen flex items-center justify-center py-10">
        <div className="w-full max-w-sm text-center bg-white dark:bg-[var(--surface)] rounded-2xl p-6 border border-[var(--border)]/40 apple-shadow-lg">
          {children}
          <p className="mt-8 text-xs text-[var(--muted)]">QR.DrNinhMai · Liên kết ứng dụng thông minh</p>
        </div>
      </div>
    </div>
  );
}
