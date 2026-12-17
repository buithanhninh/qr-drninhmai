'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Shield, Camera, CheckCircle2, AlertTriangle, XCircle, Users, RefreshCw } from 'lucide-react';

export default function ScanPage() {
  const params = useParams();
  const eventCode = params.eventCode as string;

  const [secret, setSecret] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [evt, setEvt] = useState<any>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [checkedCount, setCheckedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const scannerRef = useRef<any>(null);
  const html5QrCodeRef = useRef<any>(null);

  // Load event info
  useEffect(() => {
    fetch(`/api/events/${eventCode}`)
      .then(r => r.json())
      .then(d => setEvt(d))
      .catch(() => {});
  }, [eventCode]);

  const handleAuth = () => {
    if (!secret.trim()) { alert('Vui lòng nhập mã bảo mật'); return; }
    setAuthenticated(true);
    startScanner();
  };

  const startScanner = useCallback(async () => {
    if (typeof window === 'undefined') return;
    
    // Dynamic import for client-side only
    const { Html5Qrcode } = await import('html5-qrcode');

    // Cleanup previous
    if (html5QrCodeRef.current) {
      try { await html5QrCodeRef.current.stop(); } catch {}
    }

    const scanner = new Html5Qrcode('qr-reader');
    html5QrCodeRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText: string) => {
          // Extract ticket code from URL or raw text
          let ticketCode = decodedText;
          if (decodedText.includes('/checkin/')) {
            ticketCode = decodedText.split('/checkin/').pop() || decodedText;
          }

          // Stop scanner during verification
          try { await scanner.stop(); } catch {}
          setScanning(false);

          // Verify check-in
          await verifyCheckIn(ticketCode);
        },
        () => {} // ignore scan errors (no QR found yet)
      );
      setScanning(true);
    } catch (err) {
      console.error('Camera error:', err);
      alert('Không thể truy cập camera. Vui lòng cho phép quyền camera.');
    }
  }, [secret]);

  const verifyCheckIn = async (ticketCode: string) => {
    try {
      const res = await fetch('/api/checkin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketCode,
          checkInSecret: secret,
          scannedBy: 'Gate Staff',
        }),
      });
      const data = await res.json();
      setScanResult(data);

      // Update counters
      if (data.eventInfo) {
        setCheckedCount(data.eventInfo.checkedInCount);
        setTotalCount(data.eventInfo.totalTickets);
      }

      // Play audio feedback
      playBeep(data.status);

      // Auto-dismiss after 4 seconds and restart scanner
      setTimeout(() => {
        setScanResult(null);
        startScanner();
      }, 4000);
    } catch {
      setScanResult({ status: 'error', message: 'Lỗi kết nối máy chủ' });
      setTimeout(() => { setScanResult(null); startScanner(); }, 3000);
    }
  };

  const playBeep = (status: string) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0.3;

      if (status === 'success') {
        osc.frequency.value = 880;
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      } else if (status === 'already_checked_in') {
        osc.frequency.value = 440;
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else {
        osc.frequency.value = 220;
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
    } catch {}
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current) {
        try { html5QrCodeRef.current.stop(); } catch {}
      }
    };
  }, []);

  if (!evt) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse">
      Đang tải...
    </div>
  );

  // Auth Screen
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-zinc-950 dark:to-zinc-900">
        <div data-page-shell className="app-page-shell min-h-screen py-10">
          <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
            <section className="hidden max-w-2xl xl:block">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">Gate scanner</p>
              <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white 2xl:text-6xl">{evt.title}</h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-300">Xác thực nhân sự cổng vào trước khi mở camera. Mã bảo mật giúp ngăn check-in trái phép.</p>
              <div className="mt-10 inline-flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
                <Shield className="h-5 w-5" /> Phiên quét được bảo vệ
              </div>
            </section>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-zinc-800 p-8 max-w-sm w-full justify-self-end text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-extrabold mb-2 text-gray-900 dark:text-white">Xác Thực Gate Staff</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Nhập mã bảo mật Check-in của sự kiện <strong>{evt.title}</strong></p>
          <input
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAuth()}
            placeholder="Mã bảo mật Check-in..."
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-blue-500 outline-none transition dark:bg-zinc-800 text-sm text-center font-mono mb-4"
            autoFocus
          />
          <button onClick={handleAuth} className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg transition hover:shadow-xl text-lg">
            🔓 Mở Camera Quét
          </button>
        </div>
          </div>
        </div>
      </div>
    );
  }

  // Scanner Screen
  return (
    <div className="min-h-screen bg-black text-white relative">
      <div data-page-shell className="app-page-shell min-h-screen">
      {/* Top Bar */}
      <div className="fixed top-0 left-0 right-0 z-30 bg-black/80 backdrop-blur-md p-4 flex items-center justify-between border-b border-zinc-800">
        <div>
          <p className="text-sm font-bold truncate max-w-[200px]">{evt.title}</p>
          <p className="text-xs text-gray-400">{evt.eventCode}</p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-800 px-3 py-1.5 rounded-full">
          <Users className="w-4 h-4 text-green-400" />
          <span className="text-sm font-bold text-green-400">{checkedCount}</span>
          <span className="text-xs text-gray-400">/ {totalCount}</span>
        </div>
      </div>

      {/* Camera View */}
      <div className="app-page-shell-utility min-h-screen gap-10 pt-20 pb-24">
        <section className="hidden max-w-2xl xl:block">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-400">Đang quét trực tiếp</p>
          <h1 className="mt-5 text-5xl font-extrabold tracking-tight 2xl:text-6xl">{evt.title}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-400">Đưa mã QR của khách vào khung camera. Kết quả check-in hiển thị toàn màn hình ngay sau khi xác thực.</p>
          <div className="mt-10 inline-flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4">
            <Users className="h-5 w-5 text-green-400" />
            <span className="font-bold text-green-400">{checkedCount}</span>
            <span className="text-sm text-gray-400">/ {totalCount} khách đã check-in</span>
          </div>
        </section>

        <div className="flex min-h-[calc(100vh-11rem)] items-center justify-center">
          <div id="qr-reader" className="w-full max-w-md" style={{ display: scanResult ? 'none' : 'block' }} />

        {/* Scan Result Overlay */}
        {scanResult && (
          <div className={`fixed inset-0 z-40 flex items-center justify-center p-6 ${
            scanResult.status === 'success' ? 'bg-green-600/95' :
            scanResult.status === 'already_checked_in' ? 'bg-amber-500/95' :
            'bg-red-600/95'
          }`}>
            <div className="text-center text-white max-w-sm">
              {scanResult.status === 'success' && (
                <>
                  <CheckCircle2 className="w-24 h-24 mx-auto mb-6 drop-shadow-lg" />
                  <h2 className="text-3xl font-extrabold mb-2">CHECK-IN THÀNH CÔNG</h2>
                  <p className="text-xl font-bold mb-1">{scanResult.ticket?.attendeeName}</p>
                  <p className="text-lg opacity-80">{scanResult.ticket?.ticketType}</p>
                </>
              )}
              {scanResult.status === 'already_checked_in' && (
                <>
                  <AlertTriangle className="w-24 h-24 mx-auto mb-6 drop-shadow-lg" />
                  <h2 className="text-3xl font-extrabold mb-2">ĐÃ QUÉT TRƯỚC ĐÓ</h2>
                  <p className="text-xl font-bold mb-1">{scanResult.ticket?.attendeeName}</p>
                  <p className="text-sm opacity-80">{scanResult.message}</p>
                </>
              )}
              {(scanResult.status === 'invalid' || scanResult.status === 'error') && (
                <>
                  <XCircle className="w-24 h-24 mx-auto mb-6 drop-shadow-lg" />
                  <h2 className="text-3xl font-extrabold mb-2">KHÔNG HỢP LỆ</h2>
                  <p className="text-lg opacity-80">{scanResult.message}</p>
                </>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-black/80 backdrop-blur-md p-4 flex items-center justify-center border-t border-zinc-800">
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Camera className="w-4 h-4" />
          <span>Hướng camera vào mã QR trên vé</span>
        </div>
      </div>
      </div>
    </div>
  );
}
