namespace QR.Backend.Services
{
    public interface IEmailSenderService
    {
        Task SendVerificationOtpAsync(string toEmail, string name, string otp);
        Task SendPasswordResetOtpAsync(string toEmail, string name, string otp);
    }
}
