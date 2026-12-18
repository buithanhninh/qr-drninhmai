'use client';
import { useState } from 'react';

const faqs = [
  {
    category: "Cơ Bản Về Mã QR",
    questions: [
        { q: "Mã QR là gì?", a: "Mã QR (Quick Response) là một loại mã vạch ma trận hai chiều có thể chứa nhiều loại dữ liệu như Liên kết (URL), Văn bản, Số điện thoại, Email, Thông tin chia sẻ Wifi, vCard. Giúp người dùng quét bằng Camera điện thoại để truy xuất thông tin ngay lập tức." },
        { q: "Mã QR tĩnh và động khác gì nhau?", a: "Mã QR tĩnh chứa trực tiếp thông tin nên sau khi tạo, bạn không thể thay đổi nội dung bên trong mã. \n\nMã QR động chứa một đường dẫn ngắn của hệ thống. Bạn có thể sửa nội dung hoặc đích đến bất cứ lúc nào trong Dự án của tôi mà không phải in lại mã, đồng thời xem được số lượt quét." },
        { q: "Có cần cài ứng dụng riêng để quét QR không?", a: "Thường là không cần. Nếu bạn dùng iOS (iPhone/iPad), Camera mặc định hoặc Control Center đã tích hợp tính năng quét mã QR tự động. Trên Android 9+ (Samsung, Xiaomi, Oppo...), Camera cũng nhận diện sẵn QR. Bạn chỉ cần giơ máy ảnh về phía mã." }
    ]
  },
  {
    category: "Chi Phí & Giới Hạn Quét",
    questions: [
        { q: "Tạo mã QR tại đây có thực sự Miễn Phí không?", a: "Hoàn toàn miễn phí! QR.DrNinhMai cung cấp công cụ khởi tạo Mã QR chuyên nghiệp, không thu phí dịch vụ. Mọi tính năng phổ thông từ chèn Logo, đổi màu, viền đều miễn phí." },
        { q: "Mã QR của tôi có bao giờ hết hạn hay chết không?", a: "Tuyệt đối không! Khác với các nền tảng giới hạn thời gian lừa đảo trên thị trường (bắt đóng tiền sau 14 ngày), tất cả mã QR Tĩnh bạn tạo tại mã nguồn chúng tôi sẽ tồn tại VĨNH VIỄN cùng với đường link gốc của bạn." },
        { q: "Mã QR có bị giới hạn số lần quét/scan không?", a: "Không bao giờ giới hạn! Dù mã của bạn được 1 người quét, hay 100,000 người quét đồng loạt trên sóng truyền hình thì mã vẫn hoạt động bình thường mãi mãi." }
    ]
  },
  {
    category: "Tuỳ Chỉnh Giao Diện & Hình Ảnh",
    questions: [
        { q: "Tôi có thể chèn Logo cá nhân/doanh nghiệp vào tâm mã không?", a: "Cực kỳ dễ. Bạn cuộn xuống bảng Tuỳ chỉnh Chuyên sâu > Sang thẻ Logo để chọn ảnh từ thư viện thiết bị. Sau đó Logo của bạn sẽ nằm gọn ở giữa tâm mã. (Lưu ý: Mức Error Correction Level sẽ tự tăng để mã sửa lỗi quét chuẩn bù cho phần bị đè logo)." },
        { q: "Tại sao tôi chỉnh sửa màu nhưng mã QR lại không quét được bằng máy?", a: "Nguyên tắc VÀNG thiết kế: Màu Mắt QR (Foreground) phải luôn luôn ĐẬM và TỐI hơn Màu nền (Background). Nếu bạn làm ngược lại hoặc dùng hai màu quá nhờ nhờ (ví dụ vàng với trắng), camera sẽ không thể nhận dạng hình khối." },
        { q: "Định dạng tải xuống (.PNG và .SVG) loại nào tốt hơn?", a: ".PNG: Ảnh kỹ thuật số chất lượng cao, thường tương thích với Mạng xã hội, Word, PowerPoint hoặc Zalo.\n\n.SVG (Vector): Là chuẩn Đồ hoạ kỹ thuật, không có background, có thể phóng to vô hạn tới kích thước một toà nhà mà không bị mờ vỡ nét. Phù hợp để gửi cho bên nhà in ấn, in bao bì, biển bạt." },
        { q: "Error Correction (Sửa Lỗi Bù Trừ) L/M/Q/H nghĩa là gì?", a: "Đó là thuật toán bù dữ liệu. L (Low, 7%), M (Medium, 15%), Q (Quartile, 25%), H (High, 30%). Nghĩa là nếu bạn thiết lập H thì dù hình mã QR bị rách, xước hoặc che mất 30% diện tích, máy ảnh vẫn quét ra được thông tin. Thường nếu chèn Logo, bạn nên để mức Q hoặc H." }
    ]
  },
  {
    category: "Lưu Trữ Tệp (PDF/Ảnh) Với Google Drive",
    questions: [
        { q: "Chức năng tạo QR cho PDF hoặc Ảnh hoạt động thế nào?", a: "Khác với thông thường, bạn chỉ có thể quét URL. Vì vậy để quét ra một Tệp (PDF/Doc/Excel/Tranh ảnh), tệp đó cần được đăng lên mạng. Chúng tôi sử dụng trực tiếp API tích hợp của Google Drive. Bạn chỉ cần đăng nhập Google, phần mềm sẽ up tệp đó vào Drive cá nhân của bạn, tự động làm công khai, lấy link và bọc thành Mã QR." },
        { q: "Tại sao tôi phải mất công Đăng nhập Google (OAuth)?", a: "Nếu dùng máy chủ tập trung (như các dịch vụ của Nga, Mỹ), file của bạn bị lưu tại máy chủ lạ và phụ thuộc vào họ. Máy chủ có thể xoá file của bạn sau vài tháng và mã QR sẽ hỏng. Bằng việc Đăng nhập Google, bạn sở hữu file vật lý đó TRÊN CHÍNH TÀI KHOẢN DRIVE của bạn. Nó là tài sản của bạn và đảm bảo mã QR không bị hỏng." },
        { q: "Có an toàn không khi tôi cung cấp quyền Drive?", a: "Tất nhiên là rất an toàn. Chúng tôi chỉ yêu cầu phân quyền nhỏ nhẹ là 'drive.file' – Có nghĩa là phần mềm chỉ được chạm vào Tệp mà CHÍNH NÓ tải lên. Phần mềm KHÔNG ĐƯỢC PHÉP xem, chỉnh sửa hay xoá bất cứ tệp cá nhân nào khác đang có trong máy của bạn." }
    ]
  },
  {
    category: "Tài Khoản & Dự Án (Dashboard)",
    questions: [
        { q: "'Dự án của Tôi' là gì?", a: "Sau khi bạn Đăng nhập Google thành công, mọi lịch sử tạo Mã QR (link, màu sắc, font chữ...) cùng Mã số ngắn (Shortcode) của mỗi mã bạn bấm tạo sẽ được chúng tôi sao lưu trên Đám Mây." },
        { q: "Tôi lỡ làm mất file .PNG mã QR hôm trước. Tôi có thể tìm lại không?", a: "Có! Bạn chỉ cần vào 'Dự án của tôi' trên thanh công cụ chính, chọn lại mã mà bạn đã lưu. Hệ thống sẽ load lại y chang thông số gốc và hiển thị phần xem trước mã đó để bạn bấm Tải Xuống." }
    ]
  }
];

export default function FAQPage() {
  const [openIndexes, setOpenIndexes] = useState<{ [key: string]: boolean }>({});

  const toggleOpen = (catIdx: number, qIdx: number) => {
    const key = `${catIdx}-${qIdx}`;
    setOpenIndexes(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Câu Hỏi Thường Gặp (FAQ)
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Hàng ngàn người đã bắt đầu. Dưới đây là giải đáp chi tiết cho những câu hỏi về quy trình, giới hạn kỹ thuật và vận hành mã QR.
          </p>
        </div>

        {/* FAQ List */}
        <div className="grid gap-8 xl:grid-cols-2 xl:items-start">
          {faqs.map((category, catIdx) => (
            <div key={catIdx}>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
                <span className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mr-3 text-sm">💡</span>
                {category.category}
              </h2>
              <div className="space-y-4">
                {category.questions.map((item, qIdx) => {
                  const isOpen = openIndexes[`${catIdx}-${qIdx}`];
                  return (
                    <div 
                      key={qIdx} 
                      className={`bg-white dark:bg-zinc-900 border ${isOpen ? 'border-purple-300 dark:border-purple-500/50 ring-2 ring-purple-100 dark:ring-purple-900/30' : 'border-gray-200 dark:border-zinc-800 hover:border-purple-200'} rounded-2xl overflow-hidden transition-all duration-200`}
                    >
                      <button 
                        onClick={() => toggleOpen(catIdx, qIdx)}
                        className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
                      >
                        <span className="font-semibold text-gray-900 dark:text-gray-100 text-lg mr-4">{item.q}</span>
                        <span className={`w-6 h-6 flex shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-zinc-700 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180 bg-purple-50 dark:bg-purple-900/20 text-purple-600 border-purple-200' : ''}`}>
                           <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                           </svg>
                        </span>
                      </button>
                      <div 
                        className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[800px] pb-6 opacity-100' : 'max-h-0 pb-0 opacity-0'}`}
                      >
                        <div className="pt-2 border-t border-gray-100 dark:border-zinc-800/80">
                          <p className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap leading-relaxed">
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Support Box */}
        <div className="mt-20 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-3xl p-8 border border-blue-100 dark:border-indigo-900/30 text-center">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Chưa thỏa mãn câu trả lời?</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto text-sm">Nếu bạn cần hỗ trợ thiết lập tài khoản Enterprise (cấp doanh nghiệp) hay lưu trữ chuyên sâu hơn, hãy gọi cho chúng tôi.</p>
            <a 
              href="mailto:support@drninhmai.io.vn"
              className="inline-flex px-8 py-3 bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 font-bold rounded-xl border border-indigo-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition"
            >
              Phản Hồi Hỗ Trợ Kỹ Thuật
            </a>
        </div>

      </div>
    </div>
  );
}
