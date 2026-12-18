import React from 'react';
import { pageMetadata } from '../../_components/site';

export const metadata = pageMetadata({
  title: 'Liên hệ và phản hồi',
  description: 'Gửi phản hồi, báo lỗi hoặc đề nghị hỗ trợ cho đội ngũ QR.DrNinhMai.',
});

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Liên hệ (Contact Us)
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Phản hồi, tư vấn cấu hình Enterprise và đóng góp xây dựng chuyên môn.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Giữ liên lạc với Hệ sinh thái DrNinhMai</h2>
            <div className="prose prose-purple dark:prose-invert max-w-none mb-10 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                    Chúng tôi luôn trân trọng mọi phản hồi về tính năng phần mềm, trải nghiệm vận hành kỹ thuật số, báo cáo trục trặc hệ thống Mã QR, hoặc các chương trình kết nối hợp tác từ quý đối tác doanh nghiệp, chuyên gia y tế trên toàn quốc. 
                </p>
                <p>
                    Vui lòng kết nối trực tiếp với Trung tâm hỗ trợ kỹ thuật và Bác sĩ Cố vấn qua những kênh dưới đây:
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Tech Support */}
                <a href="mailto:support@drninhmai.io.vn" className="flex flex-col p-6 rounded-2xl border-2 border-transparent bg-blue-50 hover:border-blue-200 dark:bg-blue-900/10 dark:hover:border-blue-800 transition-colors group">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 text-xl">
                        ✉️
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Hỗ trợ Kỹ thuật & Sự Cố</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 flex-1">Email trung tâm dành cho báo lỗi, khiếu nại bản quyền hoặc tư vấn lưu trữ đám mây.</p>
                    <span className="text-blue-600 dark:text-blue-400 font-bold group-hover:underline">support@drninhmai.io.vn →</span>
                </a>

                {/* Professional Connect */}
                <a href="https://drninhmai.com/lien-he/" target="_blank" rel="noopener noreferrer" className="flex flex-col p-6 rounded-2xl border-2 border-transparent bg-purple-50 hover:border-purple-200 dark:bg-purple-900/10 dark:hover:border-purple-800 transition-colors group">
                    <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-4 text-xl">
                        🤝
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Hợp tác Y khoa & Chuyên gia</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 flex-1">Theo dõi các báo cáo và kết nối với tác giả hệ sinh thái qua website chuyên biệt.</p>
                    <span className="text-purple-600 dark:text-purple-400 font-bold group-hover:underline">Ghé thăm DrNinhMai.Com →</span>
                </a>

            </div>

            <div className="mt-12 p-6 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-100 dark:border-zinc-700">
                <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3 uppercase tracking-wider">Thông báo Phản hồi</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-0">
                    Thời gian phản hồi tiêu chuẩn của đội ngũ trực ban kỹ thuật là từ 24h - 48h làm việc. Trong trường hợp các Tệp độc hại vi phạm DMCA, hệ thống AI quét tĩnh của máy chủ sẽ tự động tiến hành hạ cấp trong vòng 3 phút kể từ khi tiếp nhận tín hiệu băng thông đỏ.
                </p>
            </div>

        </div>

      </div>
    </div>
  );
}
