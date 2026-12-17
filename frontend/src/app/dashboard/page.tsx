'use client';
import { createElement, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  BarChart3, Check, Copy, CopyPlus, Download, ExternalLink, LayoutGrid, List, Pencil, Plus, QrCode,
  Search, Trash2, X, Zap, Lock, ScanLine, CalendarClock, FolderOpen,
} from 'lucide-react';
import { QRThumb } from '@/components/QRThumb';
import { QRPreview } from '@/components/QRPreview';
import { GoogleSignIn } from '@/components/GoogleSignIn';
import {
  clearAccount, clearGuest, getAccountToken, getAccountUser, getAuthToken, getGuestToken, mergeGuestInto,
} from '@/utils/session';
import {
  contentFields, contentSummary, downloadName, dynamicLink, parseJsonObject, projectPayload, projectTitle,
  typeIcon, typeLabel, type QRContent,
} from '@/utils/qrPayload';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Project {
  id: number;
  name: string | null;
  type: string;
  shortCode: string;
  isDynamic: boolean;
  createdAt: string;
  updatedAt: string | null;
  content: QRContent;
  design: any;
  scans: number;
  scans7d: number;
  lastScanAt: string | null;
}

type SortKey = 'newest' | 'oldest' | 'updated' | 'scans' | 'name';
type KindFilter = 'all' | 'dynamic' | 'static';

function toProject(raw: any): Project {
  return {
    id: raw.id,
    name: raw.name ?? null,
    type: String(raw.type || '').toUpperCase(),
    shortCode: raw.shortCode,
    isDynamic: !!raw.isDynamic,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt ?? null,
    content: parseJsonObject(raw.content),
    design: parseJsonObject(raw.design),
    scans: raw.scans ?? 0,
    scans7d: raw.scans7d ?? 0,
    lastScanAt: raw.lastScanAt ?? null,
  };
}

const dateFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : '—');
const fmtDateTime = (iso: string | null) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');

function relativeTime(iso: string | null): string {
  if (!iso) return 'Chưa có';
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'Vừa xong';
  if (min < 60) return `${min} phút trước`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return fmtDate(iso);
}

const PREF_EVENT = 'qr-dashboard-pref';

function subscribePrefs(onChange: () => void) {
  window.addEventListener(PREF_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PREF_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** A remembered per-browser UI choice (view mode, sort order). */
function usePref<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(subscribePrefs, () => {
    try {
      const v = localStorage.getItem(key) as T | null;
      return v && allowed.includes(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }, () => fallback);
  const set = useCallback((v: T) => {
    try {
      localStorage.setItem(key, v);
    } catch {
      /* private mode */
    }
    window.dispatchEvent(new Event(PREF_EVENT));
  }, [key]);
  return [value, set];
}

const VIEWS = ['grid', 'list'] as const;
const SORTS = ['newest', 'oldest', 'updated', 'scans', 'name'] as const;

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getAuthToken();
  return fetch(path, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
}

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [userName, setUserName] = useState('');
  const [mergedNotice, setMergedNotice] = useState<number | null>(null);
  // Bump to reload the project list.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey(k => k + 1), []);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [kind, setKind] = useState<KindFilter>('all');
  const [sort, setSort] = usePref<SortKey>('qr_dashboard_sort', SORTS, 'newest');
  const [view, setView] = usePref<'grid' | 'list'>('qr_dashboard_view', VIEWS, 'grid');

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
    const merged = sessionStorage.getItem('qr_merged');
    if (merged) {
      sessionStorage.removeItem('qr_merged');
      setMergedNotice(Number(merged) || 0);
    }
    const open = Number(new URLSearchParams(window.location.search).get('open'));
    if (open && reloadKey === 0) setSelectedId(open);

    const account = getAccountUser();
    setIsGuest(!account);
    setUserName(account?.name ?? '');

    // A guest session left over from a failed merge: retry now that we are signed in.
    const accountToken = getAccountToken();
    if (accountToken && getGuestToken()) {
      const merged = await mergeGuestInto(accountToken);
      if (merged > 0) setMergedNotice(merged);
    }

    if (!getAuthToken()) {
      // Nothing saved in this browser yet and not signed in: show the empty library.
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      const res = await api('/api/qrcodes/mine');
      if (res.status === 401) {
        if (account) {
          // Account session expired: sign in again (guest projects stay in this browser).
          clearAccount();
          window.location.assign('/login?next=/dashboard');
          return;
        }
        clearGuest();
        setProjects([]);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      if (cancelled) return;
      setProjects(Array.isArray(data) ? data.map(toProject) : []);
      setLoadError(false);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu:', err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };
    void load();
    return () => { cancelled = true; };
  }, [reloadKey]);


  const typesInUse = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach(p => counts.set(p.type, (counts.get(p.type) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [projects]);

  // A type filter whose last project was deleted no longer has an option: treat it as "all".
  const activeType = typesInUse.some(([t]) => t === typeFilter) ? typeFilter : 'all';

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter(p => {
      if (activeType !== 'all' && p.type !== activeType) return false;
      if (kind === 'dynamic' && !p.isDynamic) return false;
      if (kind === 'static' && p.isDynamic) return false;
      if (!q) return true;
      const hay = [projectTitle(p), contentSummary(p.type, p.content), typeLabel(p.type), p.shortCode, p.content.category]
        .join(' ').toLowerCase();
      return hay.includes(q);
    });
    const by: Record<SortKey, (a: Project, b: Project) => number> = {
      newest: (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      oldest: (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
      updated: (a, b) => +new Date(b.updatedAt ?? b.createdAt) - +new Date(a.updatedAt ?? a.createdAt),
      scans: (a, b) => b.scans - a.scans,
      name: (a, b) => projectTitle(a).localeCompare(projectTitle(b), 'vi'),
    };
    return [...list].sort(by[sort]);
  }, [projects, query, activeType, kind, sort]);

  const totals = useMemo(() => ({
    count: projects.length,
    dynamic: projects.filter(p => p.isDynamic).length,
    scans: projects.reduce((s, p) => s + p.scans, 0),
    scans7d: projects.reduce((s, p) => s + p.scans7d, 0),
  }), [projects]);

  const selected = projects.find(p => p.id === selectedId) ?? null;
  const filtersActive = query !== '' || activeType !== 'all' || kind !== 'all';

  const updateProject = (updated: Partial<Project> & { id: number }) =>
    setProjects(list => list.map(p => (p.id === updated.id ? { ...p, ...updated } : p)));

  const handleRename = async (p: Project, name: string) => {
    const res = await api(`/api/qrcodes/${p.id}`, { method: 'PUT', body: JSON.stringify({ name }) });
    if (!res.ok) {
      showToast('Không đổi tên được, vui lòng thử lại.');
      return false;
    }
    const data = await res.json();
    updateProject({ id: p.id, name: data.name ?? null, updatedAt: data.updatedAt ?? p.updatedAt });
    showToast('Đã đổi tên dự án.');
    return true;
  };

  const handleDuplicate = async (p: Project) => {
    const name = `${projectTitle(p)} (bản sao)`;
    const res = await api('/api/qrcodes', {
      method: 'POST',
      body: JSON.stringify({ isDynamic: p.isDynamic, type: p.type, content: { ...p.content, qrName: name }, design: p.design, name }),
    });
    if (!res.ok) {
      showToast('Không nhân bản được, vui lòng thử lại.');
      return;
    }
    reload();
    const data = await res.json().catch(() => null);
    if (data?.id) setSelectedId(data.id);
    showToast(p.isDynamic ? 'Đã nhân bản, bản sao có link động mới.' : 'Đã nhân bản dự án.');
  };

  const handleDelete = async (p: Project) => {
    if (!confirm(`Xoá dự án "${projectTitle(p)}"?${p.isDynamic ? '\nMã động đã in sẽ ngừng hoạt động.' : ''}`)) return;
    const res = await api(`/api/qrcodes/${p.id}`, { method: 'DELETE' });
    if (res.status === 401) {
      alert('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
      window.location.assign('/login?next=/dashboard');
      return;
    }
    if (!res.ok) {
      showToast('Có lỗi xảy ra khi xoá.');
      return;
    }
    setProjects(list => list.filter(x => x.id !== p.id));
    if (selectedId === p.id) setSelectedId(null);
    showToast('Đã xoá dự án.');
  };

  const handleCopy = async (text: string, message = 'Đã sao chép.') => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message);
    } catch {
      prompt('Sao chép nội dung:', text);
    }
  };

  const edit = (p: Project) => { window.location.assign(`/?edit=${p.id}`); };

  return (
    <div data-page-shell className="app-page-shell py-8 md:py-10">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--foreground)]">Dự án của tôi</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            {isGuest
              ? 'Xem lại, tải xuống và chỉnh sửa các mã QR bạn đã tạo trên trình duyệt này.'
              : `Xin chào${userName ? ` ${userName}` : ''}, toàn bộ mã QR bạn đã tạo ở đây.`}
          </p>
        </div>
        <Link href="/" className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90">
          <Plus className="h-4 w-4" /> Tạo mã mới
        </Link>
      </div>

      {mergedNotice !== null && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Đăng nhập thành công{mergedNotice > 0 ? `, đã chuyển ${mergedNotice} dự án tạo khi chưa đăng nhập vào tài khoản của bạn.` : '.'}</span>
          <button onClick={() => setMergedNotice(null)} className="ml-auto" aria-label="Đóng"><X className="h-4 w-4" /></button>
        </div>
      )}

      {isGuest && !loading && (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--border)]/60 bg-[var(--accent-light)]/60 p-5 md:flex-row md:items-center md:justify-between">
          <div className="text-sm text-[var(--foreground)]">
            <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4 text-[var(--accent)]" /> Bạn đang dùng mà không cần đăng nhập</p>
            <p className="mt-1 text-[var(--muted)]">Dự án được lưu trên trình duyệt này. Đăng nhập Google (1 chạm) để giữ an toàn và xem trên mọi thiết bị, các dự án hiện có sẽ tự chuyển sang tài khoản.</p>
          </div>
          <div className="shrink-0 md:w-[320px]">
            <GoogleSignIn onDone={merged => {
              sessionStorage.setItem('qr_merged', String(merged));
              window.location.reload();
            }} />
          </div>
        </div>
      )}

      {/* Overview */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={<FolderOpen className="h-4 w-4" />} label="Dự án" value={totals.count} />
        <StatTile icon={<Zap className="h-4 w-4" />} label="Mã động" value={totals.dynamic} />
        <StatTile icon={<ScanLine className="h-4 w-4" />} label="Tổng lượt quét" value={totals.scans} />
        <StatTile icon={<CalendarClock className="h-4 w-4" />} label="Quét 7 ngày qua" value={totals.scans7d} />
      </div>

      {/* Toolbar */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Tìm dự án</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Tìm theo tên, link, nội dung, mã rút gọn..."
            className="w-full rounded-xl border border-[var(--border)] bg-white py-2.5 pl-10 pr-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 dark:bg-[var(--surface)]"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select value={activeType} onChange={e => setTypeFilter(e.target.value)} aria-label="Lọc theo loại" className={selectClass}>
            <option value="all">Tất cả loại</option>
            {typesInUse.map(([t, n]) => <option key={t} value={t}>{typeLabel(t)} ({n})</option>)}
          </select>
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-white p-0.5 dark:bg-[var(--surface)]" role="group" aria-label="Lọc tĩnh/động">
            {([['all', 'Tất cả'], ['dynamic', 'Động'], ['static', 'Tĩnh']] as const).map(([k, label]) => (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
                className={`rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition ${kind === k ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`}>
                {label}
              </button>
            ))}
          </div>
          <select value={sort} onChange={e => { setSort(e.target.value as SortKey); }} aria-label="Sắp xếp" className={selectClass}>
            <option value="newest">Mới tạo nhất</option>
            <option value="updated">Mới sửa nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="scans">Nhiều lượt quét</option>
            <option value="name">Tên A → Z</option>
          </select>
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-white p-0.5 dark:bg-[var(--surface)]" role="group" aria-label="Kiểu hiển thị">
            {([['grid', LayoutGrid, 'Dạng lưới'], ['list', List, 'Dạng danh sách']] as const).map(([v, Icon, label]) => (
              <button key={v} onClick={() => { setView(v); }} aria-pressed={view === v} title={label} aria-label={label}
                className={`rounded-[10px] p-1.5 transition ${view === v ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className={view === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-2'}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-[var(--border)]/40 bg-[var(--surface)]" />
          ))}
        </div>
      ) : loadError ? (
        <EmptyState title="Không tải được dự án" text="Kiểm tra kết nối mạng rồi thử lại.">
          <button onClick={() => { setLoading(true); reload(); }} className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white">Thử lại</button>
        </EmptyState>
      ) : projects.length === 0 ? (
        <EmptyState title="Chưa có dự án nào" text="Mỗi mã QR bạn tạo sẽ tự động được lưu tại đây, kể cả khi chưa đăng nhập.">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Tạo mã QR đầu tiên</Link>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState title="Không có dự án phù hợp" text="Thử từ khoá khác hoặc bỏ bộ lọc.">
          {filtersActive && (
            <button onClick={() => { setQuery(''); setTypeFilter('all'); setKind('all'); }} className="rounded-full border border-[var(--border)] px-5 py-2 text-sm font-semibold text-[var(--foreground)]">Xoá bộ lọc</button>
          )}
        </EmptyState>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map(p => (
            <ProjectCard key={p.id} p={p} onOpen={() => setSelectedId(p.id)} onEdit={() => edit(p)}
              onCopy={() => handleCopy(p.isDynamic ? dynamicLink(p.shortCode) : projectPayload(p), p.isDynamic ? 'Đã sao chép link động.' : 'Đã sao chép nội dung mã.')} />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)]/50 bg-white dark:bg-[var(--surface)]">
          <div className="hidden grid-cols-[minmax(0,1fr)_110px_90px_120px_150px] gap-4 border-b border-[var(--border)]/50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted)] md:grid">
            <span>Dự án</span><span>Định dạng</span><span className="text-right">Lượt quét</span><span>Ngày tạo</span><span className="text-right">Thao tác</span>
          </div>
          <ul className="divide-y divide-[var(--border)]/40">
            {visible.map(p => (
              <ProjectRow key={p.id} p={p} onOpen={() => setSelectedId(p.id)} onEdit={() => edit(p)} onDelete={() => handleDelete(p)} />
            ))}
          </ul>
        </div>
      )}

      {!loading && projects.length > 0 && (
        <p className="mt-4 text-center text-xs text-[var(--muted)]">Hiển thị {visible.length}/{projects.length} dự án</p>
      )}

      {selected && (
        <ProjectDetail
          key={selected.id}
          p={selected}
          onClose={() => setSelectedId(null)}
          onEdit={() => edit(selected)}
          onRename={name => handleRename(selected, name)}
          onDuplicate={() => handleDuplicate(selected)}
          onDelete={() => handleDelete(selected)}
          onCopy={handleCopy}
        />
      )}

      {toast && (
        <div role="status" className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-[var(--background)] shadow-lg md:bottom-8">
          {toast}
        </div>
      )}
    </div>
  );
}

const selectClass = 'rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-[13px] font-medium text-[var(--foreground)] outline-none focus:border-[var(--accent)] dark:bg-[var(--surface)]';

function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[var(--border)]/50 bg-white p-4 dark:bg-[var(--surface)]">
      <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]"><span className="text-[var(--accent)]">{icon}</span>{label}</p>
      <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--foreground)]">{value.toLocaleString('vi-VN')}</p>
    </div>
  );
}

function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[var(--border)] px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-light)] text-[var(--accent)]"><QrCode className="h-6 w-6" /></div>
      <h2 className="text-base font-semibold text-[var(--foreground)]">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-[var(--muted)]">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

function KindBadge({ dynamic }: { dynamic: boolean }) {
  return dynamic ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--indigo)]/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--indigo)]">
      <Zap className="h-3 w-3" /> Động
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">Tĩnh</span>
  );
}

function TypeBadge({ type }: { type: string }) {
  const icon = typeIcon(type);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-light)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
      {icon && createElement(icon, { className: 'h-3 w-3' })} {typeLabel(type)}
    </span>
  );
}

function ProjectCard({ p, onOpen, onEdit, onCopy }: { p: Project; onOpen: () => void; onEdit: () => void; onCopy: () => void }) {
  const title = projectTitle(p);
  return (
    <article className="group flex flex-col rounded-2xl border border-[var(--border)]/50 bg-white p-4 transition hover:border-[var(--accent)]/40 hover:shadow-lg dark:bg-[var(--surface)]">
      <button onClick={onOpen} className="flex gap-4 text-left" aria-label={`Xem chi tiết ${title}`}>
        <div className="rounded-xl border border-[var(--border)]/40 bg-white p-1.5">
          <QRThumb data={projectPayload(p)} design={p.design} size={84} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5"><TypeBadge type={p.type} /><KindBadge dynamic={p.isDynamic} /></div>
          <h3 className="truncate text-[15px] font-semibold text-[var(--foreground)] group-hover:text-[var(--accent)]" title={title}>{title}</h3>
          <p className="mt-0.5 line-clamp-2 break-all text-[12.5px] text-[var(--muted)]">{contentSummary(p.type, p.content)}</p>
        </div>
      </button>
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border)]/40 pt-3 text-[12px] text-[var(--muted)]">
        <span title={`Tạo lúc ${fmtDateTime(p.createdAt)}`}>{fmtDate(p.createdAt)}</span>
        {p.isDynamic ? (
          <span className="font-medium text-[var(--foreground)]"><span className="tabular-nums">{p.scans.toLocaleString('vi-VN')}</span> lượt quét</span>
        ) : (
          <span>Không theo dõi</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button onClick={onOpen} className={cardBtn}><Download className="h-3.5 w-3.5" /> Tải về</button>
        <button onClick={onEdit} className={cardBtn}><Pencil className="h-3.5 w-3.5" /> Sửa</button>
        <button onClick={onCopy} className={cardBtn}><Copy className="h-3.5 w-3.5" /> {p.isDynamic ? 'Link' : 'Sao chép'}</button>
      </div>
    </article>
  );
}

const cardBtn = 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--surface)] px-2 py-2 text-[12.5px] font-semibold text-[var(--foreground)] transition hover:bg-[var(--accent-light)] hover:text-[var(--accent)] dark:bg-black/20';

function ProjectRow({ p, onOpen, onEdit, onDelete }: { p: Project; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const title = projectTitle(p);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition hover:bg-[var(--surface)]/60 md:grid-cols-[minmax(0,1fr)_110px_90px_120px_150px] md:gap-4">
      <button onClick={onOpen} className="flex min-w-0 items-center gap-3 text-left">
        <QRThumb data={projectPayload(p)} design={p.design} size={44} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--foreground)]" title={title}>{title}</p>
          <p className="truncate text-xs text-[var(--muted)]"><span className="md:hidden">{typeLabel(p.type)} · </span>{contentSummary(p.type, p.content)}</p>
        </div>
      </button>
      <span className="hidden md:block"><KindBadge dynamic={p.isDynamic} /></span>
      <span className="hidden text-right text-sm font-semibold tabular-nums text-[var(--foreground)] md:block">{p.isDynamic ? p.scans.toLocaleString('vi-VN') : '—'}</span>
      <span className="hidden text-sm text-[var(--muted)] md:block">{fmtDate(p.createdAt)}</span>
      <div className="flex justify-end gap-1">
        <IconBtn label="Xem & tải về" onClick={onOpen}><Download className="h-4 w-4" /></IconBtn>
        <IconBtn label="Sửa" onClick={onEdit}><Pencil className="h-4 w-4" /></IconBtn>
        <IconBtn label="Xoá" onClick={onDelete} danger><Trash2 className="h-4 w-4" /></IconBtn>
      </div>
    </li>
  );
}

function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button onClick={onClick} title={label} aria-label={label}
      className={`rounded-lg p-2 transition ${danger ? 'text-[var(--muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40' : 'text-[var(--muted)] hover:bg-[var(--accent-light)] hover:text-[var(--accent)]'}`}>
      {children}
    </button>
  );
}

/* ───────────────────────── Detail ───────────────────────── */

interface Stats {
  total: number;
  last7: number;
  last30: number;
  lastScanAt: string | null;
  firstScanAt: string | null;
  days: number;
  daily: { date: string; count: number }[];
  devices: { name: string; count: number }[];
  os: { name: string; count: number }[];
  browsers: { name: string; count: number }[];
  countries: { name: string; count: number }[];
  recent: { timestamp: string; device: string; os: string; browser: string; country: string | null }[];
}

function ProjectDetail({ p, onClose, onEdit, onRename, onDuplicate, onDelete, onCopy }: {
  p: Project;
  onClose: () => void;
  onEdit: () => void;
  onRename: (name: string) => Promise<boolean>;
  onDuplicate: () => void;
  onDelete: () => void;
  onCopy: (text: string, message?: string) => void;
}) {
  const title = projectTitle(p);
  const payload = projectPayload(p);
  const [tab, setTab] = useState<'info' | 'stats'>('info');
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(title);
  const [showSecrets, setShowSecrets] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Latest onClose without re-running the mount effect (which would steal focus on every parent render).
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const fields = contentFields(p.type, p.content);

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onRename(nameDraft)) setRenaming(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 backdrop-blur-sm md:items-center md:p-6" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết dự án ${title}`}
        onClick={e => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-white outline-none dark:bg-[var(--background)] md:rounded-3xl"
      >
        {/* Title bar */}
        <div className="flex items-start gap-3 border-b border-[var(--border)]/50 px-5 py-4 md:px-6">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5"><TypeBadge type={p.type} /><KindBadge dynamic={p.isDynamic} /></div>
            {renaming ? (
              <form onSubmit={submitRename} className="flex items-center gap-2">
                <input autoFocus value={nameDraft} maxLength={200} onChange={e => setNameDraft(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--accent)] bg-transparent px-2 py-1 text-lg font-bold text-[var(--foreground)] outline-none" />
                <button type="submit" className="rounded-lg bg-[var(--accent)] p-2 text-white" aria-label="Lưu tên"><Check className="h-4 w-4" /></button>
                <button type="button" onClick={() => { setRenaming(false); setNameDraft(title); }} className="rounded-lg p-2 text-[var(--muted)]" aria-label="Huỷ"><X className="h-4 w-4" /></button>
              </form>
            ) : (
              <button onClick={() => setRenaming(true)} className="group flex max-w-full items-center gap-2 text-left" title="Đổi tên">
                <h2 className="truncate text-lg font-bold text-[var(--foreground)] md:text-xl">{title}</h2>
                <Pencil className="h-4 w-4 shrink-0 text-[var(--muted)] opacity-60 group-hover:opacity-100" />
              </button>
            )}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface)]" aria-label="Đóng"><X className="h-5 w-5" /></button>
        </div>

        <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[340px_minmax(0,1fr)]">
          {/* Preview & downloads */}
          <div className="border-b border-[var(--border)]/50 bg-[var(--surface)]/50 p-5 md:border-b-0 md:border-r">
            <QRPreview dataString={payload} options={p.design} isDynamic={p.isDynamic} fileName={downloadName(title)} compact />
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button onClick={onEdit} className={cardBtn}><Pencil className="h-3.5 w-3.5" /> Sửa</button>
              <button onClick={onDuplicate} className={cardBtn}><CopyPlus className="h-3.5 w-3.5" /> Nhân bản</button>
              <button onClick={onDelete} className={`${cardBtn} hover:!bg-red-50 hover:!text-red-600`}><Trash2 className="h-3.5 w-3.5" /> Xoá</button>
            </div>
          </div>

          {/* Info & stats */}
          <div className="min-w-0 p-5 md:p-6">
            <div className="mb-5 inline-flex rounded-xl bg-[var(--surface)] p-1" role="tablist">
              {([['info', 'Thông tin'], ['stats', 'Thống kê quét']] as const).map(([k, label]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${tab === k ? 'bg-white text-[var(--foreground)] shadow-sm dark:bg-[var(--background)]' : 'text-[var(--muted)]'}`}>
                  {label}
                </button>
              ))}
            </div>

            {tab === 'info' ? (
              <div className="space-y-6">
                {p.isDynamic && (
                  <section>
                    <h3 className={sectionTitle}>Link động (in trên mã)</h3>
                    <div className="flex items-center gap-2 rounded-xl border border-[var(--border)]/60 bg-[var(--surface)]/60 p-2 pl-3">
                      <code className="min-w-0 flex-1 truncate text-[13px] text-[var(--foreground)]">{dynamicLink(p.shortCode)}</code>
                      <IconBtn label="Sao chép link" onClick={() => onCopy(dynamicLink(p.shortCode), 'Đã sao chép link động.')}><Copy className="h-4 w-4" /></IconBtn>
                      <a href={dynamicLink(p.shortCode)} target="_blank" rel="noopener noreferrer" title="Mở thử" aria-label="Mở thử"
                        className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--accent-light)] hover:text-[var(--accent)]"><ExternalLink className="h-4 w-4" /></a>
                    </div>
                    <p className="mt-2 text-xs text-[var(--muted)]">Bấm <b>Sửa</b> để đổi đích đến bất cứ lúc nào, mã đã in vẫn giữ nguyên.</p>
                  </section>
                )}

                <section>
                  <h3 className={sectionTitle}>Nội dung</h3>
                  {fields.length === 0 ? (
                    <p className="text-sm text-[var(--muted)]">Không có dữ liệu.</p>
                  ) : (
                    <dl className="divide-y divide-[var(--border)]/40 rounded-xl border border-[var(--border)]/50">
                      {fields.map(f => (
                        <div key={f.label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
                          <dt className="text-[13px] text-[var(--muted)]">{f.label}</dt>
                          <dd className="flex min-w-0 items-start gap-2 text-[13.5px] text-[var(--foreground)]">
                            {f.secret && !showSecrets ? (
                              <button onClick={() => setShowSecrets(true)} className="text-[var(--accent)] hover:underline">•••••• Hiện</button>
                            ) : f.href && /^(https?:|mailto:|tel:)/i.test(f.href) ? (
                              <a href={f.href} target="_blank" rel="noopener noreferrer" className="min-w-0 break-all text-[var(--accent)] hover:underline">{f.value}</a>
                            ) : (
                              <span className="min-w-0 whitespace-pre-wrap break-words">{f.value}</span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </section>

                {!p.isDynamic && (p.type !== 'WIFI' || showSecrets) && (
                  <section>
                    <h3 className={sectionTitle}>Dữ liệu mã hoá trong QR</h3>
                    <div className="flex items-start gap-2 rounded-xl border border-[var(--border)]/60 bg-[var(--surface)]/60 p-2 pl-3">
                      <code className="max-h-28 min-w-0 flex-1 overflow-auto whitespace-pre-wrap break-all text-[12.5px] text-[var(--foreground)]">{payload}</code>
                      <IconBtn label="Sao chép" onClick={() => onCopy(payload, 'Đã sao chép nội dung mã.')}><Copy className="h-4 w-4" /></IconBtn>
                    </div>
                  </section>
                )}

                <section className="grid gap-3 text-[13px] sm:grid-cols-2">
                  <Meta label="Tạo lúc" value={fmtDateTime(p.createdAt)} />
                  <Meta label="Cập nhật" value={p.updatedAt ? fmtDateTime(p.updatedAt) : 'Chưa chỉnh sửa'} />
                  {p.isDynamic && <Meta label="Mã rút gọn" value={p.shortCode} />}
                  {p.isDynamic && <Meta label="Lượt quét gần nhất" value={relativeTime(p.lastScanAt)} />}
                  {p.content.category && <Meta label="Danh mục" value={String(p.content.category)} />}
                </section>
              </div>
            ) : (
              <StatsPanel p={p} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionTitle = 'mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]';

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--surface)]/60 px-3 py-2">
      <p className="text-[11.5px] text-[var(--muted)]">{label}</p>
      <p className="mt-0.5 font-medium text-[var(--foreground)]">{value}</p>
    </div>
  );
}

function StatsPanel({ p }: { p: Project }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [days, setDays] = useState(30);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!p.isDynamic) return;
    let cancelled = false;
    api(`/api/qrcodes/${p.id}/stats?days=${days}`)
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(data => { if (!cancelled) { setStats(data); setFailed(false); } })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [p.id, p.isDynamic, days]);

  if (!p.isDynamic) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center">
        <BarChart3 className="mx-auto mb-3 h-8 w-8 text-[var(--muted)]" />
        <p className="font-semibold text-[var(--foreground)]">Mã tĩnh không đếm được lượt quét</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--muted)]">Nội dung nằm trực tiếp trong mã nên điện thoại mở thẳng, không đi qua máy chủ. Hãy tạo <b>mã Động</b> để theo dõi lượt quét, thiết bị và thời gian.</p>
      </div>
    );
  }
  if (failed) return <p className="text-sm text-[var(--muted)]">Không tải được thống kê, vui lòng thử lại.</p>;
  if (!stats) return <div className="h-64 animate-pulse rounded-2xl bg-[var(--surface)]" />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Meta label="Tổng lượt quét" value={stats.total.toLocaleString('vi-VN')} />
        <Meta label="7 ngày qua" value={stats.last7.toLocaleString('vi-VN')} />
        <Meta label="30 ngày qua" value={stats.last30.toLocaleString('vi-VN')} />
        <Meta label="Quét gần nhất" value={relativeTime(stats.lastScanAt)} />
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className={sectionTitle + ' mb-0'}>Lượt quét theo ngày</h3>
          <select value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Khoảng thời gian" className={selectClass + ' py-1'}>
            <option value={7}>7 ngày</option>
            <option value={30}>30 ngày</option>
            <option value={90}>90 ngày</option>
          </select>
        </div>
        <DailyBars daily={stats.daily} />
      </section>

      {stats.total > 0 && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Breakdown title="Thiết bị" rows={stats.devices} />
          <Breakdown title="Hệ điều hành" rows={stats.os} />
          <Breakdown title="Trình duyệt / ứng dụng" rows={stats.browsers} />
        </div>
      )}

      {stats.recent.length > 0 && (
        <section>
          <h3 className={sectionTitle}>Lượt quét gần đây</h3>
          <ul className="divide-y divide-[var(--border)]/40 rounded-xl border border-[var(--border)]/50 text-[13px]">
            {stats.recent.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                <span className="text-[var(--foreground)]">{r.device} · {r.os} · {r.browser}{r.country ? ` · ${r.country}` : ''}</span>
                <span className="text-[var(--muted)]">{fmtDateTime(r.timestamp)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Single-series daily counts: one sequential hue, thin bars, per-bar hover tooltip. */
function DailyBars({ daily }: { daily: { date: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map(d => d.count));
  const total = daily.reduce((s, d) => s + d.count, 0);
  const label = (iso: string) => {
    const [, m, d] = iso.split('-');
    return d && m ? `${d}/${m}` : '';
  };
  const active = hover !== null ? daily[hover] : null;

  return (
    <div className="rounded-xl border border-[var(--border)]/50 p-4">
      <div className="mb-2 h-5 text-[12.5px] text-[var(--muted)]" aria-live="polite">
        {active ? <><b className="text-[var(--foreground)]">{active.count}</b> lượt · {label(active.date)}</> : <>Tổng <b className="text-[var(--foreground)]">{total}</b> lượt trong {daily.length} ngày</>}
      </div>
      <div className="relative flex h-36 items-end gap-[2px] border-b border-[var(--border)]" onMouseLeave={() => setHover(null)}>
        {total === 0 && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[var(--muted)]">
            Chưa có lượt quét nào trong khoảng này
          </p>
        )}
        {/* recessive max gridline */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[var(--border)]/60" />
        <span className="pointer-events-none absolute -top-0.5 right-0 -translate-y-full text-[10px] text-[var(--muted)]">{max}</span>
        {daily.map((d, i) => (
          <button
            key={d.date}
            type="button"
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            aria-label={`${label(d.date)}: ${d.count} lượt quét`}
            className="flex h-full min-w-0 flex-1 items-end focus:outline-none"
          >
            <span
              className={`block w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-[var(--accent)]' : 'bg-[var(--accent)]/70'}`}
              style={{ height: d.count ? `${Math.max(4, (d.count / max) * 100)}%` : '0%' }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] text-[var(--muted)]">
        <span>{label(daily[0]?.date ?? '')}</span>
        <span>{label(daily[daily.length - 1]?.date ?? '')}</span>
      </div>
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { name: string; count: number }[] }) {
  const total = rows.reduce((s, r) => s + r.count, 0) || 1;
  return (
    <section>
      <h3 className={sectionTitle}>{title}</h3>
      <ul className="space-y-2">
        {rows.map(r => {
          const pct = Math.round((r.count / total) * 100);
          return (
            <li key={r.name} title={`${r.name}: ${r.count} lượt (${pct}%)`}>
              <div className="mb-1 flex justify-between text-[12.5px]">
                <span className="text-[var(--foreground)]">{r.name}</span>
                <span className="tabular-nums text-[var(--muted)]">{r.count} · {pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface)]">
                <div className="h-2 rounded-full bg-[var(--accent)]/80" style={{ width: `${Math.max(2, pct)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
