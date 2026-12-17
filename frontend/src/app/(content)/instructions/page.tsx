import React from 'react';

export const metadata = {
  title: 'Hướng Dẫn Sử Dụng Siêu Nền Tảng QR.DrNinhMai',
  description: 'Hướng dẫn chi tiết từng bước tạo mã QR, tuỳ chỉnh thiết kế, kết nối Google Drive và theo dõi thống kê trên nền tảng QR.DrNinhMai',
};

export default function InstructionsPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Cẩm Nang Hướng Dẫn Sử Dụng
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400 max-w-2xl mx-auto">
            Làm chủ sức mạnh của công cụ tạo mã QR chuyên nghiệp hàng đầu thế giới với 4 bước đơn giản gọn nhẹ.
          </p>
        </div>

        {/* Content Blocks */}
        <div className="grid gap-8 xl:grid-cols-2 xl:items-start">
            
            {/* Step 1 */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-blue-500"></div>
                <div className="flex items-center mb-6">
                    <span className="flex-shrink-0 w-12 h-12 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center font-bold text-xl mr-4">
                        1
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Lựa chọn Phân Loại Mã QR</h2>
                </div>
                <div className="prose prose-blue dark:prose-invert max-w-none">
                    <p className="text-gray-600 dark:text-gray-300">Hệ thống của chúng tôi hỗ trợ hơn <strong>40 loại mã QR</strong> khác nhau. Việc xác định đúng loại mã sẽ giúp điện thoại của người quét (Camera) tự động hiểu và hướng dẫn những hành động phản hồi phù hợp.</p>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm mt-4 ms-0 list-none">
                        <li className="flex items-start"><span className="text-blue-500 mr-2">✔️</span><strong>Tiêu chuẩn:</strong> Liên kết (URL), Văn Bản, Email, SMS, Cuộc Gọi.</li>
                        <li className="flex items-start"><span className="text-blue-500 mr-2">✔️</span><strong>Mạng Xã Hội:</strong> Facebook, Tiktok, Youtube, Instagram.</li>
                        <li className="flex items-start"><span className="text-blue-500 mr-2">✔️</span><strong>Doanh Nghiệp:</strong> Menu, vCard, Thanh Toán (MoMo/VNPAY/Bank), Đánh giá.</li>
                        <li className="flex items-start"><span className="text-blue-500 mr-2">✔️</span><strong>Tài Liệu Cứng:</strong> Tệp PDF, Sách ảnh (Images), Google Sheets/Docs.</li>
                    </ul>
                    <div className="mt-4 bg-gray-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-gray-100 dark:border-zinc-700 text-sm">
                        <span className="font-bold text-blue-600 dark:text-blue-400">Gợi ý Mẹo Nhỏ:</span> Bấm vào nút <strong>"Xem thêm loại QR"</strong> trên Bảng giao diện chính để mở rộng ma trận toàn bộ 40 công cụ.
                    </div>
                </div>
            </div>

            {/* Step 2 */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-purple-500"></div>
                <div className="flex items-center mb-6">
                    <span className="flex-shrink-0 w-12 h-12 bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center font-bold text-xl mr-4">
                        2
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Tuỳ biến & Tối Ưu UX Chuyên Sâu</h2>
                </div>
                <div className="prose prose-purple dark:prose-invert max-w-none">
                    <p className="text-gray-600 dark:text-gray-300">Bạn đã chán ngắt những ô vuông đen trắng lỗi thời? Bảng điều khiển Studio của ứng dụng mang đến 7 thẻ (Tabs) tinh chỉnh chi tiết đến từng Pixel.</p>
                    <div className="space-y-4">
                        <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl">
                            <strong>🎨 Shape & Color (Hình dáng & Màu sắc)</strong><br />
                            <span className="text-sm">Trộn màu đơn hoặc chèn lớp màu chuyển dải (Gradient) cho Hình Khối. Có thể tuỳ biến thay đổi kiểu Mắt Góc (Corner Dots).</span>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl">
                            <strong>🖼️ Frames & Text (Viền Mẫu & Văn Bản)</strong><br />
                            <span className="text-sm">Lên tới 15 hình dạng đóng khung tiêu chuẩn thế giới. Các dạng thêm viền chữ Call-to-action (Quét Ngay, Mua Ngay) giúp tăng tỷ lệ chuyển đổi khi quét lên tới <span className="text-purple-600 font-bold">120%</span>.</span>
                        </div>
                        <div className="bg-purple-50/50 dark:bg-purple-900/10 p-4 rounded-xl">
                            <strong>💠 Logo Ở Giữa Trọng Tâm</strong><br />
                            <span className="text-sm">Tải hình ảnh của Nhãn Hàng lên để tạo bộ nhận diện thương hiệu. Mức Bù Lỗi Hỏng sẽ tự động kích hoạt đẩy lên cấp Q hoặc H để che giấu phần ma trận bị Logo đè.</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Step 3 */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
                <div className="flex items-center mb-6">
                    <span className="flex-shrink-0 w-12 h-12 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center font-bold text-xl mr-4">
                        3
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Lưu Trữ Bằng Đám Mây Cá Nhân</h2>
                </div>
                <div className="prose prose-emerald dark:prose-invert max-w-none">
                    <p className="text-gray-600 dark:text-gray-300">
                        Đối với tính năng lưu lại Tệp tin cỡ lớn như file <strong className="text-red-500">PDF, Excel, Ảnh Hình, Biểu đồ</strong>, việc tải dữ liệu này là rắc rối nhất với toàn bộ các nền tảng quét mã. Nhưng tại ứng dụng của chúng tôi, sự phức tạp này bằng 0.
                    </p>
                    <div className="mt-6 border-l-4 border-emerald-500 pl-6 py-2">
                        <ol className="list-decimal ms-2 space-y-2 text-sm text-gray-700 dark:text-gray-300 font-medium">
                            <li>Bạn bấm vào biểu tượng "Đăng nhập Google" ở góc vô cùng nền tảng.</li>
                            <li>Tại form chọn phân loại [Mã QR PDF/Tệp], bạn kéo thả tệp từ Desktop/Phone.</li>
                            <li>Tệp này kích hoạt giao thức <strong className="text-emerald-600">Bypass</strong> – được tự động Upload lưu ngay vào phân vùng tài khoản Google Drive cá nhân của anh/chị.</li>
                            <li>Drive lập tức cấp quyền Công Khai chỉ đọc (Viewer) và hệ thống trả về bộ mã QR trực tiếp. Cực kỳ an toàn & tuyệt mật toàn cục.</li>
                        </ol>
                    </div>
                </div>
            </div>

            {/* Step 4 */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
                <div className="flex items-center mb-6">
                    <span className="flex-shrink-0 w-12 h-12 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold text-xl mr-4">
                        4
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">Theo Dõi Hiệu Quả Chiến Dịch</h2>
                </div>
                <div className="prose prose-indigo dark:prose-invert max-w-none">
                    <p className="text-gray-600 dark:text-gray-300">Ngay khi bạn khởi tạo Thành công và lưu 1 Dự Án. Hệ thống sẽ cấp sẵn một trang <strong>Dashboard riêng biệt</strong> (Dự án của Tôi). Tại đó anh/chị có thể khai thác sức mạnh vượt trội của QR Động (Dynamic):</p>
                    <ul className="space-y-3 mt-4 text-sm text-gray-700 dark:text-gray-300">
                        <li className="flex items-start">
                            <span className="text-indigo-500 mr-3 text-lg mt-[-2px]">📊</span>
                            <span><strong>Kiểm đếm Số lượng Quét:</strong> Thống kê trực tiếp lưu lượng quét mã trong ngày, phân tách dữ liệu từng biểu mẫu.</span>
                        </li>
                        <li className="flex items-start">
                            <span className="text-indigo-500 mr-3 text-lg mt-[-2px]">🌍</span>
                            <span><strong>Phân loại Địa Lý:</strong> Khách hàng của bạn đang quét mã ở Quốc Gia, Tiểu Bang hay Thành phố nào? Hệ thống đều nhận dạng tự động thông qua giao thức phân giải định tuyến mạng.</span>
                        </li>
                        <li className="flex items-start">
                            <span className="text-indigo-500 mr-3 text-lg mt-[-2px]">📱</span>
                            <span><strong>Chuẩn Màn Hình:</strong> Phân tích lưu lượng đang đến từ thiết bị Apple iPhone, Android Phone, hay Web Camera Tablet để định hướng tiếp thị hiển thị phù hợp.</span>
                        </li>
                    </ul>
                </div>
            </div>

        </div>

      </div>
    </div>
  );
}
