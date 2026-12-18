'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LogIn } from 'lucide-react';
import { clearGoogleAccessToken } from '@/utils/googleAccess';
import { disableGoogleAutoSelect } from '@/utils/gsi';
import { clearAccount, logoutEverywhere } from '@/utils/session';
import { useSession } from '@/utils/useSession';

export function AuthButton() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const finishLogout = () => {
    disableGoogleAutoSelect();
    clearGoogleAccessToken();
    window.location.href = '/';
  };

  const handleLogout = () => {
    clearAccount();
    finishLogout();
  };

  const handleLogoutEverywhere = async () => {
    setBusy(true);
    setError('');
    if (await logoutEverywhere()) {
      finishLogout();
      return;
    }
    setBusy(false);
    setError('Không thực hiện được, vui lòng thử lại.');
  };

  if (user) {
    const name = user.name?.trim() || user.email || 'Tài khoản';
    return (
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex max-w-[200px] items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--section-bg)] transition-colors"
          title={name}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-blue-600 text-xs font-bold text-white" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate">{name}</span>
        </button>
        {open && (
          <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] py-1 text-sm shadow-xl">
            {user.email && <p className="truncate px-4 py-2 text-xs text-[var(--muted)]">{user.email}</p>}
            <Link role="menuitem" href="/dashboard" onClick={() => setOpen(false)} className="block px-4 py-2 text-[var(--foreground)] hover:bg-[var(--section-bg)]">
              Dự án của tôi
            </Link>
            <button role="menuitem" type="button" onClick={handleLogout} className="block w-full px-4 py-2 text-left text-red-600 hover:bg-[var(--section-bg)]">
              Đăng xuất
            </button>
            <button role="menuitem" type="button" disabled={busy} onClick={handleLogoutEverywhere} className="block w-full px-4 py-2 text-left text-[var(--muted)] hover:bg-[var(--section-bg)] disabled:opacity-60">
              {busy ? 'Đang đăng xuất...' : 'Đăng xuất khỏi mọi thiết bị'}
            </button>
            {error && <p role="alert" className="px-4 pb-2 text-xs text-red-600">{error}</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <Link
        href="/login"
        className="flex items-center space-x-2 whitespace-nowrap bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-5 py-2 rounded-full transition-all font-medium shadow-md shadow-purple-500/20"
      >
        <LogIn className="w-4 h-4" aria-hidden="true" />
        <span>Đăng nhập</span>
      </Link>
    </div>
  );
}
