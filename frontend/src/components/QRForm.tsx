import { useId, useState, type ReactNode } from 'react';
import { parseAppleId, parseAndroidPackage } from '@/utils/appLink';
import { DRIVE_SCOPE, getGoogleAccessToken, useGoogleAccess } from '@/utils/googleAccess';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { VCardForm } from './vcard/VCardForm';
import { toast } from './Toast';
import { normalizeHttpUrl, URL_TYPES, type QRErrors } from '@/utils/qrPayload';

interface QRFormProps {
  type: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- form content is free-form JSON
  data: any;
  onChange: (key: string, value: string) => void;
  /** Field -> Vietnamese error message, shown under the field. */
  errors?: QRErrors;
  /** Static or dynamic code (some forms adapt their hints). */
  isDynamic?: boolean;
  /** Lets a form suggest switching to a dynamic code (e.g. a vCard too big for a static code). */
  onRequestDynamic?: () => void;
}

const inputClass = 'apple-input';
const labelClass = 'block text-[13px] font-medium text-[var(--muted)] mb-1.5';

/** Props a control needs to be bound to its label, hint and error. */
interface ControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

/** Label + control + hint + error, all bound with ids (screen readers read the label, hint and error). */
function Field({ label, optional, error, hint, children }: {
  label: ReactNode;
  optional?: boolean;
  error?: string;
  hint?: ReactNode;
  children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {optional && <span className="font-normal"> (tuỳ chọn)</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && !error && <div id={hintId} className="mt-1.5 text-[12px]">{hint}</div>}
      {error && <p id={errorId} className="mt-1.5 text-[12px] text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </div>
  );
}

/** "✓ Sẽ mở: https://…" under a link field, once what was typed is a valid web address. */
function opensHint(value: unknown): ReactNode {
  const url = normalizeHttpUrl(value);
  if (!url) return null;
  return (
    <p className="flex min-w-0 gap-1 text-emerald-700 dark:text-emerald-400">
      <span aria-hidden="true">✓</span>
      <span className="min-w-0 break-all">Sẽ mở: <span className="font-medium">{url}</span></span>
    </p>
  );
}

const urlInputProps = {
  type: 'text',
  inputMode: 'url' as const,
  autoComplete: 'url',
  autoCapitalize: 'off',
  autoCorrect: 'off',
  spellCheck: false,
};

const URL_LABELS: Record<string, string> = {
  YOUTUBE: 'Đường dẫn YouTube',
  INSTAGRAM: 'Đường dẫn Instagram',
  FACEBOOK: 'Đường dẫn Facebook',
  TIKTOK: 'Đường dẫn TikTok',
  PAYPAL: 'Đường dẫn PayPal',
  MAPS: 'Đường dẫn Google Maps',
  TELEGRAM: 'Link Telegram',
  LINKEDIN: 'Đường dẫn LinkedIn',
  SPOTIFY: 'Đường dẫn Spotify',
  GOOGLEDOC: 'Link Google Docs',
  SHEETS: 'Link bảng tính',
  FORMS: 'Link biểu mẫu',
  MENU: 'Link thực đơn',
  REVIEW: 'Link trang đánh giá',
  BOOKING: 'Link đặt lịch',
};

const CATEGORIES: [string, string][] = [
  ['automotive', 'Ô tô & xe máy'],
  ['books', 'Sách & văn học'],
  ['business', 'Kinh doanh & tài chính'],
  ['careers', 'Việc làm'],
  ['education', 'Giáo dục'],
  ['events', 'Sự kiện & điểm đến'],
  ['family', 'Gia đình'],
  ['fine-art', 'Nghệ thuật'],
  ['food', 'Ẩm thực'],
  ['health', 'Sống khoẻ'],
  ['hobbies', 'Sở thích'],
  ['home', 'Nhà cửa & vườn'],
  ['medical', 'Y tế'],
  ['movies', 'Phim ảnh'],
  ['music', 'Âm nhạc'],
  ['news', 'Tin tức & thời sự'],
  ['finance', 'Tài chính cá nhân'],
  ['pets', 'Thú cưng'],
  ['pop-culture', 'Văn hoá đại chúng'],
  ['real-estate', 'Bất động sản'],
  ['religion', 'Tôn giáo & tâm linh'],
  ['science', 'Khoa học'],
  ['shopping', 'Mua sắm'],
  ['sports', 'Thể thao'],
  ['fashion', 'Thời trang'],
  ['technology', 'Công nghệ'],
  ['television', 'Truyền hình'],
  ['travel', 'Du lịch'],
  ['gaming', 'Trò chơi'],
];

/** Uploads a file to the visitor's Google Drive and returns a public view link. */
async function uploadToDrive(file: File, token: string, onAuthError: () => void): Promise<string | null> {
  const auth = { Authorization: `Bearer ${token}` };
  const metaRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, mimeType: file.type }),
  });
  if (!metaRes.ok) {
    if (metaRes.status === 401 || metaRes.status === 403) onAuthError();
    throw new Error('drive-meta');
  }
  const { id: fileId } = await metaRes.json();
  const upload = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': file.type },
    body: file,
  });
  if (!upload.ok) throw new Error('drive-upload');
  await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'anyone', role: 'reader' }),
  });
  const finalRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=webViewLink`, { headers: auth });
  const finalObj = await finalRes.json();
  return typeof finalObj.webViewLink === 'string' ? finalObj.webViewLink : null;
}

function WifiPassword({ data, onChange, error }: { data: QRFormProps['data']; onChange: QRFormProps['onChange']; error?: string }) {
  const [show, setShow] = useState(false);
  const noPass = data.encryption === 'nopass';
  return (
    <Field label="Mật khẩu" error={error}>
      {(p) => (
        <div className="relative">
          <input
            {...p}
            value={data.password || ''}
            onChange={(e) => onChange('password', e.target.value)}
            type={show ? 'text' : 'password'}
            disabled={noPass}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className={`${inputClass} !pr-11`}
          />
          <button
            type="button"
            onClick={() => setShow(v => !v)}
            disabled={noPass}
            aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={show}
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      )}
    </Field>
  );
}

export function QRForm({ type, data, onChange, errors = {}, isDynamic = false, onRequestDynamic }: QRFormProps) {
  // Drive access is asked for only when the visitor wants to upload a file.
  const drive = useGoogleAccess(DRIVE_SCOPE);
  const reduceMotion = useReducedMotion();
  const isLinkType = URL_TYPES.has(type) && type !== 'PDF' && type !== 'IMAGE' && type !== 'PNG' && type !== 'FILE';

  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-2xl p-4 sm:p-5 lg:p-6 border border-[var(--border)]/40">
      <h3 className="text-[17px] font-semibold mb-4 text-[var(--foreground)]">Nhập dữ liệu</h3>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={type}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {isLinkType && (
            <Field label={URL_LABELS[type] ?? 'URL đích'} error={errors.url} hint={opensHint(data.url)}>
              {(p) => (
                <input
                  {...p}
                  {...urlInputProps}
                  value={data.url || ''}
                  onChange={(e) => onChange('url', e.target.value)}
                  onBlur={(e) => {
                    // "google.com" -> "https://google.com" once the visitor leaves the field.
                    const fixed = normalizeHttpUrl(e.target.value);
                    if (fixed && fixed !== e.target.value) onChange('url', fixed);
                  }}
                  enterKeyHint="done"
                  placeholder="VD: google.com hoặc https://..."
                  className={inputClass}
                />
              )}
            </Field>
          )}

          {type === 'STORE' && (() => {
            const appleId = parseAppleId(data.iosUrl);
            const pkg = parseAndroidPackage(data.androidUrl);
            const hint = (raw: string | undefined, ok: boolean, okText: string, badText: string) =>
              raw ? (
                <p className={ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>{ok ? okText : badText}</p>
              ) : null;
            return (
              <div className="space-y-3">
                <p className="text-[12px] leading-relaxed text-[var(--muted)] bg-[var(--surface)] rounded-xl px-3 py-2">
                  Một mã QR duy nhất: iPhone/iPad mở App Store, Android mở Google Play, máy tính hiển thị cả hai nút tải.
                </p>
                <Field label="Tên ứng dụng" optional>
                  {(p) => <input {...p} value={data.appName || ''} onChange={(e) => onChange('appName', e.target.value)} autoComplete="off" placeholder="VD: QR DrNinhMai" className={inputClass} />}
                </Field>
                <Field label="Link App Store (iOS)" hint={hint(data.iosUrl, !!appleId, `✓ Apple ID: ${appleId}`, 'Không nhận ra link App Store (cần dạng apps.apple.com/.../id123456789)')}>
                  {(p) => <input {...p} {...urlInputProps} value={data.iosUrl || ''} onChange={(e) => onChange('iosUrl', e.target.value)} placeholder="https://apps.apple.com/vn/app/.../id123456789" className={inputClass} />}
                </Field>
                <Field label="Link Google Play (Android)" hint={hint(data.androidUrl, !!pkg, `✓ Package: ${pkg}`, 'Không nhận ra link Google Play (cần dạng play.google.com/store/apps/details?id=...)')}>
                  {(p) => <input {...p} {...urlInputProps} value={data.androidUrl || ''} onChange={(e) => onChange('androidUrl', e.target.value)} placeholder="https://play.google.com/store/apps/details?id=com.example.app" className={inputClass} />}
                </Field>
                <Field label="Website dự phòng cho máy tính (chỉ mã QR động)" optional hint={opensHint(data.fallbackUrl)}>
                  {(p) => <input {...p} {...urlInputProps} value={data.fallbackUrl || ''} onChange={(e) => onChange('fallbackUrl', e.target.value)} placeholder="https://..." className={inputClass} />}
                </Field>
              </div>
            );
          })()}

          {type === 'TEXT' && (
            <Field label="Nội dung văn bản" error={errors.text} hint={<span className="text-[var(--muted)]">{String(data.text || '').length} ký tự{String(data.text || '').length > 300 ? ' · văn bản dài làm mã dày, khó quét hơn' : ''}</span>}>
              {(p) => (
                <textarea
                  {...p}
                  value={data.text || ''}
                  onChange={(e) => onChange('text', e.target.value)}
                  placeholder="Nhập nội dung bất kỳ..."
                  rows={4}
                  className={`${inputClass} resize-y`}
                />
              )}
            </Field>
          )}

          {(type === 'PHONE' || type === 'WHATSAPP' || type === 'SMS') && (
            <div className="space-y-3">
              <Field label={type === 'SMS' ? 'Gửi tới số' : 'Số điện thoại'} error={errors.phone}>
                {(p) => <input {...p} value={data.phone || ''} onChange={(e) => onChange('phone', e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="VD: 0912 345 678 hoặc +84912..." className={inputClass} />}
              </Field>
              {type !== 'PHONE' && (
                <Field label={type === 'SMS' ? 'Nội dung tin nhắn' : 'Tin nhắn soạn sẵn'} optional>
                  {(p) => <textarea {...p} value={data.message || ''} onChange={(e) => onChange('message', e.target.value)} placeholder="Xin chào..." rows={2} className={`${inputClass} resize-y`} />}
                </Field>
              )}
            </div>
          )}

          {type === 'EMAIL' && (
            <div className="space-y-3">
              <Field label="Email người nhận" error={errors.email}>
                {(p) => <input {...p} value={data.email || ''} onChange={(e) => onChange('email', e.target.value)} type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} placeholder="hi@example.com" className={inputClass} />}
              </Field>
              <Field label="Tiêu đề" optional>
                {(p) => <input {...p} value={data.subject || ''} onChange={(e) => onChange('subject', e.target.value)} type="text" autoComplete="off" className={inputClass} />}
              </Field>
              <Field label="Nội dung" optional>
                {(p) => <textarea {...p} value={data.message || ''} onChange={(e) => onChange('message', e.target.value)} rows={3} className={`${inputClass} resize-y`} />}
              </Field>
            </div>
          )}

          {type === 'WIFI' && (
            <div className="space-y-3">
              <Field label="Tên mạng (SSID)" error={errors.ssid}>
                {(p) => <input {...p} value={data.ssid || ''} onChange={(e) => onChange('ssid', e.target.value)} type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} className={inputClass} />}
              </Field>
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <Field label="Bảo mật">
                  {(p) => (
                    <select {...p} value={data.encryption || 'WPA'} onChange={(e) => onChange('encryption', e.target.value)} className={inputClass}>
                      <option value="WPA">WPA/WPA2/WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Không có mật khẩu</option>
                    </select>
                  )}
                </Field>
                <WifiPassword data={data} onChange={onChange} error={errors.password} />
              </div>
            </div>
          )}

          {type === 'VCARD' && <VCardForm data={data} onChange={onChange} isDynamic={isDynamic} onRequestDynamic={onRequestDynamic} />}

          {(type === 'PDF' || type === 'IMAGE') && (
            <div className="p-5 sm:p-6 border border-dashed border-[var(--border)] rounded-2xl text-center">
              <div className="text-[var(--muted)] mb-4 text-sm font-medium">Tải tệp lên Google Drive của bạn, mã QR sẽ mở tệp đó</div>
              {!data.url ? (
                drive.token ? (
                  <label className="cursor-pointer apple-btn apple-btn-primary">
                    Chọn tệp {type === 'PDF' ? 'PDF' : 'ảnh'}
                    <input
                      type="file"
                      accept={type === 'PDF' ? '.pdf,application/pdf' : 'image/*'}
                      className="sr-only"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const token = getGoogleAccessToken(DRIVE_SCOPE);
                        if (!token) {
                          drive.reset();
                          toast.warning('Phiên kết nối Google Drive đã hết hạn, vui lòng bấm "Kết nối Google Drive" lại.');
                          return;
                        }
                        onChange('uploading', 'true');
                        try {
                          const link = await uploadToDrive(file, token, drive.reset);
                          if (link) {
                            onChange('url', link);
                            toast.success('Đã tải tệp lên Google Drive.');
                          } else {
                            toast.error('Đã tải lên nhưng không lấy được link chia sẻ.');
                          }
                        } catch {
                          toast.error('Lỗi Google Drive. Vui lòng kết nối lại Google Drive rồi thử lại.');
                        }
                        onChange('uploading', 'false');
                      }}
                    />
                  </label>
                ) : (
                  <button type="button" onClick={drive.connect} className="apple-btn apple-btn-primary">
                    Kết nối Google Drive để chọn tệp
                  </button>
                )
              ) : (
                <div className="text-[var(--green)] font-medium flex flex-col items-center">
                  <span className="text-2xl mb-2" aria-hidden="true">✓</span>
                  Tệp đã tải lên thành công
                  <span className="text-xs text-[var(--muted)] mt-2 break-all">{data.url}</span>
                  <button type="button" onClick={() => onChange('url', '')} className="mt-3 min-h-11 px-3 text-xs text-red-600 hover:underline">Xoá tệp</button>
                </div>
              )}
              {drive.error && <div className="mt-3 text-xs text-red-600">{drive.error}</div>}
              {errors.url && <p className="mt-1.5 text-[12px] text-red-600 dark:text-red-400" role="alert">{errors.url}</p>}
              {data.uploading === 'true' && (
                <div className="mt-4 text-sm text-[var(--accent)] motion-safe:animate-pulse font-medium" role="status">Đang tải lên...</div>
              )}
            </div>
          )}

          {errors._form && (
            <p className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 px-3 py-2 text-[13px] text-amber-700 dark:text-amber-300" role="alert">{errors._form}</p>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Optional Fields */}
      <div className="mt-5 pt-5 border-t border-[var(--border)]/30 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Tên mã QR" optional>
          {(p) => (
            <input
              {...p}
              value={data.qrName || ''}
              onChange={(e) => onChange('qrName', e.target.value)}
              type="text"
              autoComplete="off"
              placeholder="VD: Poster A tầng 3, Menu nhà hàng..."
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Danh mục" optional>
          {(p) => (
            <select {...p} value={data.category || ''} onChange={(e) => onChange('category', e.target.value)} className={inputClass}>
              <option value="">Chưa phân loại</option>
              {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        </Field>
      </div>
    </div>
  );
}
