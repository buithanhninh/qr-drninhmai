'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthAlert, AuthCard, AuthDivider, AuthField, AuthHeader, AuthPageShell, AuthSubmit, authLinkClass } from '../../components/AuthPageShell';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { postLoginPath } from '@/utils/session';
import { setPendingPassword } from '../verify-email/pendingPassword';

export function RegisterForm() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Mật khẩu nhập lại không khớp.');
            return;
        }

        setIsLoading(true);
        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name.trim(), email, password })
            });
            const data = await res.json().catch(() => null);

            if (res.ok) {
                setPendingPassword(email, password);
                router.push(`/verify-email?email=${encodeURIComponent(email)}`);
                return;
            }
            setError(res.status === 429
                ? 'Bạn đã thử quá nhiều lần. Vui lòng chờ vài phút.'
                : data?.message || 'Đăng ký thất bại.');
        } catch {
            setError('Lỗi kết nối đến máy chủ.');
        }
        setIsLoading(false);
    };

    return (
        <AuthPageShell>
            <AuthCard>
                <AuthHeader title="Tạo tài khoản mới" subtitle="Tham gia cùng QR.DrNinhMai ngay hôm nay" />

                {error && <AuthAlert tone="error">{error}</AuthAlert>}

                <GoogleSignIn text="signup_with" onDone={() => { window.location.href = postLoginPath(); }} />

                <AuthDivider label="Hoặc đăng ký bằng email" />

                <form onSubmit={handleRegister} className="space-y-4">
                    <AuthField
                        id="register-name"
                        label="Họ và tên"
                        type="text"
                        name="name"
                        autoComplete="name"
                        required
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                    />
                    <AuthField
                        id="register-email"
                        label="Email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                    />
                    <AuthField
                        id="register-password"
                        label="Mật khẩu"
                        type="password"
                        name="new-password"
                        autoComplete="new-password"
                        required
                        minLength={6}
                        maxLength={128}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Ít nhất 6 ký tự"
                    />
                    <AuthField
                        id="register-password-confirm"
                        label="Nhập lại mật khẩu"
                        type="password"
                        name="confirm-password"
                        autoComplete="new-password"
                        required
                        minLength={6}
                        maxLength={128}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                    />
                    <AuthSubmit loading={isLoading}>Tạo tài khoản</AuthSubmit>
                </form>

                <p className="mt-8 text-center text-sm text-[var(--muted)]">
                    Đã có tài khoản?{' '}
                    <Link href="/login" className={authLinkClass}>Đăng nhập ngay</Link>
                </p>
            </AuthCard>
        </AuthPageShell>
    );
}
