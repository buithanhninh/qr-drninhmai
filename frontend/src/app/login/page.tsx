'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthAlert, AuthCard, AuthDivider, AuthField, AuthHeader, AuthPageShell, AuthSubmit, authLinkClass } from '../../components/AuthPageShell';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { completeLogin, postLoginPath } from '@/utils/session';
import { setPendingPassword } from '../verify-email/pendingPassword';

const UNVERIFIED_MESSAGE = 'Vui lòng xác nhận email trước khi đăng nhập.';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const res = await fetch('/api/auth/login-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json().catch(() => null);

            if (res.ok && data?.token) {
                await completeLogin(data);
                window.location.href = postLoginPath();
                return;
            }
            if (res.status === 429) {
                setError('Bạn đã thử quá nhiều lần. Vui lòng chờ vài phút.');
            } else if (data?.message === UNVERIFIED_MESSAGE) {
                setPendingPassword(email, password);
                router.push(`/verify-email?email=${encodeURIComponent(email)}&from=login`);
                return;
            } else {
                setError(data?.message || 'Đăng nhập thất bại.');
            }
        } catch {
            setError('Lỗi kết nối đến máy chủ.');
        }
        setIsLoading(false);
    };

    return (
        <AuthPageShell>
            <AuthCard>
                <AuthHeader title="Chào mừng trở lại" subtitle="Đăng nhập vào tài khoản QR.DrNinhMai của bạn" />

                {error && <AuthAlert tone="error">{error}</AuthAlert>}

                <GoogleSignIn oneTap onDone={() => { window.location.href = postLoginPath(); }} />

                <AuthDivider label="Hoặc dùng email" />

                <form onSubmit={handleLogin} className="space-y-4">
                    <AuthField
                        id="login-email"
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
                        id="login-password"
                        label="Mật khẩu"
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        aside={<Link href="/forgot-password" className={`text-xs ${authLinkClass}`}>Quên mật khẩu?</Link>}
                    />
                    <AuthSubmit loading={isLoading}>Đăng nhập</AuthSubmit>
                </form>

                <p className="mt-8 text-center text-sm text-[var(--muted)]">
                    Chưa có tài khoản?{' '}
                    <Link href="/register" className={authLinkClass}>Đăng ký ngay</Link>
                </p>
            </AuthCard>
        </AuthPageShell>
    );
}
