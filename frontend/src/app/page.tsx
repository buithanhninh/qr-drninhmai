'use client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRTypeMenu } from '../components/QRTypeMenu';
import { QRForm } from '../components/QRForm';
import { QRCustomizer } from '../components/QRCustomizer';
import { QRPreview } from '../components/QRPreview';
import { IntroExperience } from '../components/IntroExperience';
import { buildStaticAppLink, parseAppleId, parseAndroidPackage, appStoreUrl, playStoreUrl, safeHttpUrl } from '../utils/appLink';
import { Zap, ArrowRight, QrCode, Sparkles, Download, Shield, Palette, Globe } from 'lucide-react';

// Store full, normalised store URLs so the backend redirect can use them directly.
function normalizeAppContent(data: any) {
  const appleId = parseAppleId(data.iosUrl);
  const pkg = parseAndroidPackage(data.androidUrl);
  return {
    appName: (data.appName || '').trim() || undefined,
    iosUrl: appleId ? appStoreUrl(appleId) : safeHttpUrl(data.iosUrl) || undefined,
    androidUrl: pkg ? playStoreUrl(pkg) : safeHttpUrl(data.androidUrl) || undefined,
    fallbackUrl: safeHttpUrl(data.fallbackUrl) || undefined,
  };
}

// STORE codes created before the smart app link only had { url }: map it onto the new fields.
function migrateLegacyAppContent(data: any) {
  if (!data?.url || data.iosUrl || data.androidUrl) return data;
  const { url, ...rest } = data;
  if (parseAppleId(url)) return { ...rest, iosUrl: url };
  if (parseAndroidPackage(url)) return { ...rest, androidUrl: url };
  return { ...rest, fallbackUrl: rest.fallbackUrl || url };
}

export default function Home() {
  const [qrType, setQrType] = useState('URL');
  const [isDynamic, setIsDynamic] = useState(false);
  
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    if (type) setQrType(type.toUpperCase());
  }, []);
  
  // Data State
  const [qrData, setQrData] = useState<any>({});
  
  // Design State
  const [qrOptions, setQrOptions] = useState<any>({
    dotsOptions: { color: '#171717', type: 'rounded' },
    backgroundOptions: { color: '#ffffff' },
    image: null
  });

  const [hasGenerated, setHasGenerated] = useState(false);
  const [frozenPayload, setFrozenPayload] = useState('');
  const [frozenOptions, setFrozenOptions] = useState<any>({});

  const [savedShortcode, setSavedShortcode] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Restore payload hook
  useEffect(() => {
    try {
      const editStr = localStorage.getItem('qr_edit_payload');
      if (editStr) {
         const data = JSON.parse(editStr);
         setQrType(data.type);
         let parsedContent = data.content;
         if (typeof data.content === 'string') {
            try { parsedContent = JSON.parse(data.content); } catch(e) {}
         }
         setQrData(data.type === 'STORE' ? migrateLegacyAppContent(parsedContent || {}) : (parsedContent || {}));

         let parsedDesign = data.design;
         if (typeof data.design === 'string') {
            try { parsedDesign = JSON.parse(data.design); } catch(e) {}
         }
         
         const defaultOptions = {
            dotsOptions: { color: '#171717', type: 'rounded' },
            backgroundOptions: { color: '#ffffff' },
            image: null
         };
         setQrOptions(parsedDesign ? { ...defaultOptions, ...parsedDesign } : defaultOptions);

         setIsDynamic(!!data.isDynamic);
         setSavedShortcode(data.shortCode);
         setHasGenerated(true);
         localStorage.removeItem('qr_edit_payload');
      }
    } catch(e) {}
  }, []);

  const handleDataChange = (key: string, value: string) => {
    setSavedShortcode(null);
    setHasGenerated(false);
    setQrData((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleOptionsChange = (key: string, value: any) => {
    setQrOptions((prev: any) => ({ ...prev, [key]: value }));
  };

  const livePayloadString = useMemo(() => {
    if (savedShortcode) return `https://qr.drninhmai.io.vn/q/${savedShortcode}`;
    if (isDynamic) return 'https://qr.drninhmai.io.vn/q/preview-dynamic';
    
    switch (qrType) {
      case 'STORE':
        return buildStaticAppLink(qrData) || 'https://qr.drninhmai.io.vn';
      case 'URL':
      case 'MAPS': case 'YOUTUBE': case 'BOOKING': case 'INSTAGRAM': case 'FACEBOOK': case 'TELEGRAM': case 'LINKLIST': case 'MULTIURL': case 'TIKTOK': case 'VIDEO': case 'FORMS': case 'PCR': case 'TWITTER': case 'SNAPCHAT': case 'SPOTIFY': case 'GOOGLEDOC': case 'REVIEW': case 'SHEETS': case 'PAYMENT': case 'LOGO': case 'OFFICE365': case 'SHAPED': case 'PAYPAL': case 'ETSY': case 'LINKEDIN': case 'CRYPTO': case 'CALENDAR': case 'SOCIAL': case 'REDDIT': case 'MENU': case 'TICKETS': case 'EXCEL': case 'VENMO': case 'AMAZON': case '2DBARCODE': case 'UPI': case 'ATTENDANCE': case 'WECHAT': case 'LINE': case 'KAKAOTALK':
        return qrData.url || 'https://qr.drninhmai.io.vn';
      case 'TEXT': return qrData.text || 'Nhập văn bản...';
      case 'WIFI': return `WIFI:S:${qrData.ssid||''};T:${qrData.encryption||'WPA'};P:${qrData.password||''};;`;
      case 'VCARD': {
        const parts = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:${qrData.lastName||''};${qrData.firstName||''};;;`,
          `FN:${[qrData.lastName, qrData.firstName].filter(Boolean).join(' ')}`,
        ];
        if (qrData.title) parts.push(`TITLE:${qrData.title}`);
        if (qrData.company) parts.push(`ORG:${qrData.company}`);
        if (qrData.mobile || qrData.phone) parts.push(`TEL;TYPE=CELL:${qrData.mobile || qrData.phone}`);
        if (qrData.workPhone) parts.push(`TEL;TYPE=WORK:${qrData.workPhone}`);
        if (qrData.email) parts.push(`EMAIL;TYPE=WORK,INTERNET:${qrData.email}`);
        if (qrData.website) parts.push(`URL:${qrData.website}`);
        if (qrData.address) parts.push(`ADR;TYPE=WORK:;;${qrData.address};;;;`);
        if (qrData.notes) parts.push(`NOTE:${qrData.notes}`);
        parts.push('END:VCARD');
        return parts.join('\n');
      }
      case 'PDF':
      case 'PNG':
      case 'FILE':
      case 'IMAGE': return qrData.url || 'https://qr.drninhmai.io.vn';
      case 'PHONE': return `tel:${qrData.phone||''}`;
      case 'SMS': return `SMSTO:${qrData.phone||''}:${qrData.message||''}`;
      case 'EMAIL': return `mailto:${qrData.email||''}?subject=${encodeURIComponent(qrData.subject||'')}&body=${encodeURIComponent(qrData.message||'')}`;
      case 'WHATSAPP': return `https://wa.me/${qrData.phone||''}?text=${encodeURIComponent(qrData.message||'')}`;
      default: return '';
    }
  }, [qrType, qrData, isDynamic, savedShortcode]);

  const [showLoginPopup, setShowLoginPopup] = useState(false);

  const saveToBackend = async () => {
    if (qrType === 'STORE') {
      const app = normalizeAppContent(qrData);
      const hasStoreId = !!buildStaticAppLink(qrData);
      if (isDynamic ? !(app.iosUrl || app.androidUrl) : !hasStoreId) {
        alert('Vui lòng nhập ít nhất một link App Store hoặc Google Play hợp lệ.');
        return;
      }
    }
    setFrozenPayload(livePayloadString);
    setFrozenOptions({...qrOptions});
    setHasGenerated(true);

    const userStr = localStorage.getItem('qr_user');
    const token = localStorage.getItem('qr_token');
    if (!userStr || !token) {
       return;
    }

    setIsSaving(true);
    try {
      // The backend takes the owner from the token, not from the body.
      const res = await fetch('/api/qrcodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          isDynamic: isDynamic,
          type: qrType,
          content: qrType === 'STORE' ? normalizeAppContent(qrData) : qrData,
          design: qrOptions
        })
      });
      if (res.status === 401) {
         alert('Phiên đăng nhập đã hết hạn. Mã QR chưa được lưu vào tài khoản, vui lòng đăng nhập lại.');
         setIsSaving(false);
         return;
      }
      const data = await res.json();
      if(data.shortCode) {
         setSavedShortcode(data.shortCode);
         if (isDynamic) {
             setFrozenPayload(`https://qr.drninhmai.io.vn/q/${data.shortCode}`);
         }
      }
    } catch {
       alert("Lỗi kết nối máy chủ");
    }
    setIsSaving(false);
  };

  const generatorRef = useRef<HTMLDivElement>(null);

  const BENTO_ITEMS = [
    { icon: <QrCode className="w-7 h-7" />, title: 'QR Sự kiện & Check-in', desc: 'Giải pháp quản lý sự kiện toàn diện: từ tạo vé QR đến quét mã check-in tự động chuyên nghiệp.', span: 'md:col-span-2', accent: 'from-indigo-500 to-purple-500' },
    { icon: <Globe className="w-7 h-7" />, title: 'Danh thiếp điện tử', desc: 'vCard thông minh giúp chia sẻ thông tin liên hệ và kết nối chuyên nghiệp chỉ với một lần chạm.', span: '', accent: 'from-emerald-500 to-teal-500' },
    { icon: <Zap className="w-7 h-7" />, title: 'Mã QR Động PRO', desc: 'Linh hoạt thay đổi nội dung hoặc liên kết đích bất cứ lúc nào mà không cần phải in lại mã mới.', span: '', accent: 'from-amber-500 to-orange-500' },
    { icon: <Palette className="w-7 h-7" />, title: 'Tuỳ biến thương hiệu', desc: 'Tự do sáng tạo với màu sắc, khung hình và logo riêng để nâng tầm nhận diện thương hiệu.', span: '', accent: 'from-pink-500 to-rose-500' },
    { icon: <Download className="w-7 h-7" />, title: 'Xuất file chất lượng', desc: 'Hỗ trợ định dạng SVG vector sắc nét, đảm bảo chất lượng in ấn tốt nhất cho mọi kích thước.', span: '', accent: 'from-cyan-500 to-blue-500' },
    { icon: <Shield className="w-7 h-7" />, title: 'Bảo mật & Miễn phí', desc: 'Dữ liệu an toàn tuyệt đối, không quảng cáo và cam kết cung cấp dịch vụ miễn phí vĩnh viễn.', span: 'md:col-span-2', accent: 'from-violet-500 to-fuchsia-500' },
  ];

  return (
    <>
      <IntroExperience />
      <div id="qr-home-content" data-intro-shell suppressHydrationWarning className="relative">
      {/* Login Required Popup */}
      {showLoginPopup && (
         <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md">
           <motion.div
             initial={{ opacity: 0, scale: 0.95 }}
             animate={{ opacity: 1, scale: 1 }}
             transition={{ type: 'spring', damping: 30, stiffness: 300 }}
             className="bg-white dark:bg-[var(--surface)] rounded-2xl p-6 max-w-sm w-full apple-shadow-lg border border-[var(--border)]/40 text-center"
           >
             <div className="w-12 h-12 bg-[var(--accent-light)] rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-[var(--accent)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z" />
                </svg>
             </div>
             <h3 className="text-[17px] font-semibold mb-2 text-[var(--foreground)]">Yêu cầu đăng nhập</h3>
             <p className="text-[13px] text-[var(--muted)] mb-5 leading-relaxed">
               Đăng nhập Google để lưu mã QR vào kho dự án cá nhân.
             </p>
             <button onClick={() => setShowLoginPopup(false)} className="w-full apple-btn apple-btn-primary py-3 rounded-xl text-[14px]">
               Đã hiểu
             </button>
           </motion.div>
         </div>
      )}

      {/* ═══════ QR GENERATOR ═══════ */}
      <div ref={generatorRef} className="relative">
        {/* Subtle dot pattern background */}
        <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

        <div data-page-shell className="app-page-shell relative pt-7 md:pt-10 pb-28 md:pb-16">
          {/* Section heading */}
          <motion.div
            className="mb-7 md:mb-9 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/15 bg-[var(--accent-light)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
                <Sparkles className="h-3 w-3" /> Miễn phí · Không cần cài đặt
              </span>
              <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-[var(--foreground)] sm:text-[38px] md:text-[46px] xl:text-[54px] 2xl:text-[60px]">
                Tạo mã QR <span className="gradient-text-animated">ngay tại đây</span>
              </h1>
              <p className="mt-2 text-[14px] text-[var(--muted)] md:text-[16px] 2xl:text-[18px]">Chọn loại mã, nhập nội dung và tải xuống trong vài giây.</p>
            </div>
            <div className="hidden items-center gap-5 text-[12px] font-medium text-[var(--muted)] md:flex">
              <span>40+ loại QR</span><span>Tuỳ chỉnh logo</span><span>Xuất PNG/SVG</span>
            </div>
          </motion.div>

          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-5 md:gap-6 xl:gap-8 2xl:gap-10">
           {/* Left Column */}
           <div className="lg:col-span-7">
              {/* Storage Config — Pill Toggle */}
              <div className="mb-5">
                 <div className="flex items-center gap-1.5 mb-3">
                    <span className="text-[13px] font-medium text-[var(--muted)]">Lưu trữ</span>
                 </div>
                 
                 <div className="pill-toggle">
                    <div
                      className="pill-toggle-indicator"
                      style={{
                        left: isDynamic ? '50%' : '4px',
                        width: 'calc(50% - 4px)',
                      }}
                    />
                    <button
                      onClick={() => setIsDynamic(false)}
                      className={`relative z-10 flex-1 py-3 rounded-xl text-center transition-colors duration-300 ${
                        !isDynamic ? 'text-white dark:text-black font-semibold' : 'text-[var(--muted)]'
                      }`}
                    >
                      <span className="text-[13px]">Tĩnh</span>
                      <span className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${!isDynamic ? 'bg-white/20 dark:bg-black/20' : 'bg-[var(--surface)]'}`}>Mặc định</span>
                    </button>
                    <button
                      onClick={() => setIsDynamic(true)}
                      className={`relative z-10 flex-1 py-3 rounded-xl text-center transition-colors duration-300 ${
                        isDynamic ? 'text-white dark:text-black font-semibold' : 'text-[var(--muted)]'
                      }`}
                    >
                      <span className="text-[13px]">Động</span>
                      <span className={`ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                        isDynamic ? 'bg-white/20 dark:bg-black/20' : 'bg-[var(--accent-light)] text-[var(--accent)]'
                      }`}>
                        <Zap className="w-2.5 h-2.5" /> PRO
                      </span>
                    </button>
                 </div>
              </div>

              {/* QR Type Selector */}
              <QRTypeMenu activeType={qrType} onChange={setQrType} />

              {/* Data Input Form */}
              <QRForm type={qrType} data={qrData} onChange={handleDataChange} />

              {/* Action Buttons */}
              <div className="mt-5 flex flex-col sm:flex-row gap-2">
                 <motion.button
                   whileHover={{ scale: 1.01 }}
                   whileTap={{ scale: 0.98 }}
                   onClick={saveToBackend}
                   disabled={isSaving}
                   className="flex-1 py-3.5 rounded-2xl text-[15px] font-semibold text-white bg-gradient-to-r from-[var(--accent)] to-[var(--purple)] flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-glow-accent hover:shadow-[0_8px_32px_var(--glow-accent)]"
                 >
                    {isSaving ? 'Đang xử lý...' : 'Tạo mã QR'}
                    <ArrowRight className="w-4 h-4" />
                 </motion.button>
              </div>

           </div>

           {/* Right Column: Preview */}
           <div className={`lg:col-span-5 ${hasGenerated ? 'order-2' : 'order-last'} lg:order-2`}>
              {!hasGenerated ? (
                 <div className="hidden lg:flex glass-card-premium rounded-3xl p-8 flex-col items-center justify-center text-center min-h-[380px] xl:min-h-[460px] 2xl:min-h-[520px] sticky top-14">
                    <div className="w-16 h-16 bg-gradient-to-br from-[var(--accent)]/10 to-[var(--purple)]/10 rounded-2xl flex items-center justify-center mb-5">
                       <QrCode className="w-7 h-7 text-[var(--accent)]" />
                    </div>
                    <h3 className="text-[17px] font-semibold mb-2 text-[var(--foreground)]">Chưa tạo mã QR</h3>
                    <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                       Nhập dữ liệu bên trái và bấm<br/><strong className="gradient-text">Tạo mã QR</strong>
                    </p>
                 </div>
              ) : (
                  <motion.div
                    className="relative lg:sticky top-14"
                    initial={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                  >
                    <QRPreview dataString={frozenPayload} options={qrOptions} isDynamic={isDynamic} />
                  </motion.div>
              )}
           </div>

           {/* Bottom: Customizer */}
           <div className="lg:col-span-7 order-4 lg:order-3">
              <QRCustomizer options={qrOptions} onChange={handleOptionsChange} />
           </div>
        </div>
      </div>
      </div>

      {/* ═══════ BENTO GRID FEATURES ═══════ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[var(--section-bg)]" />
        <div className="absolute inset-0 dot-pattern opacity-20 pointer-events-none" />

        <div className="app-page-shell relative py-20 md:py-28">
          {/* Title */}
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
          >
            <h2 className="text-[32px] md:text-[48px] font-extrabold tracking-tight mb-4 text-[var(--foreground)]">
              Tại sao chọn{' '}
              <span className="gradient-text-animated">QR.DrNinhMai</span>?
            </h2>
            <p className="text-[16px] md:text-[18px] text-[var(--muted)] max-w-lg mx-auto">
              Đơn giản. Chuyên nghiệp. Không giới hạn.
            </p>
          </motion.div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {BENTO_ITEMS.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.08, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
                className={`bento-card group ${item.span}`}
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.accent} flex items-center justify-center mb-4 text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  {item.icon}
                </div>
                <h4 className="text-[18px] font-bold text-[var(--foreground)] mb-2">{item.title}</h4>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>

          {/* Stats */}
          <motion.div
            className="mt-16 grid grid-cols-3 gap-6 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            {[
              { value: 40, suffix: '+', label: 'Loại mã QR' },
              { value: 0, suffix: 'đ', label: 'Chi phí', display: '0đ' },
              { value: 100, suffix: '%', label: 'Miễn phí' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-[28px] md:text-[36px] font-extrabold gradient-text mb-1">
                  {stat.display || `${stat.value}${stat.suffix}`}
                </div>
                <div className="text-[13px] text-[var(--muted)] font-medium">{stat.label}</div>
              </div>
            ))}
          </motion.div>

          {/* CTA */}
          <motion.div
            className="text-center mt-14"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <button
              onClick={() => { generatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className="btn-premium px-8 py-4 text-[15px]"
            >
              Bắt đầu tạo mã QR <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </section>
      </div>
    </>
  );
}
