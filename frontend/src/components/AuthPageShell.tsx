import type { ReactNode } from 'react';
import Link from 'next/link';
import { QrCode, ShieldCheck, Sparkles, Workflow } from 'lucide-react';

export function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-hidden bg-[#0a0a0a] relative">
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-[12%] -top-[16%] h-[52%] w-[52%] rounded-full bg-purple-600/20 blur-[150px]" />
        <div className="absolute -bottom-[18%] -right-[10%] h-[54%] w-[54%] rounded-full bg-blue-600/20 blur-[160px]" />
      </div>

      <div data-page-shell className="app-page-shell relative z-10 min-h-[calc(100vh-64px)] py-8 md:py-12">
        <div className="app-page-shell-auth min-h-[calc(100vh-160px)]">
          <section className="hidden xl:flex min-h-[620px] flex-col justify-between rounded-[40px] border border-white/10 bg-white/[0.045] p-12 2xl:p-16 shadow-2xl backdrop-blur-xl">
            <div>
              <Link href="/" className="inline-flex items-center gap-3 text-white">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                  <QrCode className="h-6 w-6" />
                </span>
                <span className="text-xl font-bold tracking-tight">QR.DrNinhMai</span>
              </Link>

              <div className="mt-20 max-w-3xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/20 bg-purple-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-purple-200">
                  <Sparkles className="h-4 w-4" /> Không gian làm việc QR
                </span>
                <h2 className="mt-7 text-5xl font-extrabold leading-[1.05] tracking-tight text-white 2xl:text-6xl">
                  Tạo, quản lý và đo lường mọi điểm chạm.
                </h2>
                <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">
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
                <div key={label} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm font-medium text-zinc-300">
                  <Icon className="mb-3 h-5 w-5 text-purple-300" />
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
