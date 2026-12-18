'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Shield, Camera, CheckCircle2, AlertTriangle, XCircle, Users, RefreshCw, SwitchCamera, Keyboard } from 'lucide-react';
import type { Html5Qrcode } from 'html5-qrcode';
import { getAccountToken } from '@/utils/session';

interface ScannerEvent {
  eventCode: string;
  title: string;
}

interface ScanResult {
  status: 'success' | 'already_checked_in' | 'invalid' | 'error' | 'unauthorized';
  message?: string;
  ticket?: { attendeeName?: string | null; ticketType?: string };
  session?: { id: number; title: string } | null;
  eventInfo?: { checkedInCount: number; totalTickets: number };
}

interface CameraOption {
  id: string;
  label: string;
}

/** Ticket code from a scanned /checkin/{code} link or typed text. */
function extractTicketCode(text: string): string {
  let code = text.trim();
  const marker = code.toLowerCase().lastIndexOf('/checkin/');
  if (marker >= 0) code = code.slice(marker + '/checkin/'.length);
  return code.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '').trim().toUpperCase();
}

function cameraErrorMessage(err: unknown): string {
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  if (/NotAllowed|Permission/i.test(text)) return 'Trình duyệt đang chặn camera. Hãy cho phép quyền camera cho trang này rồi bấm "Thử lại camera".';
  if (/NotFound|Requested device not found|no camera/i.test(text)) return 'Không tìm thấy camera trên thiết bị này. Bạn vẫn có thể nhập mã vé thủ công.';
  if (/NotReadable|in use|Could not start/i.test(text)) return 'Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó rồi bấm "Thử lại camera".';
  return 'Không mở được camera. Bấm "Thử lại camera" hoặc nhập mã vé thủ công.';
}

/** Gate staff use the event secret; a signed-in organiser may also scan with their own login. */
function scannerHeaders(): HeadersInit {
  const token = getAccountToken();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

function playBeep(status: string) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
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
  } catch { /* audio not available */ }
}


export default function ScanPage() {
  const params = useParams();
  const eventCode = params.eventCode as string;

  const [secret, setSecret] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authChecking, setAuthChecking] = useState(false);
  const [evt, setEvt] = useState<ScannerEvent | null>(null);
  const [evtLoaded, setEvtLoaded] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [checkedCount, setCheckedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [cameraError, setCameraError] = useState('');
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const secretRef = useRef('');
  const cameraIdRef = useRef<string | null>(null);
  const dismissTimerRef = useRef<number | null>(null);

  // Public event info (title only). Draft events are not public: the title then comes from /api/checkin/auth.
  useEffect(() => {
    fetch(`/api/events/${encodeURIComponent(eventCode)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d) setEvt({ eventCode: d.eventCode, title: d.title }); })
      .catch(() => {})
      .finally(() => setEvtLoaded(true));
  }, [eventCode]);

  const stopScanner = async () => {
    const scanner = html5QrCodeRef.current;
    html5QrCodeRef.current = null;
    if (scanner) {
      try { if (scanner.isScanning) await scanner.stop(); } catch { /* already stopped */ }
      try { scanner.clear(); } catch { /* nothing rendered */ }
    }
  };

  const startScannerRef = useRef<() => Promise<void>>(async () => {});

  const clearDismissTimer = () => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  };

  /** Closes the result screen and reopens the camera. */
  const scanNext = useCallback(() => {
    clearDismissTimer();
    setScanResult(null);
    setManualCode('');
    startScannerRef.current();
  }, []);

  const verifyCheckIn = useCallback(async (ticketCode: string) => {
    let result: ScanResult;
    setVerifying(true);
    try {
      const res = await fetch('/api/checkin/verify', {
        method: 'POST',
        headers: scannerHeaders(),
        body: JSON.stringify({
          ticketCode,
          eventCode,
          checkInSecret: secretRef.current,
          scannedBy: 'Gate Staff',
        }),
      });
      if (res.status === 429) {
        result = { status: 'error', message: 'Quét quá nhanh, vui lòng chờ giây lát.' };
      } else {
        result = await res.json();
      }
      if (res.status === 401) {
        // Secret changed (rotated) or login expired: back to the auth screen instead of looping.
        setScanResult(null);
        setAuthenticated(false);
        setAuthError(result.message || 'Mã bảo mật không đúng');
        setVerifying(false);
        return;
      }
    } catch {
      result = { status: 'error', message: 'Lỗi kết nối máy chủ' };
    }
    setVerifying(false);

    setScanResult(result);
    if (result.eventInfo) {
      setCheckedCount(result.eventInfo.checkedInCount);
      setTotalCount(result.eventInfo.totalTickets);
    }
    playBeep(result.status);

    // A success moves on by itself; problems stay on screen until staff tap "Quét tiếp".
    clearDismissTimer();
    if (result.status === 'success') {
      dismissTimerRef.current = window.setTimeout(() => {
        dismissTimerRef.current = null;
        setScanResult(null);
        startScannerRef.current();
      }, 3000);
    }
  }, [eventCode]);

  const startScanner = useCallback(async () => {
    if (typeof window === 'undefined') return;
    setCameraError('');
    setCameraStarting(true);

    // Dynamic import for client-side only
    const { Html5Qrcode } = await import('html5-qrcode');

    await stopScanner();

    const scanner = new Html5Qrcode('qr-reader');
    html5QrCodeRef.current = scanner;

    try {
      await scanner.start(
        cameraIdRef.current ? { deviceId: { exact: cameraIdRef.current } } : { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText: string) => {
          // Stop scanner during verification
          await stopScanner();
          await verifyCheckIn(extractTicketCode(decodedText));
        },
        () => {} // ignore scan errors (no QR found yet)
      );
      // Camera labels are only available once permission is granted.
      Html5Qrcode.getCameras()
        .then(list => setCameras(list.map((c, i) => ({ id: c.id, label: c.label || `Camera ${i + 1}` }))))
        .catch(() => {});
    } catch (err) {
      console.error('Camera error:', err);
      if (html5QrCodeRef.current === scanner) await stopScanner();
      setCameraError(cameraErrorMessage(err));
    } finally {
      setCameraStarting(false);
    }
  }, [verifyCheckIn]);

  /** Cycles to the next camera (front/back/external). */
  const switchCamera = () => {
    if (cameras.length < 2) return;
    const index = cameras.findIndex(c => c.id === cameraId);
    const next = cameras[(index + 1) % cameras.length];
    cameraIdRef.current = next.id;
    setCameraId(next.id);
    startScanner();
  };

  const submitManualCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractTicketCode(manualCode);
    if (!code || verifying) return;
    clearDismissTimer();
    await stopScanner();
    await verifyCheckIn(code);
  };

  useEffect(() => { startScannerRef.current = startScanner; }, [startScanner]);

  // Check the secret with the server before opening the camera.
  const handleAuth = async () => {
    const value = secret.trim();
    if (!value && !getAccountToken()) { setAuthError('Vui lòng nhập mã bảo mật'); return; }
    setAuthChecking(true);
    setAuthError('');
    try {
      const res = await fetch('/api/checkin/auth', {
        method: 'POST',
        headers: scannerHeaders(),
        body: JSON.stringify({ eventCode, checkInSecret: value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAuthError(res.status === 429
          ? 'Thử quá nhiều lần. Vui lòng chờ vài phút.'
          : (data?.message || 'Mã bảo mật không đúng'));
        return;
      }
      secretRef.current = value;
      setEvt({ eventCode: data.eventCode, title: data.title });
      setCheckedCount(data.checkedInCount ?? 0);
      setTotalCount(data.totalTickets ?? 0);
      setAuthenticated(true);
      // Wait for the camera container to render before starting.
      setTimeout(() => { startScanner(); }, 0);
    } catch {
      setAuthError('Lỗi kết nối máy chủ');
    } finally {
      setAuthChecking(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearDismissTimer();
      stopScanner();
    };
  }, []);

  if (!evtLoaded) return (
    <div data-page-shell className="app-page-shell py-20 text-center animate-pulse">
      Đang tải...
    </div>
  );

  const title = evt?.title ?? eventCode;

  // Auth Screen
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-zinc-950 dark:to-zinc-900">
        <div data-page-shell className="app-page-shell min-h-screen py-10">
          <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
            <section className="hidden max-w-2xl xl:block">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">Gate scanner</p>
              <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white 2xl:text-6xl">{title}</h1>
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
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Nhập mã bảo mật Check-in của sự kiện <strong>{title}</strong></p>
          <input
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAuth()}
            placeholder="Mã bảo mật Check-in..."
            className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-blue-500 outline-none transition dark:bg-zinc-800 text-sm text-center font-mono mb-4"
            autoFocus
          />
          {authError && <p className="text-sm text-red-500 mb-4">{authError}</p>}
          <button onClick={handleAuth} disabled={authChecking} className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg transition hover:shadow-xl text-lg disabled:opacity-60">
            {authChecking ? 'Đang kiểm tra...' : '🔓 Mở Camera Quét'}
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
          <p className="text-sm font-bold truncate max-w-[200px]">{title}</p>
          <p className="text-xs text-gray-400">{evt?.eventCode ?? eventCode}</p>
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
          <h1 className="mt-5 text-5xl font-extrabold tracking-tight 2xl:text-6xl">{title}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-400">Đưa mã QR của khách vào khung camera. Kết quả check-in hiển thị toàn màn hình ngay sau khi xác thực.</p>
          <div className="mt-10 inline-flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4">
            <Users className="h-5 w-5 text-green-400" />
            <span className="font-bold text-green-400">{checkedCount}</span>
            <span className="text-sm text-gray-400">/ {totalCount} khách đã check-in</span>
          </div>
        </section>

        <div className="flex min-h-[calc(100vh-11rem)] items-center justify-center">
          <div className="w-full max-w-md" style={{ display: scanResult ? 'none' : 'block' }}>
            <div id="qr-reader" className="w-full" />
            {cameraStarting && <p className="mt-4 text-center text-sm text-gray-400 animate-pulse">Đang mở camera...</p>}
            {cameraError && (
              <div role="alert" className="mt-4 rounded-2xl border border-red-900 bg-red-950/60 p-5 text-center">
                <p className="text-sm text-red-200">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => startScanner()}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-gray-900 transition hover:bg-gray-200"
                >
                  <RefreshCw className="h-4 w-4" /> Thử lại camera
                </button>
              </div>
            )}
            {cameras.length > 1 && !cameraError && (
              <button
                type="button"
                onClick={switchCamera}
                disabled={cameraStarting}
                className="mt-4 mx-auto flex items-center gap-2 rounded-full bg-zinc-800 px-4 py-2 text-sm font-bold text-white transition hover:bg-zinc-700 disabled:opacity-50"
              >
                <SwitchCamera className="h-4 w-4" />
                Đổi camera{cameraId ? `: ${cameras.find(c => c.id === cameraId)?.label ?? ''}` : ''}
              </button>
            )}
          </div>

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
                  {scanResult.session?.title && <p className="mt-2 text-sm font-semibold opacity-90">Phiên: {scanResult.session.title}</p>}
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
              {(scanResult.status === 'invalid' || scanResult.status === 'error' || scanResult.status === 'unauthorized') && (
                <>
                  <XCircle className="w-24 h-24 mx-auto mb-6 drop-shadow-lg" />
                  <h2 className="text-3xl font-extrabold mb-2">KHÔNG HỢP LỆ</h2>
                  <p className="text-lg opacity-80">{scanResult.message}</p>
                </>
              )}
              <button
                type="button"
                onClick={scanNext}
                autoFocus
                className="mt-8 w-full rounded-2xl bg-white py-4 text-lg font-extrabold text-gray-900 shadow-xl transition hover:bg-gray-100"
              >
                Quét tiếp
              </button>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-black/80 backdrop-blur-md p-3 border-t border-zinc-800">
        <form onSubmit={submitManualCode} className="mx-auto flex max-w-md items-center gap-2">
          <label htmlFor="manual-ticket-code" className="sr-only">Nhập mã vé thủ công</label>
          <Keyboard className="hidden h-4 w-4 shrink-0 text-gray-400 sm:block" />
          <input
            id="manual-ticket-code"
            value={manualCode}
            onChange={e => setManualCode(e.target.value)}
            placeholder="Nhập mã vé thủ công (TKT-...)"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={200}
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 font-mono text-sm text-white outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!manualCode.trim() || verifying}
            className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {verifying ? 'Đang kiểm tra...' : 'Check-in'}
          </button>
        </form>
        <p className="mt-2 flex items-center justify-center gap-2 text-xs text-gray-500">
          <Camera className="w-3.5 h-3.5" /> Hướng camera vào mã QR trên vé
        </p>
      </div>
      </div>
    </div>
  );
}
