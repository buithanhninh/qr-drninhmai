'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function RedirectPage() {
    const params = useParams();
    const shortCode = params.shortCode;
    useEffect(() => {
        if (!shortCode) return;
        
        // In a real implementation this would fetch from an API that returns both the URL and Ad Banner
        // Example: fetch(`/api/Redirect/${shortCode}`)
        // Since we configured our RedirectController to just return Redirect() or string, 
        // We'll mimic the fetching here. If the Backend Redirects, the fetch fails due to CORS or redirects the page!
        // For MVP frontend ad parallel display, we simply set a timeout and redirect to the backend URL which handles the final hop
        
        const backendEndpoint = `/api/q/${shortCode}`;
        
        // This makes the browser redirect smoothly while keeping the ad on screen for a split second 
        // OR we can embed an iFrame. The best is window.location.href.
        
        const timer = setTimeout(() => {
             window.location.href = backendEndpoint;
        }, 1500); // 1.5s parallel ad exposure
        
        return () => clearTimeout(timer);
    }, [shortCode]);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-black">
            <div data-page-shell className="app-page-shell min-h-screen py-10">
                <div className="app-page-shell-utility min-h-[calc(100vh-5rem)] gap-10">
                    <section className="max-w-2xl text-center xl:text-left">
                        <div className="inline-block p-4 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 mb-4 animate-bounce">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        </div>
                        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl xl:text-5xl">Đang chuyển hướng...</h1>
                        <p className="mt-4 text-base leading-relaxed text-gray-500 sm:text-lg">Mã QR của bạn đang đưa bạn tới đích. Vui lòng chờ trong giây lát.</p>
                        <p className="mt-8 text-xs text-gray-400">Bản quyền thuộc về QR.Drninhmai.io.vn</p>
                    </section>

                    {/* Internal Ad Banner Section */}
                    <div className="w-full max-w-md justify-self-end p-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-xl shadow-2xl">
                    <div className="bg-white dark:bg-zinc-900 rounded-lg p-6">
                        <span className="text-xs font-bold uppercase text-gray-400 tracking-wider">Quảng cáo tài trợ</span>
                        <h3 className="text-xl font-bold mt-2 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                           Dịch Vụ Khám Nhi VN
                        </h3>
                        <p className="text-sm mt-2 text-gray-600 dark:text-gray-300">
                           Đồng hành cùng sức khoẻ của bé. Khám phá các tiện ích chăm sóc trọn gói.
                        </p>
                        <a href="#" className="inline-block mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700">Tìm hiểu thêm &rarr;</a>
                    </div>
                </div>
            </div>
          </div>
        </div>
    )
}
