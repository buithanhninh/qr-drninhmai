'use client';
import { useState, useEffect, useSyncExternalStore } from 'react';

/** Chrome's (non-standard) install prompt event. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const subscribeNoop = () => () => {};
const detectIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
const notIOS = () => false;

function dismissed(): boolean {
  try {
    return !!localStorage.getItem('pwa_dismissed');
  } catch {
    return false;
  }
}

export function InstallPrompt() {
  const [show, setShow] = useState(false);
  const isIOS = useSyncExternalStore(subscribeNoop, detectIOS, notIOS);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Don't show if already dismissed or installed
    if (dismissed()) return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;

    // Detect mobile
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile) return;

    let timer = 0;
    // Android: Listen for beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      timer = window.setTimeout(() => setShow(true), 3000); // Show after 3s
    };
    window.addEventListener('beforeinstallprompt', handler);

    // iOS: Show custom guide after delay
    if (detectIOS()) timer = window.setTimeout(() => setShow(true), 3000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.clearTimeout(timer);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShow(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShow(false);
    try {
      localStorage.setItem('pwa_dismissed', '1');
    } catch { /* private mode: just hide for this visit */ }
  };

  if (!show) return null;

  return (
    <div data-install-prompt className="fixed bottom-0 left-0 right-0 z-[90] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden animate-slideUp">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-zinc-700 overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
              <span className="text-white font-extrabold text-sm">QR</span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white">Thêm vào Màn Hình Chính</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Truy cập nhanh như ứng dụng — không cần tải từ Store</p>
            </div>
            <button type="button" onClick={handleDismiss} aria-label="Đóng gợi ý cài đặt" className="-m-2 p-3 rounded-lg text-gray-400 hover:text-gray-600 shrink-0">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          {isIOS ? (
            /* iOS Guide */
            <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
              <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                Bấm <span className="inline-flex items-center mx-0.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                </span> (Share) ở thanh dưới Safari → chọn <strong>&quot;Thêm vào MH chính&quot;</strong>
              </p>
            </div>
          ) : (
            /* Android Install Button */
            <button
              onClick={handleInstall}
              className="mt-3 w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-purple-500/20 transition active:scale-95 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Cài Đặt Ngay
            </button>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slideUp {
          animation: slideUp 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}
