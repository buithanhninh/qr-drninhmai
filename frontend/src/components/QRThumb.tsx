'use client';
import { useEffect, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Small, lazily rendered QR preview with the project's colours and logo. */
export function QRThumb({ data, design, size = 96 }: { data: string; design: any; size?: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = holder.current;
    if (!visible || !el) return;
    const color = design?.dotsOptions?.color || '#000000';
    const qr = new QRCodeStyling({
      type: 'svg',
      width: size,
      height: size,
      margin: 0,
      data: data || 'https://qr.drninhmai.io.vn',
      image: design?.image || undefined,
      qrOptions: { errorCorrectionLevel: design?.errorCorrectionLevel || 'M' },
      dotsOptions: { color, type: design?.dotsOptions?.type || 'square' },
      backgroundOptions: { color: design?.backgroundOptions?.color || '#ffffff' },
      cornersSquareOptions: { type: design?.cornersSquareOptions?.type || undefined, color },
      cornersDotOptions: { type: design?.cornersDotOptions?.type || undefined, color },
      imageOptions: { crossOrigin: 'anonymous', margin: 2 },
    });
    el.innerHTML = '';
    qr.append(el);
    return () => {
      el.innerHTML = '';
    };
  }, [visible, data, design, size]);

  return (
    <div
      ref={holder}
      aria-hidden="true"
      className="shrink-0 overflow-hidden rounded-lg bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
      style={{ width: size, height: size }}
    />
  );
}
