'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

export default function RedirectPage() {
    const params = useParams();
    const shortCode = params.shortCode;
    const [targetUrl, setTargetUrl] = useState<string | null>(null);
    const [error, setError] = useState(false);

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
        <div className="min-h-screen bg-gray-50 dark:bg-black flex flex-col items-center justify-center p-4">
            
            <div className="max-w-md w-full text-center space-y-6">
                <div className="inline-block p-4 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 mb-4 animate-bounce">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                </div>
                <h1 className="text-2xl font-bold">Đang chuyển hướng...</h1>
                <p className="text-gray-500">Mã QR của bạn đang đưa bạn tới đích. Vui lòng chờ trong giây lát.</p>
                
                {/* Internal Ad Banner Section */}
                <div className="mt-12 p-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-xl max-w-sm mx-auto shadow-2xl">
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

                <div className="mt-8 text-xs text-gray-400">
                    Bản quyền thuộc về QR.Drninhmai.io.vn
                </div>
            </div>

        </div>
    )
}
