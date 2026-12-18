'use client';
// In-page replacements for alert()/confirm()/prompt() on "Dự án của tôi":
// a status toast and a modal confirm dialog. Both live in the browser's top layer
// (popover / <dialog>.showModal()), so they also appear above the project detail dialog.

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';

type Tone = 'success' | 'error';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  /** null hides the cancel button (information only). */
  cancelLabel?: string | null;
  danger?: boolean;
  /** Read-only text shown selected, for copying by hand. */
  text?: string;
}

interface Feedback {
  toast: (message: string, tone?: Tone) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<Feedback | null>(null);

export function useFeedback(): Feedback {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider');
  return ctx;
}

interface PendingConfirm extends ConfirmOptions {
  id: number;
  resolve: (ok: boolean) => void;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: Tone } | null>(null);
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const seq = useRef(0);

  const showToast = useCallback((message: string, tone: Tone = 'success') => {
    seq.current += 1;
    setToast({ id: seq.current, message, tone });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), tone === 'error' ? 4500 : 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pendingRef = useRef<PendingConfirm | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>(resolve => {
    // A newer question replaces an unanswered one (which counts as "Huỷ").
    pendingRef.current?.resolve(false);
    seq.current += 1;
    const next = { ...options, id: seq.current, resolve };
    pendingRef.current = next;
    setPending(next);
  }), []);

  const settle = useCallback((ok: boolean) => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    current?.resolve(ok);
  }, []);

  const value = useMemo(() => ({ toast: showToast, confirm }), [showToast, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {pending && <ConfirmDialog key={pending.id} options={pending} onSettle={settle} />}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </FeedbackContext.Provider>
  );
}

function Toast({ toast, onDismiss }: { toast: { id: number; message: string; tone: Tone } | null; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  // Re-open on every new message so the toast is the newest top-layer element (above open dialogs).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.showPopover !== 'function') return;
    try {
      if (el.matches(':popover-open')) el.hidePopover();
      if (toast) el.showPopover();
    } catch {
      /* popover state race: the toast stays as rendered */
    }
  }, [toast]);

  return (
    <div
      ref={ref}
      popover="manual"
      role={toast?.tone === 'error' ? 'alert' : 'status'}
      aria-live={toast?.tone === 'error' ? 'assertive' : 'polite'}
      className={`fixed inset-auto bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-[90] m-0 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 overflow-visible border-0 bg-transparent p-0 ${toast ? '' : 'hidden'}`}
    >
      {toast && (
        <div className={`flex min-h-11 items-center gap-2 rounded-2xl py-2 pl-4 pr-1.5 text-sm font-medium shadow-lg ${toast.tone === 'error' ? 'bg-red-600 text-white' : 'bg-[var(--foreground)] text-[var(--background)]'}`}>
          {toast.tone === 'error' ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0" />}
          <span className="min-w-0">{toast.message}</span>
          <button type="button" onClick={onDismiss} aria-label="Đóng thông báo" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-80 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function ConfirmDialog({ options, onSettle }: { options: ConfirmOptions; onSettle: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const descId = useId();
  const { title, message, confirmLabel = 'Đồng ý', cancelLabel = 'Huỷ', danger, text } = options;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    // Destructive actions start on "Huỷ"; copy-by-hand starts with the text selected.
    if (textRef.current) textRef.current.select();
    else (danger && cancelRef.current ? cancelRef.current : confirmRef.current)?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (returnTo?.isConnected) returnTo.focus();
    };
  }, [danger]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={message ? descId : undefined}
      onCancel={e => { e.preventDefault(); onSettle(false); }}
      onClick={e => { if (e.target === e.currentTarget) onSettle(false); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-2xl border border-[var(--border)]/60 bg-white p-0 text-[var(--foreground)] shadow-2xl backdrop:bg-black/50 dark:bg-[var(--surface)]"
    >
      <div className="p-5">
        <div className="flex items-start gap-3">
          {danger && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold">{title}</h2>
            {message && <p id={descId} className="mt-1 whitespace-pre-line text-sm text-[var(--muted)]">{message}</p>}
          </div>
        </div>
        {text !== undefined && (
          <textarea ref={textRef} readOnly value={text} rows={4} aria-label="Nội dung để sao chép"
            className="mt-4 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 p-3 text-[13px] text-[var(--foreground)] outline-none focus:border-[var(--accent)]" />
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {cancelLabel !== null && (
            <button ref={cancelRef} type="button" onClick={() => onSettle(false)}
              className="min-h-11 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold text-[var(--foreground)] hover:bg-[var(--surface)]">
              {cancelLabel}
            </button>
          )}
          <button ref={confirmRef} type="button" onClick={() => onSettle(true)}
            className={`min-h-11 rounded-xl px-4 text-sm font-semibold text-white ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[var(--accent)] hover:opacity-90'}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
