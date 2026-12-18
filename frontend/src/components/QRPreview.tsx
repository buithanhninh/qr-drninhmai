/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { AlertTriangle, Download, FileImage, QrCode } from 'lucide-react';
import { buildStylingOptions, downloadQR, exportSizeOf, fontStack, frameBackground, frameSpec, textSpec, FRAME_GRADIENT, type ExportFormat } from './qrExport';
import { checkScannability } from './scannability';
import { toast } from './Toast';

export { DEFAULT_EXPORT_SIZE } from './qrExport';

interface QRPreviewProps {
  /** What the code encodes. Empty = nothing to show yet (no silent fallback). */
  dataString: string;
  options: any;
  isDynamic: boolean;
  /** Download file name without extension. */
  fileName?: string;
  /** Hide the static/dynamic badge and footer (e.g. inside the project detail view). */
  compact?: boolean;
  /** Shown instead of the code when `dataString` is empty. */
  emptyMessage?: string;
  /** When set, downloads are blocked and this explains why. */
  downloadBlockedReason?: string | null;
}

/** Internal resolution of the on-screen preview (an SVG, scaled with CSS). */
const DISPLAY_SIZE = 300;

export function QRPreview({ dataString, options, isDynamic, fileName = 'QR_DrNinhMai', compact = false, emptyMessage, downloadBlockedReason }: QRPreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const qrCode = useRef<QRCodeStyling | null>(null);
  const [downloading, setDownloading] = useState<ExportFormat | null>(null);
  const hasData = !!dataString;
  const exportSize = exportSizeOf(options);

  const displayOptions = useMemo(
    () => (dataString ? buildStylingOptions(dataString, options, DISPLAY_SIZE) : null),
    [dataString, options],
  );

  useEffect(() => {
    const container = ref.current;
    if (!container || !displayOptions) return;
    if (!qrCode.current) {
      qrCode.current = new QRCodeStyling(displayOptions);
      container.innerHTML = '';
      qrCode.current.append(container);
    } else {
      qrCode.current.update(displayOptions);
      if (!container.firstChild) qrCode.current.append(container);
    }
  }, [displayOptions]);

  // The container is unmounted while there is no data: start over with a fresh instance next time.
  useEffect(() => {
    if (!hasData) qrCode.current = null;
  }, [hasData]);

  const blocked = !hasData || !!downloadBlockedReason;
  const scan = useMemo(() => checkScannability(options), [options]);

  const onDownload = async (ext: ExportFormat) => {
    if (blocked || downloading) return;
    setDownloading(ext);
    try {
      await downloadQR(dataString, options, ext, fileName);
    } catch (err) {
      console.error('Lỗi khi tải mã: ', err);
      toast.error('Không tải được mã QR, vui lòng thử lại.');
    } finally {
      setDownloading(null);
    }
  };

  const frame = frameSpec(options);
  const text = textSpec(options);
  const bg = frameBackground(options);
  const isHorizontal = text?.position === 'left' || text?.position === 'right';

  // Same layout as the vector export (qrExport.composeSvg), drawn with HTML for the live preview.
  const frameStyle: React.CSSProperties = { backgroundColor: bg ?? 'transparent' };
  if (frame.kind) {
    frameStyle.borderWidth = frame.border;
    frameStyle.borderStyle = 'solid';
    frameStyle.borderRadius = frame.radius;
    if (frame.kind === 'gradient') {
      frameStyle.borderColor = 'transparent';
      frameStyle.background = `linear-gradient(${bg ?? 'var(--surface-raised)'}, ${bg ?? 'var(--surface-raised)'}) padding-box, linear-gradient(135deg, ${FRAME_GRADIENT[0]}, ${FRAME_GRADIENT[1]}) border-box`;
    } else {
      frameStyle.borderColor = frame.color;
    }
  }
  const textStyle: React.CSSProperties | undefined = text
    ? { color: text.color, fontSize: text.size, fontFamily: fontStack(text.font), lineHeight: 1.5 }
    : undefined;
  const textNode = (where: 'before' | 'after') => {
    if (!text) return null;
    const before = text.position === 'top' || text.position === 'left';
    if ((where === 'before') !== before) return null;
    const cls = isHorizontal
      ? `${where === 'before' ? 'mr-4' : 'ml-4'} whitespace-nowrap`
      : `${where === 'before' ? 'mb-4' : 'mt-4'} w-full break-words`;
    return <div style={textStyle} className={`font-bold text-center ${cls}`}>{text.text}</div>;
  };

  const busyLabel = 'Đang tạo...';

  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-3xl p-5 sm:p-6 border border-[var(--border)]/40 flex flex-col items-center apple-shadow">

      {/* Badge */}
      <div className={compact ? 'hidden' : 'mb-4'}>
         {isDynamic ? (
            <span className="inline-flex items-center gap-1 bg-[var(--indigo)]/10 text-[var(--indigo)] text-[11px] font-medium px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-[var(--indigo)] rounded-full motion-safe:animate-pulse" />
              Động
            </span>
         ) : (
            <span className="inline-flex items-center gap-1 bg-[var(--surface)] text-[var(--muted)] text-[11px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)]/40">
              Tĩnh
            </span>
         )}
      </div>

      {/* QR Code */}
      <div className="mb-5 p-1 overflow-hidden max-w-full">
        <div
          className={`max-w-full flex items-center justify-center p-6 ${isHorizontal ? 'flex-row' : 'flex-col'}`}
          style={frameStyle}
          data-qr-preview
        >
          {textNode('before')}

          {hasData ? (
            <div
              ref={ref}
              role="img"
              aria-label="Xem trước mã QR"
              className="bg-transparent w-[240px] sm:w-[280px] max-w-full aspect-square shrink-0 [&>canvas]:!w-full [&>canvas]:!h-auto [&>svg]:!w-full [&>svg]:!h-auto [&>svg]:block"
            />
          ) : (
            <div className="w-[240px] sm:w-[280px] max-w-full aspect-square rounded-2xl border border-dashed border-[var(--border)] flex flex-col items-center justify-center gap-3 p-6 text-center">
              <QrCode className="w-10 h-10 text-[var(--muted)]/60" aria-hidden="true" />
              <p className="text-[13px] leading-relaxed text-[var(--muted)]">{emptyMessage || 'Nhập nội dung để xem trước mã QR.'}</p>
            </div>
          )}

          {textNode('after')}
        </div>
      </div>

      {!compact && hasData && scan.issues.length > 0 && (
        <div className="mb-4 w-full rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-900/20 dark:text-amber-200" role="status">
          <p className="flex items-center gap-1.5 font-semibold"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /> Mã có thể khó quét</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {scan.issues.map(i => <li key={i.id}>{i.message}</li>)}
          </ul>
        </div>
      )}

      {/* Download Buttons */}
      <div className="w-full space-y-2">
        {hasData && downloadBlockedReason && (
          <p className="rounded-xl bg-amber-50 dark:bg-amber-900/20 px-3 py-2 text-center text-[12px] text-amber-700 dark:text-amber-300" role="status">
            {downloadBlockedReason}
          </p>
        )}
        <button
          type="button"
          onClick={() => onDownload('png')}
          disabled={!!downloading || blocked}
          className={`w-full py-3 apple-btn apple-btn-primary rounded-xl text-[14px] ${downloading ? 'opacity-75 cursor-wait' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
           <Download className="w-4 h-4" aria-hidden="true" />
           {downloading === 'png' ? busyLabel : `Tải xuống PNG (${exportSize}px)`}
        </button>
        <button
          type="button"
          onClick={() => onDownload('svg')}
          disabled={!!downloading || blocked}
          className={`w-full py-3 apple-btn apple-btn-secondary rounded-xl text-[14px] ${downloading ? 'opacity-75 cursor-wait' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
           <FileImage className="w-4 h-4" aria-hidden="true" />
           {downloading === 'svg' ? busyLabel : 'Tải vector SVG'}
        </button>
        <button
          type="button"
          onClick={() => onDownload('jpeg')}
          disabled={!!downloading || blocked}
          className={`w-full min-h-11 py-2 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition ${downloading ? 'opacity-75 cursor-wait' : ''} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
           {downloading === 'jpeg' ? busyLabel : 'Tải ảnh JPG'}
        </button>
      </div>

      <p className={compact ? 'hidden' : 'mt-4 text-[11px] text-[var(--muted)] text-center'}>
         Không giới hạn lần quét · Có viền trắng chuẩn in ấn · SVG là vector thật, kể cả khung và chữ
      </p>
    </div>
  );
}
