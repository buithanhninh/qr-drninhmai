'use client';
import { useState } from 'react';
import { PaintBucket, Hexagon, Image as ImgIcon, Shield, LayoutGrid, Frame, Type, Sparkles } from 'lucide-react';

interface QRCustomizerProps {
  options: any;
  onChange: (key: string, value: any) => void;
}

const TABS = [
  { id: 'shape', label: 'Shape & Color', icon: PaintBucket },
  { id: 'patterns', label: 'Body Patterns', icon: Hexagon },
  { id: 'frames', label: 'Frames', icon: Frame },
  { id: 'text', label: 'Additional Text', icon: Type },
  { id: 'logo', label: 'Logo', icon: ImgIcon },
  { id: 'templates', label: 'Pre-Made', icon: Sparkles },
  { id: 'scannability', label: 'Scannability', icon: Shield },
];

const BODY_PATTERNS = [
  { id: 'square', label: 'Square', preview: '▪▪▪' },
  { id: 'dots', label: 'Dots', preview: '●●●' },
  { id: 'rounded', label: 'Rounded', preview: '◉◉◉' },
  { id: 'classy', label: 'Classy', preview: '◆◆◆' },
  { id: 'classy-rounded', label: 'Classy Round', preview: '◈◈◈' },
  { id: 'extra-rounded', label: 'Extra Round', preview: '⬬⬬⬬' },
];

const CORNER_STYLES = [
  { id: 'square', label: 'Square' },
  { id: 'dot', label: 'Dot' },
  { id: 'extra-rounded', label: 'Rounded' },
];

const FRAME_STYLES = [
  { id: 'none', label: 'No Frame', color: 'transparent' },
  { id: 'simple-black', label: 'Simple Black', color: '#000000' },
  { id: 'simple-white', label: 'Simple White', color: '#ffffff' },
  { id: 'rounded-red', label: 'Rounded Red', color: '#ef4444' },
  { id: 'rounded-blue', label: 'Rounded Blue', color: '#3b82f6' },
  { id: 'rounded-green', label: 'Rounded Green', color: '#22c55e' },
  { id: 'rounded-purple', label: 'Rounded Purple', color: '#a855f7' },
  { id: 'rounded-orange', label: 'Rounded Orange', color: '#f97316' },
  { id: 'rounded-pink', label: 'Rounded Pink', color: '#ec4899' },
  { id: 'rounded-yellow', label: 'Rounded Gold', color: '#eab308' },
  { id: 'rounded-teal', label: 'Rounded Teal', color: '#14b8a6' },
  { id: 'gradient-sunset', label: 'Gradient Sunset', color: 'linear-gradient(135deg,#f97316,#ec4899)' },
];

const PREMADE_TEMPLATES = [
  { id: 'classic', label: 'Classic B&W', fg: '#000000', bg: '#ffffff', dots: 'square', ecl: 'M' },
  { id: 'ocean', label: 'Ocean Blue', fg: '#1e40af', bg: '#dbeafe', dots: 'rounded', ecl: 'M' },
  { id: 'forest', label: 'Forest', fg: '#166534', bg: '#dcfce7', dots: 'dots', ecl: 'H' },
  { id: 'sunset', label: 'Sunset', fg: '#ea580c', bg: '#fff7ed', dots: 'classy', ecl: 'M' },
  { id: 'royal', label: 'Royal Purple', fg: '#7c3aed', bg: '#f5f3ff', dots: 'extra-rounded', ecl: 'Q' },
  { id: 'cherry', label: 'Cherry Red', fg: '#dc2626', bg: '#fef2f2', dots: 'rounded', ecl: 'M' },
  { id: 'midnight', label: 'Midnight', fg: '#e2e8f0', bg: '#0f172a', dots: 'dots', ecl: 'H' },
  { id: 'gold', label: 'Gold Luxury', fg: '#92400e', bg: '#fefce8', dots: 'classy', ecl: 'Q' },
  { id: 'pink', label: 'Pink Dream', fg: '#db2777', bg: '#fdf2f8', dots: 'rounded', ecl: 'M' },
  { id: 'teal', label: 'Teal Fresh', fg: '#0d9488', bg: '#f0fdfa', dots: 'dots', ecl: 'M' },
  { id: 'slate', label: 'Modern Slate', fg: '#334155', bg: '#f8fafc', dots: 'extra-rounded', ecl: 'M' },
  { id: 'neon', label: 'Neon Night', fg: '#22d3ee', bg: '#18181b', dots: 'dots', ecl: 'H' },
];

const LOGO_PRESETS = [
  { id: 'google', label: 'Google', url: '/logo-presets/google.svg' },
  { id: 'facebook', label: 'Facebook', url: '/logo-presets/facebook.svg' },
  { id: 'apple', label: 'Apple', url: '/logo-presets/apple.svg' },
  { id: 'twitter', label: 'X', url: '/logo-presets/x.svg' },
  { id: 'wifi', label: 'Wi-Fi', url: '/logo-presets/wifi.svg' },
];

const FONTS = ['Roboto', 'Inter', 'Montserrat', 'Playfair Display', 'Oswald', 'Poppins', 'Lato', 'Open Sans'];

export function QRCustomizer({ options, onChange }: QRCustomizerProps) {
  const [activeTab, setActiveTab] = useState('shape');

  const applyTemplate = (tpl: typeof PREMADE_TEMPLATES[0]) => {
    onChange('dotsOptions', { ...options.dotsOptions, color: tpl.fg, type: tpl.dots });
    onChange('backgroundOptions', { color: tpl.bg });
    onChange('errorCorrectionLevel', tpl.ecl);
  };

  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-2xl p-4 md:p-6 mt-5 border border-[var(--border)]/40 apple-shadow mb-10 md:mb-0">
      <h3 className="text-[17px] font-semibold mb-1 text-[var(--foreground)]">Tuỳ chỉnh nâng cao</h3>
      <p className="text-[13px] text-[var(--muted)] mb-5">Cá nhân hoá từng chi tiết cho mã QR hoàn hảo.</p>
      
      {/* Tabs Navigation */}
      <div className="flex overflow-x-auto pb-0 mb-5 gap-0 scrollbar-hide border-b border-[var(--border)]/40">
        {TABS.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-11 flex items-center gap-1.5 px-3 py-2.5 text-[12px] font-medium whitespace-nowrap transition-all border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'border-[var(--foreground)] text-[var(--foreground)] dark:border-white dark:text-white'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB: Shape & Color ==================== */}
      {activeTab === 'shape' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Foreground/Background Colors */}
          <div>
            <div className="flex items-center text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">
              <PaintBucket className="w-4 h-4 mr-2" /> Màu Sắc Chính
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Màu Mắt (Foreground)</label>
                <div className="flex items-center space-x-2">
                  <input 
                    type="color" 
                    value={options.dotsOptions?.color || '#000000'} 
                    onChange={(e) => onChange('dotsOptions', { ...options.dotsOptions, color: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-sm font-mono">{options.dotsOptions?.color || '#000000'}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Màu Nền (Background)</label>
                <div className="flex items-center space-x-2">
                  <input 
                    type="color" 
                    value={options.backgroundOptions?.color || '#ffffff'} 
                    onChange={(e) => onChange('backgroundOptions', { ...options.backgroundOptions, color: e.target.value })}
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                  />
                  <span className="text-sm font-mono">{options.backgroundOptions?.color || '#ffffff'}</span>
                </div>
              </div>
            </div>
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          {/* Quick Color Presets */}
          <div>
            <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Bảng Màu Nhanh</div>
            <div className="flex flex-wrap gap-2">
              {['#000000','#1e40af','#dc2626','#166534','#7c3aed','#ea580c','#db2777','#0d9488','#92400e','#334155','#6d28d9','#0891b2'].map(c => (
                <button
                  key={c}
                  onClick={() => onChange('dotsOptions', { ...options.dotsOptions, color: c })}
                  aria-label={`Chọn màu mã QR ${c}`}
                  title={c}
                  className={`w-10 h-10 rounded-xl border-2 transition-transform hover:scale-105 ${options.dotsOptions?.color === c ? 'border-purple-500 ring-2 ring-purple-200 scale-105' : 'border-gray-200 dark:border-zinc-700'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          {/* Corner Dot Style */}
          <div>
            <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Kiểu Mắt Góc (Corner Dots)</div>
            <div className="flex gap-3 flex-wrap">
              {CORNER_STYLES.map(cs => (
                <button
                  key={cs.id}
                  onClick={() => onChange('cornersDotOptions', { ...options.cornersDotOptions, type: cs.id })}
                  className={`min-h-11 px-4 py-2 text-sm border rounded-xl capitalize transition ${
                    options.cornersDotOptions?.type === cs.id
                      ? 'border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 font-bold'
                      : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cs.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Body Patterns ==================== */}
      {activeTab === 'patterns' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Kiểu Dáng Ma Trận (Body Pattern)</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {BODY_PATTERNS.map(p => (
              <button
                key={p.id}
                onClick={() => onChange('dotsOptions', { ...options.dotsOptions, type: p.id })}
                className={`p-4 rounded-2xl border-2 text-center transition-all hover:shadow-md ${
                  options.dotsOptions?.type === p.id
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 shadow-md ring-1 ring-purple-200'
                    : 'border-gray-100 dark:border-zinc-700 hover:border-gray-300'
                }`}
              >
                <div className="text-2xl mb-2 tracking-widest">{p.preview}</div>
                <div className="text-xs font-bold">{p.label}</div>
              </button>
            ))}
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Kiểu Khung Mắt Góc (Corner Square)</div>
          <div className="grid grid-cols-3 gap-3">
            {CORNER_STYLES.map(cs => (
              <button
                key={cs.id}
                onClick={() => onChange('cornersSquareOptions', { ...options.cornersSquareOptions, type: cs.id })}
                className={`p-3 rounded-xl border-2 text-center text-xs font-bold transition-all ${
                  options.cornersSquareOptions?.type === cs.id
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-gray-100 dark:border-zinc-700 hover:border-gray-300'
                }`}
              >
                {cs.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB: Frames ==================== */}
      {activeTab === 'frames' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Khung Viền (Frames)</div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {FRAME_STYLES.map(f => (
              <button
                key={f.id}
                onClick={() => onChange('frame', f.id)}
                className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center h-24 transition-all ${
                  options.frame === f.id
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 ring-1 ring-purple-200'
                    : 'border-gray-100 dark:border-zinc-700 hover:border-gray-300'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-lg border-2 mb-1.5"
                  style={{ borderColor: f.color === 'transparent' ? '#e5e7eb' : f.color, background: f.color.startsWith('linear') ? f.color : 'transparent' }}
                >
                  {f.id === 'none' && <div className="w-full h-full flex items-center justify-center text-gray-300 text-lg">✕</div>}
                </div>
                <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-400 text-center leading-tight">{f.label}</span>
              </button>
            ))}
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          {/* Frame Background */}
          <div>
            <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Nền Khung (Frame Background)</div>
            <div className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <input 
                  type="color" 
                  value={options.frameBackgroundColor || '#FFFFFF'} 
                  onChange={(e) => onChange('frameBackgroundColor', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                />
                <span className="text-sm font-mono">{options.frameBackgroundColor || '#FFFFFF'}</span>
              </div>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input 
                  type="checkbox"
                  checked={options.frameTransparent || false}
                  onChange={(e) => onChange('frameTransparent', e.target.checked)}
                  className="rounded text-purple-600"
                />
                <span className="text-sm text-gray-600 dark:text-gray-400">Nền trong suốt</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Additional Text ==================== */}
      {activeTab === 'text' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Văn Bản Bổ Sung</div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Nội dung hiển thị</label>
            <input 
              value={options.additionalText || ''}
              onChange={(e) => onChange('additionalText', e.target.value)}
              placeholder="SCAN ME, Quét để xem thêm..."
              className="w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-purple-500 outline-none transition dark:bg-black dark:border-zinc-700"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Font</label>
              <select 
                value={options.textFont || 'Roboto'}
                onChange={(e) => onChange('textFont', e.target.value)}
                className="w-full px-3 py-2.5 border rounded-lg text-sm dark:bg-black dark:border-zinc-700"
              >
                {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Cỡ Chữ</label>
              <select 
                value={options.textSize || 'auto'}
                onChange={(e) => onChange('textSize', e.target.value)}
                className="w-full px-3 py-2.5 border rounded-lg text-sm dark:bg-black dark:border-zinc-700"
              >
                <option value="auto">Auto</option>
                {[8,10,12,14,16,18,20,24,28,32].map(s => <option key={s} value={s}>{s}px</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Màu Chữ</label>
              <div className="flex items-center space-x-2">
                <input 
                  type="color"
                  value={options.textColor || '#9C3AAF'}
                  onChange={(e) => onChange('textColor', e.target.value)}
                  className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                />
                <span className="text-xs font-mono">{options.textColor || '#9C3AAF'}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Vị trí văn bản</label>
            <div className="flex gap-2">
              {['top','bottom','left','right'].map(pos => (
                <button
                  key={pos}
                  onClick={() => onChange('textPosition', pos)}
                  className={`px-4 py-2 text-xs font-bold border rounded-lg capitalize transition ${
                    (options.textPosition || 'bottom') === pos 
                      ? 'border-purple-500 bg-purple-50 text-purple-700 dark:bg-purple-900/20' 
                      : 'border-gray-200 dark:border-zinc-700 hover:bg-gray-50'
                  }`}
                >
                  {pos === 'top' ? 'Phía trên' : pos === 'bottom' ? 'Phía dưới' : pos === 'left' ? 'Bên trái' : 'Bên phải'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB: Logo ==================== */}
      {activeTab === 'logo' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Chèn Logo Vào Tâm Mã QR</div>
          
          {/* Logo presets */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {LOGO_PRESETS.map(logo => (
              <button
                key={logo.id}
                onClick={() => onChange('image', logo.url)}
                className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all hover:shadow-md ${
                  options.image === logo.url
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-gray-100 dark:border-zinc-700'
                }`}
              >
                <img src={logo.url} className="w-9 h-9 mb-2 object-contain" alt={`Logo ${logo.label}`} />
                <span className="text-[10px] font-bold text-gray-600">{logo.label}</span>
              </button>
            ))}
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          {/* Upload Custom Logo */}
          <div>
            <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Hoặc Tải Logo Riêng Lên</div>
            <label className="cursor-pointer bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-6 py-3 rounded-xl font-semibold hover:bg-purple-200 transition inline-flex items-center space-x-2">
              <ImgIcon className="w-4 h-4" />
              <span>Chọn ảnh từ thiết bị</span>
              <input 
                type="file" 
                accept="image/*"
                className="hidden" 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      onChange('image', ev.target?.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
          </div>

          {/* Logo Size */}
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Kích thước Logo (margin)</label>
            <input 
              type="range" 
              min="5" max="30" step="1"
              value={options.imageMargin || 10}
              onChange={(e) => onChange('imageMargin', parseInt(e.target.value))}
              className="w-full accent-purple-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Nhỏ</span>
              <span>{options.imageMargin || 10}px</span>
              <span>Lớn</span>
            </div>
          </div>

          {/* Remove logo button */}
          {options.image && (
            <button 
              onClick={() => onChange('image', null)} 
              className="text-sm bg-red-100 text-red-600 px-4 py-2 rounded-xl font-semibold hover:bg-red-200 transition flex items-center space-x-2"
            >
              <span>✕</span>
              <span>Xoá Logo</span>
            </button>
          )}
        </div>
      )}

      {/* ==================== TAB: Pre-Made Templates ==================== */}
      {activeTab === 'templates' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Mẫu Thiết Kế Sẵn (Pre-Made Templates)</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {PREMADE_TEMPLATES.map(tpl => (
              <button
                key={tpl.id}
                onClick={() => applyTemplate(tpl)}
                className="p-4 rounded-2xl border-2 border-gray-100 dark:border-zinc-700 hover:border-purple-400 hover:shadow-lg transition-all group"
              >
                <div 
                  className="w-full aspect-square rounded-xl mb-3 flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform"
                  style={{ backgroundColor: tpl.bg }}
                >
                  <div className="grid grid-cols-3 gap-0.5 p-2">
                    {Array(9).fill(0).map((_, i) => (
                      <div 
                        key={i}
                        className={`w-3 h-3 ${tpl.dots === 'dots' ? 'rounded-full' : tpl.dots === 'rounded' ? 'rounded-sm' : ''}`}
                        style={{ backgroundColor: i % 3 === 1 && i > 2 ? tpl.bg : tpl.fg }}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{tpl.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB: Scannability ==================== */}
      {activeTab === 'scannability' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">
            Mức Độ Quét (Error Correction Level)
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-4">
            Bằng cách thay đổi mức sửa lỗi, bạn có thể đơn giản hoá hoặc phức tạp hoá mẫu mã QR. Mức cao hơn cho phép mã QR vẫn quét được ngay cả khi bị che mờ một phần (hữu ích khi chèn Logo lớn).
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 'L', label: 'Low (7%)', desc: 'Đơn giản nhất', color: 'from-green-500 to-emerald-500' },
              { id: 'M', label: 'Medium (15%)', desc: 'Cân bằng', color: 'from-blue-500 to-indigo-500' },
              { id: 'Q', label: 'Quartile (25%)', desc: 'Khuyến nghị', color: 'from-purple-500 to-violet-500' },
              { id: 'H', label: 'High (30%)', desc: 'Chống lỗi cao nhất', color: 'from-red-500 to-pink-500' },
            ].map(ecl => (
              <button
                key={ecl.id}
                onClick={() => onChange('errorCorrectionLevel', ecl.id)}
                className={`p-4 rounded-2xl border-2 text-center transition-all ${
                  (options.errorCorrectionLevel || 'M') === ecl.id
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 ring-1 ring-purple-200 shadow-md'
                    : 'border-gray-100 dark:border-zinc-700 hover:border-gray-300'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${ecl.color} mx-auto mb-2 flex items-center justify-center shadow-md`}>
                  <span className="text-white font-extrabold text-lg">{ecl.id}</span>
                </div>
                <div className="text-xs font-bold mb-0.5">{ecl.label}</div>
                <div className="text-[10px] text-gray-400">{ecl.desc}</div>
              </button>
            ))}
          </div>

          <hr className="border-gray-100 dark:border-zinc-800" />

          {/* Size */}
          <div>
            <div className="text-sm font-semibold mb-3 text-gray-700 dark:text-gray-300">Kích Cỡ QR (px)</div>
            <div className="flex gap-3 flex-wrap">
              {[200, 300, 500, 800, 1000, 1500, 2000].map(s => (
                <button
                  key={s}
                  onClick={() => onChange('qrSize', s)}
                  className={`px-3 py-2 text-xs font-bold border rounded-lg transition ${
                    (options.qrSize || 300) === s 
                      ? 'border-purple-500 bg-purple-50 text-purple-700'
                      : 'border-gray-200 dark:border-zinc-700 hover:bg-gray-50'
                  }`}
                >
                  {s}×{s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
