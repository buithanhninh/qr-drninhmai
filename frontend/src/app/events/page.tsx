'use client';
import { useState, useEffect } from 'react';
import { CalendarDays, MapPin, Users, ChevronRight, Plus, Ticket, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { getAccountToken } from '@/utils/session';
import { eventJson, needsLogin, errorMessage } from './eventApi';
import { LoginRequired } from './EventScreens';
import { formatEventTime } from './eventTime';

interface EventSummary {
  id: number;
  eventCode: string;
  title: string;
  location?: string | null;
  startDate: string;
  status: string;
  totalTickets: number;
  checkedIn: number;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loginRequired, setLoginRequired] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!getAccountToken()) { setLoginRequired(true); setLoading(false); return; }
      try {
        setEvents(await eventJson<EventSummary[]>('/api/events/mine'));
      } catch (err) {
        if (needsLogin(err)) setLoginRequired(true);
        else setError(errorMessage(err));
      } finally { setLoading(false); }
    };
    load();
  }, []);

  const statusColors: Record<string, string> = {
    Draft: 'bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300',
    Published: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    Ongoing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    Completed: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    Cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  };

  if (loading) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse text-gray-500">
      Đang tải sự kiện...
    </div>
  );

  if (loginRequired) return <LoginRequired next="/events" />;

  if (error) return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      {error}
    </div>
  );

  return (
    <div data-page-shell className="app-page-shell py-10">
      {/* Header */}
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <Ticket className="w-5 h-5 text-white" />
            </div>
            Sự Kiện Của Tôi
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Tạo sự kiện, phát hành vé QR và quản lý check-in.</p>
        </div>
        <Link
          href="/events/create"
          className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-purple-500/20 transition transform hover:scale-105 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">Tạo Sự Kiện Mới</span>
          <span className="sm:hidden">Tạo Mới</span>
        </Link>
      </div>

      {/* Event Grid */}
      {events.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-purple-50 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CalendarDays className="w-10 h-10 text-purple-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Chưa có sự kiện nào</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">Bắt đầu tạo sự kiện đầu tiên để phát hành vé QR check-in.</p>
          <Link href="/events/create" className="text-purple-600 hover:text-purple-800 font-bold">
            + Tạo sự kiện ngay →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {events.map(evt => (
            <a
              key={evt.id}
              href={`/events/${evt.eventCode}`}
              className="group bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              {/* Card Top — Gradient Bar */}
              <div className="h-2 bg-gradient-to-r from-purple-500 to-indigo-500" />

              <div className="p-5">
                {/* Status & Date */}
                <div className="flex items-center justify-between mb-3">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${statusColors[evt.status] || statusColors.Draft}`}>
                    {evt.status}
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500">
                    {evt.eventCode}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors line-clamp-2">
                  {evt.title}
                </h3>

                {/* Info Rows */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                    <span>{formatEventTime(evt.startDate)}</span>
                  </div>
                  {evt.location && (
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{evt.location}</span>
                    </div>
                  )}
                </div>

                {/* Stats Bar */}
                <div className="flex items-center justify-between pt-3 border-t border-gray-50 dark:border-zinc-800">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{evt.totalTickets}</span>
                      <span className="text-xs text-gray-400">vé</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-sm font-bold text-green-600 dark:text-green-400">{evt.checkedIn}</span>
                      <span className="text-xs text-gray-400">đã check-in</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-purple-500 transition-colors" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
