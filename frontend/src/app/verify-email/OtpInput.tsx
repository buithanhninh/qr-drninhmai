'use client';
import { useEffect, useRef, useState } from 'react';

export const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

/**
 * Six single-digit boxes. Pasting (or SMS/email autofill into any box) spreads the digits
 * across the boxes, so a copied "123456" lands in one go.
 */
export function OtpInput({
  value,
  onChange,
  accent = 'blue',
}: {
  value: string[];
  onChange: (digits: string[]) => void;
  accent?: 'blue' | 'emerald';
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const fill = (start: number, text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH - start).split('');
    if (digits.length === 0) return;
    const next = [...value];
    digits.forEach((d, i) => { next[start + i] = d; });
    onChange(next);
    refs.current[Math.min(start + digits.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleChange = (index: number, raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly.length > 1) { fill(index, digitsOnly); return; } // autofill of the whole code
    const next = [...value];
    next[index] = digitsOnly;
    onChange(next);
    if (digitsOnly && index < OTP_LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) refs.current[index - 1]?.focus();
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    fill(index, e.clipboardData.getData('text'));
  };

  const ring = accent === 'emerald'
    ? 'focus:ring-emerald-500/50 focus:border-emerald-500'
    : 'focus:ring-blue-500/50 focus:border-blue-500';

  return (
    <div className="flex justify-center gap-2 sm:gap-3">
      {value.map((digit, index) => (
        <input
          key={index}
          ref={el => { refs.current[index] = el; }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Chữ số ${index + 1}/${OTP_LENGTH}`}
          maxLength={index === 0 ? OTP_LENGTH : 1}
          value={digit}
          onChange={e => handleChange(index, e.target.value)}
          onKeyDown={e => handleKeyDown(index, e)}
          onPaste={e => handlePaste(index, e)}
          className={`w-11 h-14 sm:w-12 text-center text-xl font-bold bg-[var(--background)] border border-[var(--border)] text-[var(--foreground)] rounded-xl focus:outline-none focus:ring-2 transition-all ${ring}`}
        />
      ))}
    </div>
  );
}

export function emptyOtp(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => '');
}

/** "Gửi lại mã" with a 60 s cooldown (the code was just sent when the page opens). */
export function ResendButton({ onResend, initialSeconds = RESEND_SECONDS }: { onResend: () => Promise<string | null>; initialSeconds?: number }) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleClick = async () => {
    setSending(true);
    setNote('');
    const message = await onResend();
    setSending(false);
    if (message) setNote(message);
    setSeconds(RESEND_SECONDS);
  };

  return (
    <div className="text-center text-sm">
      <button
        type="button"
        onClick={handleClick}
        disabled={seconds > 0 || sending}
        className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors disabled:text-[var(--muted)] disabled:cursor-not-allowed"
      >
        {sending ? 'Đang gửi...' : seconds > 0 ? `Gửi lại mã (${seconds}s)` : 'Gửi lại mã'}
      </button>
      {note && <p role="status" className="mt-2 text-[var(--muted)]">{note}</p>}
    </div>
  );
}

/** POSTs { email } and turns the answer into a short Vietnamese note. */
export async function requestNewCode(url: string, email: string): Promise<string> {
  if (!email) return 'Thiếu địa chỉ email.';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.status === 429) return 'Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau ít phút.';
    const data = await res.json().catch(() => null);
    if (!res.ok) return data?.message || 'Không gửi được mã. Vui lòng thử lại.';
    return 'Đã gửi mã mới. Vui lòng kiểm tra email (kể cả thư rác).';
  } catch {
    return 'Lỗi kết nối đến máy chủ.';
  }
}
