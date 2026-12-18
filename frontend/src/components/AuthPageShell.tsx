import type { InputHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { QrCode, ShieldCheck, Sparkles, Workflow } from 'lucide-react';

// Layout and form pieces shared by the sign-in pages. Colours come from the site theme
// variables (globals.css), so the pages follow the light / dark setting like the rest of the site.

export function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-[var(--background)]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-[12%] -top-[16%] h-[52%] w-[52%] rounded-full bg-purple-500/10 blur-[150px]" />
        <div className="absolute -bottom-[18%] -right-[10%] h-[54%] w-[54%] rounded-full bg-blue-500/10 blur-[160px]" />
      </div>

      <div data-page-shell className="app-page-shell relative z-10 min-h-[calc(100vh-64px)] py-8 md:py-12">
        <div className="app-page-shell-auth min-h-[calc(100vh-160px)]">
          <section className="hidden xl:flex min-h-[620px] flex-col justify-between rounded-[40px] border border-[var(--border)] bg-[var(--card-bg)] p-12 2xl:p-16 shadow-2xl backdrop-blur-xl">
            <div>
              <Link href="/" className="inline-flex items-center gap-3 text-[var(--foreground)]">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  <QrCode className="h-6 w-6 text-[var(--accent)]" />
                </span>
                <span className="text-xl font-bold tracking-tight">QR.DrNinhMai</span>
              </Link>

              <div className="mt-20 max-w-3xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/20 bg-[var(--accent-light)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" /> Không gian làm việc QR
                </span>
                <h2 className="mt-7 text-5xl font-extrabold leading-[1.05] tracking-tight text-[var(--hero-text)] 2xl:text-6xl">
                  Tạo, quản lý và đo lường mọi điểm chạm.
                </h2>
                <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--hero-sub)]">
                  Một tài khoản cho mã QR, dự án cá nhân, sự kiện, vé điện tử và check-in thời gian thực.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 2xl:grid-cols-3">
              {[
                { icon: Workflow, label: 'Quản lý dự án' },
                { icon: ShieldCheck, label: 'Dữ liệu bảo mật' },
                { icon: Sparkles, label: 'Trải nghiệm đồng bộ' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm font-medium text-[var(--foreground)]">
                  <Icon className="mb-3 h-5 w-5 text-[var(--accent)]" />
                  {label}
                </div>
              ))}
            </div>
          </section>

          <div className="flex min-w-0 items-center justify-center xl:justify-end">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The form card on every auth page. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 shadow-2xl sm:p-8 xl:p-10">
      {children}
    </div>
  );
}

export function AuthHeader({ icon, title, subtitle }: { icon?: ReactNode; title: string; subtitle: ReactNode }) {
  return (
    <div className="mb-8 text-center">
      {icon && (
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-light)] text-[var(--accent)]">
          {icon}
        </div>
      )}
      <h1 className="mb-2 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">{title}</h1>
      <p className="text-sm text-[var(--muted)]">{subtitle}</p>
    </div>
  );
}

/** "──── HOẶC DÙNG EMAIL ────": two lines beside the text, never through it. */
export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="my-8 flex items-center gap-3 text-xs text-[var(--muted)]" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
      <span className="shrink-0 uppercase tracking-wide">{label}</span>
      <span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" />
    </div>
  );
}

export function AuthAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  const style = tone === 'error'
    ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`mb-6 rounded-xl border p-3 text-center text-sm ${style}`}>
      {children}
    </div>
  );
}

export const authInputClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-[var(--foreground)] placeholder:text-[var(--muted)] transition-all focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 read-only:cursor-not-allowed read-only:opacity-70';

/** A labelled input: the label is bound to the input through `id`. */
export function AuthField({
  id,
  label,
  aside,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; aside?: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 ml-1 mr-1 flex items-center justify-between">
        <label htmlFor={id} className="block text-sm font-medium text-[var(--foreground)]">{label}</label>
        {aside}
      </div>
      <input id={id} className={authInputClass} {...input} />
    </div>
  );
}

export function AuthSubmit({ loading, disabled, children }: { loading: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      aria-busy={loading}
      className="mt-2 flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 py-3 font-medium text-white shadow-lg shadow-purple-500/25 transition-all hover:from-purple-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? (
        <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-label="Đang xử lý">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      ) : children}
    </button>
  );
}

export const authLinkClass = 'font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]';
