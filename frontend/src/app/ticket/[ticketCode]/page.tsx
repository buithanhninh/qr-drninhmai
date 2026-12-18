'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import QRCodeStyling from 'qr-code-styling';
import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { formatEventTime } from '@/app/events/eventTime';

interface PublicTicket {
  message?: string;
  ticketCode: string;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  ticketType: string;
  status: string;
  qrPayload: string;
  issuedAt: string;
  checkedInAt?: string | null;
  event: {
    title: string;
    description?: string | null;
    location?: string | null;
    coverImageUrl?: string | null;
    startDate: string;
    endDate: string;
    eventCode: string;
  };
}

export default function TicketPage() {
  const params = useParams();
  const ticketCode = params.ticketCode as string;

  const [ticket, setTicket] = useState<PublicTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const qrRef = useRef<HTMLDivElement>(null);
  const qrCode = useRef<QRCodeStyling | null>(null);

  useEffect(() => {
    fetch(`/api/tickets/${ticketCode}`)
      .then(r => r.json())
      .then(d => setTicket(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [ticketCode]);

  useEffect(() => {
    if (!ticket || !qrRef.current) return;

    qrCode.current = new QRCodeStyling({
      width: 220,
      height: 220,
      data: ticket.qrPayload,
      dotsOptions: { color: '#4f46e5', type: 'rounded' },
      backgroundOptions: { color: '#ffffff' },
      cornersSquareOptions: { type: 'extra-rounded', color: '#4f46e5' },
      cornersDotOptions: { type: 'dot', color: '#7c3aed' },
      qrOptions: { errorCorrectionLevel: 'H' },
    });

    qrRef.current.innerHTML = '';
    qrCode.current.append(qrRef.current);
  }, [ticket]);

  if (loading) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse">
      Đang tải vé...
    </div>
  );
  if (!ticket || ticket.message) return (
    <div data-page-shell className="app-page-shell py-20 text-center text-red-500">
      Vé không tồn tại
    </div>
  );

  const evt = ticket.event;
  const isCheckedIn = ticket.status === 'CheckedIn';
  const isCancelled = ticket.status === 'Cancelled';

  const typeColors: Record<string, string> = {
    Standard: 'from-indigo-500 to-purple-600',
    VIP: 'from-amber-500 to-orange-600',
    Speaker: 'from-blue-500 to-cyan-600',
    Staff: 'from-gray-500 to-slate-600',
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-zinc-950 dark:to-zinc-900">
      <div data-page-shell className="app-page-shell min-h-screen py-10">
        <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
          <section className="hidden max-w-2xl xl:block">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-purple-600 dark:text-purple-400">Vé điện tử</p>
            <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white 2xl:text-6xl">{evt.title}</h1>
            <p className="mt-5 text-lg leading-relaxed text-gray-600 dark:text-gray-300">Xuất trình mã QR trên vé tại cổng check-in. Giữ màn hình sáng và không chia sẻ mã vé cho người khác.</p>
            <div className="mt-10 grid max-w-2xl grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Tham dự viên</p>
                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">{ticket.attendeeName || '—'}</p>
              </div>
              <div className="rounded-2xl border border-white/60 bg-white/70 p-5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Trạng thái</p>
                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">{ticket.status}</p>
              </div>
            </div>
          </section>

      <div className="w-full max-w-sm justify-self-end">
        {/* Ticket Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden relative">
          
          {/* Gradient Header */}
          <div className={`bg-gradient-to-r ${typeColors[ticket.ticketType] || typeColors.Standard} p-6 text-center text-white`}>
            <Ticket className="w-8 h-8 mx-auto mb-2 opacity-80" />
            <h1 className="text-lg font-extrabold leading-tight">{evt.title}</h1>
          </div>

          {/* Perforated Edge */}
          <div className="relative">
            <div className="absolute -top-3 left-0 right-0 flex justify-between px-[-8px]">
              <div className="w-6 h-6 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:bg-zinc-950 rounded-full -ml-3" />
              <div className="w-6 h-6 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:bg-zinc-950 rounded-full -mr-3" />
            </div>
            <div className="border-t-2 border-dashed border-gray-200 dark:border-zinc-700 mx-6" />
          </div>

          {/* Body */}
          <div className="p-6 pt-4">
            {/* Event Info */}
            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <CalendarDays className="w-4 h-4 text-purple-500" />
                <span>{formatEventTime(evt.startDate, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <CalendarDays className="w-4 h-4 text-purple-500" />
                <span>{formatEventTime(evt.startDate, { hour: '2-digit', minute: '2-digit' })} - {formatEventTime(evt.endDate, { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {evt.location && (
                <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <MapPin className="w-4 h-4 text-purple-500" />
                  <span>{evt.location}</span>
                </div>
              )}
            </div>

            {/* QR Code */}
            <div className="flex flex-col items-center mb-6">
              {isCancelled ? (
                <div className="w-[220px] h-[220px] bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center">
                  <p className="text-red-500 font-bold text-lg">VÉ ĐÃ HUỶ</p>
                </div>
              ) : (
                <>
                  <div ref={qrRef} className="mb-2" />
                  <p className="text-xs font-mono text-gray-400">{ticket.ticketCode}</p>
                </>
              )}
            </div>

            {/* Status Badge */}
            {isCheckedIn && (
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 text-center mb-4">
                <p className="text-green-700 dark:text-green-400 font-bold text-sm">
                  ✅ Đã Check-in lúc {formatEventTime(ticket.checkedInAt)}
                </p>
              </div>
            )}

            {/* Attendee Info */}
            <div className="bg-gray-50 dark:bg-zinc-800 rounded-xl p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-gray-400">Tham dự viên</span>
                <span className="text-sm font-bold text-gray-800 dark:text-gray-200">{ticket.attendeeName || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-gray-400">Loại vé</span>
                <span className={`text-sm font-bold ${ticket.ticketType === 'VIP' ? 'text-amber-600' : 'text-gray-800 dark:text-gray-200'}`}>{ticket.ticketType}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 text-center">
              <p className="text-[10px] text-gray-300 dark:text-gray-600 uppercase tracking-widest font-bold">Quét mã để Check-in</p>
              <p className="text-[10px] text-gray-300 dark:text-gray-600 mt-1">Powered by QR.DrNinhMai</p>
            </div>
          </div>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}
