import React from 'react';
import { pageMetadata } from '../../_components/site';

export const metadata = pageMetadata({
  title: 'Điều khoản sử dụng và bản quyền',
  description: 'Điều khoản dịch vụ và chính sách bản quyền (DMCA) của QR.DrNinhMai.',
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Điều Khoản Sử Dụng & DMCA
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400">
            Xin vui lòng đọc kỹ trước khi sử dụng hệ sinh thái số của chúng tôi.
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 dark:border-zinc-800 prose prose-purple dark:prose-invert max-w-none">
            <h2>1. Chấp thuận điều khoản</h2>
            <p>Khi sử dụng công cụ khởi tạo Mã QR của DrNinhMai (QR.DrNinhMai.io.vn), bạn thừa nhận rằng bạn đã tinh ý đọc, hiểu và đồng ý tuân thủ toàn bộ thoả thuận quy định này. Nếu không đồng ý, xin từ chối cung cấp dịch vụ hoặc sử dụng công cụ hệ thống.</p>

            <h2>2. Phạm vi sử dụng và Giới hạn miễn trừ</h2>
            <p>Hệ thống cung cấp phần mềm dạng “nguyên trạng” (as is). Chúng tôi miễn trừ 100% trách nhiệm đối với:</p>
            <ul>
                <li><strong>Nội dung đích:</strong> Người dùng chịu hoàn toàn trách nhiệm trước pháp luật về văn bản, đường dẫn (URL), tệp đính kèm (PDF/Image) được giấu bên trong Mã QR.</li>
                <li><strong>Mã QR Động & Tính liên tục:</strong> Trong trường hợp server gián đoạn hoặc tên miền thay đổi, các Link chuyển hướng (Dynamic QR) có thể không hoạt động như mong muốn. Người dùng phải thiết lập Backup dự phòng.</li>
            </ul>

            <h2>3. Chính sách Bản Quyền Tác Giả (DMCA)</h2>
            <p>Chúng tôi tôn trọng Quyền Sở hữu Trí tuệ. Nếu bạn phát hiện một mã QR chia sẻ từ nền tảng của chúng tôi (Sử dụng hệ thống File Drive qua hệ thống mã hoá phân tán của chúng tôi) vi phạm Đạo luật bản quyền ngàn thiên niên kỷ kỹ thuật số (DMCA):</p>
            <p>Xin vui lòng gửi <strong className="text-purple-600">Thông báo vi phạm DMCA</strong> chứa đầy đủ các chi tiết (Link mã QR lỗi, Đường dẫn URL nguyên bản, Bằng chứng chứng thực gốc) tới Email Trực Ban: <strong>support@drninhmai.io.vn</strong>. Sau thời gian tối đa 72h xác minh, chúng tôi sẽ cưỡng chế khoá/Remove mã đó vĩnh viễn khỏi Index.</p>

            <h2>4. Các hành vi Tuyệt đối cấm</h2>
            <p>Nhằm giữ vững tiêu chuẩn chuyên môn cao, hệ thống sẽ thực hiện Ban theo dải địa chỉ IP (CIDR) đối với các hành vi:</p>
            <ul>
                <li>Sử dụng mã QR kết nối tới trang Phishing lừa đảo, chiếm đoạt thông tin thẻ tín dụng/ví Crypto.</li>
                <li>Phân phối ấn phẩm Văn hoá/Y tế phi luân thường đạo lý, độc hại đối với trẻ em.</li>
                <li>Thực hiện DDOS làm cạn kiệt băng thông sinh khối của Máy Chủ tính toán lõi.</li>
            </ul>
        </div>
      </div>
    </div>
  );
}
