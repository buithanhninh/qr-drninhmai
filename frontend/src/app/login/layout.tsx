import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đăng nhập',
  description: 'Đăng nhập QR.DrNinhMai bằng Google hoặc email để quản lý mã QR, dự án và sự kiện.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
