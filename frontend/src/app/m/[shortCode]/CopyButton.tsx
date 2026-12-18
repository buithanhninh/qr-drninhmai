'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** Copies `value` to the clipboard (falls back to a hidden textarea on old in-app browsers). */
export function CopyButton({ value, label = 'Sao chép', className = '' }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 px-4 text-[15px] font-medium transition-colors ${copied ? 'bg-emerald-600 text-white' : 'bg-[var(--foreground)] text-white dark:bg-white dark:text-black hover:opacity-90'} ${className}`}
      aria-live="polite"
    >
      {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
      {copied ? 'Đã sao chép' : label}
    </button>
  );
}
