'use client';
import { useState, useEffect } from 'react';
import { GMAIL_SEND_SCOPE, getGoogleAccessToken, useGoogleAccess } from '@/utils/googleAccess';
import { useParams } from 'next/navigation';
import { CalendarDays, MapPin, Users, Ticket, Plus, BarChart3, ArrowLeft, Copy, Check, ExternalLink, Trash2, QrCode, Download, Mail, Clock, Settings } from 'lucide-react';

export default function EventDetailPage() {
  const params = useParams();
  const eventCode = params.eventCode as string;

  const [evt, setEvt] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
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
  const [emailResult, setEmailResult] = useState<any>(null);

  useEffect(() => { loadData(); }, [eventCode]);

  // Gmail permission is asked for only when the organiser sends tickets by email.
  const gmail = useGoogleAccess(GMAIL_SEND_SCOPE);
  const getAccessToken = () => getGoogleAccessToken(GMAIL_SEND_SCOPE) || '';

  const loadData = async () => {
    try {
      const evtRes = await fetch(`/api/events/${eventCode}`);
      const evtData = await evtRes.json();
      setEvt(evtData);
      if (evtData.id) {
        const [tRes, sRes] = await Promise.all([
          fetch(`/api/events/${evtData.id}/tickets`),
          fetch(`/api/events/${evtData.id}/stats`)
        ]);
        setTickets(await tRes.json());
        setStats(await sRes.json());
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleIssueTicket = async () => {
    if (!issueForm.attendeeName.trim()) { alert('Vui lòng nhập tên'); return; }
    setIssuing(true);
    try {
      const res = await fetch(`/api/events/${evt.id}/tickets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(issueForm) });
      if (res.ok) { setIssueForm({ attendeeName: '', attendeeEmail: '', attendeePhone: '', organization: '', ticketType: 'Standard' }); setShowIssue(false); loadData(); }
      else { const d = await res.json(); alert(d.message || 'Lỗi'); }
    } catch { alert('Lỗi kết nối'); }
    setIssuing(false);
  };

  const handleAddSession = async () => {
    if (!sessionForm.title.trim() || !sessionForm.startTime || !sessionForm.endTime) { alert('Vui lòng nhập đầy đủ thông tin phiên'); return; }
    setAddingSession(true);
    try {
      const res = await fetch(`/api/events/${evt.id}/sessions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sessionForm) });
      if (res.ok) { setSessionForm({ title: '', description: '', startTime: '', endTime: '', sortOrder: 0 }); setShowSessionForm(false); loadData(); }
      else { const d = await res.json(); alert(d.message || 'Lỗi'); }
    } catch { alert('Lỗi kết nối'); }
    setAddingSession(false);
  };

  const handleDeleteSession = async (sessionId: number) => {
    if (!confirm('Xóa phiên này?')) return;
    await fetch(`/api/events/sessions/${sessionId}`, { method: 'DELETE' });
    loadData();
  };

  const handlePublish = async () => {
    if (!confirm('Công bố sự kiện?')) return;
    await fetch(`/api/events/${evt.id}/publish`, { method: 'POST' });
    loadData();
  };

  const handleCancelTicket = async (id: number) => {
    if (!confirm('Huỷ vé này?')) return;
    await fetch(`/api/tickets/${id}`, { method: 'DELETE' });
    loadData();
  };

  const handleExportExcel = () => {
    window.open(`/api/events/${evt.id}/export`, '_blank');
  };

  const handleSendAllEmails = async () => {
    const token = getAccessToken();
    if (!token) { gmail.connect(); alert('Cho phép gửi Gmail trong cửa sổ Google, sau đó bấm gửi lại.'); return; }
    if (!confirm(`Gửi vé đến tất cả khách có email?`)) return;
    setSendingEmail(true);
    setEmailResult(null);
    try {
      const res = await fetch('/api/events/send-all-tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventId: evt.id, accessToken: token }) });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          gmail.reset();
          alert(data.message);
          setSendingEmail(false);
          return;
        }
        alert(data.message || 'Lỗi gửi email');
        return;
      }
      setEmailResult(data);
    } catch { alert('Lỗi kết nối máy chủ'); }
    setSendingEmail(false);
  };

  const handleSendSingleEmail = async (ticketId: number) => {
    const token = getAccessToken();
    if (!token) { gmail.connect(); alert('Cho phép gửi Gmail trong cửa sổ Google, sau đó bấm gửi lại.'); return; }
    setSendingEmail(true);
    try {
      const res = await fetch('/api/events/send-ticket', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticketId, accessToken: token }) });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          gmail.reset();
          alert(data.message);
          setSendingEmail(false);
          return;
        }
        alert(data.message || 'Lỗi gửi email');
        return;
      }
      alert(data.message);
    } catch { alert('Lỗi kết nối máy chủ'); }
    setSendingEmail(false);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  if (loading) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse text-gray-500">
      Đang tải sự kiện...
    </div>
  );
  if (!evt) return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      Không tìm thấy sự kiện
    </div>
  );

  const regUrl = `https://qr.drninhmai.io.vn/register/${eventCode}`;
  const scanUrl = `https://qr.drninhmai.io.vn/scan/${eventCode}`;

  return (
    <div data-page-shell className="app-page-shell py-10">
      <a href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-purple-600 transition mb-6">
        <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
      </a>

      {/* Event Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-xl overflow-hidden mb-8">
        <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500" />
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">{evt.status}</span>
                <span className="text-xs font-mono text-gray-400">{evt.eventCode}</span>
                {evt.sessions?.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">{evt.sessions.length} phiên</span>}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white mb-3">{evt.title}</h1>
              {evt.description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{evt.description}</p>}
              <div className="flex flex-wrap gap-4 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" />{new Date(evt.startDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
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
          <button onClick={() => copyToClipboard(evt.checkInSecret, 'secret')} className="p-2.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-800/50 transition shrink-0">
            {copied === 'secret' ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          </button>
        </div>
      </div>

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
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm font-bold rounded-t-lg border-b-2 transition whitespace-nowrap ${tab === t.key ? 'border-purple-600 text-purple-700 dark:text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}>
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
                <input placeholder="Tên tham dự viên *" value={issueForm.attendeeName} onChange={e => setIssueForm({ ...issueForm, attendeeName: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Email" value={issueForm.attendeeEmail} onChange={e => setIssueForm({ ...issueForm, attendeeEmail: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Điện thoại" value={issueForm.attendeePhone} onChange={e => setIssueForm({ ...issueForm, attendeePhone: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Đơn vị công tác" value={issueForm.organization} onChange={e => setIssueForm({ ...issueForm, organization: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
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
                    <td className="px-3 py-3 text-xs text-gray-500">{t.attendeeEmail || '—'}</td>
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
                <input placeholder="Tên phiên *" value={sessionForm.title} onChange={e => setSessionForm({ ...sessionForm, title: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <input placeholder="Mô tả (tùy chọn)" value={sessionForm.description} onChange={e => setSessionForm({ ...sessionForm, description: e.target.value })} className="px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Bắt đầu *</label>
                  <input type="datetime-local" value={sessionForm.startTime} onChange={e => setSessionForm({ ...sessionForm, startTime: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Kết thúc *</label>
                  <input type="datetime-local" value={sessionForm.endTime} onChange={e => setSessionForm({ ...sessionForm, endTime: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border text-sm dark:bg-zinc-800 dark:border-zinc-700" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleAddSession} disabled={addingSession} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700">{addingSession ? 'Đang thêm...' : 'Thêm Phiên'}</button>
                <button onClick={() => setShowSessionForm(false)} className="px-4 py-2 text-gray-500 text-sm font-bold">Huỷ</button>
              </div>
            </div>
          )}

          {evt.sessions?.length > 0 && (
            <div className="space-y-3">
              {evt.sessions.map((s: any, idx: number) => (
                <div key={s.id} className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-100 dark:border-zinc-800 p-5 flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-0.5 rounded-full">Phiên {idx + 1}</span>
                      <h4 className="font-bold text-gray-900 dark:text-white">{s.title}</h4>
                    </div>
                    {s.description && <p className="text-sm text-gray-500 mb-2">{s.description}</p>}
                    <div className="flex gap-4 text-xs text-gray-400">
                      <span>🕐 {new Date(s.startTime).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                      <span>→ {new Date(s.endTime).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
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
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Vé sẽ được gửi từ tài khoản Gmail bạn đã đăng nhập trên hệ thống. Chỉ cần bấm nút bên dưới.</p>

            {!getAccessToken() ? (
              <div className="bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-xl p-5 text-center">
                <p className="text-yellow-700 dark:text-yellow-400 font-bold mb-2">⚠️ Chưa đăng nhập Google</p>
                <p className="text-sm text-yellow-600 dark:text-yellow-500">Vui lòng đăng nhập bằng Google ở góc trên phải để gửi email.</p>
              </div>
            ) : (
              <>
                <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6 flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-green-700 dark:text-green-400">✅ Đã kết nối Gmail</p>
                    <p className="text-xs text-green-600 dark:text-green-500">Email sẽ gửi từ tài khoản Google bạn đã đăng nhập. Không cần cấu hình thêm.</p>
                  </div>
                </div>

                <button onClick={handleSendAllEmails} disabled={sendingEmail} className={`w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-green-500 to-emerald-600 shadow-lg transition flex items-center justify-center gap-2 text-lg ${sendingEmail ? 'opacity-75' : 'hover:from-green-600 hover:to-emerald-700 hover:shadow-xl'}`}>
                  <Mail className="w-5 h-5" />
                  {sendingEmail ? 'Đang gửi...' : `📨 Gửi Vé Đến Tất Cả (${tickets.filter(t => t.attendeeEmail && t.status === 'Active').length} email)`}
                </button>

                <p className="text-xs text-gray-400 text-center mt-3">💡 Hoặc gửi từng vé riêng lẻ bằng nút 📧 trong tab &quot;Danh Sách Vé&quot;</p>
              </>
            )}

            {emailResult && (
              <div className={`mt-4 p-4 rounded-xl ${emailResult.failed > 0 ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200' : 'bg-green-50 dark:bg-green-900/20 border border-green-200'}`}>
                <p className="font-bold text-sm">{emailResult.message}</p>
                {emailResult.errors?.length > 0 && <ul className="text-xs text-red-500 mt-2">{emailResult.errors.map((e: string, i: number) => <li key={i}>• {e}</li>)}</ul>}
              </div>
            )}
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
                {Array.isArray(stats.byType) && stats.byType.map((bt: any) => (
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
                {stats.recentCheckIns.map((ci: any) => (
                  <div key={ci.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-zinc-800 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center"><Check className="w-4 h-4 text-green-600" /></div>
                      <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{ci.attendeeName || 'Unknown'}</span>
                    </div>
                    <span className="text-xs text-gray-400">{new Date(ci.timestamp).toLocaleString('vi-VN')}</span>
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
