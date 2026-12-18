'use client';
import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { MailCheck } from 'lucide-react';
import { completeLogin } from '@/utils/session';
import { AuthAlert, AuthCard, AuthField, AuthHeader, AuthPageShell, AuthSubmit, authLinkClass } from '../../components/AuthPageShell';
import { OtpInput, ResendButton, emptyOtp, requestNewCode, OTP_LENGTH } from './OtpInput';
import { clearPendingPassword, takePendingPassword } from './pendingPassword';

function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const emailFromLink = (searchParams.get('email') ?? '').trim();
    const fromLogin = searchParams.get('from') === 'login';
    const [email, setEmail] = useState(emailFromLink);
    // The address from the link is shown read-only, but can be changed on request.
    const [editingEmail, setEditingEmail] = useState(!emailFromLink);
    // Password typed on /register or /login a moment ago (memory only), tied to that address.
    const [pending] = useState(() => {
        const password = emailFromLink ? takePendingPassword(emailFromLink) : null;
        return password ? { email: emailFromLink, password } : null;
    });
    const remembered = pending && pending.email.toLowerCase() === email.trim().toLowerCase() ? pending.password : null;
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState<string[]>(emptyOtp);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!email.trim()) {
            setError('Vui lòng nhập email bạn đã đăng ký.');
            return;
        }
        const fullOtp = otp.join('');
        if (fullOtp.length !== OTP_LENGTH) {
            setError('Vui lòng nhập đầy đủ mã xác nhận 6 số.');
            return;
        }
        const pw = remembered ?? password;
        if (!pw) {
            setError('Vui lòng nhập mật khẩu bạn đã đặt khi đăng ký.');
            return;
        }

        setIsLoading(true);
        try {
            const res = await fetch('/api/auth/verify-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), otp: fullOtp, password: pw })
            });
            const data = await res.json().catch(() => null);

            if (res.ok && data?.token) {
                clearPendingPassword();
                await completeLogin(data);
                // Full reload so every component picks up the new session.
                window.location.href = '/dashboard';
                return;
            } else if (res.status === 429) {
                setError('Bạn đã thử quá nhiều lần. Vui lòng chờ vài phút.');
            } else {
                setError(data?.message || 'Xác thực thất bại.');
            }
        } catch {
            setError('Lỗi kết nối đến máy chủ.');
        }
        setIsLoading(false);
    };

    return (
        <AuthCard>
            <AuthHeader
                icon={<MailCheck className="h-8 w-8" aria-hidden="true" />}
                title="Xác nhận email"
                subtitle={emailFromLink
                    ? <>Chúng tôi đã gửi một mã OTP 6 số đến email<br /><strong className="text-[var(--foreground)]">{emailFromLink}</strong></>
                    : 'Nhập email đã đăng ký và mã OTP 6 số trong thư xác nhận.'}
            />

            {error && <AuthAlert tone="error">{error}</AuthAlert>}

            <form onSubmit={handleVerify} className="space-y-6">
                {editingEmail ? (
                    <AuthField
                        id="verify-email"
                        label="Email đã đăng ký"
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                    />
                ) : (
                    <p className="text-center text-xs text-[var(--muted)]">
                        Không phải email của bạn?{' '}
                        <button type="button" onClick={() => setEditingEmail(true)} className={authLinkClass}>Đổi email</button>
                    </p>
                )}

                <fieldset>
                    <legend className="sr-only">Mã xác nhận 6 số</legend>
                    <OtpInput value={otp} onChange={setOtp} />
                </fieldset>

                {!remembered && (
                    <AuthField
                        id="verify-password"
                        label="Mật khẩu bạn đã đặt khi đăng ký"
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••"
                    />
                )}

                <AuthSubmit loading={isLoading}>Xác nhận</AuthSubmit>
            </form>

            <div className="mt-6">
                <ResendButton initialSeconds={fromLogin || !emailFromLink ? 0 : undefined} onResend={() => requestNewCode('/api/auth/resend-verification', email.trim())} />
            </div>

            <p className="mt-8 text-center text-sm text-[var(--muted)]">
                Bạn đã gửi nhầm email?<br />
                <Link href="/register" className={`mt-2 inline-block ${authLinkClass}`}>Đăng ký lại</Link>
            </p>
        </AuthCard>
    );
}

export default function VerifyEmailPage() {
    return (
        <AuthPageShell>
            <Suspense fallback={<p className="text-[var(--muted)]">Đang tải...</p>}>
                <VerifyEmailContent />
            </Suspense>
        </AuthPageShell>
    );
}
