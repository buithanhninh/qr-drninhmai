'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { AuthAlert, AuthCard, AuthField, AuthHeader, AuthPageShell, AuthSubmit, authLinkClass } from '../../components/AuthPageShell';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const handleForgot = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await res.json().catch(() => null);

            if (res.ok) {
                setSuccess(data?.message || 'Mã khôi phục đã được gửi.');
                setTimeout(() => {
                    router.push(`/reset-password?email=${encodeURIComponent(email.trim())}`);
                }, 2000);
            } else if (res.status === 429) {
                setError('Bạn đã yêu cầu quá nhiều lần. Vui lòng thử lại sau ít phút.');
            } else {
                setError(data?.message || 'Không thể gửi mã.');
            }
        } catch {
            setError('Lỗi kết nối đến máy chủ.');
        }
        setIsLoading(false);
    };

    return (
        <AuthPageShell>
            <AuthCard>
                <AuthHeader
                    icon={<KeyRound className="h-8 w-8" aria-hidden="true" />}
                    title="Khôi phục mật khẩu"
                    subtitle="Nhập email của bạn để nhận mã khôi phục"
                />

                {error && <AuthAlert tone="error">{error}</AuthAlert>}
                {success && <AuthAlert tone="success">{success}<br />Đang chuyển hướng...</AuthAlert>}

                <form onSubmit={handleForgot} className="space-y-4">
                    <AuthField
                        id="forgot-email"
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
                    <AuthSubmit loading={isLoading} disabled={!!success}>Gửi mã khôi phục</AuthSubmit>
                </form>

                <p className="mt-6 text-center text-sm text-[var(--muted)]">
                    Đã có mã?{' '}
                    <Link href={`/reset-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ''}`} className={authLinkClass}>Nhập mã</Link>
                </p>
                <p className="mt-2 text-center text-sm text-[var(--muted)]">
                    Nhớ mật khẩu?{' '}
                    <Link href="/login" className={authLinkClass}>Quay lại đăng nhập</Link>
                </p>
            </AuthCard>
        </AuthPageShell>
    );
}
