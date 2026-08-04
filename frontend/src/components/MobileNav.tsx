'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, FolderOpen, CalendarDays, User, Heart, X, Menu, IdCard } from 'lucide-react';
import { AuthButton } from './AuthButton';

const NAV_ITEMS = [
  { href: '/', icon: Home, label: 'Trang Chủ', desc: 'Tạo mã QR ngay' },
  { href: '/?type=VCARD', icon: IdCard, label: 'Danh Thiếp', desc: 'Tạo VCard xịn xò' },
  { href: '/dashboard', icon: FolderOpen, label: 'Dự Án', desc: 'Quản lý mã QR đã tạo' },
  { href: '/events', icon: CalendarDays, label: 'Sự Kiện', desc: 'Check-in & quản lý vé' },
  { href: '/gioi-thieu', icon: User, label: 'Tác Giả', desc: 'BS. Ninh Thị Phương Mai' },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      {/* Hamburger */}
      <button
        onClick={() => setOpen(true)}
        className="w-11 h-11 rounded-xl hover:bg-[var(--surface)] transition-colors flex items-center justify-center"
        aria-label="Mở menu điều hướng"
        aria-expanded={open}
        aria-controls="mobile-navigation-drawer"
      >
        <Menu className="w-5 h-5 text-[var(--foreground)]" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              id="mobile-navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu điều hướng"
              className="fixed right-0 top-0 h-full w-[min(88vw,340px)] z-[101] bg-[var(--surface-raised)] dark:bg-[var(--surface)] shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 pb-2">
                <span className="font-semibold text-sm text-[var(--foreground)]">Menu</span>
                <button
                  onClick={() => setOpen(false)}
                  className="w-11 h-11 rounded-full bg-[var(--surface)] hover:bg-[var(--border)] transition-colors flex items-center justify-center"
                  aria-label="Đóng menu điều hướng"
                >
                  <X className="w-5 h-5 text-[var(--muted)]" />
                </button>
              </div>

              {/* Nav Items */}
              <div className="py-2 px-3 space-y-0.5">
                {NAV_ITEMS.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <motion.a
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, type: 'spring', damping: 25 }}
                      className="min-h-14 flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--surface)] transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[var(--surface)] flex items-center justify-center group-hover:bg-[var(--accent-light)] transition-colors">
                        <Icon className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--accent)] transition-colors" />
                      </div>
                      <div>
                        <p className="font-medium text-[13px] text-[var(--foreground)]">{item.label}</p>
                        <p className="text-[11px] text-[var(--muted)]">{item.desc}</p>
                      </div>
                    </motion.a>
                  );
                })}

                {/* Divider */}
                <div className="h-px bg-[var(--border)]/40 my-2 mx-3" />

                {/* Ủng hộ */}
                <motion.a
                  href="/ung-ho"
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2, type: 'spring', damping: 25 }}
                  className="min-h-14 flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-900/10 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center">
                    <Heart className="w-4 h-4 text-[var(--orange)]" />
                  </div>
                  <div>
                    <p className="font-medium text-[13px] text-[var(--orange)]">Ủng hộ tác giả</p>
                    <p className="text-[11px] text-[var(--muted)]">Mời ly cà phê duy trì server</p>
                  </div>
                </motion.a>
              </div>

              {/* Auth at bottom */}
              <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[var(--border)]/40 bg-[var(--surface)]">
                <AuthButton />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
