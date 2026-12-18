'use client';
// Project detail dialog of "Dự án của tôi": preview & downloads, content, scan statistics.
// A native modal <dialog> keeps focus inside (the page behind is inert) and focus returns
// to whatever opened it when it closes.

import { useEffect, useId, useRef, useState } from 'react';
import {
  BarChart3, Check, Contact, Copy, CopyPlus, ExternalLink, Pencil, RefreshCw, Trash2, X,
} from 'lucide-react';
import { QRPreview } from '@/components/QRPreview';
import { contentFields, downloadName, dynamicLink, projectPayload, projectTitle } from '@/utils/qrPayload';
import { api, isSessionExpired, type Project } from './projects';
import {
  Avatar, IconBtn, KindBadge, Meta, TypeBadge, cardBtn, fmtDateTime, relativeTime, sectionTitle, selectClass, vcardIdentity,
} from './parts';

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

type Tab = 'info' | 'stats';
const TABS: readonly (readonly [Tab, string])[] = [['info', 'Thông tin'], ['stats', 'Thống kê quét']];

export function ProjectDetail({ p, loadFull, onClose, onEdit, onRename, onDuplicate, onDelete, onCopy }: {
  p: Project;
  /** Loads the complete project (values the list left out) into the page state. */
  loadFull: (p: Project) => Promise<Project>;
  onClose: () => void;
  onEdit: () => void;
  onRename: (name: string) => Promise<boolean>;
  onDuplicate: () => void;
  onDelete: () => void;
  onCopy: (text: string, message?: string) => void;
}) {
  const title = projectTitle(p);
  const [tab, setTab] = useState<Tab>('info');
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(title);
  const [showSecrets, setShowSecrets] = useState(false);
  const [fullFailed, setFullFailed] = useState(false);
  const [fullAttempt, setFullAttempt] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const renameBtnRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ info: null, stats: null });
  const baseId = useId();
  const titleId = `${baseId}-title`;

  // Latest callbacks without re-running the mount effect.
  const onCloseRef = useRef(onClose);
  const loadFullRef = useRef(loadFull);
  useEffect(() => {
    onCloseRef.current = onClose;
    loadFullRef.current = loadFull;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = prevOverflow;
      if (returnTo?.isConnected && returnTo !== document.body) returnTo.focus();
    };
  }, []);

  // The list leaves out large images (logo, avatar, ...): load them when the dialog is open.
  const partial = p.partial;
  const pRef = useRef(p);
  useEffect(() => { pRef.current = p; });
  useEffect(() => {
    if (!partial) return;
    let cancelled = false;
    loadFullRef.current(pRef.current)
      .then(() => { if (!cancelled) setFullFailed(false); })
      .catch(err => { if (!cancelled && !isSessionExpired(err)) setFullFailed(true); });
    return () => { cancelled = true; };
  }, [partial, fullAttempt]);

  const fields = contentFields(p.type, p.content);
  const payload = partial ? '' : projectPayload(p);
  const vcard = p.type === 'VCARD' ? vcardIdentity(p.content) : null;
  const cardUrl = p.type === 'VCARD' && p.isDynamic && p.shortCode ? `/vcard/${encodeURIComponent(p.shortCode)}` : null;

  const stopRename = () => {
    setRenaming(false);
    setNameDraft(title);
    window.setTimeout(() => renameBtnRef.current?.focus(), 0);
  };

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onRename(nameDraft)) {
      setRenaming(false);
      window.setTimeout(() => renameBtnRef.current?.focus(), 0);
    }
  };

  const onTabKey = (e: React.KeyboardEvent, current: Tab) => {
    const i = TABS.findIndex(([k]) => k === current);
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    const k = TABS[next][0];
    setTab(k);
    tabRefs.current[k]?.focus();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={e => { e.preventDefault(); onCloseRef.current(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="m-0 mt-auto h-fit max-h-[92dvh] w-full max-w-full overflow-hidden rounded-t-3xl border-0 bg-white p-0 text-[var(--foreground)] outline-none backdrop:bg-black/40 backdrop:backdrop-blur-sm dark:bg-[var(--background)] md:m-auto md:w-[calc(100%-3rem)] md:max-w-5xl md:rounded-3xl"
    >
      <div className="flex max-h-[92dvh] w-full flex-col">
        {/* Title bar */}
        <div className="flex items-start gap-3 border-b border-[var(--border)]/50 px-4 py-3 md:px-6 md:py-4">
          {vcard && <Avatar src={vcard.avatar} initials={vcard.initials} size={48} />}
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5"><TypeBadge type={p.type} /><KindBadge dynamic={p.isDynamic} /></div>
            {renaming ? (
              <form onSubmit={submitRename} className="flex items-center gap-1">
                <label htmlFor={`${baseId}-name`} className="sr-only">Tên dự án</label>
                <input
                  id={`${baseId}-name`}
                  autoFocus
                  value={nameDraft}
                  maxLength={200}
                  onChange={e => setNameDraft(e.target.value)}
                  onKeyDown={e => {
                    // Escape here cancels the rename only, not the whole dialog.
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      stopRename();
                    }
                  }}
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--accent)] bg-transparent px-2 text-lg font-bold text-[var(--foreground)] outline-none"
                />
                <button type="submit" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white" aria-label="Lưu tên"><Check className="h-4 w-4" /></button>
                <button type="button" onClick={stopRename} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)]" aria-label="Huỷ đổi tên"><X className="h-4 w-4" /></button>
              </form>
            ) : (
              <button ref={renameBtnRef} type="button" onClick={() => setRenaming(true)} className="group flex min-h-11 max-w-full items-center gap-2 text-left md:min-h-0" title="Đổi tên" aria-label={`Đổi tên dự án ${title}`}>
                <h2 id={titleId} className="truncate text-lg font-bold text-[var(--foreground)] md:text-xl">{title}</h2>
                <Pencil className="h-4 w-4 shrink-0 text-[var(--muted)] opacity-60 group-hover:opacity-100" />
              </button>
            )}
            {renaming && <h2 id={titleId} className="sr-only">{title}</h2>}
            {vcard && (vcard.name || vcard.role) && (
              <p className="mt-0.5 truncate text-[13px] text-[var(--muted)]">
                {[vcard.name !== title ? vcard.name : '', vcard.role].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)]" aria-label="Đóng"><X className="h-5 w-5" /></button>
        </div>

        <div className="grid min-h-0 flex-1 overflow-y-auto overscroll-contain md:grid-cols-[340px_minmax(0,1fr)]">
          {/* Preview & downloads */}
          <div className="min-w-0 border-b border-[var(--border)]/50 bg-[var(--surface)]/50 p-4 md:border-b-0 md:border-r md:p-5">
            {!partial ? (
              <QRPreview dataString={payload} options={p.design} isDynamic={p.isDynamic} fileName={downloadName(title)} compact />
            ) : fullFailed ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted)]">
                <p>Không tải được thiết kế đầy đủ của mã (logo, ảnh).</p>
                <button type="button" onClick={() => { setFullFailed(false); setFullAttempt(n => n + 1); }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] px-4 font-semibold text-[var(--foreground)]">
                  <RefreshCw className="h-4 w-4" /> Thử lại
                </button>
              </div>
            ) : (
              <div role="status" aria-label="Đang tải mã QR" className="mx-auto aspect-square w-full max-w-[260px] animate-pulse rounded-2xl bg-[var(--surface)]" />
            )}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button type="button" onClick={onEdit} className={cardBtn}><Pencil className="h-3.5 w-3.5" /> Sửa</button>
              <button type="button" onClick={onDuplicate} className={cardBtn}><CopyPlus className="h-3.5 w-3.5" /> Nhân bản</button>
              <button type="button" onClick={onDelete} className={`${cardBtn} hover:!bg-red-50 hover:!text-red-600`}><Trash2 className="h-3.5 w-3.5" /> Xoá</button>
            </div>
            {cardUrl && (
              <a href={cardUrl} target="_blank" rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] text-[13px] font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] md:min-h-9">
                <Contact className="h-4 w-4" /> Xem danh thiếp
              </a>
            )}
          </div>

          {/* Info & stats */}
          <div className="min-w-0 p-4 md:p-6">
            <div className="mb-5 inline-flex rounded-xl bg-[var(--surface)] p-1" role="tablist" aria-label="Nội dung chi tiết">
              {TABS.map(([k, label]) => (
                <button
                  key={k}
                  ref={el => { tabRefs.current[k] = el; }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${k}`}
                  aria-controls={`${baseId}-panel-${k}`}
                  aria-selected={tab === k}
                  tabIndex={tab === k ? 0 : -1}
                  onClick={() => setTab(k)}
                  onKeyDown={e => onTabKey(e, k)}
                  className={`min-h-11 rounded-lg px-4 text-sm font-medium transition md:min-h-9 ${tab === k ? 'bg-white text-[var(--foreground)] shadow-sm dark:bg-[var(--background)]' : 'text-[var(--muted)]'}`}>
                  {label}
                </button>
              ))}
            </div>

            {TABS.map(([k]) => (
              <div key={k} role="tabpanel" id={`${baseId}-panel-${k}`} aria-labelledby={`${baseId}-tab-${k}`} hidden={tab !== k} tabIndex={0} className="outline-none">
                {tab === k && (k === 'info' ? (
                  <div className="space-y-6">
                    {p.isDynamic && (
                      <section>
                        <h3 className={sectionTitle}>Link động (in trên mã)</h3>
                        <div className="flex items-center gap-1 rounded-xl border border-[var(--border)]/60 bg-[var(--surface)]/60 p-1 pl-3">
                          <code className="min-w-0 flex-1 truncate text-[13px] text-[var(--foreground)]">{dynamicLink(p.shortCode)}</code>
                          <IconBtn label="Sao chép link" onClick={() => onCopy(dynamicLink(p.shortCode), 'Đã sao chép link động.')}><Copy className="h-4 w-4" /></IconBtn>
                          <a href={dynamicLink(p.shortCode)} target="_blank" rel="noopener noreferrer" title="Mở thử" aria-label="Mở thử"
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--accent-light)] hover:text-[var(--accent)] md:h-9 md:w-9"><ExternalLink className="h-4 w-4" /></a>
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
                                  <button type="button" onClick={() => setShowSecrets(true)} className="-my-2 min-h-11 text-[var(--accent)] hover:underline md:my-0 md:min-h-0">•••••• Hiện</button>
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

                    {!p.isDynamic && payload && (p.type !== 'WIFI' || showSecrets) && (
                      <section>
                        <h3 className={sectionTitle}>Dữ liệu mã hoá trong QR</h3>
                        <div className="flex items-start gap-1 rounded-xl border border-[var(--border)]/60 bg-[var(--surface)]/60 p-1 pl-3">
                          <code className="max-h-28 min-w-0 flex-1 overflow-auto whitespace-pre-wrap break-all py-1.5 text-[12.5px] text-[var(--foreground)]">{payload}</code>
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
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </dialog>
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
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(data => { if (!cancelled) { setStats(data); setFailed(false); } })
      .catch(err => { if (!cancelled && !isSessionExpired(err)) setFailed(true); });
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
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className={sectionTitle + ' mb-0'}>Lượt quét theo ngày</h3>
          <select value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Khoảng thời gian" className={selectClass}>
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
                <span className="min-w-0 break-words text-[var(--foreground)]">{r.device} · {r.os} · {r.browser}{r.country ? ` · ${r.country}` : ''}</span>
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
              <div className="mb-1 flex justify-between gap-2 text-[12.5px]">
                <span className="min-w-0 truncate text-[var(--foreground)]">{r.name}</span>
                <span className="shrink-0 tabular-nums text-[var(--muted)]">{r.count} · {pct}%</span>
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
