import { parseAppleId, parseAndroidPackage } from '@/utils/appLink';
import { DRIVE_SCOPE, getGoogleAccessToken, useGoogleAccess } from '@/utils/googleAccess';
import { motion, AnimatePresence } from 'framer-motion';

interface QRFormProps {
  type: string;
  data: any;
  onChange: (key: string, value: string) => void;
}

const inputClass = "apple-input";
const labelClass = "block text-[13px] font-medium text-[var(--muted)] mb-1.5";

export function QRForm({ type, data, onChange }: QRFormProps) {
  // Drive access is asked for only when the visitor wants to upload a file.
  const drive = useGoogleAccess(DRIVE_SCOPE);
  return (
    <div className="bg-white dark:bg-[var(--surface)] rounded-2xl p-5 lg:p-6 border border-[var(--border)]/40">
      <h3 className="text-[17px] font-semibold mb-5 text-[var(--foreground)]">Nhập dữ liệu</h3>
      <AnimatePresence mode="wait">
        <motion.div
          key={type}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {['URL', 'MAPS', 'YOUTUBE', 'BOOKING', 'INSTAGRAM', 'FACEBOOK', 'TELEGRAM', 'LINKLIST', 'MULTIURL', 'TIKTOK', 'VIDEO', 'FORMS', 'PCR', 'TWITTER', 'SNAPCHAT', 'SPOTIFY', 'GOOGLEDOC', 'REVIEW', 'SHEETS', 'PAYMENT', 'LOGO', 'OFFICE365', 'SHAPED', 'PAYPAL', 'ETSY', 'LINKEDIN', 'CRYPTO', 'CALENDAR', 'SOCIAL', 'REDDIT', 'MENU', 'TICKETS', 'EXCEL', 'VENMO', 'AMAZON', '2DBARCODE', 'UPI', 'ATTENDANCE', 'WECHAT', 'LINE', 'KAKAOTALK'].includes(type) && (
            <div>
              <label className={labelClass}>
                {type === 'YOUTUBE' ? 'Đường dẫn YouTube' : 
                 type === 'INSTAGRAM' ? 'Đường dẫn Instagram' : 
                 type === 'FACEBOOK' ? 'Đường dẫn Facebook' :
                 type === 'TIKTOK' ? 'Đường dẫn TikTok' :
                 type === 'PAYPAL' ? 'Đường dẫn PayPal' :
                 type === 'MAPS' ? 'Đường dẫn Google Maps' :
                 type === 'TELEGRAM' ? 'Link Telegram' :
                 'URL đích'}
              </label>
              <input 
                value={data.url || ''}
                onChange={(e) => onChange('url', e.target.value)}
                type="url" 
                placeholder="https://..." 
                className={inputClass}
              />
            </div>
          )}

          {type === 'STORE' && (() => {
            const appleId = parseAppleId(data.iosUrl);
            const pkg = parseAndroidPackage(data.androidUrl);
            const hint = (raw: string | undefined, ok: boolean, okText: string, badText: string) =>
              raw ? (
                <p className={`mt-1 text-[12px] ${ok ? 'text-emerald-600' : 'text-amber-600'}`}>{ok ? okText : badText}</p>
              ) : null;
            return (
              <div className="space-y-3">
                <p className="text-[12px] leading-relaxed text-[var(--muted)] bg-[var(--surface)] rounded-xl px-3 py-2">
                  Một mã QR duy nhất: iPhone/iPad mở App Store, Android mở Google Play, máy tính hiển thị cả hai nút tải.
                </p>
                <div>
                  <label className={labelClass}>Tên ứng dụng (tuỳ chọn)</label>
                  <input value={data.appName || ''} onChange={(e) => onChange('appName', e.target.value)} placeholder="VD: QR DrNinhMai" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Link App Store (iOS)</label>
                  <input value={data.iosUrl || ''} onChange={(e) => onChange('iosUrl', e.target.value)} type="url" placeholder="https://apps.apple.com/vn/app/.../id123456789" className={inputClass} />
                  {hint(data.iosUrl, !!appleId, `✓ Apple ID: ${appleId}`, 'Không nhận ra link App Store (cần dạng apps.apple.com/.../id123456789)')}
                </div>
                <div>
                  <label className={labelClass}>Link Google Play (Android)</label>
                  <input value={data.androidUrl || ''} onChange={(e) => onChange('androidUrl', e.target.value)} type="url" placeholder="https://play.google.com/store/apps/details?id=com.example.app" className={inputClass} />
                  {hint(data.androidUrl, !!pkg, `✓ Package: ${pkg}`, 'Không nhận ra link Google Play (cần dạng play.google.com/store/apps/details?id=...)')}
                </div>
                <div>
                  <label className={labelClass}>Website dự phòng cho máy tính (tuỳ chọn, chỉ mã QR động)</label>
                  <input value={data.fallbackUrl || ''} onChange={(e) => onChange('fallbackUrl', e.target.value)} type="url" placeholder="https://..." className={inputClass} />
                </div>
              </div>
            );
          })()}

          {['TEXT'].includes(type) && (
            <div>
              <label className={labelClass}>Nội dung văn bản</label>
              <textarea 
                value={data.text || ''}
                onChange={(e) => onChange('text', e.target.value)}
                placeholder="Nhập nội dung bất kỳ..." 
                rows={4}
                className={`${inputClass} resize-none`}
              />
            </div>
          )}

          {['PHONE', 'WHATSAPP'].includes(type) && (
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Số điện thoại</label>
                <input value={data.phone || ''} onChange={(e) => onChange('phone', e.target.value)} type="tel" placeholder="+849..." className={inputClass} />
              </div>
              {type === 'WHATSAPP' && (
                <div>
                  <label className={labelClass}>Tin nhắn đi kèm</label>
                  <textarea value={data.message || ''} onChange={(e) => onChange('message', e.target.value)} placeholder="Xin chào..." rows={2} className={`${inputClass} resize-none`} />
                </div>
              )}
            </div>
          )}

          {['SMS'].includes(type) && (
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Số tới</label>
                <input value={data.phone || ''} onChange={(e) => onChange('phone', e.target.value)} type="tel" placeholder="+849..." className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Nội dung SMS</label>
                <textarea value={data.message || ''} onChange={(e) => onChange('message', e.target.value)} placeholder="..." rows={2} className={`${inputClass} resize-none`} />
              </div>
            </div>
          )}

          {['EMAIL'].includes(type) && (
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Email người nhận</label>
                <input value={data.email || ''} onChange={(e) => onChange('email', e.target.value)} type="email" placeholder="hi@example.com" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Tiêu đề</label>
                <input value={data.subject || ''} onChange={(e) => onChange('subject', e.target.value)} type="text" className={inputClass} />
              </div>
              <div>
                <label className={labelClass}>Nội dung</label>
                <textarea value={data.message || ''} onChange={(e) => onChange('message', e.target.value)} rows={3} className={`${inputClass} resize-none`} />
              </div>
            </div>
          )}

          {type === 'WIFI' && (
            <div className="space-y-3">
              <div>
                <label className={labelClass}>Tên mạng (SSID)</label>
                <input 
                  value={data.ssid || ''}
                  onChange={(e) => onChange('ssid', e.target.value)}
                  type="text" 
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Bảo mật</label>
                  <select 
                    value={data.encryption || 'WPA'}
                    onChange={(e) => onChange('encryption', e.target.value)}
                    className={inputClass}
                  >
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Không có mật khẩu</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Mật khẩu</label>
                  <input 
                    value={data.password || ''}
                    onChange={(e) => onChange('password', e.target.value)}
                    type="password" 
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {type === 'VCARD' && (
            <div className="space-y-6">
              {/* Personal Info */}
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--foreground)] mb-3 pb-1 border-b border-[var(--border)]/40">Thông tin cá nhân</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className={labelClass}>Họ</label>
                    <input value={data.lastName || ''} onChange={(e) => onChange('lastName', e.target.value)} className={inputClass} placeholder="VD: Nguyễn Văn" />
                  </div>
                  <div>
                    <label className={labelClass}>Tên</label>
                    <input value={data.firstName || ''} onChange={(e) => onChange('firstName', e.target.value)} className={inputClass} placeholder="VD: An" />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Chức danh / Chuyên môn</label>
                  <input value={data.title || ''} onChange={(e) => onChange('title', e.target.value)} className={inputClass} placeholder="VD: Bác sĩ trưởng khoa" />
                </div>
                <div className="mt-3">
                    <label className={labelClass}>Ảnh đại diện (URL hoặc Tải lên)</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <input value={data.avatarUrl || ''} onChange={(e) => onChange('avatarUrl', e.target.value)} className={inputClass} placeholder="https://..." />
                        {drive.token ? (
                        <label className={`cursor-pointer px-4 border border-[var(--border)] rounded-xl hover:bg-[var(--surface)] transition whitespace-nowrap text-sm font-semibold flex items-center justify-center shrink-0 ${data.uploadingAvatar ? 'opacity-50' : ''}`}>
                            {data.uploadingAvatar ? 'Đang tải...' : '🖼️ Tải lên'}
                            <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                disabled={data.uploadingAvatar} 
                                onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const token = getGoogleAccessToken(DRIVE_SCOPE);
                                    if (!token) {
                                        drive.reset();
                                        alert('Phiên kết nối Google Drive đã hết hạn, vui lòng bấm "Kết nối Drive" lại.');
                                        return;
                                    }

                                    onChange('uploadingAvatar', 'true');
                                    try {
                                        // 1. Create file metadata
                                        const metaRes = await fetch('https://www.googleapis.com/drive/v3/files', {
                                            method: 'POST',
                                            headers: {
                                                'Authorization': `Bearer ${token}`,
                                                'Content-Type': 'application/json'
                                            },
                                            body: JSON.stringify({ name: file.name, mimeType: file.type })
                                        });
                                        
                                        if (!metaRes.ok) {
                                            if (metaRes.status === 401 || metaRes.status === 403) drive.reset();
                                            alert("Lỗi Drive. Vui lòng kết nối lại Google Drive.");
                                            onChange('uploadingAvatar', 'false');
                                            return;
                                        }

                                        const metaObj = await metaRes.json();
                                        const fileId = metaObj.id;

                                        // 2. Upload actual media content
                                        await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
                                            method: 'PATCH',
                                            headers: {
                                                'Authorization': `Bearer ${token}`,
                                                'Content-Type': file.type
                                            },
                                            body: file
                                        });

                                        // 3. Set public permissions
                                        await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
                                            method: 'POST',
                                            headers: {
                                                'Authorization': `Bearer ${token}`,
                                                'Content-Type': 'application/json'
                                            },
                                            body: JSON.stringify({ type: 'anyone', role: 'reader' })
                                        });

                                        // 4. Get the view link
                                        const finalRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=webViewLink`, {
                                            headers: { 'Authorization': `Bearer ${token}` }
                                        });
                                        const finalObj = await finalRes.json();

                                        if (finalObj.webViewLink) {
                                            onChange('avatarUrl', finalObj.webViewLink);
                                        } else {
                                            alert("Đã tải lên nhưng không lấy được link chia sẻ.");
                                        }
                                    } catch(err) {
                                        alert("Lỗi tải ảnh lên Google Drive: " + err);
                                    }
                                    onChange('uploadingAvatar', 'false');
                                }} 
                            />
                        </label>
                        ) : (
                            <button type="button" onClick={drive.connect} className="cursor-pointer px-4 py-2.5 border border-[var(--border)] rounded-xl hover:bg-[var(--surface)] transition whitespace-nowrap text-sm font-semibold flex items-center justify-center shrink-0" title="Cho phép lưu ảnh vào Google Drive của bạn">
                                🔗 Kết nối Drive để tải lên
                            </button>
                        )}
                    </div>
                </div>
              </div>

              {/* Contact Info */}
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--foreground)] mb-3 pb-1 border-b border-[var(--border)]/40">Liên hệ</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className={labelClass}>SĐT Di động</label>
                    <input value={data.mobile || data.phone || ''} onChange={(e) => onChange('mobile', e.target.value)} className={inputClass} type="tel" />
                  </div>
                  <div>
                    <label className={labelClass}>SĐT Cơ quan</label>
                    <input value={data.workPhone || ''} onChange={(e) => onChange('workPhone', e.target.value)} className={inputClass} type="tel" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Email</label>
                    <input value={data.email || ''} onChange={(e) => onChange('email', e.target.value)} className={inputClass} type="email" />
                  </div>
                  <div>
                    <label className={labelClass}>Trang web</label>
                    <input value={data.website || ''} onChange={(e) => onChange('website', e.target.value)} className={inputClass} type="url" />
                  </div>
                </div>
              </div>

              {/* Work & Details */}
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--foreground)] mb-3 pb-1 border-b border-[var(--border)]/40">Công việc & Địa chỉ</h4>
                <div className="mb-3">
                  <label className={labelClass}>Công ty / Tổ chức</label>
                  <input value={data.company || ''} onChange={(e) => onChange('company', e.target.value)} className={inputClass} />
                </div>
                <div className="mb-3">
                  <label className={labelClass}>Địa chỉ</label>
                  <input value={data.address || ''} onChange={(e) => onChange('address', e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Ghi chú</label>
                  <textarea value={data.notes || ''} onChange={(e) => onChange('notes', e.target.value)} className={`${inputClass} resize-none`} rows={2} />
                </div>
              </div>
            </div>
          )}

          {['PDF', 'IMAGE'].includes(type) && (
            <div className="p-6 border border-dashed border-[var(--border)] rounded-2xl text-center hover:bg-[var(--surface)] transition">
              <div className="text-[var(--muted)] mb-4 text-sm font-medium">Tải tệp lên Google Drive</div>
              {!data.url ? (
                drive.token ? (
                  <label className="cursor-pointer apple-btn apple-btn-primary">
                     Chọn tệp
                     <input 
                        type="file" 
                        accept={type === 'PDF' ? ".pdf" : "image/*"}
                        className="hidden" 
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if(!file) return;
                            
                            const token = getGoogleAccessToken(DRIVE_SCOPE);
                            if (!token) {
                                drive.reset();
                                alert('Phiên kết nối Google Drive đã hết hạn, vui lòng bấm "Kết nối Google Drive" lại.');
                                return;
                            }

                            onChange('uploading', 'true');
                            
                            try {
                                const metaRes = await fetch('https://www.googleapis.com/drive/v3/files', {
                                    method: 'POST',
                                    headers: {
                                        'Authorization': `Bearer ${token}`,
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({ name: file.name, mimeType: file.type })
                                });
                                
                                if (!metaRes.ok) {
                                    if (metaRes.status === 401 || metaRes.status === 403) drive.reset();
                                    alert("Lỗi Drive. Vui lòng kết nối lại Google Drive.");
                                    onChange('uploading', 'false');
                                    return;
                                }

                                const metaObj = await metaRes.json();
                                const fileId = metaObj.id;

                                await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
                                    method: 'PATCH',
                                    headers: {
                                        'Authorization': `Bearer ${token}`,
                                        'Content-Type': file.type
                                    },
                                    body: file
                                });

                                await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
                                    method: 'POST',
                                    headers: {
                                        'Authorization': `Bearer ${token}`,
                                        'Content-Type': 'application/json'
                                    },
                                    body: JSON.stringify({ type: 'anyone', role: 'reader' })
                                });

                                const finalRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=webViewLink`, {
                                    headers: { 'Authorization': `Bearer ${token}` }
                                });
                                const finalObj = await finalRes.json();

                                if (finalObj.webViewLink) {
                                    onChange('url', finalObj.webViewLink);
                                } else {
                                    alert("Đã tải lên nhưng không lấy được Link chia sẻ.");
                                }
                            } catch(err) {
                                alert("Lỗi kết nối Google Drive.");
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
                     <span className="text-2xl mb-2">✓</span>
                     Tệp đã tải lên thành công
                     <span className="text-xs text-[var(--muted)] mt-2 break-all">{data.url}</span>
                     <button onClick={() => onChange('url', '')} className="mt-3 text-xs text-[var(--red)] hover:underline">Xoá tệp</button>
                  </div>
              )}
              {drive.error && <div className="mt-3 text-xs text-[var(--red)]">{drive.error}</div>}
              {data.uploading === 'true' && (
                  <div className="mt-4 text-sm text-[var(--accent)] animate-pulse font-medium">Đang tải lên...</div>
              )}
            </div>
          )}

        </motion.div>
      </AnimatePresence>

      {/* Optional Fields */}
      <div className="mt-5 pt-5 border-t border-[var(--border)]/30 space-y-3">
        <div>
          <label className={labelClass}>Tên mã QR <span className="text-[var(--muted)] font-normal">(tuỳ chọn)</span></label>
          <input 
            value={data.qrName || ''}
            onChange={(e) => onChange('qrName', e.target.value)}
            type="text" 
            placeholder="VD: Poster A tầng 3, Menu nhà hàng..." 
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Danh mục <span className="text-[var(--muted)] font-normal">(tuỳ chọn)</span></label>
          <select 
            value={data.category || ''}
            onChange={(e) => onChange('category', e.target.value)}
            className={inputClass}
          >
            <option value="">Chưa phân loại</option>
            <option value="automotive">Automotive</option>
            <option value="books">Books and Literature</option>
            <option value="business">Business and Finance</option>
            <option value="careers">Careers</option>
            <option value="education">Education</option>
            <option value="events">Events and Attractions</option>
            <option value="family">Family and Relationships</option>
            <option value="fine-art">Fine Art</option>
            <option value="food">Food & Drink</option>
            <option value="health">Healthy Living</option>
            <option value="hobbies">Hobbies & Interests</option>
            <option value="home">Home & Garden</option>
            <option value="medical">Medical Health</option>
            <option value="movies">Movies</option>
            <option value="music">Music and Audio</option>
            <option value="news">News and Politics</option>
            <option value="finance">Personal Finance</option>
            <option value="pets">Pets</option>
            <option value="pop-culture">Pop Culture</option>
            <option value="real-estate">Real Estate</option>
            <option value="religion">Religion & Spirituality</option>
            <option value="science">Science</option>
            <option value="shopping">Shopping</option>
            <option value="sports">Sports</option>
            <option value="fashion">Style & Fashion</option>
            <option value="technology">Technology & Computing</option>
            <option value="television">Television</option>
            <option value="travel">Travel</option>
            <option value="gaming">Video Gaming</option>
          </select>
        </div>
      </div>
    </div>
  );
}
