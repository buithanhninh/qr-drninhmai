import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Xác nhận email',
  description: 'Nhập mã xác nhận đã gửi tới email để kích hoạt tài khoản QR.DrNinhMai.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
