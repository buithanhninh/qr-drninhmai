import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Building2, Cake, Globe, Mail, MapPin, MessageSquare, Phone, ExternalLink } from 'lucide-react';
import { SocialIcon } from '@/components/vcard/SocialIcon';
import { THEME_COLORS, socialEntries, vcardAvatar, vcardFullName, vcardProducts, type VCardContent } from '@/utils/vcard';
import { getCard } from './cardData';
import { CopyValue, SaveContactButton, ShareButton } from './CardActions';

type Props = { params: Promise<{ shortCode: string }> };

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const safeLink = (v: unknown) => {
  const s = str(v);
  if (!s) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shortCode } = await params;
  const d = await getCard(shortCode);
  if (!d) return { title: 'Không tìm thấy danh thiếp' };
  const name = vcardFullName(d) || str(d.company) || 'Danh thiếp';
  const sub = [str(d.title), str(d.company)].filter(Boolean).join(' · ');
  return {
    title: `${name}${sub ? ` – ${sub}` : ''}`,
    description: str(d.bio).slice(0, 160) || `Danh thiếp số của ${name}. Lưu liên hệ chỉ với một chạm.`,
    robots: { index: false, follow: false },
  };
}

export default async function VCardPage({ params }: Props) {
  const { shortCode } = await params;
  const d = await getCard(shortCode);
  if (!d) notFound();

  const theme = themeOf(d);
  const name = vcardFullName(d) || str(d.company) || 'Danh thiếp';
  const avatar = safeImage(vcardAvatar(d));
  const cover = safeImage(d.cover);
  const mobile = str(d.mobile) || str(d.phone);
  const workPhone = str(d.workPhone);
  const email = str(d.email);
  const email2 = str(d.email2);
  const website = safeLink(d.website);
  const address = str(d.address);
  const bday = /^\d{4}-\d{2}-\d{2}$/.test(str(d.birthday)) ? str(d.birthday).split('-').reverse().slice(0, 2).join('/') : '';
  const socials = socialEntries(d);
  const zalo = socials.find(s => s.key === 'zalo');
  const products = vcardProducts(d);
  const initials = (str(d.firstName) || str(d.lastName) || name).charAt(0).toUpperCase();

  const quick = [
    mobile && { label: 'Gọi', href: `tel:${mobile.replace(/[^\d+]/g, '')}`, icon: <Phone className="h-5 w-5" /> },
    (zalo?.url || mobile) && { label: 'Zalo', href: zalo?.url || `https://zalo.me/${mobile.replace(/[^\d]/g, '')}`, icon: <SocialIcon network="zalo" className="h-6 w-6" /> },
    mobile && { label: 'Nhắn tin', href: `sms:${mobile.replace(/[^\d+]/g, '')}`, icon: <MessageSquare className="h-5 w-5" /> },
    email && { label: 'Email', href: `mailto:${email}`, icon: <Mail className="h-5 w-5" /> },
    address && { label: 'Chỉ đường', href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, icon: <MapPin className="h-5 w-5" /> },
  ].filter(Boolean).slice(0, 4) as { label: string; href: string; icon: React.ReactNode }[];

  const rows = [
    mobile && { icon: <Phone className="h-4 w-4" />, label: 'Di động', value: mobile, href: `tel:${mobile.replace(/[^\d+]/g, '')}` },
    workPhone && { icon: <Phone className="h-4 w-4" />, label: 'Cơ quan', value: workPhone, href: `tel:${workPhone.replace(/[^\d+]/g, '')}` },
    email && { icon: <Mail className="h-4 w-4" />, label: 'Email', value: email, href: `mailto:${email}` },
    email2 && { icon: <Mail className="h-4 w-4" />, label: 'Email cá nhân', value: email2, href: `mailto:${email2}` },
    website && { icon: <Globe className="h-4 w-4" />, label: 'Website', value: website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), href: website },
    address && { icon: <MapPin className="h-4 w-4" />, label: 'Địa chỉ', value: address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` },
    str(d.company) && { icon: <Building2 className="h-4 w-4" />, label: 'Công ty', value: [str(d.company), str(d.department)].filter(Boolean).join(' · ') },
    bday && { icon: <Cake className="h-4 w-4" />, label: 'Sinh nhật', value: bday },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string; href?: string }[];

  return (
    <div data-card-page className="min-h-screen bg-slate-100 pb-10 dark:bg-slate-950" style={{ backgroundImage: `linear-gradient(180deg, ${theme.color}22 0, transparent 420px)` }}>
      <div className="mx-auto w-full max-w-[440px] sm:pt-8">
        <article className="overflow-hidden bg-white shadow-xl shadow-slate-900/5 dark:bg-slate-900 sm:rounded-[28px]">
          {/* Cover */}
          <div className="relative h-40" style={{ background: `linear-gradient(135deg, ${theme.color}, ${theme.color}bb)` }}>
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="h-full w-full object-cover" />
            )}
          </div>

          {/* Identity */}
          <div className="relative px-6 pb-6 text-center">
            <div className="-mt-14 flex justify-center">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt={name} className="h-28 w-28 rounded-full border-4 border-white bg-white object-cover shadow-md dark:border-slate-900" />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white text-4xl font-bold shadow-md dark:border-slate-900" style={{ background: theme.color, color: theme.text }}>
                  {initials}
                </div>
              )}
            </div>
            <h1 className="mt-3 text-[24px] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">{name}</h1>
            {(str(d.title) || str(d.department)) && (
              <p className="mt-1 text-[15px] font-semibold" style={{ color: theme.text === '#ffffff' ? theme.color : '#334155' }}>
                {[str(d.title), str(d.department)].filter(Boolean).join(' · ')}
              </p>
            )}
            {str(d.company) && <p className="mt-0.5 text-[14px] text-slate-500 dark:text-slate-400">{str(d.company)}</p>}
            {str(d.bio) && <p className="mx-auto mt-4 max-w-sm whitespace-pre-line text-[14px] leading-relaxed text-slate-600 dark:text-slate-300">{str(d.bio)}</p>}

            {quick.length > 0 && (
              <div className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${quick.length}, minmax(0, 1fr))` }}>
                {quick.map(q => (
                  <a key={q.label} href={q.href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 py-3 text-[12px] font-semibold text-slate-700 transition active:scale-95 dark:bg-slate-800 dark:text-slate-200">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: `${theme.color}1f`, color: theme.text === '#ffffff' ? theme.color : '#0f172a' }}>{q.icon}</span>
                    {q.label}
                  </a>
                ))}
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              <SaveContactButton shortCode={shortCode} color={theme.color} textColor={theme.text} autoSave={d.autoSave !== 'off'} />
              <ShareButton title={name} />
            </div>
          </div>

          {/* Contact details */}
          {rows.length > 0 && (
            <section className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
              {rows.map(r => {
                const inner = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{r.icon}</span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-[11.5px] font-medium uppercase tracking-wide text-slate-400">{r.label}</span>
                      <span className="block break-words text-[14.5px] text-slate-800 dark:text-slate-100">{r.value}</span>
                    </span>
                  </>
                );
                return r.href ? (
                  <a key={r.label} href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60">{inner}</a>
                ) : (
                  <div key={r.label} className="flex items-center gap-3 px-2 py-2.5">{inner}</div>
                );
              })}
            </section>
          )}

          {/* Social networks */}
          {socials.length > 0 && (
            <section className="border-t border-slate-100 px-5 py-5 dark:border-slate-800">
              <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-slate-400">Mạng xã hội</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {socials.map(s => {
                  const body = (
                    <>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: s.color }}><SocialIcon network={s.key} /></span>
                      <span className="min-w-0 text-left">
                        <span className="block text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">{s.label}</span>
                        <span className="block truncate text-[11.5px] text-slate-500">{s.value.replace(/^https?:\/\/(www\.)?/, '')}</span>
                      </span>
                    </>
                  );
                  const cls = 'flex items-center gap-2.5 rounded-2xl border border-slate-100 p-2.5 transition active:scale-[0.98] dark:border-slate-800';
                  return s.url ? (
                    <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
                  ) : (
                    <CopyValue key={s.key} value={s.value} label={`${s.label} ID`} className={`${cls} flex-wrap`}>{body}</CopyValue>
                  );
                })}
              </div>
            </section>
          )}

          {/* Products */}
          {products.length > 0 && (
            <section className="border-t border-slate-100 px-5 py-5 dark:border-slate-800">
              <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-slate-400">{str(d.productsTitle) || 'Sản phẩm & dịch vụ'}</h2>
              <div className="grid grid-cols-2 gap-3">
                {products.map((p, i) => {
                  const img = safeImage(p.image);
                  const link = safeLink(p.url);
                  const body = (
                    <>
                      <div className="aspect-square w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt={str(p.name)} className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-3xl font-bold" style={{ color: theme.color }}>{str(p.name).charAt(0)}</div>
                        )}
                      </div>
                      <div className="mt-2 text-left">
                        <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-slate-800 dark:text-slate-100">{str(p.name)}</div>
                        {str(p.price) && <div className="mt-0.5 text-[13px] font-bold" style={{ color: theme.text === '#ffffff' ? theme.color : '#0f172a' }}>{str(p.price)}</div>}
                        {str(p.description) && <div className="mt-0.5 line-clamp-3 text-[12px] leading-snug text-slate-500">{str(p.description)}</div>}
                        {link && <div className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-slate-700 dark:text-slate-300">Xem chi tiết <ExternalLink className="h-3 w-3" /></div>}
                      </div>
                    </>
                  );
                  return link ? (
                    <a key={i} href={link} target="_blank" rel="noopener noreferrer" className="block">{body}</a>
                  ) : (
                    <div key={i}>{body}</div>
                  );
                })}
              </div>
            </section>
          )}

          {zalo && mobile && (
            <p className="border-t border-slate-100 px-6 py-4 text-center text-[12px] leading-relaxed text-slate-500 dark:border-slate-800">
              Để kết bạn Zalo: bấm nút <b>Zalo</b> ở trên → <b>Kết bạn</b>. Số {mobile} cũng được lưu kèm khi bạn lưu danh bạ, Zalo sẽ tự gợi ý kết bạn từ danh bạ.
            </p>
          )}
        </article>

        <p className="mt-6 text-center text-[12px] text-slate-400">
          Danh thiếp số tạo miễn phí tại{' '}
          <Link href="/?type=VCARD" className="font-semibold text-slate-500 underline-offset-2 hover:underline">QR.DrNinhMai</Link>
        </p>
      </div>
    </div>
  );
}

