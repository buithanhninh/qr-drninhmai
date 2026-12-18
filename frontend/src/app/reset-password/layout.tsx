import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đặt lại mật khẩu',
  description: 'Nhập mã khôi phục và đặt mật khẩu mới cho tài khoản QR.DrNinhMai.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
