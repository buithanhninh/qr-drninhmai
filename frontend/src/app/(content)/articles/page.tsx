import React from 'react';
import Link from 'next/link';
import { articles } from '../../../data/articles';

export const metadata = {
  title: 'Blog & Thủ Thuật Y Khoa Công Nghệ | QR.DrNinhMai',
  description: 'Tổng hợp mẹo hay, thủ thuật ứng dụng công nghệ và các góc nhìn thiết kế kỹ thuật số giúp tối ưu hoá việc vận hành cơ sở Y khoa.',
};

export default function ArticlesPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-6 tracking-tight">
            Kho Tàng Bài Viết & Thủ Thuật
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-3xl mx-auto">
            Khám phá 10+ tài liệu chuyên môn và góc nhìn thực tiễn nhất để biến một mã vạch vô tri trở thành công cụ ma thuật trong chuyển đổi số y khoa.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-8">
          {articles.map((article, idx) => (
            <div key={idx} className="bg-white dark:bg-zinc-900 rounded-3xl border border-gray-100 dark:border-zinc-800 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group flex flex-col relative">
              <Link href={`/articles/${article.slug}`} className="absolute inset-0 z-10"><span className="sr-only">Đọc bài viết {article.title}</span></Link>
              <div className="h-48 relative overflow-hidden bg-gradient-to-br from-blue-100/50 to-purple-100/50 dark:from-blue-900/20 dark:to-purple-900/20 flex flex-col items-center justify-center text-blue-500/20 dark:text-purple-400/10">
                <div className="transition-transform duration-500 group-hover:scale-110">
                  <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M4 4h6v6H4V4zm2 2v2h2V6H6zm8-2h6v6h-6V4zm2 2v2h2V6h-2zM4 14h6v6H4v-6zm2 2v2h2v-2H6zm10 2h.01v.01H16v-.01zM18 14h2v2h-2v-2zm-4 4h2v2h-2v-2zm-2 2h2v2h-2v-2zM12 14h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2zm-6-2h2v2H8v-2zm0-2h2v2H8v-2zm-2 2h2v2H6v-2zm4-6h2v2h-2V8zm0-4h2v2h-2V4z"/></svg>
                </div>
                <div className="absolute top-4 left-4 z-20">
                  <span className="bg-white/90 dark:bg-black/80 backdrop-blur-sm px-3 py-1 text-xs font-bold uppercase rounded-full text-blue-600 dark:text-blue-400 shadow-sm">
                    {article.category}
                  </span>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col relative z-20 pointer-events-none">
                <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mb-3 font-medium">
                  <span>{article.date}</span>
                  <span className="mx-2">•</span>
                  <span>{article.time}</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3 line-clamp-3 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  {article.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-6 line-clamp-3 flex-1">
                  {article.excerpt}
                </p>
                <div className="mt-auto pointer-events-auto">
                    <span className="text-purple-600 dark:text-purple-400 font-bold text-sm flex items-center group-hover:underline">
                        Đọc tiếp <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                    </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-16 text-center">
          <p className="text-gray-500 dark:text-gray-400 text-sm">Hiển thị {articles.length} bài viết tâm huyết nhất từ chuyên gia hệ thống.</p>
        </div>

      </div>
    </div>
  );
}
