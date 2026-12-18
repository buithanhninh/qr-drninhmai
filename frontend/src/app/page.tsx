'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useMemo, useEffect, useRef, useSyncExternalStore } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { QRTypeMenu, isSelectableType } from '../components/QRTypeMenu';
import { QRForm } from '../components/QRForm';
import { QRCustomizer } from '../components/QRCustomizer';
import { QRPreview } from '../components/QRPreview';
import { IntroExperience } from '../components/IntroExperience';
import { MobileActionBar } from '../components/MobileActionBar';
import { toast, confirmDialog } from '../components/Toast';
import { buildStaticAppLink, parseAppleId, parseAndroidPackage, appStoreUrl, playStoreUrl, safeHttpUrl } from '../utils/appLink';
import { Zap, ArrowRight, QrCode, Sparkles, Download, Shield, Palette, Globe } from 'lucide-react';
import { ensureAuthToken, isGuestSession, clearGuest, clearAccount, getAuthToken } from '../utils/session';
import {
  buildStaticPayload, downloadName, dynamicLink, normalizeHttpUrl, parseJsonObject, pickContentFields,
  validateContent, URL_TYPES, PAYLOAD_VERSION, type QRErrors,
} from '../utils/qrPayload';
import Link from 'next/link';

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

/** The content sent to the backend: only the current type's fields, links normalised. */
function buildSaveContent(type: string, data: any) {
  if (type === 'STORE') {
    return { ...normalizeAppContent(data), qrName: data.qrName || undefined, category: data.category || undefined, pv: PAYLOAD_VERSION };
  }
  const content = pickContentFields(type, data);
  if (URL_TYPES.has(type) && content.url) content.url = normalizeHttpUrl(content.url) ?? content.url;
  content.pv = PAYLOAD_VERSION;
  return content;
}

/** A project as returned by /api/qrcodes/mine/{id} (or the legacy localStorage hand-over). */
interface SavedProjectData {
  id?: number;
  name?: string | null;
  type?: string;
  shortCode?: string;
  isDynamic?: boolean;
  content?: unknown;
  design?: unknown;
}

interface EditingProject {
  id: number;
  shortCode: string;
  isDynamic: boolean;
  type: string;
  name: string | null;
}

/** A project created in this visit (not edit mode): `signature` is what was saved. */
interface CreatedProject extends EditingProject {
  signature: string;
}

const DEFAULT_DESIGN = {
  dotsOptions: { color: '#171717', type: 'rounded' },
  backgroundOptions: { color: '#ffffff' },
  image: null,
};

const subscribeNoop = () => () => {};
const readTypeParam = () => new URLSearchParams(window.location.search).get('type');
const noTypeParam = () => null;

function initialType(param: string | null): string {
  const t = (param || '').toUpperCase();
  return t && (isSelectableType(t) || t === 'VCARD') ? t : 'URL';
}

function isMobileLayout() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
}

export default function Home() {
  // ?type=VCARD (from the nav) picks the starting type; a choice by the visitor wins.
  const typeParam = useSyncExternalStore(subscribeNoop, readTypeParam, noTypeParam);
  const [chosenType, setChosenType] = useState<string | null>(null);
  const qrType = chosenType ?? initialType(typeParam);
  const [isDynamic, setIsDynamic] = useState(false);

  // Data State
  const [qrData, setQrData] = useState<any>({});

  // Design State
  const [qrOptions, setQrOptions] = useState<any>(DEFAULT_DESIGN);

  // Edit mode: only when a saved project was opened via /?edit=<id> (or "Chỉnh sửa mã này").
  const [project, setProject] = useState<EditingProject | null>(null);
  // The project created last in this visit. A later change creates a new project, never overwrites it.
  const [created, setCreated] = useState<CreatedProject | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ kind: 'created' | 'updated' | 'unchanged'; id: number } | null>(null);
  const [loadingProject, setLoadingProject] = useState(false);
  // What the project opened for editing held when loaded or last saved (to warn about unsaved changes).
  const [projectSignature, setProjectSignature] = useState<string | null>(null);
  // Required-field errors are shown after the first "Tạo mã QR"; format errors as soon as something is typed.
  const [showErrors, setShowErrors] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  // Open a saved project for editing: /?edit=<id> (from "Dự án của tôi").
  useEffect(() => {
    let cancelled = false;
    const open = async () => {
      // Older dashboard builds handed the project over through localStorage.
      let legacy: SavedProjectData | null = null;
      try {
        const raw = localStorage.getItem('qr_edit_payload');
        if (raw) {
          localStorage.removeItem('qr_edit_payload');
          legacy = JSON.parse(raw);
        }
      } catch { /* ignore */ }

      const id = Number(new URLSearchParams(window.location.search).get('edit'));
      let data: SavedProjectData | null = legacy;
      if (id) {
        const token = getAuthToken();
        if (!token) return;
        setLoadingProject(true);
        try {
          const res = await fetch(`/api/qrcodes/mine/${id}`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) data = await res.json();
          else toast.error('Không mở được dự án này (có thể đã bị xoá hoặc thuộc tài khoản khác).');
        } catch {
          toast.error('Lỗi kết nối máy chủ, không mở được dự án.');
        }
        if (!cancelled) setLoadingProject(false);
      }
      if (!data || cancelled) return;

      const type = String(data.type || 'URL').toUpperCase();
      const content = parseJsonObject(data.content);
      const design = parseJsonObject(data.design);
      const name = (data.name || content.qrName || '').trim();
      const loadedData = { ...(type === 'STORE' ? migrateLegacyAppContent(content) : content), ...(name ? { qrName: name } : {}) };
      setChosenType(type);
      setQrData(loadedData);
      setQrOptions({ ...DEFAULT_DESIGN, ...design });
      setIsDynamic(!!data.isDynamic);
      if (data.id) {
        setProject({ id: data.id, shortCode: data.shortCode ?? '', isDynamic: !!data.isDynamic, type, name: name || null });
        setProjectSignature(JSON.stringify({ t: type, d: !!data.isDynamic, c: buildSaveContent(type, loadedData) }));
      }
    };
    void open();
    return () => { cancelled = true; };
  }, []);

  // Values can be anything a form puts in (vCard stores objects/arrays too).
  const handleDataChange = (key: string, value: unknown) => {
    setSaveNotice(null);
    setQrData((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleTypeChange = (type: string) => {
    if (type === qrType) return;
    setChosenType(type);
    setShowErrors(false);
    setSaveNotice(null);
  };

  /** Switch the code just created into edit mode (same as opening it from "Dự án"). */
  const editCreated = () => {
    if (!created) return;
    setProject({ id: created.id, shortCode: created.shortCode, isDynamic: created.isDynamic, type: created.type, name: created.name });
    setProjectSignature(created.signature);
    setCreated(null);
    setSaveNotice(null);
    window.history.replaceState(null, '', `/?edit=${created.id}`);
  };

  const handleOptionsChange = (key: string, value: any) => {
    setQrOptions((prev: any) => ({ ...prev, [key]: value }));
  };

  const errors = useMemo<QRErrors>(() => validateContent(qrType, qrData), [qrType, qrData]);
  const hasErrors = Object.keys(errors).length > 0;
  const visibleErrors = useMemo<QRErrors>(() => {
    if (showErrors) return errors;
    // Before the first attempt only flag fields that hold something wrong, not empty ones.
    const out: QRErrors = {};
    for (const [key, message] of Object.entries(errors)) {
      const v = qrData[key];
      if (key === '_form' || (typeof v === 'string' && v.trim() !== '')) out[key] = message;
    }
    return out;
  }, [errors, showErrors, qrData]);

  const saveContent = useMemo(() => buildSaveContent(qrType, qrData), [qrType, qrData]);
  const signature = useMemo(
    () => JSON.stringify({ t: qrType, d: isDynamic, c: saveContent }),
    [qrType, isDynamic, saveContent],
  );

  // Updating in place only makes sense for the same kind of code: switching static <-> dynamic
  // or the type of the code creates a new project instead.
  const canUpdate = project !== null && project.isDynamic === isDynamic && project.type === qrType;
  // Changing the type of a printed dynamic code would silently change what scanners see.
  const typeLocked = project !== null && project.isDynamic && isDynamic;
  const alreadyCreated = !project && created !== null && created.signature === signature;

  /** Leave edit mode and start a blank code (asks first when there are unsaved changes). */
  const startNewProject = async () => {
    if (project && projectSignature !== null && projectSignature !== signature) {
      const ok = await confirmDialog({
        title: 'Bỏ các thay đổi chưa lưu?',
        message: 'Bạn đã sửa dự án này nhưng chưa bấm "Lưu thay đổi". Tạo mã mới sẽ bỏ các thay đổi đó, dự án đã lưu vẫn giữ nguyên.',
        confirmText: 'Bỏ thay đổi',
        cancelText: 'Ở lại',
        danger: true,
      });
      if (!ok) return;
    }
    setProject(null);
    setProjectSignature(null);
    setCreated(null);
    setQrData({});
    setShowErrors(false);
    setSaveNotice(null);
    window.history.replaceState(null, '', '/');
  };

  // Live preview: static codes show what is typed; dynamic codes only once a short link exists.
  const previewPayload = useMemo(() => {
    if (isDynamic) {
      if (project?.isDynamic && project.shortCode && project.type === qrType) return dynamicLink(project.shortCode);
      if (alreadyCreated && created?.isDynamic && created.shortCode) return dynamicLink(created.shortCode);
      return '';
    }
    if (qrType === 'STORE') return buildStaticAppLink(qrData) ? buildStaticPayload(qrType, qrData) : '';
    return hasErrors ? '' : buildStaticPayload(qrType, qrData);
  }, [isDynamic, project, qrType, qrData, alreadyCreated, created, hasErrors]);

  const previewEmptyMessage = isDynamic
    ? 'Mã QR động cần được lưu trước: bấm "Tạo mã QR" để tạo link ngắn, mã sẽ hiện ở đây.'
    : errors._form || 'Nhập nội dung hợp lệ để xem trước mã QR.';

  const scrollToPreview = () => {
    if (!isMobileLayout()) return;
    window.setTimeout(() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };

  /**
   * Saves the code to "Dự án". A new code is created (as a guest if not signed in); only a
   * project opened for editing is updated in place, unless `asNew` asks for a separate copy.
   */
  const saveToBackend = async (asNew = false) => {
    setShowErrors(true);
    if (qrType === 'STORE') {
      const app = normalizeAppContent(qrData);
      const hasStoreId = !!buildStaticAppLink(qrData);
      if (isDynamic ? !(app.iosUrl || app.androidUrl) : !hasStoreId) {
        toast.warning('Vui lòng nhập ít nhất một link App Store hoặc Google Play hợp lệ.');
        return;
      }
    } else if (hasErrors) {
      toast.warning(errors._form || 'Vui lòng kiểm tra lại các ô được đánh dấu.');
      return;
    }
    if (!asNew && alreadyCreated && created) {
      // Nothing changed since this code was created: don't make a duplicate.
      setSaveNotice({ kind: 'unchanged', id: created.id });
      toast.info('Mã này đã được lưu, chưa có gì thay đổi.', { action: { label: 'Xem dự án', href: `/dashboard?open=${created.id}` } });
      scrollToPreview();
      return;
    }

    setIsSaving(true);
    setSaveNotice(null);
    const name = (qrData.qrName || '').trim();
    const content = saveContent;
    const savedSignature = signature;
    const savedType = qrType;
    const savedDynamic = isDynamic;
    const updating = !asNew && canUpdate;
    if (!isDynamic) scrollToPreview();

    try {
      // No account needed: a guest session is created on first save, so the QR
      // still shows up in "Dự án". The backend takes the owner from the token.
      const send = (token: string, update: boolean) => fetch(update ? `/api/qrcodes/${project!.id}` : '/api/qrcodes', {
        method: update ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(update
          ? { type: savedType, content, design: qrOptions, name }
          : { isDynamic: savedDynamic, type: savedType, content, design: qrOptions, name }),
      });

      let update = updating;
      let token = await ensureAuthToken();
      let res = token ? await send(token, update) : null;
      if (update && res && (res.status === 401 || res.status === 404)) {
        if (res.status === 401 && !isGuestSession()) {
          // Signed-in session expired mid-edit: sign in again and come back to this same project,
          // never silently fork it (a dynamic code would get a new short link).
          clearAccount();
          setIsSaving(false);
          const relogin = await confirmDialog({
            title: 'Phiên đăng nhập đã hết hạn',
            message: 'Đăng nhập lại để lưu thay đổi cho dự án này. Các thay đổi chưa lưu trên trang sẽ mất khi chuyển trang.',
            confirmText: 'Đăng nhập lại',
            cancelText: 'Để sau',
          });
          if (relogin) window.location.assign(`/login?next=${encodeURIComponent(`/?edit=${project!.id}`)}`);
          return;
        }
        if (savedDynamic) {
          toast.error('Không cập nhật được mã QR động này (dự án đã bị xoá hoặc không còn thuộc phiên này). Mã đã in không thay đổi. Bấm "Lưu thành bản mới" nếu muốn tạo mã mới.', { duration: 9000 });
          setIsSaving(false);
          return;
        }
      }
      if (res?.status === 401) {
        if (isGuestSession()) {
          // The guest session is no longer valid: start a fresh one and retry once.
          clearGuest();
        } else {
          // Signed-in session expired: save as guest; signing in again moves it back.
          clearAccount();
        }
        token = await ensureAuthToken();
        update = false;
        res = token ? await send(token, false) : null;
      } else if (update && res?.status === 404) {
        // The project was deleted or belongs to another session: keep the work as a new project.
        update = false;
        res = token ? await send(token, false) : null;
      }
      if (!res || !res.ok) {
        let message = '';
        try { message = (await res?.json())?.message || ''; } catch { /* not JSON */ }
        toast.error(savedDynamic
          ? `Chưa lưu được mã QR động${message ? `: ${message}` : ''}. Mã chỉ tải xuống được sau khi lưu thành công, vui lòng thử lại.`
          : `Chưa lưu được vào Dự án${message ? `: ${message}` : ''} (mã QR tĩnh vẫn tải xuống được).`);
        setIsSaving(false);
        return;
      }
      const data = await res.json();
      if (data.id) {
        const savedName = data.name ?? (name || null);
        const viewAction = { label: 'Xem dự án', href: `/dashboard?open=${data.id}` };
        if (update) {
          setProject(p => (p ? { ...p, name: savedName } : p));
          setProjectSignature(savedSignature);
          setSaveNotice({ kind: 'updated', id: data.id });
          toast.success('Đã cập nhật dự án.', { action: viewAction });
        } else {
          // A new code is not an edit session: changing the form afterwards makes another new code.
          setProject(null);
          setCreated({ id: data.id, shortCode: data.shortCode ?? '', isDynamic: savedDynamic, type: savedType, name: savedName, signature: savedSignature });
          setProjectSignature(null);
          setSaveNotice({ kind: 'created', id: data.id });
          toast.success(savedDynamic ? 'Đã tạo mã QR động và lưu vào Dự án của tôi.' : 'Đã lưu vào Dự án của tôi.', { action: viewAction });
          if (window.location.search) window.history.replaceState(null, '', '/');
        }
        if (savedDynamic) scrollToPreview();
      }
    } catch {
      toast.error(savedDynamic
        ? 'Lỗi kết nối máy chủ, chưa tạo được mã QR động.'
        : 'Lỗi kết nối máy chủ, chưa lưu được vào Dự án (mã QR tĩnh vẫn tải xuống được).');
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
    <MotionConfig reducedMotion="user">
      <IntroExperience />
      <div id="qr-home-content" data-intro-shell suppressHydrationWarning className="relative">
      {/* ═══════ QR GENERATOR ═══════ */}
      <div ref={generatorRef} className="relative">
        {/* Subtle dot pattern background */}
        <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

        <div data-page-shell className="app-page-shell relative pt-6 md:pt-10 pb-10 md:pb-16">
          {/* Section heading: rendered visible from the server (it is the LCP element) */}
          <div className="mb-6 md:mb-9 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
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
          </div>

          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-5 md:gap-6 xl:gap-8 2xl:gap-10">
           {/* Left Column */}
           <div className="lg:col-span-7">
              {(project || loadingProject) && (
                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-light)]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 text-[13px]">
                    <p className="font-semibold text-[var(--foreground)] truncate">
                      {loadingProject ? 'Đang mở dự án...' : `Đang sửa: ${project?.name || qrData.qrName || 'dự án đã lưu'}`}
                    </p>
                    {project && (
                      <p className="mt-0.5 text-[var(--muted)]">
                        {project.isDynamic
                          ? 'Mã động: lưu thay đổi sẽ đổi đích đến, mã đã in vẫn dùng được.'
                          : 'Mã tĩnh: đổi nội dung sẽ đổi hình mã QR, nhớ tải lại và in lại.'}
                      </p>
                    )}
                  </div>
                  {project && (
                    <div className="flex shrink-0 gap-2">
                      <Link href={`/dashboard?open=${project.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-white/70 px-3 text-[12.5px] font-semibold text-[var(--foreground)] hover:bg-white dark:bg-black/20">Xem dự án</Link>
                      <button type="button" onClick={() => { void startNewProject(); }} className="min-h-11 rounded-xl bg-[var(--accent)] px-3 text-[12.5px] font-semibold text-white hover:opacity-90">+ Tạo mã mới</button>
                    </div>
                  )}
                </div>
              )}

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

              {project && project.isDynamic !== isDynamic && (
                <p className="-mt-3 mb-4 text-[12px] text-amber-600 dark:text-amber-400">
                  Đổi sang mã {isDynamic ? 'động' : 'tĩnh'} sẽ tạo một dự án mới, dự án cũ giữ nguyên.
                </p>
              )}
              {project && !project.isDynamic && project.type !== qrType && (
                <p className="-mt-3 mb-4 text-[12px] text-amber-600 dark:text-amber-400">
                  Đổi loại mã sẽ tạo một dự án mới, dự án cũ giữ nguyên.
                </p>
              )}
              {typeLocked && (
                <p className="mb-3 text-[12px] text-[var(--muted)]">
                  Không thể đổi loại của mã QR động đã in. Bấm <strong>+ Tạo mã mới</strong> để tạo mã loại khác.
                </p>
              )}

              {/* QR Type Selector */}
              <QRTypeMenu activeType={qrType} onChange={handleTypeChange} disabled={typeLocked} />

              {/* Data Input Form */}
              <QRForm
                type={qrType}
                data={qrData}
                onChange={handleDataChange}
                errors={visibleErrors}
                isDynamic={isDynamic}
                onRequestDynamic={() => { setIsDynamic(true); toast.info('Đã chuyển sang mã động: bấm "Tạo mã QR" để lưu và nhận mã gọn.'); }}
              />

              {/* Action Buttons */}
              <div className="mt-5 flex flex-col sm:flex-row gap-2">
                 <motion.button
                   type="button"
                   whileHover={{ scale: 1.01 }}
                   whileTap={{ scale: 0.98 }}
                   onClick={() => saveToBackend()}
                   disabled={isSaving || loadingProject || !!errors._form}
                   className="flex-1 py-3.5 rounded-2xl text-[15px] font-semibold text-white bg-gradient-to-r from-[var(--accent)] to-[var(--purple)] flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-glow-accent hover:shadow-[0_8px_32px_var(--glow-accent)]"
                 >
                    {isSaving ? 'Đang lưu...' : canUpdate ? 'Lưu thay đổi' : 'Tạo mã QR'}
                    <ArrowRight className="w-4 h-4" />
                 </motion.button>
                 {canUpdate && (
                   <button
                     onClick={() => saveToBackend(true)}
                     disabled={isSaving}
                     className="sm:w-auto px-5 py-3.5 rounded-2xl text-[14px] font-semibold border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface)] transition disabled:opacity-60"
                   >
                     Lưu thành bản mới
                   </button>
                 )}
              </div>
              {saveNotice && (
                <p className="mt-2 text-center text-[12px] text-[var(--muted)]" role="status">
                  {saveNotice.kind === 'updated' ? 'Đã cập nhật dự án,' : saveNotice.kind === 'unchanged' ? 'Mã này đã được lưu trong' : 'Đã lưu vào'}{' '}
                  <Link href={`/dashboard?open=${saveNotice.id}`} className="font-semibold text-[var(--accent)] hover:underline">
                    {saveNotice.kind === 'updated' ? 'xem trong Dự án của tôi' : 'Dự án của tôi'}
                  </Link>.
                  {saveNotice.kind !== 'updated' && created && (
                    <>
                      {' '}Sửa nội dung rồi bấm Tạo mã QR sẽ tạo mã mới,{' '}
                      <button type="button" onClick={editCreated} className="font-semibold text-[var(--accent)] hover:underline">
                        hoặc chỉnh sửa mã này
                      </button>.
                    </>
                  )}
                </p>
              )}

           </div>

           {/* Right Column: Preview (live) */}
           <div ref={previewRef} className="lg:col-span-5 order-2 scroll-mt-20">
              <div className="relative lg:sticky top-14">
                <QRPreview
                  dataString={previewPayload}
                  options={qrOptions}
                  isDynamic={isDynamic}
                  emptyMessage={previewEmptyMessage}
                  fileName={downloadName(qrData.qrName || project?.name || 'DrNinhMai')}
                />
              </div>
           </div>

           {/* Bottom: Customizer */}
           <div className="lg:col-span-7 order-4 lg:order-3">
              <QRCustomizer options={qrOptions} onChange={handleOptionsChange} />
           </div>
        </div>
      </div>
      </div>

      <MobileActionBar
        payload={previewPayload}
        options={qrOptions}
        fileName={downloadName(qrData.qrName || project?.name || 'DrNinhMai')}
        onSave={() => { void saveToBackend(); }}
        saving={isSaving}
        saveLabel={canUpdate ? 'Lưu thay đổi' : 'Lưu'}
        onThumbClick={() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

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
    </MotionConfig>
  );
}
