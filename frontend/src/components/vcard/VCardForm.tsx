'use client';
// Form for the digital business card (type VCARD). Every section except the name is optional.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ImagePlus, Plus, Trash2, ArrowUp, ArrowDown, X, Smartphone, AlertTriangle } from 'lucide-react';
import { SOCIAL_NETWORKS, THEME_COLORS, compressImage, type VCardProduct } from '@/utils/vcard';
import { buildVCard } from '@/utils/qrPayload';
import { SocialIcon } from './SocialIcon';
import { VCardPreview } from './VCardPreview';
import { trapTab } from '../Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Props {
  data: Record<string, any>;
  onChange: (key: string, value: any) => void;
  /** Static codes carry the contact itself: its size is shown and checked. */
  isDynamic?: boolean;
  /** Offered when a static card gets too dense. */
  onRequestDynamic?: () => void;
}

/** A static vCard above this many bytes makes a dense code that is hard to scan when printed small. */
export const STATIC_VCARD_WARN_BYTES = 1200;

const subscribeNoop = () => () => {};
const getTrue = () => true;
const getFalse = () => false;

/** "Xem thử" on phones and small screens: the card preview in a modal. */
function PreviewDialog({ data, isDynamic, onClose }: { data: Record<string, any>; isDynamic: boolean; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const body = document.body;
    const overflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else {
        trapTab(e, boxRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-label="Xem thử danh thiếp" className="animate-fadeIn relative max-h-full overflow-y-auto rounded-3xl bg-[var(--surface-raised)] p-4 pt-14 shadow-2xl">
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng xem thử" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]">
          <X className="h-5 w-5" />
        </button>
        <VCardPreview data={data} isDynamic={isDynamic} width={Math.min(300, typeof window === 'undefined' ? 300 : window.innerWidth - 72)} />
      </div>
    </div>
  );
}

const inputClass = 'apple-input';
const labelClass = 'block text-[13px] font-medium text-[var(--muted)] mb-1.5';
const MAX_PRODUCTS = 8;

function Section({ title, hint, open, children }: { title: string; hint?: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl border border-[var(--border)]/50 bg-[var(--surface)]/40 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer select-none items-center justify-between gap-3 px-4 py-3">
        <span>
          <span className="block text-[14px] font-semibold text-[var(--foreground)]">{title}</span>
          {hint && <span className="mt-0.5 block text-[12px] text-[var(--muted)]">{hint}</span>}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t border-[var(--border)]/40 px-4 pb-4 pt-3">{children}</div>
    </details>
  );
}

function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function ImagePicker({
  value, onPick, onClear, label, maxSide, square, shape = 'rounded',
}: {
  value?: string; onPick: (dataUrl: string) => void; onClear: () => void; label: string;
  maxSide: number; square?: boolean; shape?: 'circle' | 'rounded' | 'wide';
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const box = shape === 'circle' ? 'h-20 w-20 rounded-full' : shape === 'wide' ? 'h-20 w-36 rounded-xl' : 'h-20 w-20 rounded-xl';
  return (
    <div className="flex items-center gap-3">
      <div className={`${box} relative shrink-0 overflow-hidden border border-[var(--border)]/60 bg-[var(--surface-raised)]`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[var(--muted)]"><ImagePlus className="h-6 w-6" /></span>
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap gap-2">
          <label className={`cursor-pointer rounded-full border border-[var(--border)] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[var(--surface)] ${busy ? 'opacity-50' : ''}`}>
            {busy ? 'Đang xử lý…' : value ? 'Đổi ảnh' : label}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={busy}
              onChange={async e => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setBusy(true);
                setError(null);
                try {
                  onPick(await compressImage(file, maxSide, 0.8, square));
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Không xử lý được ảnh.');
                }
                setBusy(false);
              }}
            />
          </label>
          {value && (
            <button type="button" onClick={onClear} className="rounded-full px-3 py-1.5 text-[13px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
              Xoá
            </button>
          )}
        </div>
        <p className="text-[11.5px] text-[var(--muted)]">Ảnh được tự thu nhỏ và nén trước khi lưu.</p>
        {error && <p className="text-[12px] text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export function VCardForm({ data, onChange, isDynamic = false, onRequestDynamic }: Props) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const mounted = useSyncExternalStore(subscribeNoop, getTrue, getFalse);
  // Size of what a static code would encode (UTF-8 bytes).
  const staticBytes = useMemo(() => (isDynamic ? 0 : new TextEncoder().encode(buildVCard(data)).length), [data, isDynamic]);
  const closePreview = useCallback(() => setPreviewOpen(false), []);
  const socials: Record<string, string> = data.socials && typeof data.socials === 'object' ? data.socials : {};
  const products: VCardProduct[] = Array.isArray(data.products) ? data.products : [];
  const [shownNetworks, setShownNetworks] = useState<string[]>(() =>
    SOCIAL_NETWORKS.filter(n => socials[n.key]).map(n => n.key).concat(Object.keys(socials).length ? [] : ['zalo', 'facebook']),
  );
  const set = (key: string) => (e: { target: { value: string } }) => onChange(key, e.target.value);
  const setSocial = (key: string, value: string) => onChange('socials', { ...socials, [key]: value });
  const removeSocial = (key: string) => {
    const next = { ...socials };
    delete next[key];
    onChange('socials', next);
    setShownNetworks(s => s.filter(k => k !== key));
  };
  const setProduct = (i: number, patch: Partial<VCardProduct>) =>
    onChange('products', products.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  const moveProduct = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= products.length) return;
    const next = [...products];
    [next[i], next[j]] = [next[j], next[i]];
    onChange('products', next);
  };
  const theme = data.themeColor || THEME_COLORS[0];
  const autoSave = data.autoSave !== 'off';
  const hidden = SOCIAL_NETWORKS.filter(n => !shownNetworks.includes(n.key));

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_212px] lg:items-start lg:gap-4">
    <div className="min-w-0 space-y-3">
      <p className="rounded-xl bg-[var(--surface)] px-3 py-2 text-[12px] leading-relaxed text-[var(--muted)]">
        Chọn <b>Mã động</b> để danh thiếp có ảnh, lời giới thiệu, mạng xã hội và sản phẩm, sửa được sau khi in.
        Mã tĩnh chỉ chứa thông tin liên hệ cơ bản, camera lưu thẳng vào danh bạ không cần mạng.
      </p>

      <button
        type="button"
        onClick={() => setPreviewOpen(true)}
        aria-haspopup="dialog"
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] text-[13.5px] font-semibold text-[var(--foreground)] hover:bg-[var(--surface)] lg:hidden"
      >
        <Smartphone className="h-4 w-4" aria-hidden="true" /> Xem thử danh thiếp
      </button>

      {!isDynamic && staticBytes > STATIC_VCARD_WARN_BYTES && (
        <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200" role="status">
          <p className="flex items-start gap-1.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Danh thiếp tĩnh đang chứa {staticBytes.toLocaleString('vi-VN')} byte: mã QR sẽ rất dày, khó quét khi in nhỏ.
              Hãy bớt ghi chú, lời giới thiệu, mạng xã hội, hoặc dùng <b>Mã động</b>: mã luôn gọn và sửa được sau khi in.
            </span>
          </p>
          {onRequestDynamic && (
            <button type="button" onClick={onRequestDynamic} className="mt-2 min-h-9 rounded-lg bg-white/80 px-3 font-semibold text-amber-900 hover:bg-white dark:bg-black/30 dark:text-amber-100">
              Chuyển sang mã động
            </button>
          )}
        </div>
      )}
      {!isDynamic && staticBytes > 0 && staticBytes <= STATIC_VCARD_WARN_BYTES && (
        <p className="text-[12px] text-[var(--muted)]">Mã tĩnh: {staticBytes.toLocaleString('vi-VN')}/{STATIC_VCARD_WARN_BYTES.toLocaleString('vi-VN')} byte, mã vẫn gọn.</p>
      )}

      <Section title="Thông tin cá nhân" hint="Họ tên, chức danh, công ty" open>
        <div className="grid grid-cols-[88px_1fr] gap-2 sm:grid-cols-[90px_1fr_1fr]">
          <Field label="Danh xưng">
            <input value={data.prefix || ''} onChange={set('prefix')} className={inputClass} autoComplete="honorific-prefix" placeholder="BS., ThS." />
          </Field>
          <Field label="Họ và tên đệm">
            <input value={data.lastName || ''} onChange={set('lastName')} className={inputClass} placeholder="Nguyễn Văn" autoComplete="family-name" />
          </Field>
          <Field label="Tên" className="col-span-2 sm:col-span-1">
            <input value={data.firstName || ''} onChange={set('firstName')} className={inputClass} placeholder="An" autoComplete="given-name" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Chức danh / Vị trí">
            <input value={data.title || ''} onChange={set('title')} className={inputClass} autoComplete="organization-title" placeholder="Giám đốc kinh doanh" />
          </Field>
          <Field label="Phòng ban">
            <input value={data.department || ''} onChange={set('department')} className={inputClass} placeholder="Khối khách hàng doanh nghiệp" />
          </Field>
          <Field label="Công ty / Tổ chức">
            <input value={data.company || ''} onChange={set('company')} className={inputClass} autoComplete="organization" placeholder="Công ty TNHH ABC" />
          </Field>
          <Field label="Ngày sinh">
            <input value={data.birthday || ''} onChange={set('birthday')} className={inputClass} type="date" />
          </Field>
        </div>
        <Field label={`Giới thiệu bản thân / mô tả công việc (${String(data.bio || '').length}/500)`}>
          <textarea
            value={data.bio || ''}
            onChange={e => onChange('bio', e.target.value.slice(0, 500))}
            className={`${inputClass} resize-y`}
            rows={3}
            placeholder="VD: 10 năm kinh nghiệm tư vấn giải pháp gia dụng cho chuỗi bán lẻ…"
          />
        </Field>
      </Section>

      <Section title="Liên hệ" hint="Điện thoại, email, website, địa chỉ" open>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Số di động">
            <input value={data.mobile || data.phone || ''} onChange={set('mobile')} className={inputClass} type="tel" inputMode="tel" placeholder="0912 345 678" autoComplete="tel" />
          </Field>
          <Field label="Số máy bàn / công ty">
            <input value={data.workPhone || ''} onChange={set('workPhone')} className={inputClass} type="tel" inputMode="tel" autoComplete="tel" />
          </Field>
          <Field label="Email công việc">
            <input value={data.email || ''} onChange={set('email')} className={inputClass} type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} />
          </Field>
          <Field label="Email cá nhân">
            <input value={data.email2 || ''} onChange={set('email2')} className={inputClass} type="email" inputMode="email" autoComplete="off" autoCapitalize="off" spellCheck={false} />
          </Field>
          <Field label="Website" className="sm:col-span-2">
            <input value={data.website || ''} onChange={set('website')} className={inputClass} type="text" inputMode="url" autoComplete="url" autoCapitalize="off" spellCheck={false} placeholder="congty.vn" />
          </Field>
          <Field label="Địa chỉ" className="sm:col-span-2">
            <input value={data.address || ''} onChange={set('address')} className={inputClass} autoComplete="street-address" placeholder="Số nhà, đường, quận, thành phố" />
          </Field>
        </div>
      </Section>

      <Section title="Mạng xã hội" hint={`Zalo, Facebook, WeChat, TikTok… (${Object.values(socials).filter(Boolean).length} đã thêm)`} open={shownNetworks.length > 0}>
        {shownNetworks.map(key => {
          const n = SOCIAL_NETWORKS.find(x => x.key === key);
          if (!n) return null;
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: n.color }} title={n.label}>
                <SocialIcon network={n.key} />
              </span>
              <input
                value={socials[key] || ''}
                onChange={e => setSocial(key, e.target.value)}
                className={inputClass}
                placeholder={n.placeholder}
                aria-label={n.label}
              />
              <button type="button" onClick={() => removeSocial(key)} className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface)]" aria-label={`Bỏ ${n.label}`}>
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
        {hidden.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {hidden.map(n => (
              <button
                key={n.key}
                type="button"
                onClick={() => setShownNetworks(s => [...s, n.key])}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-2.5 py-1 text-[12.5px] font-medium hover:bg-[var(--surface)]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full text-white" style={{ background: n.color }}>
                  <SocialIcon network={n.key} className="h-3.5 w-3.5" />
                </span>
                {n.label}
              </button>
            ))}
          </div>
        )}
        <p className="text-[11.5px] text-[var(--muted)]">Zalo: nhập số điện thoại đăng ký Zalo, người quét bấm một chạm là mở trang Zalo của bạn để kết bạn hoặc nhắn tin.</p>
      </Section>

      <Section title="Ảnh & giao diện" hint="Ảnh đại diện, ảnh bìa, màu chủ đạo">
        <Field label="Ảnh đại diện (cũng được lưu vào danh bạ)">
          <ImagePicker
            value={data.avatar || ''}
            onPick={v => onChange('avatar', v)}
            onClear={() => onChange('avatar', '')}
            label="Tải ảnh đại diện"
            maxSide={400}
            square
            shape="circle"
          />
        </Field>
        {!data.avatar && (
          <Field label="Hoặc dán link ảnh">
            <input value={data.avatarUrl || ''} onChange={set('avatarUrl')} className={inputClass} type="text" inputMode="url" autoCapitalize="off" spellCheck={false} placeholder="https://..." />
          </Field>
        )}
        <Field label="Ảnh bìa (logo công ty, cửa hàng…)">
          <ImagePicker
            value={data.cover || ''}
            onPick={v => onChange('cover', v)}
            onClear={() => onChange('cover', '')}
            label="Tải ảnh bìa"
            maxSide={1000}
            shape="wide"
          />
        </Field>
        <div>
          <span className={labelClass}>Màu chủ đạo</span>
          <div className="flex flex-wrap items-center gap-2">
            {THEME_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => onChange('themeColor', c)}
                className={`h-8 w-8 rounded-full border-2 ${theme === c ? 'border-[var(--foreground)] scale-110' : 'border-transparent'} transition`}
                style={{ background: c }}
                aria-label={`Màu ${c}`}
              />
            ))}
            <input type="color" value={theme} onChange={set('themeColor')} className="h-8 w-10 cursor-pointer rounded border border-[var(--border)] bg-transparent" aria-label="Chọn màu khác" />
          </div>
        </div>
      </Section>

      <Section title="Sản phẩm & dịch vụ" hint={`Giới thiệu tối đa ${MAX_PRODUCTS} sản phẩm kèm ảnh, giá, liên kết (${products.length} đã thêm)`}>
        <Field label="Tiêu đề mục">
          <input value={data.productsTitle || ''} onChange={set('productsTitle')} className={inputClass} placeholder="Sản phẩm & dịch vụ" />
        </Field>
        {products.map((p, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-[var(--border)]/60 bg-[var(--background)] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Sản phẩm {i + 1}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => moveProduct(i, -1)} disabled={i === 0} className="rounded-full p-1.5 hover:bg-[var(--surface)] disabled:opacity-30" aria-label="Lên"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => moveProduct(i, 1)} disabled={i === products.length - 1} className="rounded-full p-1.5 hover:bg-[var(--surface)] disabled:opacity-30" aria-label="Xuống"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" onClick={() => onChange('products', products.filter((_, idx) => idx !== i))} className="rounded-full p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" aria-label="Xoá sản phẩm"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            <ImagePicker
              value={p.image || ''}
              onPick={v => setProduct(i, { image: v })}
              onClear={() => setProduct(i, { image: '' })}
              label="Ảnh sản phẩm"
              maxSide={600}
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px]">
              <input value={p.name || ''} onChange={e => setProduct(i, { name: e.target.value })} className={inputClass} placeholder="Tên sản phẩm" aria-label="Tên sản phẩm" />
              <input value={p.price || ''} onChange={e => setProduct(i, { price: e.target.value })} className={inputClass} placeholder="Giá, VD: 1.290.000đ" aria-label="Giá" />
            </div>
            <textarea value={p.description || ''} onChange={e => setProduct(i, { description: e.target.value.slice(0, 200) })} className={`${inputClass} resize-y`} rows={2} placeholder="Mô tả ngắn" aria-label="Mô tả" />
            <input value={p.url || ''} onChange={e => setProduct(i, { url: e.target.value })} className={inputClass} type="url" placeholder="Link mua hàng (Shopee, website…)" aria-label="Link mua hàng" />
          </div>
        ))}
        {products.length < MAX_PRODUCTS && (
          <button
            type="button"
            onClick={() => onChange('products', [...products, {}])}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] py-2.5 text-[13px] font-semibold hover:bg-[var(--surface)]"
          >
            <Plus className="h-4 w-4" /> Thêm sản phẩm
          </button>
        )}
      </Section>

      <Section title="Khi có người quét mã" hint="Lưu danh bạ tự động, ghi chú riêng">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={autoSave} onChange={e => onChange('autoSave', e.target.checked ? 'on' : 'off')} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
          <span className="text-[13px] leading-relaxed">
            <b>Tự động mở hộp thoại lưu danh bạ</b> ngay khi quét (iPhone và Android). Người quét chỉ cần bấm “Lưu”.
            Danh bạ gồm ảnh đại diện, các số điện thoại, email, ngày sinh, công ty, mạng xã hội và lời giới thiệu.
          </span>
        </label>
        <Field label="Ghi chú thêm (lưu kèm trong danh bạ)">
          <textarea value={data.notes || ''} onChange={set('notes')} className={`${inputClass} resize-none`} rows={2} />
        </Field>
      </Section>
    </div>

    <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="Xem trước danh thiếp">
      <VCardPreview data={data} isDynamic={isDynamic} width={212} />
    </aside>

    {mounted && previewOpen && createPortal(<PreviewDialog data={data} isDynamic={isDynamic} onClose={closePreview} />, document.body)}
    </div>
  );
}
