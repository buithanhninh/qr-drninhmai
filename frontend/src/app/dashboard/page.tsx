'use client';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  CalendarClock, Contact, Copy, Download, FolderOpen, LayoutGrid, List, Lock, Pencil, Plus, QrCode, ScanLine,
  Search, Trash2, X, Check, Zap, Clock,
} from 'lucide-react';
import { QRThumb } from '@/components/QRThumb';
import { GoogleSignIn } from '@/components/GoogleSignIn';
import {
  TOKEN_KEY, clearAccount, dismissGuestExpired, getAccountToken, getAuthToken, getGuestToken, mergeGuestInto, readStorage,
} from '@/utils/session';
import { useSession } from '@/utils/useSession';
import { contentSummary, dynamicLink, projectPayload, projectTitle, typeLabel } from '@/utils/qrPayload';
import { FeedbackProvider, useFeedback } from './Feedback';
import { ProjectDetail } from './ProjectDetail';
import {
  Avatar, IconBtn, KindBadge, TypeBadge, cardBtn, fmtDate, fmtDateTime, selectClass, vcardIdentity,
} from './parts';
import {
  LOGIN_PATH, api, fetchFullProject, isSessionExpired, toProject, type Project,
} from './projects';

type SortKey = 'newest' | 'oldest' | 'updated' | 'scans' | 'name';
type KindFilter = 'all' | 'dynamic' | 'static';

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

export default function DashboardPage() {
  return (
    <FeedbackProvider>
      <Dashboard />
    </FeedbackProvider>
  );
}

function Dashboard() {
  const { toast, confirm } = useFeedback();
  const session = useSession();
  const isGuest = !session.user;
  const guestExpired = isGuest && session.guest === 'expired';
  const userName = session.user?.name ?? '';

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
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
  const [busyId, setBusyId] = useState<number | null>(null);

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

      // A guest session left over from a failed merge: retry now that we are signed in.
      const accountToken = getAccountToken();
      if (accountToken && getGuestToken()) {
        const moved = await mergeGuestInto(accountToken);
        if (moved > 0) setMergedNotice(moved);
      }

      if (!getAuthToken()) {
        if (readStorage(TOKEN_KEY)) {
          // The signed-in session ran out while away: sign in again and come back here.
          clearAccount();
          window.location.replace(new URL(LOGIN_PATH, window.location.origin).href);
          return;
        }
        // Nothing saved in this browser (or the guest session expired: the notice explains it).
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        const res = await api('/api/qrcodes/mine');
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (cancelled) return;
        setProjects(Array.isArray(data) ? data.map(raw => toProject(raw)) : []);
        setLoadError(false);
      } catch (err) {
        if (cancelled) return;
        if (isSessionExpired(err)) setProjects([]);
        else {
          console.error('Lỗi khi tải dữ liệu:', err);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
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

  // One request per project even when the dialog and an action ask at the same time.
  const fullRequests = useRef(new Map<number, Promise<Project>>());
  const ensureFull = useCallback((p: Project): Promise<Project> => {
    if (!p.partial) return Promise.resolve(p);
    let pending = fullRequests.current.get(p.id);
    if (!pending) {
      pending = fetchFullProject(p)
        .then(full => {
          setProjects(list => list.map(x => (x.id === full.id ? { ...full, scans: x.scans, scans7d: x.scans7d, lastScanAt: x.lastScanAt } : x)));
          return full;
        })
        .finally(() => fullRequests.current.delete(p.id));
      fullRequests.current.set(p.id, pending);
    }
    return pending;
  }, []);

  /** Runs an action, reporting failures as a toast (a 401 is already handled by api()). */
  const attempt = async <T,>(action: () => Promise<T>, failMessage: string): Promise<T | null> => {
    try {
      return await action();
    } catch (err) {
      if (!isSessionExpired(err)) toast(failMessage, 'error');
      return null;
    }
  };

  const handleRename = async (p: Project, name: string) => {
    const data = await attempt(async () => {
      const res = await api(`/api/qrcodes/${p.id}`, { method: 'PUT', body: JSON.stringify({ name }) });
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    }, 'Không đổi tên được, vui lòng thử lại.');
    if (!data) return false;
    setProjects(list => list.map(x => (x.id === p.id ? { ...x, name: data.name ?? null, updatedAt: data.updatedAt ?? x.updatedAt } : x)));
    toast('Đã đổi tên dự án.');
    return true;
  };

  const handleDuplicate = async (p: Project) => {
    if (busyId !== null) return;
    setBusyId(p.id);
    const data = await attempt(async () => {
      // The list leaves out large images: copy from the complete project.
      const source = await ensureFull(p);
      const name = `${projectTitle(source)} (bản sao)`;
      const res = await api('/api/qrcodes', {
        method: 'POST',
        body: JSON.stringify({ isDynamic: source.isDynamic, type: source.type, content: { ...source.content, qrName: name }, design: source.design, name }),
      });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json().catch(() => ({}))) as { id?: number };
    }, 'Không nhân bản được, vui lòng thử lại.');
    setBusyId(null);
    if (!data) return;
    reload();
    if (data.id) setSelectedId(data.id);
    toast(p.isDynamic ? 'Đã nhân bản, bản sao có link động mới.' : 'Đã nhân bản dự án.');
  };

  const handleDelete = async (p: Project) => {
    const ok = await confirm({
      title: `Xoá dự án "${projectTitle(p)}"?`,
      message: p.isDynamic ? 'Mã động đã in sẽ ngừng hoạt động. Không thể hoàn tác.' : 'Dự án sẽ bị xoá khỏi danh sách. Mã tĩnh đã in vẫn quét được.',
      confirmLabel: 'Xoá dự án',
      danger: true,
    });
    if (!ok) return;
    const done = await attempt(async () => {
      const res = await api(`/api/qrcodes/${p.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(String(res.status));
      return true;
    }, 'Có lỗi xảy ra khi xoá, vui lòng thử lại.');
    if (!done) return;
    setProjects(list => list.filter(x => x.id !== p.id));
    setSelectedId(id => (id === p.id ? null : id));
    toast('Đã xoá dự án.');
  };

  const handleCopy = async (text: string, message = 'Đã sao chép.') => {
    try {
      await navigator.clipboard.writeText(text);
      toast(message);
    } catch {
      await confirm({
        title: 'Sao chép thủ công',
        message: 'Trình duyệt không cho phép sao chép tự động. Hãy chọn và sao chép nội dung bên dưới.',
        text,
        confirmLabel: 'Xong',
        cancelLabel: null,
      });
    }
  };

  const copyProject = async (p: Project) => {
    if (p.isDynamic) return handleCopy(dynamicLink(p.shortCode), 'Đã sao chép link động.');
    const full = await attempt(() => ensureFull(p), 'Không tải được nội dung mã, vui lòng thử lại.');
    if (full) await handleCopy(projectPayload(full), 'Đã sao chép nội dung mã.');
  };

  // The editor loads the complete project itself (GET /api/qrcodes/mine/{id}).
  const edit = (p: Project) => { window.location.assign(`/?edit=${p.id}`); };

  const resetFilters = () => { setQuery(''); setTypeFilter('all'); setKind('all'); };

  return (
    <div data-page-shell className="app-page-shell overflow-x-clip py-6 md:py-10">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-[var(--foreground)] md:text-3xl">Dự án của tôi</h1>
          <p className="mt-1.5 text-sm text-[var(--muted)]">
            {isGuest
              ? 'Xem lại, tải xuống và chỉnh sửa các mã QR bạn đã tạo trên trình duyệt này.'
              : `Xin chào${userName ? ` ${userName}` : ''}, toàn bộ mã QR bạn đã tạo ở đây.`}
          </p>
        </div>
        <Link href="/" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white shadow-md transition hover:opacity-90">
          <Plus className="h-4 w-4" /> Tạo mã mới
        </Link>
      </div>

      {mergedNotice !== null && (
        <div role="status" className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 py-2 pl-4 pr-1 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <Check className="mt-3 h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 py-2">Đăng nhập thành công{mergedNotice > 0 ? `, đã chuyển ${mergedNotice} dự án tạo khi chưa đăng nhập vào tài khoản của bạn.` : '.'}</span>
          <button type="button" onClick={() => setMergedNotice(null)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full" aria-label="Đóng thông báo"><X className="h-4 w-4" /></button>
        </div>
      )}

      {guestExpired ? (
        <GuestExpiredNotice onContinue={() => { dismissGuestExpired(); setProjects([]); }} />
      ) : (
        <>
          {isGuest && !loading && (
            <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--border)]/60 bg-[var(--accent-light)]/60 p-4 md:flex-row md:items-center md:justify-between md:p-5">
              <div className="min-w-0 text-sm text-[var(--foreground)]">
                <p className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4 shrink-0 text-[var(--accent)]" /> Bạn đang dùng mà không cần đăng nhập</p>
                <p className="mt-1 text-[var(--muted)]">Dự án được lưu trên trình duyệt này. Đăng nhập Google (1 chạm) để giữ an toàn và xem trên mọi thiết bị, các dự án hiện có sẽ tự chuyển sang tài khoản.</p>
              </div>
              <div className="min-w-0 shrink-0 md:w-[320px]">
                <GoogleSignIn onDone={afterGoogleSignIn} />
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

          {/* Toolbar: stays under the site header while scrolling */}
          <div className="sticky top-16 z-30 -mx-[var(--page-shell-padding)] mb-5 border-b border-[var(--border)]/40 bg-[var(--background)]/95 px-[var(--page-shell-padding)] py-2.5 backdrop-blur-md lg:flex lg:items-center lg:gap-3">
            <label className="relative block lg:flex-1">
              <span className="sr-only">Tìm dự án</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Tìm theo tên, link, nội dung, mã rút gọn..."
                className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-white py-2 pl-10 pr-3 text-base text-[var(--foreground)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 md:min-h-10 md:text-sm dark:bg-[var(--surface)]"
              />
            </label>
            <div className="-mx-1 mt-2 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] lg:mx-0 lg:mt-0 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
              <select value={activeType} onChange={e => setTypeFilter(e.target.value)} aria-label="Lọc theo loại" className={`${selectClass} shrink-0`}>
                <option value="all">Tất cả loại</option>
                {typesInUse.map(([t, n]) => <option key={t} value={t}>{typeLabel(t)} ({n})</option>)}
              </select>
              <div className="inline-flex shrink-0 rounded-xl border border-[var(--border)] bg-white p-0.5 dark:bg-[var(--surface)]" role="group" aria-label="Lọc tĩnh/động">
                {([['all', 'Tất cả'], ['dynamic', 'Động'], ['static', 'Tĩnh']] as const).map(([k, label]) => (
                  <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                    className={`min-h-11 rounded-[10px] px-3 text-[13px] font-medium transition md:min-h-8 ${kind === k ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <select value={sort} onChange={e => { setSort(e.target.value as SortKey); }} aria-label="Sắp xếp" className={`${selectClass} shrink-0`}>
                <option value="newest">Mới tạo nhất</option>
                <option value="updated">Mới sửa nhất</option>
                <option value="oldest">Cũ nhất</option>
                <option value="scans">Nhiều lượt quét</option>
                <option value="name">Tên A → Z</option>
              </select>
              <div className="inline-flex shrink-0 rounded-xl border border-[var(--border)] bg-white p-0.5 dark:bg-[var(--surface)]" role="group" aria-label="Kiểu hiển thị">
                {([['grid', LayoutGrid, 'Dạng lưới'], ['list', List, 'Dạng danh sách']] as const).map(([v, Icon, label]) => (
                  <button key={v} type="button" onClick={() => { setView(v); }} aria-pressed={view === v} title={label} aria-label={label}
                    className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] transition md:min-h-8 md:min-w-8 ${view === v ? 'bg-[var(--accent)] text-white' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`}>
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div role="status" aria-label="Đang tải dự án" className={view === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-2'}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-36 animate-pulse rounded-2xl border border-[var(--border)]/40 bg-[var(--surface)]" />
              ))}
            </div>
          ) : loadError ? (
            <EmptyState title="Không tải được dự án" text="Kiểm tra kết nối mạng rồi thử lại.">
              <button type="button" onClick={() => { setLoading(true); reload(); }} className="min-h-11 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white">Thử lại</button>
            </EmptyState>
          ) : projects.length === 0 ? (
            <EmptyState title="Chưa có dự án nào" text="Mỗi mã QR bạn tạo sẽ tự động được lưu tại đây, kể cả khi chưa đăng nhập.">
              <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Tạo mã QR đầu tiên</Link>
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState title="Không có dự án phù hợp" text="Thử từ khoá khác hoặc bỏ bộ lọc.">
              {filtersActive && (
                <button type="button" onClick={resetFilters} className="min-h-11 rounded-full border border-[var(--border)] px-5 text-sm font-semibold text-[var(--foreground)]">Xoá bộ lọc</button>
              )}
            </EmptyState>
          ) : view === 'grid' ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map(p => (
                <ProjectCard key={p.id} p={p} onOpen={() => setSelectedId(p.id)} onEdit={() => edit(p)} onCopy={() => copyProject(p)} />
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
        </>
      )}

      {selected && !guestExpired && (
        <ProjectDetail
          key={selected.id}
          p={selected}
          loadFull={ensureFull}
          onClose={() => setSelectedId(null)}
          onEdit={() => edit(selected)}
          onRename={name => handleRename(selected, name)}
          onDuplicate={() => handleDuplicate(selected)}
          onDelete={() => handleDelete(selected)}
          onCopy={handleCopy}
        />
      )}
    </div>
  );
}

function afterGoogleSignIn(merged: number) {
  try {
    sessionStorage.setItem('qr_merged', String(merged));
  } catch {
    /* banner only */
  }
  window.location.reload();
}

/** Shown instead of an empty list when this browser's guest session stopped working. */
function GuestExpiredNotice({ onContinue }: { onContinue: () => void }) {
  return (
    <section aria-labelledby="guest-expired-title" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100 md:p-6">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h2 id="guest-expired-title" className="flex items-center gap-2 text-base font-semibold">
            <Clock className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" /> Phiên khách đã hết hạn
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-amber-900/80 dark:text-amber-100/80">
            Trình duyệt này không còn mở được các dự án đã tạo khi chưa đăng nhập. Các mã QR đã in vẫn hoạt động bình thường.
            Đăng nhập Google để lưu và quản lý mã QR an toàn trên mọi thiết bị.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-2 md:w-[320px] md:shrink-0">
          <GoogleSignIn onDone={afterGoogleSignIn} text="signin_with" />
          <button type="button" onClick={onContinue} className="min-h-11 rounded-xl text-sm font-semibold text-amber-900 underline-offset-4 hover:underline dark:text-amber-100">
            Tiếp tục không đăng nhập
          </button>
        </div>
      </div>
    </section>
  );
}

function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border)]/50 bg-white p-3.5 dark:bg-[var(--surface)] md:p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]"><span className="text-[var(--accent)]">{icon}</span><span className="truncate">{label}</span></p>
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

/** vCard identity line under the title: avatar (when the list carries it) with name/company. */
function VCardLine({ p, size }: { p: Project; size: number }) {
  const id = vcardIdentity(p.content);
  const title = projectTitle(p);
  // The title is usually the person's name already: show who they work for instead.
  const line = [id.name !== title ? id.name : '', id.role].filter(Boolean).join(' · ') || contentSummary(p.type, p.content);
  return (
    <span className="mt-1 flex min-w-0 items-center gap-2 text-[12.5px] text-[var(--muted)]">
      <Avatar src={id.avatar} initials={id.initials} size={size} />
      <span className="min-w-0 truncate">{line}</span>
    </span>
  );
}

function ProjectCard({ p, onOpen, onEdit, onCopy }: { p: Project; onOpen: () => void; onEdit: () => void; onCopy: () => void }) {
  const title = projectTitle(p);
  const isVCard = p.type === 'VCARD';
  return (
    <article className="group flex min-w-0 flex-col rounded-2xl border border-[var(--border)]/50 bg-white p-4 transition hover:border-[var(--accent)]/40 hover:shadow-lg dark:bg-[var(--surface)]">
      <button type="button" onClick={onOpen} className="flex min-w-0 gap-4 text-left" aria-label={`Xem chi tiết ${title}`}>
        <div className="shrink-0 rounded-xl border border-[var(--border)]/40 bg-white p-1.5">
          <QRThumb data={projectPayload(p)} design={p.design} size={84} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5"><TypeBadge type={p.type} /><KindBadge dynamic={p.isDynamic} /></div>
          <h3 className="truncate text-[15px] font-semibold text-[var(--foreground)] group-hover:text-[var(--accent)]" title={title}>{title}</h3>
          {isVCard ? (
            <VCardLine p={p} size={22} />
          ) : (
            <p className="mt-0.5 line-clamp-2 break-all text-[12.5px] text-[var(--muted)]">{contentSummary(p.type, p.content)}</p>
          )}
        </div>
      </button>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)]/40 pt-3 text-[12px] text-[var(--muted)]">
        <span title={`Tạo lúc ${fmtDateTime(p.createdAt)}`}>{fmtDate(p.createdAt)}</span>
        {isVCard && p.isDynamic && p.shortCode ? (
          <a href={`/vcard/${encodeURIComponent(p.shortCode)}`} target="_blank" rel="noopener noreferrer"
            className="-my-3 inline-flex min-h-11 items-center gap-1 font-semibold text-[var(--accent)] hover:underline md:my-0 md:min-h-0">
            <Contact className="h-3.5 w-3.5" /> Xem danh thiếp
          </a>
        ) : null}
        {p.isDynamic ? (
          <span className="font-medium text-[var(--foreground)]"><span className="tabular-nums">{p.scans.toLocaleString('vi-VN')}</span> lượt quét</span>
        ) : (
          <span>Không theo dõi</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button type="button" onClick={onOpen} className={cardBtn}><Download className="h-3.5 w-3.5 shrink-0" /> Tải về</button>
        <button type="button" onClick={onEdit} className={cardBtn}><Pencil className="h-3.5 w-3.5 shrink-0" /> Sửa</button>
        <button type="button" onClick={onCopy} className={cardBtn}><Copy className="h-3.5 w-3.5 shrink-0" /> {p.isDynamic ? 'Link' : 'Sao chép'}</button>
      </div>
    </article>
  );
}

function ProjectRow({ p, onOpen, onEdit, onDelete }: { p: Project; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  const title = projectTitle(p);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 transition hover:bg-[var(--surface)]/60 md:grid-cols-[minmax(0,1fr)_110px_90px_120px_150px] md:gap-4 md:px-4 md:py-3">
      <button type="button" onClick={onOpen} className="flex min-h-11 min-w-0 items-center gap-3 text-left">
        <span className="shrink-0"><QRThumb data={projectPayload(p)} design={p.design} size={44} /></span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--foreground)]" title={title}>{title}</p>
          {p.type === 'VCARD' ? (
            <VCardLine p={p} size={18} />
          ) : (
            <p className="truncate text-xs text-[var(--muted)]"><span className="md:hidden">{typeLabel(p.type)} · </span>{contentSummary(p.type, p.content)}</p>
          )}
        </div>
      </button>
      <span className="hidden md:block"><KindBadge dynamic={p.isDynamic} /></span>
      <span className="hidden text-right text-sm font-semibold tabular-nums text-[var(--foreground)] md:block">{p.isDynamic ? p.scans.toLocaleString('vi-VN') : '—'}</span>
      <span className="hidden text-sm text-[var(--muted)] md:block">{fmtDate(p.createdAt)}</span>
      <div className="flex justify-end">
        <IconBtn label="Xem & tải về" onClick={onOpen}><Download className="h-4 w-4" /></IconBtn>
        <IconBtn label="Sửa" onClick={onEdit}><Pencil className="h-4 w-4" /></IconBtn>
        <IconBtn label="Xoá" onClick={onDelete} danger><Trash2 className="h-4 w-4" /></IconBtn>
      </div>
    </li>
  );
}
