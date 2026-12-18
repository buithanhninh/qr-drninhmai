'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { CalendarDays, MapPin, Users, Send, Ticket } from 'lucide-react';
import { formatEventTime } from '@/app/events/eventTime';

interface PublicEvent {
  eventCode?: string;
  title?: string;
  description?: string | null;
  location?: string | null;
  startDate: string;
  registrationOpen?: boolean;
  seatsAvailable?: boolean;
  message?: string;
}

interface RegisterResult {
  ticketCode: string;
  ticketUrl: string;
  message: string;
}

export default function RegisterPage() {
  const params = useParams();
  const eventCode = params.eventCode as string;

  const [evt, setEvt] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', phone: '', organization: '' });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RegisterResult | null>(null);

  useEffect(() => {
    fetch(`/api/events/${eventCode}`)
      .then(r => r.json())
      .then(d => setEvt(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [eventCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/events/${eventCode}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setResult(data);
      } else if (res.status === 429) {
        alert('Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau ít phút.');
      } else {
        alert(data?.message || 'Lỗi đăng ký');
      }
    } catch { alert('Lỗi kết nối'); }
    setSubmitting(false);
  };

  if (loading) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse">
      Đang tải...
    </div>
  );
  if (!evt || evt.message || evt.registrationOpen === false) return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      Sự kiện không tồn tại hoặc chưa mở đăng ký
    </div>
  );
  if (evt.seatsAvailable === false && !result) return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      Sự kiện &quot;{evt.title}&quot; đã đủ số lượng đăng ký.
    </div>
  );

  if (result) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-zinc-950 dark:to-zinc-900">
        <div data-page-shell className="app-page-shell min-h-screen py-10">
          <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
            <section className="hidden max-w-2xl xl:block">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-purple-600 dark:text-purple-400">Đăng ký hoàn tất</p>
              <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white 2xl:text-6xl">{evt.title}</h1>
              <p className="mt-5 text-lg leading-relaxed text-gray-600 dark:text-gray-300">Vé điện tử đã sẵn sàng. Mở vé và lưu mã QR để check-in nhanh tại sự kiện.</p>
            </section>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-zinc-800 p-8 max-w-md w-full justify-self-end text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Ticket className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-extrabold mb-3">Đăng Ký Thành Công! 🎉</h2>
          <p className="text-gray-500 mb-6">Vé của bạn đã được tạo. Hãy lưu lại để check-in tại sự kiện.</p>
          <a
            href={result.ticketUrl}
            className="block w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg text-lg transition hover:shadow-xl"
          >
            🎫 Xem Vé Của Tôi
          </a>
          <p className="text-xs text-gray-400 mt-4">Mã vé: <span className="font-mono font-bold">{result.ticketCode}</span></p>
        </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-zinc-950 dark:to-zinc-900">
      <div data-page-shell className="app-page-shell min-h-screen py-10">
        <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
          <section className="hidden max-w-2xl xl:block">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-purple-600 dark:text-purple-400">Đăng ký tham dự</p>
            <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white 2xl:text-6xl">{evt.title}</h1>
            {evt.description && <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-300">{evt.description}</p>}
            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70">
                <CalendarDays className="h-5 w-5 text-purple-500" />
                <p className="mt-3 text-sm font-bold text-gray-900 dark:text-white">{formatEventTime(evt.startDate, { day: '2-digit', month: '2-digit', year: 'numeric' })}</p>
              </div>
              <div className="rounded-2xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70">
                <Users className="h-5 w-5 text-indigo-500" />
                <p className="mt-3 text-sm font-bold text-gray-900 dark:text-white">Đăng ký trực tuyến</p>
              </div>
            </div>
          </section>

      <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden max-w-md w-full justify-self-end">
        <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500" />
        <div className="p-8">
          {/* Event Info */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CalendarDays className="w-7 h-7 text-purple-600 dark:text-purple-400" />
            </div>
            <h1 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2">{evt.title}</h1>
            {evt.description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{evt.description}</p>}
            <div className="flex flex-wrap justify-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatEventTime(evt.startDate, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
              {evt.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{evt.location}</span>}
            </div>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Họ và Tên <span className="text-red-500">*</span></label>
              <input type="text" required value={form.name} maxLength={255} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nguyễn Văn A" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 outline-none transition dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input type="email" value={form.email} maxLength={255} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 outline-none transition dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Số Điện Thoại</label>
              <input type="tel" value={form.phone} maxLength={20} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0901234567" className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 outline-none transition dark:bg-zinc-800 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">Đơn Vị Công Tác</label>
              <input type="text" value={form.organization} maxLength={255} onChange={e => setForm({ ...form, organization: e.target.value })} placeholder="Bệnh viện / Công ty / Trường học..." className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 outline-none transition dark:bg-zinc-800 text-sm" />
            </div>
            <button type="submit" disabled={submitting} className={`w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg shadow-purple-500/20 transition text-lg flex items-center justify-center gap-2 ${submitting ? 'opacity-75' : 'hover:from-purple-700 hover:to-indigo-700'}`}>
              <Send className="w-5 h-5" />
              {submitting ? 'Đang xử lý...' : 'Đăng Ký Tham Dự'}
            </button>
          </form>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}
