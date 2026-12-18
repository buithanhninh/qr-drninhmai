'use client';
// Toasts and a confirm dialog without a provider: call toast()/confirmDialog() from any client code.
// The host renders itself into <body> on first use, so nothing has to be added to a layout.

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  /** Navigates (full page load is not forced: same-origin links open in place). */
  href?: string;
  onClick?: () => void;
}

export interface ToastOptions {
  kind?: ToastKind;
  /** Milliseconds before it hides; 0 keeps it until closed. Default 4s (6s for errors). */
  duration?: number;
  action?: ToastAction;
}

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** Red confirm button, focus starts on "cancel". */
  danger?: boolean;
}

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
  action?: ToastAction;
}

interface ConfirmItem extends ConfirmOptions {
  id: number;
  resolve: (ok: boolean) => void;
}

interface State {
  toasts: ToastItem[];
  confirms: ConfirmItem[];
}

const MAX_TOASTS = 3;
let state: State = { toasts: [], confirms: [] };
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, number>();

function setState(next: State) {
  state = next;
  listeners.forEach(l => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => state;
const EMPTY: State = { toasts: [], confirms: [] };
const getServerSnapshot = () => EMPTY;

declare global {
  interface Window {
    __APP_TOAST_ROOT__?: Root;
  }
}

function ensureHost() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!window.__APP_TOAST_ROOT__) {
    let el = document.getElementById('app-toast-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-toast-root';
      document.body.appendChild(el);
    }
    window.__APP_TOAST_ROOT__ = createRoot(el);
  }
  window.__APP_TOAST_ROOT__.render(<ToastHost />);
}

export function dismissToast(id: number) {
  const t = timers.get(id);
  if (t) window.clearTimeout(t);
  timers.delete(id);
  if (!state.toasts.some(x => x.id === id)) return;
  setState({ ...state, toasts: state.toasts.filter(x => x.id !== id) });
}

/** Shows a short message. Returns its id (for dismissToast). */
export function toast(message: string, options: ToastOptions = {}): number {
  if (typeof window === 'undefined') return 0;
  ensureHost();
  const id = nextId++;
  const kind = options.kind ?? 'info';
  const toasts = [...state.toasts, { id, message, kind, action: options.action }];
  for (const old of toasts.slice(0, Math.max(0, toasts.length - MAX_TOASTS))) {
    const t = timers.get(old.id);
    if (t) window.clearTimeout(t);
    timers.delete(old.id);
  }
  setState({ ...state, toasts: toasts.slice(-MAX_TOASTS) });
  const duration = options.duration ?? (kind === 'error' ? 6000 : 4000);
  if (duration > 0) timers.set(id, window.setTimeout(() => dismissToast(id), duration));
  return id;
}

toast.success = (message: string, options: Omit<ToastOptions, 'kind'> = {}) => toast(message, { ...options, kind: 'success' });
toast.error = (message: string, options: Omit<ToastOptions, 'kind'> = {}) => toast(message, { ...options, kind: 'error' });
toast.info = (message: string, options: Omit<ToastOptions, 'kind'> = {}) => toast(message, { ...options, kind: 'info' });
toast.warning = (message: string, options: Omit<ToastOptions, 'kind'> = {}) => toast(message, { ...options, kind: 'warning' });

/** Asks a yes/no question in a modal dialog. Resolves true on confirm, false on cancel/Esc/backdrop. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  ensureHost();
  return new Promise(resolve => {
    const item: ConfirmItem = { ...options, id: nextId++, resolve };
    setState({ ...state, confirms: [...state.confirms, item] });
  });
}

function settleConfirm(id: number, ok: boolean) {
  const item = state.confirms.find(c => c.id === id);
  if (!item) return;
  setState({ ...state, confirms: state.confirms.filter(c => c.id !== id) });
  item.resolve(ok);
}

const KIND_STYLE: Record<ToastKind, { icon: typeof Info; color: string }> = {
  success: { icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400' },
  error: { icon: XCircle, color: 'text-red-600 dark:text-red-400' },
  warning: { icon: AlertTriangle, color: 'text-amber-600 dark:text-amber-400' },
  info: { icon: Info, color: 'text-[var(--accent)]' },
};

function ToastView({ item }: { item: ToastItem }) {
  const { icon: Icon, color } = KIND_STYLE[item.kind];
  return (
    <div
      role={item.kind === 'error' ? 'alert' : 'status'}
      className="app-toast pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] px-4 py-3 text-[var(--foreground)] shadow-[0_12px_40px_rgba(15,23,42,0.18)]"
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[13.5px] leading-snug">{item.message}</p>
      {item.action && (
        item.action.href ? (
          <a
            href={item.action.href}
            onClick={() => { item.action?.onClick?.(); dismissToast(item.id); }}
            className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-[var(--accent)] hover:bg-[var(--surface)]"
          >
            {item.action.label}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => { item.action?.onClick?.(); dismissToast(item.id); }}
            className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-[var(--accent)] hover:bg-[var(--surface)]"
          >
            {item.action.label}
          </button>
        )
      )}
      <button
        type="button"
        onClick={() => dismissToast(item.id)}
        aria-label="Đóng thông báo"
        className="-mr-1 shrink-0 rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab inside `container`. */
export function trapTab(event: KeyboardEvent | React.KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab' || !container) return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null || el === document.activeElement);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

function ConfirmView({ item }: { item: ConfirmItem }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    (item.danger ? cancelRef.current : confirmRef.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        settleConfirm(item.id, false);
      } else {
        trapTab(e, boxRef.current);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [item]);

  const titleId = `app-confirm-title-${item.id}`;
  const descId = `app-confirm-desc-${item.id}`;
  return (
    <div className="fixed inset-0 z-[130] flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm sm:items-center" onMouseDown={e => { if (e.target === e.currentTarget) settleConfirm(item.id, false); }}>
      <div
        ref={boxRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={item.message ? descId : undefined}
        className="app-dialog w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 text-[var(--foreground)] shadow-2xl mb-[env(safe-area-inset-bottom)]"
      >
        <h2 id={titleId} className="text-[16px] font-semibold">{item.title}</h2>
        {item.message && <div id={descId} className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">{item.message}</div>}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => settleConfirm(item.id, false)}
            className="min-h-11 rounded-xl border border-[var(--border)] px-4 text-[14px] font-semibold hover:bg-[var(--surface)]"
          >
            {item.cancelText ?? 'Huỷ'}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => settleConfirm(item.id, true)}
            className={`min-h-11 rounded-xl px-4 text-[14px] font-semibold text-white hover:opacity-90 ${item.danger ? 'bg-red-600' : 'bg-[var(--accent)]'}`}
          >
            {item.confirmText ?? 'Đồng ý'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ToastHost() {
  const { toasts, confirms } = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const current = confirms[0];
  return (
    <>
      <style>{`
        @keyframes app-toast-in { from { opacity: 0; transform: translateY(-8px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes app-dialog-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        .app-toast { animation: app-toast-in 180ms ease-out; }
        .app-dialog { animation: app-dialog-in 180ms ease-out; }
        @media (prefers-reduced-motion: reduce) { .app-toast, .app-dialog { animation: none; } }
      `}</style>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[72px] z-[140] mx-auto flex w-full max-w-md flex-col gap-2 px-4 lg:inset-x-auto lg:right-6 lg:top-auto lg:bottom-6 lg:px-0"
      >
        {toasts.map(t => <ToastView key={t.id} item={t} />)}
      </div>
      {current && <ConfirmView key={current.id} item={current} />}
    </>
  );
}
