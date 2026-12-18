'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { GMAIL_SEND_SCOPE, useGoogleAccess } from '@/utils/googleAccess';
import { getAccountToken } from '@/utils/session';
import { useParams } from 'next/navigation';
import { CalendarDays, MapPin, Users, Plus, ArrowLeft, Copy, Check, ExternalLink, Trash2, QrCode, Download, Mail, Clock, RefreshCw } from 'lucide-react';
import { eventFetch, eventJson, needsLogin, errorMessage, EventApiError } from '../eventApi';
import { LoginRequired, EventNotFound } from '../EventScreens';
import { formatEventTime, vnInputToIso } from '../eventTime';

interface EventSession {
  id: number;
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  sortOrder: number;
}

interface ManagedEvent {
  id: number;
  eventCode: string;
  checkInSecret: string;
  title: string;
  description?: string | null;
  location?: string | null;
  startDate: string;
  endDate: string;
  maxCapacity: number;
  status: string;
  totalTickets: number;
  checkedIn: number;
  sessions: EventSession[];
}

interface TicketRow {
  id: number;
  ticketCode: string;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  attendeePhone?: string | null;
  organization?: string | null;
  ticketType: string;
  status: string;
  emailSentAt?: string | null;
}

interface EventStats {
  totalTickets: number;
  checkedInCount: number;
  pendingCount: number;
  percentage: number;
  byType: { type: string; total: number; checkedIn: number }[];
  recentCheckIns: { id: number; attendeeName?: string | null; sessionTitle?: string | null; timestamp: string }[];
}

interface EmailProgress {
  status: 'queued' | 'running' | 'completed' | 'failed';
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  processed: number;
  errors: string[];
  message?: string | null;
  code?: string | null;
}

interface EmailStatus {
  progress: EmailProgress | null;
  withEmail: number;
  alreadySent: number;
  notSent: number;
}

const GMAIL_EXPIRED = 'gmail_token_expired';
const isEmailRunActive = (p?: EmailProgress | null) => p?.status === 'queued' || p?.status === 'running';

type LoadState = 'loading' | 'ready' | 'login' | 'notfound' | 'error';

export default function EventDetailPage() {
  const params = useParams();
  const eventCode = params.eventCode as string;

  const [evt, setEvt] = useState<ManagedEvent | null>(null);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [stats, setStats] = useState<EventStats | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<'overview' | 'tickets' | 'sessions' | 'email'>('overview');

  // Issue ticket form
  const [showIssue, setShowIssue] = useState(false);
  const [issueForm, setIssueForm] = useState({ attendeeName: '', attendeeEmail: '', attendeePhone: '', organization: '', ticketType: 'Standard' });
  const [issuing, setIssuing] = useState(false);
  const [copied, setCopied] = useState('');

  // Session form
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionForm, setSessionForm] = useState({ title: '', description: '', startTime: '', endTime: '', sortOrder: 0 });
  const [addingSession, setAddingSession] = useState(false);

  // Email
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<EmailStatus | null>(null);
  const [emailError, setEmailError] = useState('');

  // Gate-staff secret rotation
  const [rotating, setRotating] = useState(false);
  const [secretNotice, setSecretNotice] = useState('');

  // Gmail permission is asked for only when the organiser sends tickets by email.
  const gmail = useGoogleAccess(GMAIL_SEND_SCOPE);

  /** Turns a failed management call into the right screen (login / not found) or an alert. */
  const handleError = useCallback((err: unknown) => {
    if (needsLogin(err)) setState('login');
    else if (err instanceof EventApiError && err.status === 404) setState('notfound');
    else alert(errorMessage(err));
  }, []);

  const loadData = useCallback(async () => {
    if (!getAccountToken()) { setState('login'); return; }
    try {
      const evtData = await eventJson<ManagedEvent>(`/api/events/${encodeURIComponent(eventCode)}/manage`);
      const [ticketData, statsData] = await Promise.all([
        eventJson<TicketRow[]>(`/api/events/${evtData.id}/tickets`),
        eventJson<EventStats>(`/api/events/${evtData.id}/stats`),
      ]);
      setEvt(evtData);
      setTickets(ticketData);
      setStats(statsData);
      setState('ready');
    } catch (err) {
      if (needsLogin(err)) setState('login');
      else if (err instanceof EventApiError && err.status === 404) setState('notfound');
      else { setLoadError(errorMessage(err)); setState('error'); }
    }
  }, [eventCode]);

  useEffect(() => {
    // Initial fetch; state is only set after the awaited requests resolve.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleIssueTicket = async () => {
    if (!evt) return;
    if (!issueForm.attendeeName.trim()) { alert('Vui lòng nhập tên'); return; }
    setIssuing(true);
    try {
      await eventJson(`/api/events/${evt.id}/tickets`, { method: 'POST', body: JSON.stringify(issueForm) });
      setIssueForm({ attendeeName: '', attendeeEmail: '', attendeePhone: '', organization: '', ticketType: 'Standard' });
      setShowIssue(false);
      loadData();
    } catch (err) { handleError(err); }
    setIssuing(false);
  };

  const handleAddSession = async () => {
    if (!evt) return;
    if (!sessionForm.title.trim() || !sessionForm.startTime || !sessionForm.endTime) { alert('Vui lòng nhập đầy đủ thông tin phiên'); return; }
    // Inputs are Vietnam wall-clock time; the API stores UTC.
    const startTime = vnInputToIso(sessionForm.startTime);
    const endTime = vnInputToIso(sessionForm.endTime);
    if (!startTime || !endTime) { alert('Thời gian phiên không hợp lệ'); return; }
    if (new Date(endTime) <= new Date(startTime)) { alert('Thời gian kết thúc phiên phải sau thời gian bắt đầu'); return; }
    setAddingSession(true);
    try {
      await eventJson(`/api/events/${evt.id}/sessions`, { method: 'POST', body: JSON.stringify({ ...sessionForm, startTime, endTime }) });
      setSessionForm({ title: '', description: '', startTime: '', endTime: '', sortOrder: 0 });
      setShowSessionForm(false);
      loadData();
    } catch (err) { handleError(err); }
    setAddingSession(false);
  };

  const handleDeleteSession = async (sessionId: number) => {
    if (!confirm('Xóa phiên này?')) return;
    try { await eventJson(`/api/events/sessions/${sessionId}`, { method: 'DELETE' }); }
    catch (err) { handleError(err); }
    loadData();
  };

  const handlePublish = async () => {
    if (!evt || !confirm('Công bố sự kiện?')) return;
    try { await eventJson(`/api/events/${evt.id}/publish`, { method: 'POST' }); }
    catch (err) { handleError(err); }
    loadData();
  };

  const handleCancelTicket = async (id: number) => {
    if (!confirm('Huỷ vé này?')) return;
    try { await eventJson(`/api/tickets/${id}`, { method: 'DELETE' }); }
    catch (err) { handleError(err); }
    loadData();
  };

  // The export needs the bearer token, so download it with fetch instead of opening the URL.
  const handleExportExcel = async () => {
    if (!evt) return;
    try {
      const res = await eventFetch(`/api/events/${evt.id}/export`);
      if (!res.ok) throw new EventApiError(res.status, 'Không xuất được file Excel');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DanhSach_${evt.eventCode}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) { handleError(err); }
  };

  /** Gmail sends: a 401 here can mean the Google token expired (code from server) or our login did. */
  const sendEmailRequest = async (url: string, body: object) => {
    const res = await eventFetch(url, { method: 'POST', body: JSON.stringify(body) });
    const data = await res.json().catch(() => null);
    return { res, data };
  };

  const loadEmailStatus = useCallback(async (eventId: number) => {
    try {
      const data = await eventJson<EmailStatus>(`/api/events/${eventId}/email-progress`);
      setEmailStatus(data);
      return data;
    } catch (err) {
      if (needsLogin(err)) setState('login');
      return null;
    }
  }, []);

  // While a background email run is in progress, poll its progress; refresh the ticket list when it ends.
  const evtId = evt?.id;
  const emailRunActive = isEmailRunActive(emailStatus?.progress);
  const resetGmail = gmail.reset;
  useEffect(() => {
    if (!evtId || !emailRunActive) return;
    const timer = window.setInterval(async () => {
      const data = await loadEmailStatus(evtId);
      if (data && !isEmailRunActive(data.progress)) {
        if (data.progress?.code === GMAIL_EXPIRED) resetGmail();
        loadData();
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [evtId, emailRunActive, loadEmailStatus, loadData, resetGmail]);

  const openTab = (key: 'overview' | 'tickets' | 'sessions' | 'email') => {
    setTab(key);
    if (key === 'email' && evt) loadEmailStatus(evt.id);
  };

  const emailableTickets = tickets.filter(t => t.attendeeEmail && t.status !== 'Cancelled');
  const unsentCount = emailableTickets.filter(t => !t.emailSentAt).length;

  const handleSendAllEmails = async (resend: boolean) => {
    if (!evt) return;
    const token = gmail.token;
    if (!token) { setEmailError('Vui lòng bấm "Cho phép gửi bằng Gmail" trước khi gửi.'); return; }
    const count = resend ? emailableTickets.length : unsentCount;
    if (!confirm(resend
      ? `Gửi lại vé cho tất cả ${count} khách có email (kể cả người đã nhận)?`
      : `Gửi vé đến ${count} khách chưa nhận email?`)) return;
    setSendingEmail(true);
    setEmailError('');
    try {
      const { res, data } = await sendEmailRequest('/api/events/send-all-tickets', { eventId: evt.id, accessToken: token, resend });
      if (res.ok || res.status === 409) {
        // 202: queued; 409: a run is already going. Either way, follow its progress.
        if (data?.progress) setEmailStatus(prev => ({ withEmail: prev?.withEmail ?? emailableTickets.length, alreadySent: prev?.alreadySent ?? 0, notSent: prev?.notSent ?? unsentCount, progress: data.progress }));
        if (res.status === 409) setEmailError(data?.message || 'Đang gửi email cho sự kiện này.');
      } else if (res.status === 401 && data?.code === GMAIL_EXPIRED) {
        gmail.reset();
        setEmailError(data.message);
      } else if (res.status === 401 || res.status === 403) {
        setState('login');
      } else {
        setEmailError(data?.message || 'Lỗi gửi email');
      }
    } catch { setEmailError('Lỗi kết nối máy chủ'); }
    setSendingEmail(false);
  };

  const handleSendSingleEmail = async (ticketId: number) => {
    const token = gmail.token;
    if (!token) {
      setTab('email');
      setEmailError('Vui lòng bấm "Cho phép gửi bằng Gmail" trước khi gửi vé.');
      return;
    }
    setSendingEmail(true);
    try {
      const { res, data } = await sendEmailRequest('/api/events/send-ticket', { ticketId, accessToken: token });
      if (!res.ok) {
        if (res.status === 401 && data?.code === GMAIL_EXPIRED) { gmail.reset(); alert(data.message); }
        else if (res.status === 401 || res.status === 403) setState('login');
        else alert(data?.message || 'Lỗi gửi email');
      } else {
        alert(data?.message);
        loadData();
      }
    } catch { alert('Lỗi kết nối máy chủ'); }
    setSendingEmail(false);
  };

  const handleRotateSecret = async () => {
    if (!evt) return;
    if (!confirm('Tạo mã bảo mật mới?\n\nMã cũ ngừng hoạt động ngay: nhân viên đang quét vé sẽ phải nhập mã mới.')) return;
    setRotating(true);
    setSecretNotice('');
    try {
      const data = await eventJson<{ checkInSecret: string; message: string }>(`/api/events/${evt.id}/rotate-secret`, { method: 'POST' });
      setEvt({ ...evt, checkInSecret: data.checkInSecret });
      setSecretNotice(data.message);
    } catch (err) { handleError(err); }
    setRotating(false);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    }).catch(() => alert('Không sao chép được, hãy chọn và sao chép thủ công.'));
  };

  if (state === 'login') return <LoginRequired next={`/events/${eventCode}`} />;
  if (state === 'notfound') return <EventNotFound />;
  if (state === 'error') return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      {loadError}
    </div>
  );
  if (state === 'loading' || !evt) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse text-gray-500">
      Đang tải sự kiện...
    </div>
  );

  const regUrl = `https://qr.drninhmai.io.vn/register/${eventCode}`;
  const scanUrl = `https://qr.drninhmai.io.vn/scan/${eventCode}`;

  return (
    <div data-page-shell className="app-page-shell py-10">
      <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-purple-600 transition mb-6">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
      </Link>

      {/* Event Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-xl overflow-hidden mb-8">
        <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500" />
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">{evt.status}</span>
                <span className="text-xs font-mono text-gray-400">{evt.eventCode}</span>
                {evt.sessions.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">{evt.sessions.length} phiên</span>}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white mb-3">{evt.title}</h1>
              {evt.description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{evt.description}</p>}
              <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" />{formatEventTime(evt.startDate)} → {formatEventTime(evt.endDate)}</span>
                {evt.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{evt.location}</span>}
                <span className="flex items-center gap-1.5"><Users className="w-4 h-4" />{evt.maxCapacity > 0 ? `${evt.totalTickets}/${evt.maxCapacity}` : `${evt.totalTickets}`} vé</span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0 flex-wrap">
              {evt.status === 'Draft' && <button onClick={handlePublish} className="px-5 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold text-sm transition shadow-md">Công Bố</button>}
              <button onClick={handleExportExcel} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition shadow-md flex items-center gap-1.5"><Download className="w-4 h-4" /> Excel</button>
              <a href={scanUrl} target="_blank" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition shadow-md flex items-center gap-1.5"><QrCode className="w-4 h-4" /> Scanner</a>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-400 mb-1">🌐 Link Đăng Ký</p><p className="text-sm font-mono text-purple-600 dark:text-purple-400 truncate max-w-[280px]">{regUrl}</p></div>
          <button onClick={() => copyToClipboard(regUrl, 'reg')} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 transition">{copied === 'reg' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-500" />}</button>
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-400 mb-1">📱 Link Scanner</p><p className="text-sm font-mono text-blue-600 dark:text-blue-400 truncate max-w-[280px]">{scanUrl}</p></div>
          <button onClick={() => copyToClipboard(scanUrl, 'scan')} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 transition">{copied === 'scan' ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-500" />}</button>
        </div>
      </div>

      {/* Gate Staff Auth Code */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800/30 rounded-xl p-5 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">🔐</span>
            <h3 className="font-bold text-blue-900 dark:text-blue-100">Mã Xác Thực Gate Staff</h3>
          </div>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            Cung cấp mã này cho nhân viên kiểm soát vé. Khi họ mở <strong>Link Scanner</strong> trên thiết bị mới, hệ thống sẽ yêu cầu mã này để xác thực quyền quét vé check-in.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 bg-white dark:bg-zinc-900 p-2 text-center rounded-lg border border-blue-100 dark:border-blue-800/50 shadow-sm w-full sm:w-auto overflow-hidden">
          <p className="font-mono text-lg font-bold text-blue-600 dark:text-blue-400 px-3 tracking-wider select-all truncate">{evt.checkInSecret}</p>
          <button onClick={() => copyToClipboard(evt.checkInSecret, 'secret')} title="Sao chép mã" aria-label="Sao chép mã bảo mật" className="p-2.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 transition shrink-0">
            {copied === 'secret' ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          </button>
          <button onClick={handleRotateSecret} disabled={rotating} title="Tạo mã mới" aria-label="Tạo mã bảo mật mới" className="p-2.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 transition shrink-0 disabled:opacity-50">
            <RefreshCw className={`w-5 h-5 text-blue-600 dark:text-blue-400 ${rotating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {secretNotice && (
        <p role="status" className="-mt-6 mb-8 text-sm font-semibold text-green-700 dark:text-green-400">✅ {secretNotice}</p>
      )}

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 text-center">
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white">{stats.totalTickets}</p>
            <p className="text-xs text-gray-400 mt-1">Tổng Vé</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 text-center">
            <p className="text-3xl font-extrabold text-green-600 dark:text-green-400">{stats.checkedInCount}</p>
            <p className="text-xs text-gray-400 mt-1">Đã Check-in</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 text-center">
            <p className="text-3xl font-extrabold text-orange-500">{stats.pendingCount}</p>
            <p className="text-xs text-gray-400 mt-1">Chưa Đến</p>
          </div>
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 text-center">
            <p className="text-3xl font-extrabold text-purple-600 dark:text-purple-400">{stats.percentage}%</p>
            <p className="text-xs text-gray-400 mt-1">Tỷ Lệ</p>
            <div className="w-full bg-gray-100 dark:bg-zinc-800 rounded-full h-1.5 mt-2">
              <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1.5 rounded-full transition-all" style={{ width: `${stats.percentage}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-100 dark:border-zinc-800 pb-2 overflow-x-auto">
        {([
          { key: 'overview', label: '📊 Tổng Quan' },
          { key: 'tickets', label: '🎫 Danh Sách Vé' },
          { key: 'sessions', label: '📋 Agenda / Sessions' },
          { key: 'email', label: '📧 Gửi Email' },
        ] as const).map(t => (
          <button key={t.key} onClick={() => openTab(t.key)} className={`px-4 py-2 text-sm font-bold rounded-t-lg border-b-2 transition whitespace-nowrap ${tab === t.key ? 'border-purple-600 text-purple-700 dark:text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ═══════ TAB: TICKETS ═══════ */}
      {tab === 'tickets' && (
        <div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Danh Sách Vé ({tickets.length})</h3>
            <div className="flex gap-2">
              <button onClick={handleExportExcel} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition shadow-md"><Download className="w-4 h-4" /> Xuất Excel</button>
              <button onClick={() => setShowIssue(true)} className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-sm transition shadow-md"><Plus className="w-4 h-4" /> Phát Hành Vé</button>
            </div>
          </div>

          {/* Issue Ticket Form */}
          {showIssue && (
            <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800 rounded-xl p-5 mb-6">
              <h4 className="font-bold text-sm mb-3 text-purple-800 dark:text-purple-300">Phát Hành Vé Mới</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <input placeholder="Tên tham dự viên *" value={issueForm.attendeeName} maxLength={255} onChange={e => setIssueForm({ ...issueForm, attendeeName: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Email" value={issueForm.attendeeEmail} maxLength={255} onChange={e => setIssueForm({ ...issueForm, attendeeEmail: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Điện thoại" value={issueForm.attendeePhone} maxLength={20} onChange={e => setIssueForm({ ...issueForm, attendeePhone: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Đơn vị công tác" value={issueForm.organization} maxLength={255} onChange={e => setIssueForm({ ...issueForm, organization: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <select value={issueForm.ticketType} onChange={e => setIssueForm({ ...issueForm, ticketType: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700">
                  <option value="Standard">Standard</option><option value="VIP">VIP</option><option value="Speaker">Speaker</option><option value="Staff">Staff</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button onClick={handleIssueTicket} disabled={issuing} className="px-4 py-2 bg-purple-600 text-white rounded-lg font-bold text-sm hover:bg-purple-700">{issuing ? 'Đang tạo...' : 'Phát Hành'}</button>
                <button onClick={() => setShowIssue(false)} className="px-4 py-2 text-gray-500 text-sm font-bold">Huỷ</button>
              </div>
            </div>
          )}

          {/* Ticket Table */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-zinc-800/50 border-b border-gray-100 dark:border-zinc-800">
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Mã Vé</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Họ Tên</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Email</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">SĐT</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Đơn Vị</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Loại</th>
                  <th className="px-3 py-3 font-semibold text-gray-600 dark:text-gray-300">Trạng Thái</th>
                  <th className="px-3 py-3 text-right font-semibold text-gray-600 dark:text-gray-300">Tác Vụ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                {tickets.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/30 transition">
                    <td className="px-3 py-3"><a href={`/ticket/${t.ticketCode}`} target="_blank" className="font-mono text-xs text-purple-600 dark:text-purple-400 hover:underline">{t.ticketCode}</a></td>
                    <td className="px-3 py-3 font-medium">{t.attendeeName || '—'}</td>
                    <td className="px-3 py-3 text-xs text-gray-500">
                      {t.attendeeEmail || '—'}
                      {t.attendeeEmail && t.emailSentAt && <span className="block text-[11px] text-green-600" title={formatEventTime(t.emailSentAt)}>✉️ Đã gửi {formatEventTime(t.emailSentAt, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-500">{t.attendeePhone || '—'}</td>
                    <td className="px-3 py-3 text-xs text-gray-500">{t.organization || '—'}</td>
                    <td className="px-3 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-bold ${t.ticketType === 'VIP' ? 'bg-yellow-100 text-yellow-800' : t.ticketType === 'Speaker' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>{t.ticketType}</span></td>
                    <td className="px-3 py-3"><span className={`text-xs font-bold ${t.status === 'CheckedIn' ? 'text-green-600' : t.status === 'Cancelled' ? 'text-red-500' : 'text-gray-500'}`}>{t.status === 'CheckedIn' ? '✅' : t.status === 'Cancelled' ? '❌' : '⏳'} {t.status === 'CheckedIn' ? 'Đã CI' : t.status === 'Cancelled' ? 'Huỷ' : 'Chờ'}</span></td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <a href={`/ticket/${t.ticketCode}`} target="_blank" className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 transition" title="Xem vé"><ExternalLink className="w-3.5 h-3.5 text-blue-600" /></a>
                        {t.attendeeEmail && <button onClick={() => handleSendSingleEmail(t.id)} className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 dark:bg-green-900/20 transition" title="Gửi email"><Mail className="w-3.5 h-3.5 text-green-600" /></button>}
                        {t.status === 'Active' && <button onClick={() => handleCancelTicket(t.id)} className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20 transition" title="Huỷ vé"><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
                {tickets.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">Chưa có vé nào.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════ TAB: SESSIONS / AGENDA ═══════ */}
      {tab === 'sessions' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Agenda / Phiên ({evt.sessions?.length || 0})</h3>
            <button onClick={() => setShowSessionForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition shadow-md"><Plus className="w-4 h-4" /> Thêm Phiên</button>
          </div>

          {!evt.sessions?.length && !showSessionForm && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-12 text-center">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">Sự kiện chưa có phiên nào.</p>
              <p className="text-xs text-gray-400">Nếu sự kiện chỉ có 1 phiên, không cần thêm. Hệ thống sẽ check-in 1 lần duy nhất.</p>
              <p className="text-xs text-gray-400 mt-1">Nếu có nhiều phiên (workshop, hội thảo nhiều buổi), thêm phiên để hệ thống tự quản lý check-in theo thời gian.</p>
            </div>
          )}

          {showSessionForm && (
            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-5 mb-6">
              <h4 className="font-bold text-sm mb-3 text-blue-800 dark:text-blue-300">Thêm Phiên Mới</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <input placeholder="Tên phiên *" value={sessionForm.title} maxLength={255} onChange={e => setSessionForm({ ...sessionForm, title: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Mô tả (tùy chọn)" value={sessionForm.description} maxLength={5000} onChange={e => setSessionForm({ ...sessionForm, description: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Bắt đầu * (giờ Việt Nam)</label>
                  <input type="datetime-local" value={sessionForm.startTime} onChange={e => setSessionForm({ ...sessionForm, startTime: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Kết thúc * (giờ Việt Nam)</label>
                  <input type="datetime-local" value={sessionForm.endTime} onChange={e => setSessionForm({ ...sessionForm, endTime: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleAddSession} disabled={addingSession} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700">{addingSession ? 'Đang thêm...' : 'Thêm Phiên'}</button>
                <button onClick={() => setShowSessionForm(false)} className="px-4 py-2 text-gray-500 text-sm font-bold">Huỷ</button>
              </div>
            </div>
          )}

          {evt.sessions.length > 0 && (
            <div className="space-y-3">
              {evt.sessions.map((s, idx) => (
                <div key={s.id} className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-0.5 rounded-full">Phiên {idx + 1}</span>
                      <h4 className="font-bold text-gray-900 dark:text-white">{s.title}</h4>
                    </div>
                    {s.description && <p className="text-sm text-gray-500 mb-2">{s.description}</p>}
                    <div className="flex gap-4 text-xs text-gray-400">
                      <span>🕐 {formatEventTime(s.startTime, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                      <span>→ {formatEventTime(s.endTime, { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteSession(s.id)} className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20 transition"><Trash2 className="w-4 h-4 text-red-500" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: EMAIL ═══════ */}
      {tab === 'email' && (
        <div className="max-w-2xl">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-6 mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2"><Mail className="w-5 h-5" /> Gửi Vé Qua Email</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Vé được gửi từ tài khoản Gmail của bạn. Hệ thống gửi trong nền và ghi nhận vé nào đã gửi, nên bạn có thể đóng trang và quay lại xem tiến độ.</p>

            {!gmail.token ? (
              <div className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-xl p-5 text-center">
                <p className="text-yellow-700 dark:text-yellow-400 font-bold mb-2">⚠️ Chưa cho phép gửi bằng Gmail</p>
                <p className="text-sm text-yellow-600 dark:text-yellow-500 mb-4">Google sẽ hỏi quyền gửi email thay bạn. Quyền này có hiệu lực khoảng 60 phút.</p>
                <button
                  type="button"
                  onClick={() => { setEmailError(''); gmail.connect(); }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-gray-800 shadow-md ring-1 ring-gray-200 transition hover:shadow-lg dark:bg-zinc-800 dark:text-white dark:ring-zinc-700"
                >
                  <Mail className="w-4 h-4 text-red-500" /> Cho phép gửi bằng Gmail
                </button>
                {gmail.error && <p role="alert" className="mt-3 text-sm text-red-600">{gmail.error}</p>}
              </div>
            ) : (
              <>
                <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6 flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-green-700 dark:text-green-400">✅ Đã cho phép gửi bằng Gmail</p>
                    <p className="text-xs text-green-600 dark:text-green-500">{emailableTickets.length} vé có email · {emailableTickets.length - unsentCount} đã gửi · {unsentCount} chưa gửi</p>
                  </div>
                </div>

                <button onClick={() => handleSendAllEmails(false)} disabled={sendingEmail || emailRunActive || unsentCount === 0} className={`w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 shadow-lg transition flex items-center justify-center gap-2 text-lg disabled:opacity-60 ${sendingEmail || emailRunActive ? '' : 'hover:from-green-600 hover:to-emerald-700 hover:shadow-xl'}`}>
                  <Mail className="w-5 h-5" />
                  {emailRunActive ? 'Đang gửi...' : unsentCount === 0 ? 'Tất cả vé đã được gửi' : `📨 Gửi vé chưa gửi (${unsentCount} email)`}
                </button>
                {emailableTickets.length > 0 && (
                  <button onClick={() => handleSendAllEmails(true)} disabled={sendingEmail || emailRunActive} className="mt-3 w-full py-2.5 rounded-xl text-sm font-bold border-2 border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:opacity-60 dark:border-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-800">
                    Gửi lại cho tất cả ({emailableTickets.length} email)
                  </button>
                )}

                <p className="text-xs text-gray-400 text-center mt-3">💡 Hoặc gửi từng vé riêng lẻ bằng nút 📧 trong tab &quot;Danh Sách Vé&quot;</p>
              </>
            )}

            {emailError && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{emailError}</p>}

            {emailStatus?.progress && (() => {
              const p = emailStatus.progress;
              const pct = p.total > 0 ? Math.round((p.processed / p.total) * 100) : 0;
              const tone = p.status === 'failed' ? 'bg-red-50 border-red-200 dark:bg-red-900/20' : p.failed > 0 ? 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20' : 'bg-green-50 border-green-200 dark:bg-green-900/20';
              return (
                <div role="status" className={`mt-4 p-4 rounded-xl border ${tone}`}>
                  <p className="font-bold text-sm">
                    {isEmailRunActive(p) ? `Đang gửi ${p.processed}/${p.total} email...` : p.message}
                  </p>
                  <div className="w-full bg-white/70 dark:bg-zinc-800 rounded-full h-2 mt-2">
                    <div className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Đã gửi {p.sent} · Lỗi {p.failed}{p.skipped > 0 ? ` · Bỏ qua ${p.skipped}` : ''}</p>
                  {p.errors.length > 0 && <ul className="text-xs text-red-500 mt-2">{p.errors.map((e, i) => <li key={i}>• {e}</li>)}</ul>}
                  {p.code === GMAIL_EXPIRED && gmail.token && (
                    <button type="button" onClick={() => { setEmailError(''); gmail.connect(); }} className="mt-3 text-sm font-bold text-purple-700 hover:underline dark:text-purple-300">
                      Cho phép gửi bằng Gmail lại
                    </button>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ═══════ TAB: OVERVIEW ═══════ */}
      {tab === 'overview' && stats && (
        <div className="space-y-6">
          {stats.byType && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-6">
              <h4 className="font-bold text-gray-900 dark:text-white mb-4">Phân Bổ Theo Loại Vé</h4>
              <div className="space-y-3">
                {Array.isArray(stats.byType) && stats.byType.map((bt) => (
                  <div key={bt.type} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{bt.type}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-gray-100 dark:bg-zinc-800 rounded-full h-2">
                        <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${bt.total > 0 ? (bt.checkedIn / bt.total * 100) : 0}%` }} />
                      </div>
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300 w-16 text-right">{bt.checkedIn}/{bt.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stats.recentCheckIns?.length > 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-6">
              <h4 className="font-bold text-gray-900 dark:text-white mb-4">Check-in Gần Đây</h4>
              <div className="space-y-2">
                {stats.recentCheckIns.map((ci) => (
                  <div key={ci.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-zinc-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center"><Check className="w-4 h-4 text-green-600" /></div>
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{ci.attendeeName || 'Unknown'}</span>
                    </div>
                    <span className="text-xs text-gray-400 text-right">{ci.sessionTitle && <span className="block text-blue-500">{ci.sessionTitle}</span>}{formatEventTime(ci.timestamp, { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
