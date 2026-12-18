'use client';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LockKeyhole } from 'lucide-react';
import { AuthAlert, AuthCard, AuthField, AuthHeader, AuthPageShell, AuthSubmit } from '../../components/AuthPageShell';
import { OtpInput, ResendButton, emptyOtp, requestNewCode, OTP_LENGTH } from '../verify-email/OtpInput';

function ResetPasswordContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const emailFromLink = (searchParams.get('email') ?? '').trim();
    const [email, setEmail] = useState(emailFromLink);
    // The address from the link is shown read-only, but can be changed on request.
    const [editingEmail, setEditingEmail] = useState(!emailFromLink);
    const [otp, setOtp] = useState<string[]>(emptyOtp);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        const fullOtp = otp.join('');
        if (!email.trim()) {
            setError('Vui lòng nhập email nhận mã.');
            return;
        }
        if (fullOtp.length !== OTP_LENGTH) {
            setError('Vui lòng nhập đầy đủ mã OTP 6 số.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Mật khẩu nhập lại không khớp.');
            return;
        }

        setIsLoading(true);
        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), otp: fullOtp, newPassword })
            });
            const data = await res.json().catch(() => null);

            if (res.ok) {
                setSuccess(data?.message || 'Đặt lại mật khẩu thành công.');
                setTimeout(() => {
                    router.push('/login');
                }, 2000);
            } else if (res.status === 429) {
                setError('Bạn đã thử quá nhiều lần. Vui lòng chờ vài phút.');
            } else {
                setError(data?.message || 'Khôi phục thất bại.');
            }
        } catch {
            setError('Lỗi kết nối đến máy chủ.');
        }
        setIsLoading(false);
    };

    return (
        <AuthCard>
            <AuthHeader
                icon={<LockKeyhole className="h-8 w-8" aria-hidden="true" />}
                title="Mật khẩu mới"
                subtitle="Nhập mã OTP và thiết lập mật khẩu mới"
            />

            {error && <AuthAlert tone="error">{error}</AuthAlert>}
            {success && <AuthAlert tone="success">{success}<br />Đang chuyển hướng...</AuthAlert>}

            <form onSubmit={handleReset} className="space-y-4">
                <AuthField
                    id="reset-email"
                    label="Email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    readOnly={!editingEmail}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    aside={!editingEmail ? (
                        <button type="button" onClick={() => setEditingEmail(true)} className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]">
                            Đổi email
                        </button>
                    ) : undefined}
                />

                <fieldset>
                    <legend className="mb-1.5 ml-1 block text-sm font-medium text-[var(--foreground)]">Mã OTP (6 số)</legend>
                    <OtpInput value={otp} onChange={setOtp} accent="emerald" />
                    <div className="mt-3">
                        <ResendButton onResend={() => requestNewCode('/api/auth/forgot-password', email.trim())} />
                    </div>
                </fieldset>

                <AuthField
                    id="reset-new-password"
                    label="Mật khẩu mới"
                    type="password"
                    name="new-password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    maxLength={128}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Ít nhất 6 ký tự"
                />
                <AuthField
                    id="reset-new-password-confirm"
                    label="Nhập lại mật khẩu mới"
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

                <AuthSubmit loading={isLoading} disabled={!!success}>Đặt lại mật khẩu</AuthSubmit>
            </form>
        </AuthCard>
    );
}

export default function ResetPasswordPage() {
    return (
        <AuthPageShell>
            <Suspense fallback={<p className="text-[var(--muted)]">Đang tải...</p>}>
                <ResetPasswordContent />
            </Suspense>
        </AuthPageShell>
    );
}
