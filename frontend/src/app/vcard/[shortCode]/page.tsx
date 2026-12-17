'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';

export default function VCardPage() {
    const params = useParams();
    const shortCode = params.shortCode;
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [avatarError, setAvatarError] = useState(false);

    useEffect(() => {
        if (!shortCode) return;
        fetch(`/api/q/data/${shortCode}`)
            .then(res => {
                if (!res.ok) throw new Error('Not found');
                return res.json();
            })
            .then(json => {
                setData(json);
                setLoading(false);
            })
            .catch(() => {
                setError(true);
                setLoading(false);
            });
    }, [shortCode]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--background)]">
                <div data-page-shell className="app-page-shell min-h-screen flex items-center justify-center">
                    <div className="animate-pulse flex flex-col items-center">
                       <div className="w-24 h-24 bg-[var(--surface-raised)] rounded-full mb-4"></div>
                       <div className="h-4 bg-[var(--surface-raised)] w-32 rounded mb-2"></div>
                       <div className="h-3 bg-[var(--surface-raised)] w-24 rounded"></div>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="min-h-screen bg-[var(--background)]">
                <div data-page-shell className="app-page-shell min-h-screen flex flex-col items-center justify-center text-center py-10">
                    <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4 text-3xl">!</div>
                    <h2 className="text-xl font-bold mb-2 text-[var(--foreground)]">Không tìm thấy danh thiếp</h2>
                    <p className="text-[var(--muted)]">Mã quét không hợp lệ hoặc danh thiếp đã bị khoá.</p>
                </div>
            </div>
        );
    }

    const { firstName, lastName, title, company, mobile, workPhone, email, website, address, notes, avatarUrl } = data;
    const fullName = [lastName, firstName].filter(Boolean).join(' ');

    const handleSaveContact = () => {
        const parts = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:${lastName||''};${firstName||''};;;`,
          `FN:${fullName}`,
        ];
        if (title) parts.push(`TITLE:${title}`);
        if (company) parts.push(`ORG:${company}`);
        if (mobile || data.phone) parts.push(`TEL;TYPE=CELL:${mobile || data.phone}`);
        if (workPhone) parts.push(`TEL;TYPE=WORK:${workPhone}`);
        if (email) parts.push(`EMAIL;TYPE=WORK,INTERNET:${email}`);
        if (website) parts.push(`URL:${website}`);
        if (address) parts.push(`ADR;TYPE=WORK:;;${address};;;;`);
        if (notes) parts.push(`NOTE:${notes}`);
        parts.push('END:VCARD');
        
        const vcardStr = parts.join('\n');
        const blob = new Blob([vcardStr], { type: "text/vcard;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${fullName || 'Contact'}.vcf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-black font-sans">
          <div data-page-shell className="app-page-shell min-h-screen py-4 sm:py-6 lg:py-8">
            <div className="app-page-shell-utility min-h-[calc(100vh-2rem)] gap-10 sm:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)]">
              <section className="hidden max-w-2xl xl:block">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-500">Danh thiếp số</p>
                <h1 className="mt-5 text-5xl font-extrabold tracking-tight text-[var(--foreground)] 2xl:text-6xl">{fullName || 'Thông tin liên hệ'}</h1>
                <p className="mt-4 text-xl text-[var(--muted)]">{[title, company].filter(Boolean).join(' · ') || 'Lưu thông tin liên hệ chỉ với một chạm.'}</p>
                <div className="mt-10 max-w-xl rounded-3xl border border-[var(--border)]/50 bg-white/70 p-6 text-[var(--muted)] shadow-sm backdrop-blur dark:bg-[var(--surface)]/70">
                  Xem thông tin chính, gọi điện, gửi email hoặc lưu trực tiếp vào danh bạ thiết bị.
                </div>
              </section>

            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md justify-self-end bg-white dark:bg-[var(--surface)] border border-[var(--border)]/40 rounded-[32px] apple-shadow-lg overflow-hidden"
            >
                {/* Header / Cover */}
                <div className="h-32 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 relative">
                    <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
                        {avatarUrl && !avatarError ? (
                            <img
                                src={avatarUrl}
                                alt={fullName}
                                onError={() => setAvatarError(true)}
                                className="w-24 h-24 rounded-full border-4 border-white dark:border-[var(--surface)] object-cover bg-white"
                            />
                        ) : (
                            <div className="w-24 h-24 rounded-full border-4 border-white dark:border-[var(--surface)] bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-3xl font-semibold text-indigo-500">
                                {firstName?.charAt(0) || lastName?.charAt(0) || '?'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Profile Info */}
                <div className="pt-16 pb-8 px-6 text-center">
                    <h1 className="text-2xl font-semibold text-[var(--foreground)] tracking-tight mb-1">{fullName}</h1>
                    {title && <p className="text-[15px] font-medium text-[var(--accent)]">{title}</p>}
                    {company && <p className="text-[13px] text-[var(--muted)] mt-1">{company}</p>}

                    <div className="mt-8">
                        <button 
                            onClick={handleSaveContact}
                            className="w-full bg-[#000] dark:bg-[#fff] text-[#fff] dark:text-[#000] font-semibold py-3.5 px-6 rounded-full hover:scale-[0.98] transition-transform apple-shadow"
                        >
                            Lưu vào Danh bạ
                        </button>
                    </div>
                </div>

                {/* Details */}
                <div className="px-6 pb-10 space-y-4">
                    {(mobile || data.phone || workPhone) && (
                        <div className="bg-gray-50 dark:bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-2xl p-4">
                            <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Điện thoại</div>
                            {mobile && (
                                <a href={`tel:${mobile}`} className="flex justify-between items-center text-[15px] text-[var(--foreground)] hover:text-[var(--accent)] mb-2 last:mb-0">
                                    <span>{mobile} <span className="text-[12px] text-[var(--muted)] ml-2 border dark:border-[var(--border)] rounded px-1.5 py-0.5">Di động</span></span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                                </a>
                            )}
                            {workPhone && (
                                <a href={`tel:${workPhone}`} className="flex justify-between items-center text-[15px] text-[var(--foreground)] hover:text-[var(--accent)]">
                                    <span>{workPhone} <span className="text-[12px] text-[var(--muted)] ml-2 border dark:border-[var(--border)] rounded px-1.5 py-0.5">Cơ quan</span></span>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                                </a>
                            )}
                        </div>
                    )}

                    {(!mobile && !data.phone && !workPhone && data.phone) && (
                        /* Fallback for old records */
                        <div className="bg-gray-50 dark:bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-2xl p-4">
                            <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Điện thoại</div>
                            <a href={`tel:${data.phone}`} className="flex justify-between items-center text-[15px] text-[var(--foreground)] hover:text-[var(--accent)]">
                                <span>{data.phone}</span>
                            </a>
                        </div>
                    )}

                    {email && (
                        <div className="bg-gray-50 dark:bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-2xl p-4">
                            <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Email</div>
                            <a href={`mailto:${email}`} className="flex justify-between items-center text-[15px] text-[var(--foreground)] hover:text-[var(--accent)] break-all">
                                <span>{email}</span>
                            </a>
                        </div>
                    )}

                    {website && (
                        <div className="bg-gray-50 dark:bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-2xl p-4">
                            <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-2">Website</div>
                            <a href={website} target="_blank" rel="noopener noreferrer" className="flex justify-between items-center text-[15px] text-[var(--accent)] hover:underline break-all">
                                <span>{website}</span>
                            </a>
                        </div>
                    )}

                    {(address || notes) && (
                        <div className="bg-gray-50 dark:bg-[var(--surface-raised)] border border-[var(--border)]/30 rounded-2xl p-4">
                            {address && (
                                <div className="mb-4 last:mb-0">
                                    <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Địa chỉ</div>
                                    <p className="text-[14px] text-[var(--foreground)] leading-relaxed">{address}</p>
                                </div>
                            )}
                            {notes && (
                                <div className="last:mb-0">
                                    <div className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Ghi chú</div>
                                    <p className="text-[14px] text-[var(--foreground)] leading-relaxed">{notes}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </motion.div>
            </div>
          </div>
        </div>
    );
}
