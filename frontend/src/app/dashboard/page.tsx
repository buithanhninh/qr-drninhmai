'use client';
import { useState, useEffect } from 'react';

export default function Dashboard() {
    const [qrs, setQrs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const loadDashboard = async () => {
            const userStr = localStorage.getItem('qr_user');
            const token = localStorage.getItem('qr_token');
            if (!userStr || !token) {
                window.location.href = '/login';
                return;
            }
            
            const userData = JSON.parse(userStr);
            setUser(userData);
            
            try {
                const res = await fetch('/api/qrcodes/mine', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.status === 401) {
                    // Token expired or invalid: drop the stale session and sign in again.
                    localStorage.removeItem('qr_token');
                    localStorage.removeItem('qr_user');
                    window.location.href = '/login';
                    return;
                }
                const data = await res.json();
                setQrs(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Lỗi khi tải dữ liệu:", err);
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, []);

    const handleDelete = async (id: number) => {
        if (!confirm('Bạn có chắc chắn muốn xóa vĩnh viễn dự án này? Thao tác này không thể hoàn tác!')) return;
        try {
            const token = localStorage.getItem('qr_token');
            const res = await fetch(`/api/qrcodes/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token ?? ''}` },
            });
            if (res.status === 401) {
                alert('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
                window.location.href = '/login';
                return;
            }
            if (res.ok) {
                setQrs(qrs.filter(qr => qr.id !== id));
            } else {
                alert('Có lỗi xảy ra khi xóa!');
            }
        } catch (err) {
            console.error('Lỗi khi xóa:', err);
        }
    };

    if (loading) return (
        <div data-page-shell className="app-page-shell py-20 text-center animate-pulse">
            Đang nạp dữ liệu...
        </div>
    );
    
    if (!user) return (
        <div data-page-shell className="app-page-shell py-20 text-center text-gray-500">
            Không thể tải thông tin tài khoản.
        </div>
    );

    return (
        <div data-page-shell className="app-page-shell py-10">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Dự án của Tôi</h1>
                    <p className="text-gray-500 mt-2">Quản lý và thống kê toàn bộ mã QR Code mà bạn đã khởi tạo.</p>
                </div>
                <a href="/" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-full font-bold shadow-md transition">
                    + Tạo Mã Mới
                </a>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow border border-gray-100 dark:border-zinc-800 overflow-x-auto">
                <table className="w-full min-w-[960px] text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-zinc-800/50 border-b border-gray-100 dark:border-zinc-800">
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm">Loại Dữ Liệu</th>
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm">Liên Kết Điểm Đích (Tracking)</th>
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm">Định Dạng</th>
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm">Lượt Quét</th>
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm">Thời Gian Lập</th>
                            <th className="px-6 py-4 font-semibold text-gray-600 dark:text-gray-300 text-sm text-right">Tác Vụ</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                        {qrs.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                    Thư viện dự án của bạn đang trống.<br/><a href="/" className="text-blue-500 mt-2 inline-block">Bắt đầu khởi tạo ngay!</a>
                                </td>
                            </tr>
                        ) : qrs.map(qr => {
                            let displayContent = '';
                            if (qr.isDynamic) {
                                displayContent = `https://qr.drninhmai.io.vn/q/${qr.shortCode}`;
                            } else {
                                try {
                                    const c = typeof qr.content === 'string' ? JSON.parse(qr.content) : qr.content;
                                    displayContent = c?.url || c?.text || c?.ssid || c?.phone || c?.email || '(Raw Data)';
                                } catch (e) {
                                    displayContent = '(Dữ liệu)';
                                }
                            }

                            return (
                            <tr key={qr.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/30 transition">
                                <td className="px-6 py-4">
                                    <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full dark:bg-blue-900 dark:text-blue-200">
                                        {qr.type}
                                    </span>
                                </td>
                                <td className="px-6 py-4 font-mono text-sm text-gray-800 dark:text-gray-200 max-w-[200px] truncate" title={displayContent}>
                                    <a href={qr.isDynamic ? displayContent : '#'} target={qr.isDynamic ? "_blank" : undefined} className={qr.isDynamic ? "hover:text-blue-500 hover:underline" : "text-gray-500 cursor-default"}>
                                        {qr.isDynamic ? `/q/${qr.shortCode}` : displayContent}
                                    </a>
                                </td>
                                <td className="px-6 py-4">
                                    {qr.isDynamic ? (
                                        <span className="text-purple-600 dark:text-purple-400 font-semibold text-xs flex items-center">
                                            <span className="w-2 h-2 rounded-full bg-purple-500 mr-2"></span> Động (Theo Dõi)
                                        </span>
                                    ) : (
                                        <span className="text-gray-600 dark:text-gray-400 font-semibold text-xs flex items-center">
                                            <span className="w-2 h-2 rounded-full bg-gray-400 mr-2"></span> Cố Định (Tĩnh)
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 font-bold text-lg">
                                    {qr.scans}
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {new Date(qr.createdAt).toLocaleDateString('vi-VN')}
                                </td>
                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                    <button 
                                        onClick={() => {
                                            localStorage.setItem('qr_edit_payload', JSON.stringify({
                                                type: qr.type,
                                                content: qr.content,
                                                design: qr.design,
                                                isDynamic: qr.isDynamic,
                                                shortCode: qr.shortCode
                                            }));
                                            window.location.href = '/';
                                        }}
                                        className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-bold text-sm bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-lg transition"
                                    >
                                        Sửa
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(qr.id)}
                                        className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 font-bold text-sm bg-red-50 dark:bg-red-900/20 px-3 py-1.5 rounded-lg transition"
                                    >
                                        Xóa
                                    </button>
                                </td>
                            </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
