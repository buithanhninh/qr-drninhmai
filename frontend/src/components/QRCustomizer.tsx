'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { PaintBucket, Hexagon, Image as ImgIcon, Shield, Frame, Type, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { checkScannability, eclAtLeast, eclOf, LOGO_MIN_ECL, MIN_CONTRAST, type Ecl } from './scannability';
import { toast } from './Toast';

interface QRCustomizerProps {
  options: any;
  onChange: (key: string, value: any) => void;
}

type TabId = 'shape' | 'patterns' | 'frames' | 'text' | 'logo' | 'templates' | 'scannability';

const TABS: { id: TabId; label: string; icon: typeof PaintBucket }[] = [
  { id: 'shape', label: 'Màu sắc', icon: PaintBucket },
  { id: 'patterns', label: 'Kiểu mẫu', icon: Hexagon },
  { id: 'frames', label: 'Khung', icon: Frame },
  { id: 'text', label: 'Chữ kèm', icon: Type },
  { id: 'logo', label: 'Logo', icon: ImgIcon },
  { id: 'templates', label: 'Mẫu có sẵn', icon: Sparkles },
  { id: 'scannability', label: 'Độ dễ quét', icon: Shield },
];

const BODY_PATTERNS = [
  { id: 'square', label: 'Vuông', preview: '▪▪▪' },
  { id: 'dots', label: 'Chấm tròn', preview: '●●●' },
  { id: 'rounded', label: 'Bo góc', preview: '◉◉◉' },
  { id: 'classy', label: 'Thanh lịch', preview: '◆◆◆' },
  { id: 'classy-rounded', label: 'Thanh lịch bo tròn', preview: '◈◈◈' },
  { id: 'extra-rounded', label: 'Bo tròn nhiều', preview: '⬬⬬⬬' },
];

const CORNER_STYLES = [
  { id: 'square', label: 'Vuông' },
  { id: 'dot', label: 'Chấm tròn' },
  { id: 'extra-rounded', label: 'Bo tròn' },
];

const FRAME_STYLES = [
  { id: 'none', label: 'Không khung', color: 'transparent' },
  { id: 'simple-black', label: 'Viền đen', color: '#000000' },
  { id: 'simple-white', label: 'Viền trắng', color: '#ffffff' },
  { id: 'rounded-red', label: 'Đỏ bo góc', color: '#ef4444' },
  { id: 'rounded-blue', label: 'Xanh dương', color: '#3b82f6' },
  { id: 'rounded-green', label: 'Xanh lá', color: '#22c55e' },
  { id: 'rounded-purple', label: 'Tím', color: '#a855f7' },
  { id: 'rounded-orange', label: 'Cam', color: '#f97316' },
  { id: 'rounded-pink', label: 'Hồng', color: '#ec4899' },
  { id: 'rounded-yellow', label: 'Vàng', color: '#eab308' },
  { id: 'rounded-teal', label: 'Xanh ngọc', color: '#14b8a6' },
  { id: 'gradient-sunset', label: 'Hoàng hôn', color: 'linear-gradient(135deg,#f97316,#ec4899)' },
];

// Every template keeps dark modules on a light background with a contrast of at least 4:1.
const PREMADE_TEMPLATES = [
  { id: 'classic', label: 'Cổ điển', fg: '#000000', bg: '#ffffff', dots: 'square', ecl: 'M' },
  { id: 'ocean', label: 'Biển xanh', fg: '#1e40af', bg: '#dbeafe', dots: 'rounded', ecl: 'M' },
  { id: 'forest', label: 'Rừng xanh', fg: '#166534', bg: '#dcfce7', dots: 'dots', ecl: 'H' },
  { id: 'sunset', label: 'Hoàng hôn', fg: '#c2410c', bg: '#fff7ed', dots: 'classy', ecl: 'M' },
  { id: 'royal', label: 'Tím hoàng gia', fg: '#7c3aed', bg: '#f5f3ff', dots: 'extra-rounded', ecl: 'Q' },
  { id: 'cherry', label: 'Đỏ anh đào', fg: '#b91c1c', bg: '#fef2f2', dots: 'rounded', ecl: 'M' },
  { id: 'midnight', label: 'Đêm xanh', fg: '#0f172a', bg: '#e2e8f0', dots: 'dots', ecl: 'H' },
  { id: 'gold', label: 'Vàng sang trọng', fg: '#92400e', bg: '#fefce8', dots: 'classy', ecl: 'Q' },
  { id: 'pink', label: 'Hồng mộng mơ', fg: '#be185d', bg: '#fdf2f8', dots: 'rounded', ecl: 'M' },
  { id: 'teal', label: 'Xanh ngọc', fg: '#0f766e', bg: '#f0fdfa', dots: 'dots', ecl: 'M' },
  { id: 'slate', label: 'Xám hiện đại', fg: '#334155', bg: '#f8fafc', dots: 'extra-rounded', ecl: 'M' },
  { id: 'neon', label: 'Neon', fg: '#155e75', bg: '#ecfeff', dots: 'dots', ecl: 'H' },
];

const QUICK_COLORS = ['#000000', '#1e40af', '#dc2626', '#166534', '#7c3aed', '#c2410c', '#db2777', '#0f766e', '#92400e', '#334155', '#6d28d9', '#0e7490'];

const LOGO_PRESETS = [
  { id: 'google', label: 'Google', url: '/logo-presets/google.svg' },
  { id: 'facebook', label: 'Facebook', url: '/logo-presets/facebook.svg' },
  { id: 'apple', label: 'Apple', url: '/logo-presets/apple.svg' },
  { id: 'twitter', label: 'X', url: '/logo-presets/x.svg' },
  { id: 'wifi', label: 'Wi-Fi', url: '/logo-presets/wifi.svg' },
];

const ECL_LEVELS = [
  { id: 'L', label: 'Thấp (7%)', desc: 'Mã thưa nhất', color: 'from-green-500 to-emerald-500' },
  { id: 'M', label: 'Trung bình (15%)', desc: 'Cân bằng', color: 'from-blue-500 to-indigo-500' },
  { id: 'Q', label: 'Khá (25%)', desc: 'Nên dùng khi có logo', color: 'from-purple-500 to-violet-500' },
  { id: 'H', label: 'Cao (30%)', desc: 'Chống hỏng tốt nhất', color: 'from-red-500 to-pink-500' },
];

const FONTS = ['Roboto', 'Inter', 'Montserrat', 'Playfair Display', 'Oswald', 'Poppins', 'Lato', 'Open Sans'];

const LOGO_MAX_PX = 256;

const sectionTitle = 'text-sm font-semibold mb-3 text-[var(--foreground)]';
const fieldLabel = 'text-[12px] font-medium text-[var(--muted)] mb-1 block';
const selectedChoice = 'border-[var(--accent)] bg-[var(--accent-light)] text-[var(--accent)] font-semibold';
const idleChoice = 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface)]';

/**
 * Logos are stored inside the design JSON: downscale to at most 256px and re-encode
 * (WebP when the browser can, PNG otherwise) so a phone photo doesn't become megabytes.
 */
async function compressLogo(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not an image');
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = src;
    });
    const w = img.naturalWidth || LOGO_MAX_PX;
    const h = img.naturalHeight || LOGO_MAX_PX;
    const scale = Math.min(1, LOGO_MAX_PX / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', 0.9);
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(src);
  }
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>{label}</label>
      <div className="flex items-center gap-2">
        <span className="inline-flex h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] shadow-inner">
          <input
            id={id}
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-14 w-14 -m-1.5 cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
        <span className="font-mono text-[13px] uppercase text-[var(--foreground)]">{value}</span>
      </div>
    </div>
  );
}

export function QRCustomizer({ options, onChange }: QRCustomizerProps) {
  const [activeTab, setActiveTab] = useState<TabId>('shape');
  const [logoNotice, setLogoNotice] = useState<string | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();
  const scan = useMemo(() => checkScannability(options), [options]);

  const fg = options.dotsOptions?.color || '#000000';
  const bg = options.backgroundOptions?.color || '#ffffff';

  const applyTemplate = (tpl: typeof PREMADE_TEMPLATES[0]) => {
    onChange('dotsOptions', { ...options.dotsOptions, color: tpl.fg, type: tpl.dots });
    onChange('backgroundOptions', { ...options.backgroundOptions, color: tpl.bg });
    // A template never lowers the error correction a logo needs.
    const ecl = options.image && !eclAtLeast(tpl.ecl as Ecl, LOGO_MIN_ECL) ? LOGO_MIN_ECL : tpl.ecl;
    onChange('errorCorrectionLevel', ecl);
  };

  /** Sets a logo and raises error correction to Q when it is lower, telling the visitor. */
  const setLogo = (image: string) => {
    onChange('image', image);
    const current = eclOf(options);
    if (!eclAtLeast(current, LOGO_MIN_ECL)) {
      onChange('errorCorrectionLevel', LOGO_MIN_ECL);
      const msg = `Đã tự nâng mức sửa lỗi từ ${current} lên ${LOGO_MIN_ECL} để mã vẫn quét được khi logo che một phần.`;
      setLogoNotice(msg);
      toast.info(msg);
    } else {
      setLogoNotice(null);
    }
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActiveTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  const tabId = (id: string) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;

  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-2xl p-4 md:p-6 mt-5 border border-[var(--border)]/40 apple-shadow mb-10 md:mb-0">
      <h3 className="text-[17px] font-semibold mb-1 text-[var(--foreground)]">Tuỳ chỉnh nâng cao</h3>
      <p className="text-[13px] text-[var(--muted)] mb-4">Màu sắc, khung, chữ và logo. Mọi thay đổi hiện ngay ở phần xem trước.</p>

      {/* Always-visible scannability summary */}
      {scan.issues.length > 0 ? (
        <button
          type="button"
          onClick={() => { setActiveTab('scannability'); tabRefs.current.scannability?.focus(); }}
          className="mb-4 flex w-full items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2.5 text-left text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span><b>Mã có thể khó quét.</b> {scan.issues[0].message} <u>Xem cách sửa</u></span>
        </button>
      ) : (
        <p className="mb-4 flex items-center gap-2 text-[12.5px] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          Dễ quét: tương phản {scan.contrast ? `${scan.contrast.toFixed(1)}:1` : 'tốt'}, mức sửa lỗi {eclOf(options)}.
        </p>
      )}

      {/* Tabs: text labels on every screen size, the row scrolls sideways on phones */}
      <div className="-mx-4 mb-5 border-b border-[var(--border)]/50 px-4 md:mx-0 md:px-0">
        <div role="tablist" aria-label="Nhóm tuỳ chỉnh" className="flex gap-1 overflow-x-auto scrollbar-hide [scroll-padding-inline:16px]">
          {TABS.map((tab, i) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(node) => { tabRefs.current[tab.id] = node; }}
                id={tabId(tab.id)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`-mb-px flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  selected
                    ? 'border-[var(--accent)] text-[var(--foreground)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
                {tab.id === 'scannability' && scan.issues.length > 0 && (
                  <span className="ml-0.5 h-2 w-2 rounded-full bg-amber-500" aria-label="có cảnh báo" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={tabId(activeTab)} tabIndex={0} className="outline-none">

      {/* ==================== TAB: Màu sắc ==================== */}
      {activeTab === 'shape' && (
        <div className="space-y-6 animate-fadeIn">
          <div>
            <div className={`${sectionTitle} flex items-center`}>
              <PaintBucket className="w-4 h-4 mr-2" aria-hidden="true" /> Màu chính
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ColorField label="Màu mã (nên tối)" value={fg} onChange={(c) => onChange('dotsOptions', { ...options.dotsOptions, color: c })} />
              <ColorField label="Màu nền (nên sáng)" value={bg} onChange={(c) => onChange('backgroundOptions', { ...options.backgroundOptions, color: c })} />
            </div>
          </div>

          <hr className="border-[var(--border)]/50" />

          <div>
            <div className={sectionTitle}>Màu nhanh cho mã</div>
            <div className="flex flex-wrap gap-2">
              {QUICK_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange('dotsOptions', { ...options.dotsOptions, color: c })}
                  aria-label={`Chọn màu mã ${c}`}
                  aria-pressed={fg === c}
                  title={c}
                  className={`h-11 w-11 rounded-xl border-2 transition-transform hover:scale-105 ${fg === c ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30 scale-105' : 'border-[var(--border)]'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => onChange('backgroundOptions', { ...options.backgroundOptions, color: '#ffffff' })}
                aria-label="Đặt nền trắng"
                aria-pressed={bg.toLowerCase() === '#ffffff'}
                title="Nền trắng"
                className={`h-11 rounded-xl border-2 bg-white px-3 text-[12px] font-semibold text-slate-700 ${bg.toLowerCase() === '#ffffff' ? 'border-[var(--accent)]' : 'border-[var(--border)]'}`}
              >
                Nền trắng
              </button>
            </div>
          </div>

          <hr className="border-[var(--border)]/50" />

          <div>
            <div className={sectionTitle}>Kiểu chấm ở mắt góc</div>
            <div className="flex gap-2 flex-wrap">
              {CORNER_STYLES.map(cs => (
                <button
                  key={cs.id}
                  type="button"
                  aria-pressed={options.cornersDotOptions?.type === cs.id}
                  onClick={() => onChange('cornersDotOptions', { ...options.cornersDotOptions, type: cs.id })}
                  className={`min-h-11 px-4 py-2 text-sm border rounded-xl transition ${options.cornersDotOptions?.type === cs.id ? selectedChoice : idleChoice}`}
                >
                  {cs.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Kiểu mẫu ==================== */}
      {activeTab === 'patterns' && (
        <div className="space-y-6 animate-fadeIn">
          <div className={sectionTitle}>Kiểu chấm của mã</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BODY_PATTERNS.map(p => (
              <button
                key={p.id}
                type="button"
                aria-pressed={options.dotsOptions?.type === p.id}
                onClick={() => onChange('dotsOptions', { ...options.dotsOptions, type: p.id })}
                className={`p-4 rounded-2xl border-2 text-center transition-all ${options.dotsOptions?.type === p.id ? selectedChoice : idleChoice}`}
              >
                <div className="text-2xl mb-2 tracking-widest" aria-hidden="true">{p.preview}</div>
                <div className="text-[12px] font-semibold">{p.label}</div>
              </button>
            ))}
          </div>

          <hr className="border-[var(--border)]/50" />

          <div className={sectionTitle}>Khung mắt góc</div>
          <div className="grid grid-cols-3 gap-3">
            {CORNER_STYLES.map(cs => (
              <button
                key={cs.id}
                type="button"
                aria-pressed={options.cornersSquareOptions?.type === cs.id}
                onClick={() => onChange('cornersSquareOptions', { ...options.cornersSquareOptions, type: cs.id })}
                className={`min-h-11 p-3 rounded-xl border-2 text-center text-[12px] font-semibold transition-all ${options.cornersSquareOptions?.type === cs.id ? selectedChoice : idleChoice}`}
              >
                {cs.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB: Khung ==================== */}
      {activeTab === 'frames' && (
        <div className="space-y-6 animate-fadeIn">
          <div className={sectionTitle}>Khung viền</div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {FRAME_STYLES.map(f => {
              const selected = (options.frame || 'none') === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onChange('frame', f.id)}
                  className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center h-24 transition-all ${selected ? selectedChoice : idleChoice}`}
                >
                  <div
                    className="w-10 h-10 rounded-lg border-[3px] mb-1.5 bg-white shadow-[0_0_0_1px_var(--border)]"
                    style={f.color.startsWith('linear')
                      ? { borderColor: 'transparent', background: `linear-gradient(#fff,#fff) padding-box, ${f.color} border-box` }
                      : { borderColor: f.color === 'transparent' ? 'transparent' : f.color }}
                  >
                    {f.id === 'none' && <div className="w-full h-full flex items-center justify-center text-slate-400 text-lg" aria-hidden="true">✕</div>}
                  </div>
                  <span className="text-[11px] font-semibold text-center leading-tight">{f.label}</span>
                </button>
              );
            })}
          </div>

          <hr className="border-[var(--border)]/50" />

          <div>
            <div className={sectionTitle}>Nền khung</div>
            <div className="flex flex-wrap items-end gap-4">
              <ColorField label="Màu nền khung" value={options.frameBackgroundColor || '#FFFFFF'} onChange={(c) => onChange('frameBackgroundColor', c)} />
              <label className="flex min-h-11 items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.frameTransparent || false}
                  onChange={(e) => onChange('frameTransparent', e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span className="text-sm text-[var(--foreground)]">Nền trong suốt</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Chữ kèm ==================== */}
      {activeTab === 'text' && (
        <div className="space-y-5 animate-fadeIn">
          <div>
            <label htmlFor={`${baseId}-text`} className={fieldLabel}>Dòng chữ hiển thị cạnh mã</label>
            <input
              id={`${baseId}-text`}
              value={options.additionalText || ''}
              onChange={(e) => onChange('additionalText', e.target.value)}
              placeholder="VD: Quét để xem thực đơn"
              maxLength={80}
              autoComplete="off"
              className="apple-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-3">
            <div>
              <label htmlFor={`${baseId}-font`} className={fieldLabel}>Phông chữ</label>
              <select id={`${baseId}-font`} value={options.textFont || 'Roboto'} onChange={(e) => onChange('textFont', e.target.value)} className="apple-input">
                {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${baseId}-size`} className={fieldLabel}>Cỡ chữ</label>
              <select id={`${baseId}-size`} value={options.textSize || 'auto'} onChange={(e) => onChange('textSize', e.target.value)} className="apple-input">
                <option value="auto">Tự động</option>
                {[8, 10, 12, 14, 16, 18, 20, 24, 28, 32].map(s => <option key={s} value={s}>{s}px</option>)}
              </select>
            </div>
            <ColorField label="Màu chữ" value={options.textColor || '#9C3AAF'} onChange={(c) => onChange('textColor', c)} />
          </div>

          <div>
            <span className={fieldLabel}>Vị trí chữ</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[['top', 'Phía trên'], ['bottom', 'Phía dưới'], ['left', 'Bên trái'], ['right', 'Bên phải']].map(([pos, label]) => (
                <button
                  key={pos}
                  type="button"
                  aria-pressed={(options.textPosition || 'bottom') === pos}
                  onClick={() => onChange('textPosition', pos)}
                  className={`min-h-11 px-3 text-[13px] font-semibold border rounded-xl transition ${(options.textPosition || 'bottom') === pos ? selectedChoice : idleChoice}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Logo ==================== */}
      {activeTab === 'logo' && (
        <div className="space-y-6 animate-fadeIn">
          <div className={sectionTitle}>Chèn logo vào giữa mã</div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {LOGO_PRESETS.map(logo => (
              <button
                key={logo.id}
                type="button"
                aria-pressed={options.image === logo.url}
                onClick={() => setLogo(logo.url)}
                className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all ${options.image === logo.url ? selectedChoice : idleChoice}`}
              >
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.url} className="w-8 h-8 object-contain" alt="" />
                </span>
                <span className="text-[11px] font-semibold">{logo.label}</span>
              </button>
            ))}
          </div>

          <div>
            <div className={sectionTitle}>Hoặc tải logo của bạn</div>
            <label className="cursor-pointer bg-[var(--accent-light)] text-[var(--accent)] min-h-11 px-5 rounded-xl font-semibold hover:opacity-90 transition inline-flex items-center gap-2">
              <ImgIcon className="w-4 h-4" aria-hidden="true" />
              <span>Chọn ảnh từ thiết bị</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={async (e) => {
                  const input = e.currentTarget;
                  const file = input.files?.[0];
                  input.value = '';
                  if (!file) return;
                  try {
                    setLogo(await compressLogo(file));
                  } catch {
                    toast.error('Không đọc được ảnh này, vui lòng chọn ảnh PNG, JPG, WebP hoặc SVG khác.');
                  }
                }}
              />
            </label>
            <p className="mt-2 text-[12px] text-[var(--muted)]">Ảnh được thu nhỏ còn tối đa {LOGO_MAX_PX}px trước khi lưu.</p>
          </div>

          {logoNotice && options.image && (
            <p className="rounded-xl bg-[var(--accent-light)] px-3 py-2 text-[12.5px] text-[var(--accent)]" role="status">{logoNotice}</p>
          )}

          <div>
            <label htmlFor={`${baseId}-logo-margin`} className={fieldLabel}>Khoảng trống quanh logo</label>
            <input
              id={`${baseId}-logo-margin`}
              type="range"
              min="5" max="30" step="1"
              value={options.imageMargin || 10}
              onChange={(e) => onChange('imageMargin', parseInt(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
            <div className="flex justify-between text-[12px] text-[var(--muted)] mt-1">
              <span>Ít</span>
              <span>{options.imageMargin || 10}px</span>
              <span>Nhiều</span>
            </div>
          </div>

          {options.image && (
            <button
              type="button"
              onClick={() => { onChange('image', null); setLogoNotice(null); }}
              className="min-h-11 text-sm bg-red-50 text-red-700 px-4 rounded-xl font-semibold hover:bg-red-100 transition inline-flex items-center gap-2 dark:bg-red-950/40 dark:text-red-300"
            >
              <span aria-hidden="true">✕</span> Xoá logo
            </button>
          )}
        </div>
      )}

      {/* ==================== TAB: Mẫu có sẵn ==================== */}
      {activeTab === 'templates' && (
        <div className="space-y-4 animate-fadeIn">
          <div className={sectionTitle}>Mẫu phối màu (đều dễ quét)</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {PREMADE_TEMPLATES.map(tpl => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="p-3 rounded-2xl border-2 border-[var(--border)] hover:border-[var(--accent)] transition-colors group"
              >
                <div
                  className="w-full aspect-square rounded-xl mb-2 flex items-center justify-center overflow-hidden border border-[var(--border)]"
                  style={{ backgroundColor: tpl.bg }}
                >
                  <div className="grid grid-cols-3 gap-0.5 p-2" aria-hidden="true">
                    {Array.from({ length: 9 }, (_, i) => (
                      <div
                        key={i}
                        className={`w-3 h-3 ${tpl.dots === 'dots' ? 'rounded-full' : tpl.dots === 'rounded' ? 'rounded-sm' : ''}`}
                        style={{ backgroundColor: i % 3 === 1 && i > 2 ? tpl.bg : tpl.fg }}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-[var(--foreground)]">{tpl.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB: Độ dễ quét ==================== */}
      {activeTab === 'scannability' && (
        <div className="space-y-6 animate-fadeIn">
          <div>
            <div className={sectionTitle}>Kiểm tra độ dễ quét</div>
            <dl className="grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
              <div className="rounded-xl bg-[var(--surface)] px-3 py-2">
                <dt className="text-[12px] text-[var(--muted)]">Tương phản</dt>
                <dd className={`font-semibold ${scan.contrast !== null && scan.contrast < MIN_CONTRAST ? 'text-amber-700 dark:text-amber-300' : 'text-[var(--foreground)]'}`}>
                  {scan.contrast !== null ? `${scan.contrast.toFixed(1)}:1` : 'Không rõ'} <span className="font-normal text-[var(--muted)]">(cần ≥ {MIN_CONTRAST}:1)</span>
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--surface)] px-3 py-2">
                <dt className="text-[12px] text-[var(--muted)]">Màu</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
                  <span className="h-4 w-4 rounded border border-[var(--border)]" style={{ background: fg }} />
                  trên
                  <span className="h-4 w-4 rounded border border-[var(--border)]" style={{ background: bg }} />
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--surface)] px-3 py-2">
                <dt className="text-[12px] text-[var(--muted)]">Mức sửa lỗi</dt>
                <dd className="font-semibold text-[var(--foreground)]">{eclOf(options)}{options.image ? ' · có logo' : ''}</dd>
              </div>
            </dl>

            {scan.issues.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-[13px] text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Thiết kế này dễ quét.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {scan.issues.map(issue => (
                  <li key={issue.id} className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200">
                    <p>{issue.message}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {issue.id === 'inverted' && (
                        <button type="button" onClick={() => { onChange('dotsOptions', { ...options.dotsOptions, color: bg }); onChange('backgroundOptions', { ...options.backgroundOptions, color: fg }); }} className="min-h-9 rounded-lg bg-white/80 px-3 font-semibold text-amber-900 hover:bg-white dark:bg-black/30 dark:text-amber-100">
                          Đảo màu mã và nền
                        </button>
                      )}
                      {(issue.id === 'contrast' || issue.id === 'inverted') && (
                        <button type="button" onClick={() => { onChange('dotsOptions', { ...options.dotsOptions, color: '#000000' }); onChange('backgroundOptions', { ...options.backgroundOptions, color: '#ffffff' }); }} className="min-h-9 rounded-lg bg-white/80 px-3 font-semibold text-amber-900 hover:bg-white dark:bg-black/30 dark:text-amber-100">
                          Dùng đen trên nền trắng
                        </button>
                      )}
                      {issue.id === 'logo-ecl' && (
                        <button type="button" onClick={() => onChange('errorCorrectionLevel', LOGO_MIN_ECL)} className="min-h-9 rounded-lg bg-white/80 px-3 font-semibold text-amber-900 hover:bg-white dark:bg-black/30 dark:text-amber-100">
                          Nâng lên mức {LOGO_MIN_ECL}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <hr className="border-[var(--border)]/50" />

          <div>
            <div className={sectionTitle}>Mức sửa lỗi</div>
            <p className="text-[12.5px] text-[var(--muted)] leading-relaxed mb-3">
              Mức cao giúp mã vẫn quét được khi bị bẩn, mờ hoặc bị logo che một phần, đổi lại mã dày hơn.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ECL_LEVELS.map(ecl => {
                const selected = eclOf(options) === ecl.id;
                return (
                  <button
                    key={ecl.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange('errorCorrectionLevel', ecl.id)}
                    className={`p-3 rounded-2xl border-2 text-center transition-all ${selected ? selectedChoice : idleChoice}`}
                  >
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ecl.color} mx-auto mb-2 flex items-center justify-center shadow-md`}>
                      <span className="text-white font-extrabold text-lg">{ecl.id}</span>
                    </div>
                    <div className="text-[12px] font-bold mb-0.5">{ecl.label}</div>
                    <div className="text-[11px] text-[var(--muted)]">{ecl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-[var(--border)]/50" />

          <div>
            <div className={`${sectionTitle} !mb-1`}>Kích cỡ khi tải xuống (px)</div>
            <p className="text-[12.5px] text-[var(--muted)] mb-3">Phần mã trong ảnh PNG/JPG tải về có đúng kích cỡ này (mặc định 1000×1000), kèm viền nền để dễ quét.</p>
            <div className="flex gap-2 flex-wrap">
              {[200, 300, 500, 800, 1000, 1500, 2000].map(s => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={(options.qrSize || 1000) === s}
                  onClick={() => onChange('qrSize', s)}
                  className={`min-h-11 px-3 text-[12px] font-bold border rounded-lg transition ${(options.qrSize || 1000) === s ? selectedChoice : idleChoice}`}
                >
                  {s}×{s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
