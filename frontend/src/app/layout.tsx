import type { Metadata, Viewport } from 'next'
import { Providers } from './providers'
import { AuthButton } from '../components/AuthButton'
import { MobileNav } from '../components/MobileNav'
import { InstallPrompt } from '../components/InstallPrompt'
import { QrCode } from 'lucide-react'
import { Be_Vietnam_Pro } from 'next/font/google'
import Link from 'next/link'
import packageManifest from '../../package.json'
import './globals.css'

const introPreflightScript = `(function(){var root=document.documentElement;var mode="skip";var key="qr-drninhmai:intro:payload-pattern:v1";var skipButton=null;var handleSkip=null;var handleKey=null;function unlock(){if(document.body)document.body.classList.remove("qr-intro-active");document.querySelectorAll("[data-qr-intro-lock]").forEach(function(element){if(element.getAttribute("data-qr-intro-had-inert")!=="1")element.removeAttribute("inert");if(element.getAttribute("data-qr-intro-had-busy")==="1")element.setAttribute("aria-busy",element.getAttribute("data-qr-intro-busy")||"");else element.removeAttribute("aria-busy");element.removeAttribute("data-qr-intro-lock");element.removeAttribute("data-qr-intro-had-inert");element.removeAttribute("data-qr-intro-had-busy");element.removeAttribute("data-qr-intro-busy")})}function lock(){if(document.body)document.body.classList.add("qr-intro-active");document.querySelectorAll("[data-intro-shell]").forEach(function(element){if(element.hasAttribute("data-qr-intro-lock"))return;element.setAttribute("data-qr-intro-lock","preflight");element.setAttribute("data-qr-intro-had-inert",element.hasAttribute("inert")?"1":"0");var busy=element.getAttribute("aria-busy");element.setAttribute("data-qr-intro-had-busy",busy===null?"0":"1");if(busy!==null)element.setAttribute("data-qr-intro-busy",busy);element.setAttribute("inert","");element.setAttribute("aria-busy","true")})}function unbind(){if(skipButton&&handleSkip)skipButton.removeEventListener("click",handleSkip);if(handleKey)window.removeEventListener("keydown",handleKey);skipButton=null;handleSkip=null;handleKey=null}function setSkipped(){unlock();window.__QR_INTRO_MODE__="skip";root.setAttribute("data-qr-intro","skip")}function requestExit(){unbind();if(typeof window.__QR_INTRO_FORCE_EXIT__==="function")window.__QR_INTRO_FORCE_EXIT__();else setSkipped()}function finish(){unbind();if(typeof window.__QR_INTRO_FORCE_EXIT__==="function")window.__QR_INTRO_FORCE_EXIT__();setSkipped()}function bind(){skipButton=document.querySelector("[data-qr-intro-skip]");handleSkip=requestExit;if(skipButton)skipButton.addEventListener("click",handleSkip);handleKey=function(event){if(event.key==="Escape")requestExit()};window.addEventListener("keydown",handleKey);window.__QR_INTRO_PREHYDRATION_CLEANUP__=unbind}function start(){lock();bind();window.__QR_INTRO_STARTED_AT__=performance.now();window.__QR_INTRO_FAILSAFE__=window.setTimeout(finish,mode==="reduce"?0:2500)}try{var entries=window.performance&&performance.getEntriesByType?performance.getEntriesByType("navigation"):[];var navigation=entries[0];var backForward=navigation&&navigation.type==="back_forward";var firstHome=location.pathname==="/"&&!backForward&&sessionStorage.getItem(key)!=="seen";if(firstHome){sessionStorage.setItem(key,"seen");mode=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches?"reduce":"play"}}catch(error){mode="skip"}window.__QR_INTRO_MODE__=mode;root.setAttribute("data-qr-intro",mode);if(mode!=="skip"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start()}})()`

function IntroPreflightScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: introPreflightScript }}
    />
  )
}

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-be-vietnam',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
})

export const metadata: Metadata = {
  title: 'QR Sự kiện & Check-in Tự động | Danh thiếp điện tử | QR.DrNinhMai',
  description: 'Nền tảng tạo mã QR chuyên nghiệp cho Quản lý Sự kiện, Check-in tự động và Danh thiếp điện tử thông minh. Miễn phí, không giới hạn, không quảng cáo.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/icon-192.png' },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#030712' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi" data-qr-intro="skip" suppressHydrationWarning>
      <head>
        <IntroPreflightScript />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="QR.DrNinhMai" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body suppressHydrationWarning className={`${beVietnamPro.variable} bg-white dark:bg-black text-[var(--foreground)]`}>
        <Providers>
          {/* ═══════ NAVBAR — Apple-style ═══════ */}
          <nav data-intro-shell suppressHydrationWarning className="fixed w-full z-50 border-b border-[var(--border)]/50 backdrop-blur-xl backdrop-saturate-150 bg-[var(--background)]/88 shadow-[0_1px_0_rgba(15,23,42,0.03)]">
            <div className="nav-gradient-line" />
            <div className="max-w-[2080px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16">
              <div className="flex justify-between items-center h-[64px]">
                {/* Left: Logo */}
                <Link href="/" className="flex-shrink-0 flex items-center gap-2" aria-label="QR.DrNinhMai - Trang chủ">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-50 dark:from-indigo-500/20 dark:to-purple-500/20 rounded-xl flex items-center justify-center shadow-sm border border-indigo-500/10">
                    <QrCode className="w-5 h-5 text-indigo-500" />
                  </div>
                  <span className="font-bold text-[18px] tracking-tight">
                    QR.<span className="gradient-text-animated">DrNinhMai</span>
                  </span>
                </Link>

                {/* Center: Nav Links (desktop) */}
                <div className="hidden md:flex items-center gap-8">
                  {[
                    { href: '/', label: 'Trang chủ' },
                    { href: '/?type=VCARD', label: 'Danh thiếp' },
                    { href: '/dashboard', label: 'Dự án' },
                    { href: '/events', label: 'Sự kiện' },
                    { href: '/gioi-thieu', label: 'Tác giả' },
                  ].map(link => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--foreground)] transition-colors duration-200"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2">
                  <a
                    href="/ung-ho"
                    className="hidden md:inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-[var(--orange)] hover:text-white hover:bg-[var(--orange)] rounded-full border border-[var(--orange)]/30 transition-all duration-200"
                  >
                    Ủng hộ
                  </a>
                  <div className="hidden md:block">
                    <AuthButton />
                  </div>
                  <MobileNav />
                </div>
              </div>
            </div>
          </nav>

          <main className="pt-[64px] min-h-screen">
            {children}
          </main>

          {/* PWA Install Prompt */}
          <div data-intro-shell suppressHydrationWarning>
            <InstallPrompt />
          </div>

          {/* ═══════ FOOTER — Premium ═══════ */}
          <footer data-intro-shell suppressHydrationWarning className="relative overflow-hidden border-t border-[var(--border)]/50 py-9 sm:py-12 mt-14 sm:mt-20">
            <div className="absolute inset-0 bg-[var(--section-bg)]" />
            <div className="relative max-w-[2080px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-16">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-6 md:gap-8">
                {/* Brand */}
                <div className="col-span-2 md:col-span-1">
                  <div className="font-bold text-sm mb-3">
                    <span className="gradient-text">QR.DrNinhMai</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    Tạo mã QR chuyên nghiệp, luôn miễn phí.
                  </p>
                </div>

                {/* Resources */}
                <div>
                  <h4 className="font-medium text-[11px] uppercase tracking-wide text-[var(--muted)] mb-3">Tài nguyên</h4>
                  <ul className="space-y-1.5">
                    {[
                      { href: '/faq', label: 'Câu hỏi thường gặp' },
                      { href: '/articles', label: 'Bài viết' },
                      { href: '/instructions', label: 'Hướng dẫn' },
                      { href: '/cases', label: 'Ứng dụng thực tế' },
                    ].map(l => (
                      <li key={l.href}><a href={l.href} className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">{l.label}</a></li>
                    ))}
                  </ul>
                </div>

                {/* Products */}
                <div>
                  <h4 className="font-medium text-[11px] uppercase tracking-wide text-[var(--muted)] mb-3">Sản phẩm</h4>
                  <ul className="space-y-1.5">
                    {[
                      { href: '/', label: 'Tạo mã QR' },
                      { href: '/dashboard', label: 'Quản trị dự án' },
                      { href: '/events', label: 'Sự kiện & Check-in' },
                    ].map(l => (
                      <li key={l.href}><a href={l.href} className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">{l.label}</a></li>
                    ))}
                  </ul>
                </div>

                {/* Legal */}
                <div>
                  <h4 className="font-medium text-[11px] uppercase tracking-wide text-[var(--muted)] mb-3">Pháp lý</h4>
                  <ul className="space-y-1.5">
                    {[
                      { href: '/terms', label: 'Điều khoản (Terms)' },
                      { href: '/privacy', label: 'Bảo mật (Privacy Policy)' },
                      { href: '/contact', label: 'Liên hệ' },
                    ].map(l => (
                      <li key={l.href}><a href={l.href} className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">{l.label}</a></li>
                    ))}
                  </ul>
                </div>

                {/* Support */}
                <div>
                  <h4 className="font-medium text-[11px] uppercase tracking-wide text-[var(--muted)] mb-3">Cộng đồng</h4>
                  <ul className="space-y-1.5">
                    <li><a href="/gioi-thieu" className="text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">Về tác giả</a></li>
                    <li><a href="/ung-ho" className="text-xs text-[var(--orange)] hover:text-[var(--foreground)] font-medium transition-colors">Ủng hộ tác giả</a></li>
                  </ul>
                </div>
              </div>

              {/* Copyright */}
              <div className="mt-8 pt-5 border-t border-[var(--border)]/40 flex flex-col sm:flex-row justify-between items-center gap-2">
                <p className="text-[11px] text-[var(--muted)]">
                  &copy; {new Date().getFullYear()} QR.DrNinhMai • v{packageManifest.version}. Made with <span className="inline-block animate-heartbeat">❤️</span> in Vietnam.
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Miễn phí · Mã nguồn mở · Không quảng cáo
                </p>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
