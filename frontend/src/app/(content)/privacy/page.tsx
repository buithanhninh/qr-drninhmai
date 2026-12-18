import React from 'react';
import { pageMetadata } from '../../_components/site';

export const metadata = pageMetadata({
  title: 'Chính sách bảo mật',
  description: 'Cách QR.DrNinhMai thu thập, sử dụng và bảo vệ dữ liệu, kể cả khi bạn lưu tệp lên Google Drive của mình.',
});

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Chính Sách Bảo Mật
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400">
            Cập nhật lần cuối: Tháng 04/2026. Lời cam kết cao nhất định tôn trọng và bảo vệ quyền riêng tư cá nhân.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 prose prose-blue dark:prose-invert max-w-none">
            <h2>1. Thu thập thông tin</h2>
            <p>Chúng tôi (hệ thống QR.DrNinhMai) không chủ động yêu cầu bạn cung cấp các thông tin nhạy cảm. Hệ thống thiết lập cho phép việc khởi tạo Mã ngang hàng (QR Static) hoàn toàn không để lại dấu vết trên máy chủ chung.</p>
            <p>Trong trường hợp người dùng cần sử dụng <strong className="text-blue-600">tính năng Tài Khoản và Tải File lên Drive</strong>, chúng tôi sẽ yêu cầu việc đăng nhập thông qua OAuth 2.0 của Google. Thông tin thu thập tự động bao gồm: Địa chỉ Email (để định danh người lưu), và Tên hiển thị.</p>

            <h2>2. Kiến trúc Bảo mật Google Drive Bypass</h2>
            <p>QR.DrNinhMai tự hào loại bỏ hệ thống lưu trữ tập trung rủi ro cao. Nghĩa là:</p>
            <ul>
                <li>Nếu anh/chị tải file PDF/Ảnh lên, hệ thống sẽ sử dụng quyền `https://www.googleapis.com/auth/drive.file`.</li>
                <li>Hệ thống <strong>chỉ có quyền can thiệp vào đúng những tập tin mà nền tảng này tự tải lên</strong>.</li>
                <li>Tuyệt đối <strong>KHÔNG</strong> có quyền lấy, sao chép, đọc hay tinh chỉnh bất cứ dữ liệu riêng tư nào khác trên Drive của bạn. Điều này được Google giám sát nghiêm ngặt theo chứng chỉ Trust & Safety.</li>
            </ul>

            <h2>3. Sử dụng thông tin</h2>
            <p>Email của bạn chỉ lưu trữ trong Database nhằm giúp bạn truy cập lại “Dự án của tôi” để phục hồi mã QR, hoàn toàn không được bán cho bên thứ ba, hay gửi thư quảng cáo (Spam).</p>

            <h2>4. Tiêu chuẩn Y khoa (HIPAA Compliance Reference)</h2>
            <p>Nếu bạn là một cán bộ Y tế dùng công cụ để tạo mã QR chứa thông tin Bệnh án, Đơn Thuốc, hệ thống sẽ không có quyền nắm giữ file cứng. Bạn có toàn quyền thu hồi truy cập, thay đổi hạn quét mật mã hoặc huỷ Tệp mà không có sự liên quan nào đến máy chủ của DrNinhMai.</p>

            <h2>5. Sự chấp thuận</h2>
            <p>Bằng việc tiếp tục truy cập dải tên miền quốc tế *.drninhmai.io.vn cùng các thao tác tạo QR cơ sở, bạn được ngầm hiểu là đã đọc và nhất trí với các phân hạng của văn kiện Pháp lý hiển thị trên.</p>
        </div>
      </div>
    </div>
  );
}
