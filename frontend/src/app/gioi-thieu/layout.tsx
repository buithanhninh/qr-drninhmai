import { pageMetadata } from '../_components/site'

export const metadata = pageMetadata({
  title: 'Tác giả và cố vấn chuyên môn',
  description: 'Thông tin về ThS. BS. Ninh Thị Phương Mai – tác giả và cố vấn chuyên môn của QR.DrNinhMai.',
})

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children
}
