'use client';
import { Link2, Type, Wifi, Contact, FileText, Image as ImageIcon, Map, Mic, MessageCircle, PlaySquare, CalendarDays, Camera, Globe, Send, Mail, List, Presentation, Phone, Music, Video, Star, Table, CreditCard, MessageSquare, Palette, LayoutGrid, Shapes, ShoppingBasket, Briefcase, Bitcoin, Calendar, Share2, MenuSquare, File, Ticket, Sheet, Banknote, ShoppingCart, QrCode, SmartphoneNfc, Smartphone, Users, X, Search } from 'lucide-react';
import { useState, useRef, useEffect, useId, useMemo, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { trapTab } from './Toast';

export interface QRTypeOption {
  id: string;
  label: string;
  icon: typeof Link2;
  /** No form yet: kept for labels of old projects, not offered in the menu. */
  hidden?: boolean;
}

export type QRTypeGroupId = 'link' | 'contact' | 'social' | 'file' | 'payment' | 'other';

/** Menu groups, by what the visitor wants to do. */
export const QR_TYPE_GROUPS: { id: QRTypeGroupId; label: string }[] = [
  { id: 'link', label: 'Liên kết' },
  { id: 'contact', label: 'Liên hệ & danh thiếp' },
  { id: 'social', label: 'Mạng xã hội' },
  { id: 'file', label: 'Tệp & tài liệu' },
  { id: 'payment', label: 'Thanh toán' },
  { id: 'other', label: 'Khác' },
];

const TYPE_GROUP: Record<string, QRTypeGroupId> = {
  URL: 'link', STORE: 'link', MULTIURL: 'link', LINKLIST: 'link', MAPS: 'link', BOOKING: 'link', CALENDAR: 'link',
  FORMS: 'link', REVIEW: 'link', VIDEO: 'link', MENU: 'link', TICKETS: 'link',
  VCARD: 'contact', PHONE: 'contact', SMS: 'contact', EMAIL: 'contact', WHATSAPP: 'contact',
  FACEBOOK: 'social', INSTAGRAM: 'social', TIKTOK: 'social', YOUTUBE: 'social', TELEGRAM: 'social', TWITTER: 'social',
  SNAPCHAT: 'social', LINKEDIN: 'social', REDDIT: 'social', SPOTIFY: 'social', SOCIAL: 'social', WECHAT: 'social',
  LINE: 'social', KAKAOTALK: 'social',
  PDF: 'file', IMAGE: 'file', GOOGLEDOC: 'file', SHEETS: 'file', EXCEL: 'file', OFFICE365: 'file',
  PAYMENT: 'payment', PAYPAL: 'payment', VENMO: 'payment', CRYPTO: 'payment', UPI: 'payment',
};

export function typeGroupOf(id: string): QRTypeGroupId {
  return TYPE_GROUP[id] ?? 'other';
}

/** Extra words people search for (matched with or without Vietnamese diacritics). */
const TYPE_KEYWORDS: Record<string, string> = {
  URL: 'link website trang web đường dẫn',
  STORE: 'app ứng dụng app store google play ios android tải app',
  VCARD: 'danh thiếp card liên hệ danh bạ contact name card',
  WIFI: 'wifi mạng mật khẩu internet',
  TEXT: 'văn bản chữ ghi chú text',
  PHONE: 'điện thoại gọi số phone call',
  SMS: 'tin nhắn nhắn tin',
  EMAIL: 'thư mail gmail',
  PDF: 'tài liệu file tệp',
  IMAGE: 'ảnh hình photo',
  MAPS: 'bản đồ địa chỉ vị trí google maps chỉ đường',
  FACEBOOK: 'fb fanpage trang',
  YOUTUBE: 'video kênh',
  TIKTOK: 'video ngắn',
  PAYMENT: 'chuyển khoản ngân hàng vietqr momo',
  MENU: 'thực đơn nhà hàng quán',
  BOOKING: 'đặt lịch hẹn đặt chỗ',
  REVIEW: 'đánh giá google review',
  CALENDAR: 'sự kiện lịch',
  FORMS: 'google form khảo sát',
  CRYPTO: 'bitcoin ví',
};

/** Shorter labels for the quick-pick grid. */
const SHORT_LABEL: Record<string, string> = {
  URL: 'Liên kết',
  VCARD: 'Danh thiếp',
  STORE: 'Ứng dụng',
  PHONE: 'Gọi điện',
};

/** The types most people use, shown first (mobile: 4-column grid with "Tất cả"). */
export const POPULAR_TYPES = ['URL', 'VCARD', 'WIFI', 'TEXT', 'STORE', 'FACEBOOK', 'PHONE'];

/** Lower-case, no Vietnamese diacritics: "Danh thiếp" -> "danh thiep". */
export function foldVietnamese(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function matchesQuery(type: QRTypeOption, query: string): boolean {
  const q = foldVietnamese(query);
  if (!q) return true;
  const group = QR_TYPE_GROUPS.find(g => g.id === typeGroupOf(type.id))?.label ?? '';
  const haystack = foldVietnamese(`${type.label} ${type.id} ${TYPE_KEYWORDS[type.id] ?? ''} ${group}`);
  return q.split(/\s+/).every(word => haystack.includes(word));
}

export const QR_TYPES: QRTypeOption[] = [
  { id: 'URL', label: 'Liên kết (URL)', icon: Link2 },
  { id: 'STORE', label: 'Ứng dụng di động', icon: Smartphone },
  { id: 'IMAGE', label: 'Hình ảnh', icon: ImageIcon },
  { id: 'PDF', label: 'PDF', icon: FileText },
  { id: 'TEXT', label: 'Văn bản', icon: Type },
  { id: 'WIFI', label: 'Wi-Fi', icon: Wifi },
  { id: 'MAPS', label: 'Bản đồ', icon: Map },
  { id: 'VCARD', label: 'Danh thiếp (vCard)', icon: Contact },
  { id: 'EMAIL', label: 'Email', icon: Mail },
  { id: 'WHATSAPP', label: 'WhatsApp', icon: MessageCircle },
  { id: 'YOUTUBE', label: 'YouTube', icon: PlaySquare },
  { id: 'BOOKING', label: 'Đặt lịch', icon: CalendarDays },
  { id: 'INSTAGRAM', label: 'Instagram', icon: Camera },
  { id: 'FACEBOOK', label: 'Facebook', icon: Globe },
  { id: 'TELEGRAM', label: 'Telegram', icon: Send },
  { id: 'PHONE', label: 'Gọi điện', icon: Phone },
  { id: 'SMS', label: 'SMS', icon: MessageSquare },
  { id: 'AUDIO', label: 'Âm thanh', icon: Mic, hidden: true },
  { id: 'LINKLIST', label: 'Danh sách liên kết', icon: List },
  { id: 'PPTX', label: 'PPTX', icon: Presentation, hidden: true },
  { id: 'MULTIURL', label: 'URL tuỳ chỉnh', icon: Link2 },
  { id: 'TIKTOK', label: 'TikTok', icon: Music },
  { id: 'VIDEO', label: 'Video', icon: Video },
  { id: 'FORMS', label: 'Biểu mẫu', icon: FileText },
  { id: 'PCR', label: 'PCR', icon: FileText },
  { id: 'TWITTER', label: 'X (Twitter)', icon: Share2 },
  { id: 'SNAPCHAT', label: 'Snapchat', icon: Share2 },
  { id: 'SPOTIFY', label: 'Spotify', icon: Music },
  { id: 'GOOGLEDOC', label: 'Google Doc', icon: FileText },
  { id: 'REVIEW', label: 'Đánh giá', icon: Star },
  { id: 'SHEETS', label: 'Bảng tính', icon: Table },
  { id: 'PAYMENT', label: 'Thanh toán', icon: CreditCard },
  { id: 'LOGO', label: 'Logo', icon: Palette },
  { id: 'OFFICE365', label: 'Office 365', icon: LayoutGrid },
  { id: 'SHAPED', label: 'Mã tạo hình', icon: Shapes },
  { id: 'PAYPAL', label: 'PayPal', icon: CreditCard },
  { id: 'ETSY', label: 'Etsy', icon: ShoppingBasket },
  { id: 'PNG', label: 'PNG', icon: ImageIcon, hidden: true },
  { id: 'LINKEDIN', label: 'LinkedIn', icon: Briefcase },
  { id: 'CRYPTO', label: 'Tiền mã hoá', icon: Bitcoin },
  { id: 'CALENDAR', label: 'Lịch', icon: Calendar },
  { id: 'SOCIAL', label: 'Mạng xã hội', icon: Share2 },
  { id: 'REDDIT', label: 'Reddit', icon: MessageCircle },
  { id: 'MENU', label: 'Thực đơn', icon: MenuSquare },
  { id: 'FILE', label: 'Tệp', icon: File, hidden: true },
  { id: 'TICKETS', label: 'Vé', icon: Ticket },
  { id: 'EXCEL', label: 'Excel', icon: Sheet },
  { id: 'VENMO', label: 'Venmo', icon: Banknote },
  { id: 'AMAZON', label: 'Amazon', icon: ShoppingCart },
  { id: '2DBARCODE', label: 'Mã vạch 2D', icon: QrCode },
  { id: 'UPI', label: 'UPI', icon: SmartphoneNfc },
  { id: 'ATTENDANCE', label: 'Điểm danh', icon: Users },
  { id: 'WECHAT', label: 'WeChat', icon: MessageCircle },
  { id: 'LINE', label: 'Line', icon: MessageCircle },
  { id: 'KAKAOTALK', label: 'KakaoTalk', icon: MessageCircle },
];


/** Types offered in the menu (the ones with a form). */
export const SELECTABLE_QR_TYPES = QR_TYPES.filter(t => !t.hidden);

export function isSelectableType(type: string): boolean {
  return SELECTABLE_QR_TYPES.some(t => t.id === type);
}

const subscribeNoop = () => () => {};
const getTrue = () => true;
const getFalse = () => false;

function shortLabel(type: QRTypeOption) {
  return SHORT_LABEL[type.id] ?? type.label;
}

export function QRTypeMenu({ activeType, onChange, disabled = false }: { activeType: string, onChange: (t: string) => void, disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const searchId = useId();
  // Portals need document.body, which only exists after hydration.
  const mounted = useSyncExternalStore(subscribeNoop, getTrue, getFalse);

  // Quick picks: the popular types, with the active one taking the last slot when it is not among them.
  const quick = useMemo(() => {
    const ids = [...POPULAR_TYPES];
    if (!ids.includes(activeType) && QR_TYPES.some(t => t.id === activeType)) ids[ids.length - 1] = activeType;
    return ids.map(id => QR_TYPES.find(t => t.id === id)!).filter(Boolean);
  }, [activeType]);

  const groups = useMemo(() => QR_TYPE_GROUPS
    .map(g => ({ ...g, types: SELECTABLE_QR_TYPES.filter(t => typeGroupOf(t.id) === g.id && matchesQuery(t, query)) }))
    .filter(g => g.types.length > 0), [query]);
  const resultCount = groups.reduce((n, g) => n + g.types.length, 0);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const openMenu = () => {
    if (disabled) return;
    setQuery('');
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    // On phones the keyboard would hide the list: focus the dialog, the search box is one tap away.
    if (coarse) dialogRef.current?.focus();
    else searchRef.current?.focus();
    const body = document.body;
    const previousOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else {
        trapTab(event, dialogRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      body.style.overflow = previousOverflow;
    };
  }, [open]);

  const pick = (id: string) => {
    if (disabled) return;
    onChange(id);
  };

  const modal = open ? (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-fadeIn flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border)]/60 bg-[var(--surface-raised)] outline-none apple-shadow-lg sm:max-h-[82vh] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)]/50 px-5 pb-3 pt-4">
          <div>
            <h2 id={titleId} className="text-[16px] font-semibold text-[var(--foreground)]">Chọn loại mã QR</h2>
            <p className="mt-0.5 text-[12px] text-[var(--muted)]">{SELECTABLE_QR_TYPES.length} loại, nhóm theo nhu cầu</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Đóng"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] transition-colors hover:bg-[var(--border)]"
          >
            <X className="h-4 w-4 text-[var(--muted)]" />
          </button>
        </div>

        <div className="border-b border-[var(--border)]/50 px-5 py-3">
          <label htmlFor={searchId} className="sr-only">Tìm loại mã</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm: wifi, danh thiep, ngân hàng..."
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              aria-describedby={`${searchId}-count`}
              className="apple-input !pl-10"
            />
          </div>
          <p id={`${searchId}-count`} className="sr-only" aria-live="polite">{query ? `${resultCount} kết quả` : ''}</p>
        </div>

        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          {groups.length === 0 && (
            <p className="py-10 text-center text-[13px] text-[var(--muted)]">
              Không tìm thấy loại phù hợp với “{query}”. Thử từ khoá khác, hoặc chọn <b>Liên kết (URL)</b> cho mọi đường dẫn web.
            </p>
          )}
          {groups.map(group => (
            <section key={group.id} className="mb-4 last:mb-1" aria-label={group.label}>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">{group.label}</h3>
              <div className="grid grid-cols-3 gap-1.5 min-[400px]:grid-cols-4 sm:grid-cols-5 md:grid-cols-6">
                {group.types.map(type => {
                  const Icon = type.icon;
                  const isActive = activeType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => { pick(type.id); close(); }}
                      aria-current={isActive ? 'true' : undefined}
                      className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl p-2 transition-colors duration-150 ${
                        isActive
                          ? 'bg-[var(--foreground)] text-[var(--background)]'
                          : 'bg-[var(--surface)] text-[var(--foreground)]/80 hover:bg-[var(--border)]/60'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2 : 1.6} aria-hidden="true" />
                      <span className="text-center text-[11.5px] font-medium leading-tight">{type.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <div className={`mb-5 ${disabled ? 'opacity-60' : ''}`}>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8" role="group" aria-label="Loại mã QR">
          {quick.map(type => {
            const Icon = type.icon;
            const isActive = activeType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => pick(type.id)}
                disabled={disabled && !isActive}
                aria-pressed={isActive}
                data-active={isActive}
                className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition-colors duration-200 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-[var(--foreground)] text-[var(--background)] shadow-sm'
                    : 'bg-[var(--surface)] text-[var(--foreground)]/75 hover:bg-[var(--border)]/60 hover:text-[var(--foreground)]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2 : 1.6} aria-hidden="true" />
                <span className="w-full truncate text-center text-[11px] font-medium leading-tight">{shortLabel(type)}</span>
              </button>
            );
          })}
          <button
            ref={triggerRef}
            type="button"
            onClick={openMenu}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[var(--border)] px-1 py-2 text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed"
          >
            <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
            <span className="text-[11px] font-semibold leading-tight">Tất cả</span>
          </button>
        </div>
      </div>

      {mounted && createPortal(modal, document.body)}
    </>
  );
}
