'use client';
import { useState } from 'react';
import { GoogleLogin, useGoogleOneTapLogin, type CredentialResponse } from '@react-oauth/google';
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

  useGoogleOneTapLogin({
    onSuccess: handleCredential,
    disabled: !oneTap || busy,
    auto_select: true,
    cancel_on_tap_outside: true,
    use_fedcm_for_prompt: true,
  });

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
          use_fedcm_for_button
        />
      </div>
      {busy && <p className="mt-2 text-center text-xs text-zinc-400">Đang đăng nhập...</p>}
      {error && <p className="mt-2 text-center text-xs text-red-400">{error}</p>}
    </div>
  );
}
