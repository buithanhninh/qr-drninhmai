import type { Metadata } from 'next';
import { RegisterForm } from './RegisterForm';

// Metadata lives on the page (not a layout) so /register/[eventCode] keeps its own title.
export const metadata: Metadata = {
  title: 'Đăng ký tài khoản',
  description: 'Tạo tài khoản QR.DrNinhMai miễn phí bằng Google hoặc email để lưu và quản lý mã QR trên mọi thiết bị.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
