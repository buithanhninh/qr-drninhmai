'use client';
import { useState, useSyncExternalStore } from 'react';
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import { completeLogin, type SessionUser } from '@/utils/session';

/**
 * One-click "Sign in with Google": Google's own button returns a signed ID token
 * (name + email only), so there is no consent screen and no extra permissions.
 * With `oneTap`, returning visitors also get Google's account chooser automatically.
 */
export function GoogleSignIn({
  onDone,
  oneTap = false,
  text = 'continue_with',
}: {
  /** Called after the session is stored (and guest projects merged). */
  onDone: (merged: number) => void;
  oneTap?: boolean;
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCredential = async (response: CredentialResponse) => {
    if (!response.credential) {
      setError('Đăng nhập Google thất bại.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token) {
        setError(data?.message || 'Xác thực Google thất bại, vui lòng thử lại.');
        setBusy(false);
        return;
      }
      const merged = await completeLogin(data as { token: string; user: SessionUser });
      onDone(merged);
    } catch {
      setError('Lỗi kết nối đến máy chủ.');
      setBusy(false);
    }
  };

  // Google refuses sign-in inside other apps' web views (Zalo, Facebook, ...: "disallowed_useragent"),
  // and the popup never opens there, so point those visitors to a real browser instead.
  // The snapshot must be stable between calls, so read the User-Agent string and parse it after.
  const userAgent = useSyncExternalStore(subscribeNoop, () => navigator.userAgent, () => null);
  const inApp = userAgent ? detectInAppBrowser(userAgent) : null;
  if (inApp) return <OpenInBrowser app={inApp} />;

  return (
    <div className="w-full">
      <div className={`flex justify-center ${busy ? 'pointer-events-none opacity-60' : ''}`}>
        <GoogleLogin
          onSuccess={handleCredential}
          onError={() => setError('Đăng nhập Google thất bại.')}
          text={text}
          shape="pill"
          size="large"
          width={320}
          // One initialize() for both the button and One Tap. The button uses Google's classic
          // popup: the FedCM button flow did nothing when no Google account was signed in.
          useOneTap={oneTap && !busy}
          auto_select
          cancel_on_tap_outside
          use_fedcm_for_prompt
        />
      </div>
      {busy && <p className="mt-2 text-center text-xs text-zinc-400">Đang đăng nhập...</p>}
      {error && <p className="mt-2 text-center text-xs text-red-400">{error}</p>}
    </div>
  );
}

const subscribeNoop = () => () => {};

type InApp = { name: string; android: boolean };

/** Web views inside other apps, where Google blocks sign-in. */
function detectInAppBrowser(ua: string): InApp | null {
  const android = /android/i.test(ua);
  const known: [RegExp, string][] = [
    [/Zalo/i, 'Zalo'],
    [/FBAN|FBAV|FB_IAB|FB4A|FBIOS/i, 'Facebook'],
    [/Messenger|Orca-Android/i, 'Messenger'],
    [/Instagram/i, 'Instagram'],
    [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'],
    [/Line\//i, 'Line'],
    [/MicroMessenger/i, 'WeChat'],
    [/Telegram/i, 'Telegram'],
  ];
  for (const [re, name] of known) if (re.test(ua)) return { name, android };
  if (android && /; wv\)/.test(ua)) return { name: 'ứng dụng này', android };
  if (/iphone|ipad|ipod/i.test(ua) && !/Safari\//.test(ua)) return { name: 'ứng dụng này', android };
  return null;
}

function OpenInBrowser({ app }: { app: InApp }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt('Sao chép liên kết rồi mở bằng trình duyệt:', url);
    }
  };
  const openChrome = () => {
    const { host, pathname, search } = window.location;
    window.location.assign(`intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`);
  };
  return (
    <div className="w-full rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-sm text-amber-950">
      <p className="font-medium">Google không cho đăng nhập bên trong {app.name}.</p>
      <p className="mt-1 text-amber-900/80">
        {app.android
          ? 'Mở trang này bằng Chrome để đăng nhập bằng Google, hoặc dùng email bên dưới.'
          : 'Bấm ⋯ ở góc trên bên phải → "Mở bằng trình duyệt" (Safari) để đăng nhập bằng Google, hoặc dùng email bên dưới.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {app.android && (
          <button type="button" onClick={openChrome} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white">
            Mở bằng Chrome
          </button>
        )}
        <button type="button" onClick={copy} className="rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-medium text-amber-950">
          {copied ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
        </button>
      </div>
    </div>
  );
}
