'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */
// Bottom action bar for phones and tablets (< lg): thumbnail of the current code, "Tải PNG" and "Lưu".
import { useState } from 'react';
import { Download, Save } from 'lucide-react';
import { QRThumb } from './QRThumb';
import { downloadQR } from './qrExport';
import { toast } from './Toast';
import styles from './MobileActionBar.module.css';

interface MobileActionBarProps {
  /** What the code encodes; the bar is hidden while empty. */
  payload: string;
  options: any;
  fileName: string;
  onSave: () => void;
  saving: boolean;
  saveLabel?: string;
  /** Tapping the thumbnail (e.g. scroll to the full preview). */
  onThumbClick?: () => void;
}

export function MobileActionBar({ payload, options, fileName, onSave, saving, saveLabel = 'Lưu', onThumbClick }: MobileActionBarProps) {
  const [downloading, setDownloading] = useState(false);
  if (!payload) return null;

  const download = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadQR(payload, options, 'png', fileName);
    } catch (err) {
      console.error('Lỗi khi tải mã: ', err);
      toast.error('Không tải được mã QR, vui lòng thử lại.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      data-mobile-action-bar
      role="region"
      aria-label="Thao tác nhanh với mã QR"
      className={`${styles.bar} fixed inset-x-0 bottom-0 z-[80] border-t border-[var(--border)]/70 bg-[var(--background)]/95 px-4 pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:hidden`}
    >
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <button
          type="button"
          onClick={onThumbClick}
          aria-label="Xem mã QR lớn"
          className="shrink-0 rounded-lg border border-[var(--border)] bg-white p-0.5"
        >
          <QRThumb data={payload} design={options} size={52} />
        </button>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--foreground)] px-3 text-[14px] font-semibold text-[var(--background)] disabled:opacity-60"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {downloading ? 'Đang tạo...' : 'Tải PNG'}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-[14px] font-semibold text-[var(--foreground)] disabled:opacity-60 dark:bg-[var(--surface)]"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Đang lưu...' : saveLabel}
        </button>
      </div>
    </div>
  );
}
