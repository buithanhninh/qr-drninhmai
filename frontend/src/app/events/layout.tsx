import { pageMetadata } from '../_components/site'

export const metadata = pageMetadata({
  title: 'Sự kiện',
  description: 'Tạo sự kiện, nhận đăng ký, phát vé QR và check-in khách mời.',
  noindex: true,
})

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children
}
