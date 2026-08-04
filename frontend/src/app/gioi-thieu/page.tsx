import Image from 'next/image';

export const metadata = {
  title: 'Giới Thiệu Tác Giả & Cố Vấn Chuyên Môn | QR.DrNinhMai',
  description: 'Thông tin về ThS. BS. Ninh Thị Phương Mai - Tác giả & Cố vấn chuyên môn của hệ sinh thái phần mềm QR.DrNinhMai',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Tác Giả & Cố Vấn Chuyên Môn
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Người định hướng và đảm bảo chất lượng chuyên môn cho toàn bộ hệ sinh thái phần mềm.
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl border border-gray-100 dark:border-zinc-800 overflow-hidden transition-all">
          <div className="flex flex-col md:flex-row">
            
            {/* Image Column */}
            <div className="md:w-2/5 p-8 md:p-10 flex flex-col items-center justify-center bg-gradient-to-b from-blue-50/50 to-purple-50/50 dark:from-blue-900/10 dark:to-purple-900/10">
              <div className="relative w-48 h-48 md:w-56 md:h-56 rounded-full overflow-hidden border-4 border-white dark:border-zinc-800 shadow-2xl mb-6 ring-4 ring-purple-100 dark:ring-purple-900/30">
                <img 
                  src="https://bilitool.vn/images/bs-mai.jpg" 
                  alt="ThS. BS. Ninh Thị Phương Mai"
                  className="w-full h-full object-cover"
                />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-2">
                ThS. BS. Ninh Thị Phương Mai
              </h2>
              <div className="inline-flex items-center space-x-2 text-blue-600 dark:text-blue-400 font-medium px-4 py-2 bg-blue-50 dark:bg-blue-900/30 rounded-full text-sm text-center">
                <span>📍 Khoa Nội Nhi Tổng Hợp – Bệnh viện E</span>
              </div>
              <div className="mt-6">
                <a 
                  href="https://drninhmai.com/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-purple-600/30 transition transform hover:-translate-y-0.5 inline-block"
                >
                  Ghé thăm Website
                </a>
              </div>
            </div>

            {/* Content Column */}
            <div className="md:w-3/5 p-8 md:p-12 border-t md:border-t-0 md:border-l border-gray-100 dark:border-zinc-800">
              
              <div className="prose prose-purple dark:prose-invert max-w-none">
                <p className="text-gray-700 dark:text-gray-300 text-lg leading-relaxed mb-8">
                  ThS. BS. Ninh Thị Phương Mai đã có nhiều năm kinh nghiệm trực tiếp thăm khám và điều trị các bệnh lý chuyên khoa Nhi. 
                  Đặc biệt, bác sĩ có thế mạnh về các bệnh lý hô hấp, miễn dịch – dị ứng, tiêu hóa và dinh dưỡng trẻ em.
                </p>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-4 rounded-r-xl mb-8">
                  <p className="text-gray-800 dark:text-gray-200 font-medium m-0">
                    Hệ sinh thái ứng dụng <strong className="text-purple-600 dark:text-purple-400">QR.DrNinhMai</strong> được bác sĩ tham gia định hướng thiết kế, 
                    đóng góp cấu trúc quy trình vận hành nhằm mang lại một bảng công cụ thân thiện, thực tiễn và hữu ích nhất hỗ trợ cho cộng đồng Y khoa cũng như người dùng chuyên nghiệp.
                  </p>
                </div>

                <h3 className="flex items-center text-xl font-bold text-gray-900 dark:text-white mb-4">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mr-3 text-sm">🎓</span>
                  Quá trình đào tạo
                </h3>
                <ul className="space-y-3 ms-2 mb-8 text-gray-600 dark:text-gray-400">
                  <li className="flex items-start">
                    <span className="text-purple-500 mr-2 mt-0.5">▪</span>
                    Tốt nghiệp Bác sĩ Đa khoa - ĐH Y Hà Nội (2017)
                  </li>
                  <li className="flex items-start">
                    <span className="text-purple-500 mr-2 mt-0.5">▪</span>
                    Bác sĩ Định hướng Nhi - BV Nhi Trung ương (2018)
                  </li>
                  <li className="flex items-start">
                    <span className="text-purple-500 mr-2 mt-0.5">▪</span>
                    Thạc Sĩ chuyên ngành Nhi Khoa - ĐH Y Hà Nội (2024)
                  </li>
                </ul>

                <h3 className="flex items-center text-xl font-bold text-gray-900 dark:text-white mb-4">
                  <span className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 flex items-center justify-center mr-3 text-sm">💼</span>
                  Hoạt động chuyên môn
                </h3>
                <ul className="space-y-3 ms-2 text-gray-600 dark:text-gray-400">
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2 mt-0.5">▪</span>
                    Công tác tại Bệnh viện E Trung Ương (2018 - Nay)
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2 mt-0.5">▪</span>
                    Tác giả nhiều báo cáo, nghiên cứu khoa học chuyên ngành Nhi khoa
                  </li>
                  <li className="flex items-start">
                    <span className="text-green-500 mr-2 mt-0.5">▪</span>
                    <strong>Nhận Bằng khen của Bộ Y Tế (2024)</strong> vì những đóng góp tích cực cho ngành.
                  </li>
                </ul>
                
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
