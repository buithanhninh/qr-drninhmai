import { pageMetadata } from '../_components/site'

export const metadata = pageMetadata({
  title: 'Dự án của tôi',
  description: 'Quản lý mã QR đã lưu: sửa nội dung mã động, xem lượt quét và tải lại mã.',
  noindex: true,
})

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children
}
