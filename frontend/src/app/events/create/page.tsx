'use client';
import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, MapPin, Users, ArrowLeft, Sparkles } from 'lucide-react';

export default function CreateEventPage() {
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    startDate: '',
    endDate: '',
    maxCapacity: 0,
  });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userStr = localStorage.getItem('qr_user');
    if (!userStr) { alert('Vui lòng đăng nhập trước'); return; }
    const user = JSON.parse(userStr);

    setSaving(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, userId: user.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
      } else {
        alert(data.message || 'Lỗi khi tạo sự kiện');
      }
    } catch (err) {
      alert('Lỗi kết nối máy chủ');
    }
    setSaving(false);
  };

  if (result) {
    return (
      <div data-page-shell className="app-page-shell py-16">
        <div className="mx-auto max-w-2xl text-center">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-gray-100 dark:border-zinc-800 p-10 shadow-xl">
          <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/20">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-3">Tạo Sự Kiện Thành Công! 🎉</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-6">Sự kiện của bạn đang ở trạng thái <strong>Bản nháp</strong>. Hãy thêm vé và công bố khi sẵn sàng.</p>
          
          <div className="bg-gray-50 dark:bg-zinc-800 rounded-xl p-5 mb-6 text-left space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-500">Mã sự kiện:</span>
              <span className="text-sm font-mono font-bold text-purple-600 dark:text-purple-400">{result.eventCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500">Mã Check-in (Bảo mật):</span>
              <span className="text-sm font-mono font-bold text-red-600 dark:text-red-400">{result.checkInSecret?.slice(0, 8)}...</span>
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 mb-8 text-left">
            <p className="text-sm text-yellow-800 dark:text-yellow-300">
              ⚠️ <strong>Lưu ý:</strong> Mã Check-in Bảo mật chỉ hiện một lần sau khi tạo. Hãy lưu lại để sử dụng khi quét vé tại cổng vào.
            </p>
          </div>

          <div className="flex gap-3">
            <Link href={`/events/${result.eventCode}`} className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg hover:shadow-xl transition text-center">
              Quản Lý Sự Kiện →
            </Link>
            <Link href="/events" className="px-6 py-3.5 rounded-xl font-bold border-2 border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 transition text-center">
              Danh Sách
            </Link>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-page-shell className="app-page-shell py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/events" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-purple-600 transition mb-6">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
        </Link>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-xl overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500" />
          <div className="p-6 md:p-8">
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-2">Tạo Sự Kiện Mới</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">Điền thông tin sự kiện để bắt đầu phát hành vé QR check-in.</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                Tên Sự Kiện <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="Ví dụ: Hội Thảo Y Khoa 2026"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">Mô Tả</label>
              <textarea
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                rows={3}
                placeholder="Mô tả ngắn gọn về sự kiện..."
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm resize-none"
              />
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                <MapPin className="w-3.5 h-3.5 inline mr-1" />Địa Điểm
              </label>
              <input
                type="text"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                placeholder="Ví dụ: Khách sạn Rex, TP.HCM"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm"
              />
            </div>

            {/* Date Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  <CalendarDays className="w-3.5 h-3.5 inline mr-1" />Bắt Đầu <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.startDate}
                  onChange={e => setForm({ ...form, startDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                  <CalendarDays className="w-3.5 h-3.5 inline mr-1" />Kết Thúc <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.endDate}
                  onChange={e => setForm({ ...form, endDate: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm"
                />
              </div>
            </div>

            {/* Max Capacity */}
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">
                <Users className="w-3.5 h-3.5 inline mr-1" />Sức Chứa Tối Đa
              </label>
              <input
                type="number"
                min={0}
                value={form.maxCapacity}
                onChange={e => setForm({ ...form, maxCapacity: parseInt(e.target.value) || 0 })}
                placeholder="0 = không giới hạn"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition dark:bg-zinc-800 text-sm"
              />
              <p className="text-xs text-gray-400 mt-1">Nhập 0 nếu không giới hạn số lượng tham dự.</p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={saving}
              className={`w-full py-4 rounded-xl text-lg font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-xl shadow-purple-500/20 transition transform hover:scale-[1.01] active:scale-95 ${saving ? 'opacity-75 cursor-wait' : ''}`}
            >
              {saving ? 'Đang Tạo...' : '✨ Tạo Sự Kiện'}
            </button>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
}
