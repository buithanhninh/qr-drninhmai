import { useEffect, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { toJpeg, toPng, toSvg } from 'html-to-image';
import { Download, FileImage } from 'lucide-react';

interface QRPreviewProps {
  dataString: string;
  options: any;
  isDynamic: boolean;
  /** Download file name without extension. */
  fileName?: string;
  /** Hide the static/dynamic badge and footer (e.g. inside the project detail view). */
  compact?: boolean;
}

export function QRPreview({ dataString, options, isDynamic, fileName = 'QR_DrNinhMai', compact = false }: QRPreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const qrCode = useRef<QRCodeStyling | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    qrCode.current = new QRCodeStyling({
      width: options.qrSize || 250,
      height: options.qrSize || 250,
      data: dataString || 'https://qr.drninhmai.io.vn',
      image: options.image || undefined,
      qrOptions: {
        errorCorrectionLevel: options.errorCorrectionLevel || 'M',
      },
      dotsOptions: {
        color: options.dotsOptions?.color || '#000000',
        type: options.dotsOptions?.type || 'square'
      },
      backgroundOptions: {
        color: options.backgroundOptions?.color || '#ffffff',
      },
      cornersSquareOptions: {
        type: options.cornersSquareOptions?.type || undefined,
        color: options.dotsOptions?.color || '#000000',
      },
      cornersDotOptions: {
        type: options.cornersDotOptions?.type || undefined,
        color: options.dotsOptions?.color || '#000000',
      },
      imageOptions: {
        crossOrigin: 'anonymous',
        margin: options.imageMargin || 10
      }
    });

    if (ref.current) {
        ref.current.innerHTML = '';
        qrCode.current.append(ref.current);
    }
  }, []);

  useEffect(() => {
    if (!qrCode.current) return;
    qrCode.current.update({
      data: dataString || 'https://qr.drninhmai.io.vn',
      image: options.image || undefined,
      qrOptions: {
        errorCorrectionLevel: options.errorCorrectionLevel || 'M',
      },
      dotsOptions: {
        color: options.dotsOptions?.color || '#000000',
        type: options.dotsOptions?.type || 'square'
      },
      backgroundOptions: {
        color: options.backgroundOptions?.color || '#ffffff',
      },
      cornersSquareOptions: {
        type: options.cornersSquareOptions?.type || undefined,
        color: options.dotsOptions?.color || '#000000',
      },
      cornersDotOptions: {
        type: options.cornersDotOptions?.type || undefined,
        color: options.dotsOptions?.color || '#000000',
      },
      imageOptions: {
        crossOrigin: 'anonymous',
        margin: options.imageMargin || 10
      }
    });
  }, [dataString, options]);

  const onDownload = async (ext: 'png' | 'svg' | 'jpeg') => {
    if (!exportRef.current) return;
    setIsDownloading(true);

    try {
      const hasOverlay = options.additionalText || (options.frame && options.frame !== 'none');
      if (hasOverlay) {
        let dataUrl;
        if (ext === 'png') {
          dataUrl = await toPng(exportRef.current, { pixelRatio: 3, cacheBust: true });
        } else if (ext === 'svg') {
          dataUrl = await toSvg(exportRef.current, { cacheBust: true });
        } else {
          dataUrl = await toJpeg(exportRef.current, { pixelRatio: 3, cacheBust: true, backgroundColor: '#ffffff' });
        }

        const link = document.createElement('a');
        link.download = `${fileName}.${ext}`;
        link.href = dataUrl;
        link.click();
      } else {
        if (qrCode.current) {
          qrCode.current.download({ name: fileName, extension: ext });
        }
      }
    } catch (err) {
      console.error("Lỗi khi tải mã: ", err);
    } finally {
      setIsDownloading(false);
    }
  };

  const getTextStyle = () => {
    return {
      color: options.textColor || '#9C3AAF',
      fontSize: options.textSize === 'auto' ? '18px' : `${options.textSize}px`,
      fontFamily: options.textFont || 'Inter',
    };
  };

  const textPos = options.textPosition || 'bottom';
  const isHorizontal = textPos === 'left' || textPos === 'right';

  const FRAME_COLOR_MAP: Record<string, string> = {
    'simple-black':    '#000000',
    'simple-white':    '#ffffff',
    'rounded-red':     '#ef4444',
    'rounded-blue':    '#3b82f6',
    'rounded-green':   '#22c55e',
    'rounded-purple':  '#a855f7',
    'rounded-orange':  '#f97316',
    'rounded-pink':    '#ec4899',
    'rounded-yellow':  '#eab308',
    'rounded-teal':    '#14b8a6',
    'gradient-sunset': 'gradient',
  };

  let frameWrapperStyle: React.CSSProperties = { 
     backgroundColor: options.frameTransparent ? 'transparent' : (options.frameBackgroundColor || '#FFFFFF'),
  };
  let frameWrapperClass = `max-w-full flex items-center justify-center p-6 bg-white ${isHorizontal ? 'flex-row' : 'flex-col'} ${options.frameTransparent ? 'bg-transparent' : ''}`;
  
  if (options.frame && options.frame !== 'none') {
     const isSimple = options.frame.startsWith('simple-');
     frameWrapperClass += ` border-[8px] ${isSimple ? 'rounded-[8px]' : 'rounded-[32px]'}`;

     const mapped = FRAME_COLOR_MAP[options.frame];
     if (mapped === 'gradient') {
         frameWrapperStyle.borderColor = 'transparent';
         frameWrapperStyle.borderImage = 'linear-gradient(135deg, #f97316, #ec4899) 1';
     } else if (mapped) {
         frameWrapperStyle.borderColor = mapped;
     } else if (options.frame.startsWith('#')) {
         frameWrapperStyle.borderColor = options.frame;
     } else {
         frameWrapperStyle.borderColor = '#8b5cf6';
     }
  }

  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-3xl p-6 border border-[var(--border)]/40 flex flex-col items-center apple-shadow">
      
      {/* Badge */}
      <div className={compact ? 'hidden' : 'mb-4'}>
         {isDynamic ? (
            <span className="inline-flex items-center gap-1 bg-[var(--indigo)]/10 text-[var(--indigo)] text-[11px] font-medium px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-[var(--indigo)] rounded-full animate-pulse" />
              Động
            </span>
         ) : (
            <span className="inline-flex items-center gap-1 bg-[var(--surface)] text-[var(--muted)] text-[11px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)]/40">
              Tĩnh
            </span>
         )}
      </div>

      {/* QR Code */}
      <div className="mb-6 p-1 overflow-hidden max-w-full" style={{ background: 'transparent' }}>
        <div ref={exportRef} className={frameWrapperClass} style={frameWrapperStyle}>
          {options.additionalText && (textPos === 'top' || textPos === 'left') && (
            <div 
              style={getTextStyle()} 
              className={`font-bold text-center ${textPos === 'top' ? 'mb-4 w-full' : 'mr-4 whitespace-nowrap'}`}
            >
              {options.additionalText}
            </div>
          )}

          <div ref={ref} className="bg-transparent max-w-full [&>canvas]:!max-w-full [&>canvas]:!h-auto [&>svg]:!max-w-full [&>svg]:!h-auto" />

          {options.additionalText && (textPos === 'bottom' || textPos === 'right') && (
            <div 
              style={getTextStyle()} 
              className={`font-bold text-center ${textPos === 'bottom' ? 'mt-4 w-full' : 'ml-4 whitespace-nowrap'}`}
            >
              {options.additionalText}
            </div>
          )}
        </div>
      </div>

      {/* Download Buttons */}
      <div className="w-full space-y-2">
        <button 
          onClick={() => onDownload('png')} 
          disabled={isDownloading}
          className={`w-full py-3 apple-btn apple-btn-primary rounded-xl text-[14px] ${isDownloading ? 'opacity-75 cursor-wait' : ''}`}
        >
           <Download className="w-4 h-4" />
           {isDownloading ? 'Đang tạo...' : 'Tải xuống PNG'}
        </button>
        <button 
          onClick={() => onDownload('svg')} 
          disabled={isDownloading}
          className={`w-full py-3 apple-btn apple-btn-secondary rounded-xl text-[14px] ${isDownloading ? 'opacity-75 cursor-wait' : ''}`}
        >
           <FileImage className="w-4 h-4" />
           {isDownloading ? 'Đang tạo...' : 'Tải vector SVG'}
        </button>
        <button
          onClick={() => onDownload('jpeg')}
          disabled={isDownloading}
          className={`w-full py-2 text-[13px] font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition ${isDownloading ? 'opacity-75 cursor-wait' : ''}`}
        >
           {isDownloading ? 'Đang tạo...' : 'Tải ảnh JPG'}
        </button>
      </div>
      
      <p className={compact ? 'hidden' : 'mt-5 text-[11px] text-[var(--muted)] text-center'}>
         Không giới hạn lần quét · Tối ưu in ấn
      </p>
    </div>
  );
}
