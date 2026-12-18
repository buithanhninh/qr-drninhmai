import Link from 'next/link';
import { pageMetadata } from '../../_components/site';

export const metadata = pageMetadata({
  title: 'Hướng dẫn sử dụng',
  description: 'Các bước tạo mã QR có xem trước trực tiếp, lưu vào Dự án của tôi, tạo danh thiếp động và quản lý vé, check-in sự kiện trên QR.DrNinhMai.',
});

type Step = {
  title: string;
  accent: string;
  intro: string;
  items: { label: string; text: string }[];
  tip?: string;
};

const steps: Step[] = [
  {
    title: 'Chọn loại mã và nhập nội dung',
    accent: 'bg-blue-500',
    intro: 'Ở trang chủ, chọn loại mã ở thanh phía trên ô nhập. Các loại hay dùng hiện sẵn; bấm “Tất cả” để mở danh sách đầy đủ và tìm theo tên.',
    items: [
      { label: 'Liên kết và liên hệ', text: 'Đường dẫn website, văn bản, email, tin nhắn SMS, số điện thoại, Wi-Fi.' },
      { label: 'Danh thiếp', text: 'Họ tên, chức danh, số điện thoại, email, địa chỉ và ảnh đại diện.' },
      { label: 'Tệp', text: 'PDF hoặc hình ảnh, được tải lên Google Drive của bạn rồi gắn vào mã.' },
      { label: 'Ứng dụng và mạng xã hội', text: 'Liên kết App Store, Google Play và các trang mạng xã hội.' },
    ],
    tip: 'Mã xem trước cập nhật ngay khi bạn gõ, nên bạn có thể kiểm tra nội dung trước khi tải xuống.',
  },
  {
    title: 'Tuỳ chỉnh giao diện',
    accent: 'bg-purple-500',
    intro: 'Mở phần tuỳ chỉnh bên cạnh ô xem trước để đổi giao diện mã. Mọi thay đổi hiện ngay trên bản xem trước.',
    items: [
      { label: 'Màu và hình dạng', text: 'Màu mã, màu nền, màu chuyển sắc và kiểu chấm, kiểu góc.' },
      { label: 'Khung và chữ', text: 'Thêm khung kèm lời nhắc như “Quét để xem thực đơn”.' },
      { label: 'Logo', text: 'Chèn logo vào giữa mã. Hệ thống nâng mức sửa lỗi để mã vẫn quét được.' },
    ],
    tip: 'Giữ màu mã đậm hơn màu nền rõ rệt và quét thử bằng điện thoại trước khi in.',
  },
  {
    title: 'Tải xuống hoặc lưu vào Dự án của tôi',
    accent: 'bg-emerald-500',
    intro: 'Bạn có thể tải mã về ngay, hoặc lưu lại để quản lý về sau.',
    items: [
      { label: 'Tải xuống', text: 'PNG theo kích thước bạn chọn, hoặc SVG khi cần in khổ lớn.' },
      { label: 'Mã tĩnh', text: 'Nội dung nằm trực tiếp trong mã. Không cần lưu, nhưng không sửa được sau khi in.' },
      { label: 'Mã động', text: 'Mã trỏ tới một đường dẫn ngắn của hệ thống. Bạn đổi nội dung bất cứ lúc nào mà không phải in lại.' },
      { label: 'Dự án của tôi', text: 'Mọi mã đã lưu nằm ở trang Dự án. Tại đây bạn tìm kiếm, đổi tên, sửa nội dung, nhân bản, tải lại hoặc xoá mã.' },
    ],
    tip: 'Bạn có thể lưu mà chưa cần đăng nhập. Khi đăng nhập sau đó, các dự án trên trình duyệt này được chuyển vào tài khoản của bạn.',
  },
  {
    title: 'Theo dõi lượt quét',
    accent: 'bg-indigo-500',
    intro: 'Với mã động, mở một dự án trong Dự án của tôi để xem thống kê.',
    items: [
      { label: 'Lượt quét', text: 'Tổng số lượt và biểu đồ theo ngày.' },
      { label: 'Thiết bị và trình duyệt', text: 'Tỷ lệ điện thoại, máy tính bảng, máy tính; hệ điều hành; trình duyệt hoặc ứng dụng đã dùng để quét.' },
    ],
  },
  {
    title: 'Danh thiếp động',
    accent: 'bg-teal-500',
    intro: 'Chọn loại Danh thiếp, điền thông tin rồi lưu dưới dạng mã động.',
    items: [
      { label: 'Trang danh thiếp', text: 'Người quét thấy một trang danh thiếp gọn gàng với các nút gọi, Zalo, nhắn tin, email, chỉ đường và chia sẻ.' },
      { label: 'Lưu vào danh bạ', text: 'Nút “Lưu vào danh bạ” tải tệp vCard để điện thoại thêm liên hệ chỉ với một lần chạm.' },
      { label: 'Cập nhật', text: 'Đổi số điện thoại hay chức danh trong Dự án của tôi; mã đã in vẫn dùng được.' },
    ],
  },
  {
    title: 'Sự kiện và check-in',
    accent: 'bg-amber-500',
    intro: 'Trang Sự kiện dùng cho hội thảo, lớp học hay buổi gặp mặt cần phát vé và điểm danh. Bạn cần đăng nhập để tạo sự kiện.',
    items: [
      { label: 'Tạo sự kiện', text: 'Nhập tên, thời gian, địa điểm và số chỗ. Có thể thêm nhiều phiên nếu sự kiện kéo dài nhiều buổi.' },
      { label: 'Nhận đăng ký', text: 'Gửi đường dẫn đăng ký cho khách. Mỗi người đăng ký nhận một vé có mã QR riêng.' },
      { label: 'Gửi vé', text: 'Gửi vé qua email cho từng khách hoặc cho cả danh sách, và xuất danh sách ra Excel.' },
      { label: 'Check-in', text: 'Nhân viên mở trang quét, nhập mã bảo mật check-in của sự kiện, rồi đưa vé của khách vào khung camera.' },
    ],
    tip: 'Đổi mã bảo mật check-in khi cần thu hồi quyền quét của người khác.',
  },
];

export default function InstructionsPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 py-12 lg:py-24 animate-fadeIn">
      <div data-page-shell className="app-page-shell">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-4 tracking-tight">
            Hướng dẫn sử dụng
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Từ tạo mã QR đầu tiên đến quản lý danh thiếp và check-in sự kiện.
          </p>
        </div>

        <ol className="grid gap-8 xl:grid-cols-2 xl:items-start list-none p-0 m-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="bg-white dark:bg-zinc-900 rounded-3xl p-8 md:p-10 shadow-sm border border-gray-100 dark:border-zinc-800 relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 w-1.5 h-full ${step.accent}`} aria-hidden="true" />
              <div className="flex items-center gap-4 mb-5">
                <span className="flex-shrink-0 w-11 h-11 bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white rounded-full flex items-center justify-center font-bold text-lg">
                  {index + 1}
                </span>
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white">{step.title}</h2>
              </div>
              <p className="text-gray-600 dark:text-gray-300">{step.intro}</p>
              <ul className="mt-4 space-y-2.5 text-[15px] text-gray-700 dark:text-gray-300">
                {step.items.map(item => (
                  <li key={item.label} className="flex gap-2">
                    <span className="mt-[9px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gray-400 dark:bg-zinc-500" aria-hidden="true" />
                    <span><strong className="text-gray-900 dark:text-white">{item.label}:</strong> {item.text}</span>
                  </li>
                ))}
              </ul>
              {step.tip && (
                <p className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700 dark:border-zinc-700 dark:bg-zinc-800/50 dark:text-gray-300">
                  <span className="font-semibold text-gray-900 dark:text-white">Mẹo: </span>{step.tip}
                </p>
              )}
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center">
          <Link href="/" className="apple-btn apple-btn-primary px-6 py-3">
            Tạo mã QR
          </Link>
          <Link href="/faq" className="apple-btn apple-btn-secondary px-6 py-3">
            Câu hỏi thường gặp
          </Link>
        </div>
      </div>
    </div>
  );
}
