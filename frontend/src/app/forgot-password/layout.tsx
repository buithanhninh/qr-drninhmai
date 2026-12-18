import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Quên mật khẩu',
  description: 'Nhận mã khôi phục qua email để đặt lại mật khẩu tài khoản QR.DrNinhMai.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
