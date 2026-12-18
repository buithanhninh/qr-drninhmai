'use client';
// Live mini preview of the /vcard/{code} page inside a phone frame (same look, nothing clickable).
import { Building2, Cake, Globe, Mail, MapPin, MessageSquare, Phone, Share2, UserPlus } from 'lucide-react';
import { SocialIcon } from './SocialIcon';
import { THEME_COLORS, socialEntries, vcardAvatar, vcardFullName, vcardProducts, type VCardContent } from '@/utils/vcard';
import type { ReactNode } from 'react';

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const safeImage = (v: unknown) => {
  const s = str(v);
  return /^data:image\/(jpeg|jpg|png|webp);base64,/.test(s) || /^https?:\/\//i.test(s) ? s : null;
};

function themeOf(d: VCardContent) {
  const c = /^#[0-9a-f]{6}$/i.test(str(d.themeColor)) ? str(d.themeColor) : THEME_COLORS[0];
  const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return { color: c, text: lum > 0.45 ? '#0f172a' : '#ffffff' };
}

/** The card as it will look on a phone (375px layout scaled into the frame). */
export function VCardPreview({ data, width = 230, isDynamic = true }: { data: VCardContent; width?: number; isDynamic?: boolean }) {
  const d = data;
  const theme = themeOf(d);
  const name = vcardFullName(d) || str(d.company) || 'Họ và tên';
  const avatar = safeImage(vcardAvatar(d));
  const cover = safeImage(d.cover);
  const mobile = str(d.mobile) || str(d.phone);
  const email = str(d.email);
  const address = str(d.address);
  const website = str(d.website);
  const socials = socialEntries(d);
  const products = vcardProducts(d).slice(0, 4);
  const initials = (str(d.firstName) || str(d.lastName) || name).charAt(0).toUpperCase();
  const accentText = theme.text === '#ffffff' ? theme.color : '#0f172a';
  const bday = /^\d{4}-\d{2}-\d{2}$/.test(str(d.birthday)) ? str(d.birthday).split('-').reverse().slice(0, 2).join('/') : '';

  const quick = [
    mobile && { label: 'Gọi', icon: <Phone className="h-5 w-5" /> },
    (socials.some(s => s.key === 'zalo') || mobile) && { label: 'Zalo', icon: <SocialIcon network="zalo" className="h-6 w-6" /> },
    mobile && { label: 'Nhắn tin', icon: <MessageSquare className="h-5 w-5" /> },
    email && { label: 'Email', icon: <Mail className="h-5 w-5" /> },
    address && { label: 'Chỉ đường', icon: <MapPin className="h-5 w-5" /> },
  ].filter(Boolean).slice(0, 4) as { label: string; icon: ReactNode }[];

  const rows = [
    mobile && { icon: <Phone className="h-4 w-4" />, label: 'Di động', value: mobile },
    str(d.workPhone) && { icon: <Phone className="h-4 w-4" />, label: 'Cơ quan', value: str(d.workPhone) },
    email && { icon: <Mail className="h-4 w-4" />, label: 'Email', value: email },
    website && { icon: <Globe className="h-4 w-4" />, label: 'Website', value: website.replace(/^https?:\/\/(www\.)?/, '') },
    address && { icon: <MapPin className="h-4 w-4" />, label: 'Địa chỉ', value: address },
    str(d.company) && { icon: <Building2 className="h-4 w-4" />, label: 'Công ty', value: [str(d.company), str(d.department)].filter(Boolean).join(' · ') },
    bday && { icon: <Cake className="h-4 w-4" />, label: 'Sinh nhật', value: bday },
  ].filter(Boolean) as { icon: ReactNode; label: string; value: string }[];

  const zoom = (width - 16) / 375;

  return (
    <div className="mx-auto" style={{ width }} aria-label="Xem trước danh thiếp" role="img">
      <div className="rounded-[34px] border-[8px] border-slate-900 bg-slate-900 shadow-xl dark:border-slate-700">
        <div className="relative overflow-hidden rounded-[26px] bg-slate-100 dark:bg-slate-950" style={{ height: Math.round(width * 1.9) }}>
          <div className="pointer-events-none absolute left-1/2 top-1.5 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-slate-900" aria-hidden="true" />
          <div className="h-full select-none overflow-y-auto overscroll-contain scrollbar-hide" aria-hidden="true">
            <div style={{ width: 375, zoom }} className="pb-6">
              <article className="overflow-hidden bg-white dark:bg-slate-900">
                <div className="relative h-40" style={{ background: `linear-gradient(135deg, ${theme.color}, ${theme.color}bb)` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {cover && <img src={cover} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="relative px-6 pb-6 text-center">
                  <div className="-mt-14 flex justify-center">
                    {avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatar} alt="" className="h-28 w-28 rounded-full border-4 border-white bg-white object-cover shadow-md dark:border-slate-900" />
                    ) : (
                      <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white text-4xl font-bold shadow-md dark:border-slate-900" style={{ background: theme.color, color: theme.text }}>
                        {initials}
                      </div>
                    )}
                  </div>
                  <h1 className={`mt-3 text-[24px] font-bold leading-tight tracking-tight ${vcardFullName(d) || str(d.company) ? 'text-slate-900 dark:text-white' : 'text-slate-300 dark:text-slate-600'}`}>{name}</h1>
                  {(str(d.title) || str(d.department)) && (
                    <p className="mt-1 text-[15px] font-semibold" style={{ color: theme.text === '#ffffff' ? theme.color : '#334155' }}>
                      {[str(d.title), str(d.department)].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {str(d.company) && <p className="mt-0.5 text-[14px] text-slate-500 dark:text-slate-400">{str(d.company)}</p>}
                  {isDynamic && str(d.bio) && <p className="mx-auto mt-4 max-w-sm whitespace-pre-line text-[14px] leading-relaxed text-slate-600 dark:text-slate-300">{str(d.bio)}</p>}
                  {quick.length > 0 && (
                    <div className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${quick.length}, minmax(0, 1fr))` }}>
                      {quick.map(q => (
                        <span key={q.label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 py-3 text-[12px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: `${theme.color}1f`, color: accentText }}>{q.icon}</span>
                          {q.label}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-5 space-y-2.5">
                    <span className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-semibold" style={{ background: theme.color, color: theme.text }}>
                      <UserPlus className="h-5 w-5" /> Lưu vào danh bạ
                    </span>
                    <span className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 py-3 text-[14px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                      <Share2 className="h-4 w-4" /> Chia sẻ danh thiếp
                    </span>
                  </div>
                </div>

                {rows.length > 0 && (
                  <section className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                    {rows.map(r => (
                      <div key={r.label} className="flex items-center gap-3 px-2 py-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{r.icon}</span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block text-[11.5px] font-medium uppercase tracking-wide text-slate-400">{r.label}</span>
                          <span className="block break-words text-[14.5px] text-slate-800 dark:text-slate-100">{r.value}</span>
                        </span>
                      </div>
                    ))}
                  </section>
                )}

                {isDynamic && socials.length > 0 && (
                  <section className="border-t border-slate-100 px-5 py-5 dark:border-slate-800">
                    <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-slate-400">Mạng xã hội</h2>
                    <div className="grid grid-cols-2 gap-2.5">
                      {socials.map(s => (
                        <span key={s.key} className="flex items-center gap-2.5 rounded-2xl border border-slate-100 p-2.5 dark:border-slate-800">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: s.color }}><SocialIcon network={s.key} /></span>
                          <span className="min-w-0 text-left">
                            <span className="block text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">{s.label}</span>
                            <span className="block truncate text-[11.5px] text-slate-500">{s.value.replace(/^https?:\/\/(www\.)?/, '')}</span>
                          </span>
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {isDynamic && products.length > 0 && (
                  <section className="border-t border-slate-100 px-5 py-5 dark:border-slate-800">
                    <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-slate-400">{str(d.productsTitle) || 'Sản phẩm & dịch vụ'}</h2>
                    <div className="grid grid-cols-2 gap-3">
                      {products.map((p, i) => {
                        const img = safeImage(p.image);
                        return (
                          <div key={i}>
                            <div className="aspect-square w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                              {img ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={img} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full items-center justify-center text-3xl font-bold" style={{ color: theme.color }}>{str(p.name).charAt(0)}</div>
                              )}
                            </div>
                            <div className="mt-2 text-left">
                              <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100">{str(p.name)}</div>
                              {str(p.price) && <div className="mt-0.5 text-[13px] font-bold" style={{ color: accentText }}>{str(p.price)}</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11.5px] text-[var(--muted)]">
        {isDynamic ? 'Trang người quét sẽ thấy' : 'Mã tĩnh: điện thoại mở thẳng danh bạ, không có trang này'}
      </p>
    </div>
  );
}
