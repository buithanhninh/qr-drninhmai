using System.Net;
using System.Net.Mail;

namespace QR.Backend.Services
{
    public class EmailSenderService : IEmailSenderService
    {
        private readonly string _smtpServer;
        private readonly int _smtpPort;
        private readonly string _smtpUser;
        private readonly string _smtpPassword;

        public EmailSenderService(IConfiguration configuration)
        {
            _smtpServer = configuration["Smtp:Server"] ?? "smtp.gmail.com";
            _smtpPort = configuration.GetValue("Smtp:Port", 587);
            _smtpUser = configuration["Smtp:User"] ?? string.Empty;
            _smtpPassword = configuration["Smtp:Password"] ?? string.Empty;
        }

        public async Task SendVerificationOtpAsync(string toEmail, string name, string otp)
        {
            var subject = "Xác nhận địa chỉ email của bạn - QR.DrNinhMai";
            var body = $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;'>
                    <h2 style='color: #4f46e5; text-align: center;'>Xác nhận Email</h2>
                    <p>Xin chào <strong>{WebUtility.HtmlEncode(name)}</strong>,</p>
                    <p>Cảm ơn bạn đã đăng ký tài khoản. Vui lòng sử dụng mã OTP dưới đây để xác nhận địa chỉ email của bạn:</p>
                    <div style='text-align: center; margin: 30px 0;'>
                        <span style='font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #111827; background: #f3f4f6; padding: 10px 20px; border-radius: 8px;'>{WebUtility.HtmlEncode(otp)}</span>
                    </div>
                    <p>Mã này có hiệu lực trong 15 phút.</p>
                    <hr style='border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;' />
                    <p style='color: #6b7280; font-size: 12px; text-align: center;'>Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email.</p>
                </div>";

            await SendEmailAsync(toEmail, subject, body);
        }

        public async Task SendPasswordResetOtpAsync(string toEmail, string name, string otp)
        {
            var subject = "Yêu cầu đặt lại mật khẩu - QR.DrNinhMai";
            var body = $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;'>
                    <h2 style='color: #4f46e5; text-align: center;'>Đặt lại mật khẩu</h2>
                    <p>Xin chào <strong>{WebUtility.HtmlEncode(name)}</strong>,</p>
                    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng sử dụng mã OTP dưới đây để tiếp tục:</p>
                    <div style='text-align: center; margin: 30px 0;'>
                        <span style='font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #111827; background: #f3f4f6; padding: 10px 20px; border-radius: 8px;'>{WebUtility.HtmlEncode(otp)}</span>
                    </div>
                    <p>Mã này có hiệu lực trong 15 phút.</p>
                    <hr style='border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;' />
                    <p style='color: #6b7280; font-size: 12px; text-align: center;'>Nếu bạn không yêu cầu thay đổi mật khẩu, vui lòng bỏ qua email này.</p>
                </div>";

            await SendEmailAsync(toEmail, subject, body);
        }

        private static string CleanHeaderValue(string value) =>
            new string(value.Where(c => c != '\r' && c != '\n' && c != '"' && c != '\0').ToArray()).Trim();

        private async Task SendEmailAsync(string to, string subject, string htmlBody)
        {
            if (string.IsNullOrWhiteSpace(_smtpUser) || string.IsNullOrWhiteSpace(_smtpPassword))
            {
                throw new InvalidOperationException("SMTP credentials are not configured.");
            }

            using var client = new SmtpClient(_smtpServer, _smtpPort)
            {
                Credentials = new NetworkCredential(_smtpUser, _smtpPassword),
                EnableSsl = true
            };

            var mailMessage = new MailMessage
            {
                From = new MailAddress(_smtpUser, "QR.DrNinhMai"),
                Subject = CleanHeaderValue(subject),
                Body = htmlBody,
                IsBodyHtml = true
            };

            // MailAddress rejects malformed input; CR/LF/quotes are stripped so nothing can reach the headers.
            mailMessage.To.Add(new MailAddress(CleanHeaderValue(to)));

            await client.SendMailAsync(mailMessage);
        }
    }
}
