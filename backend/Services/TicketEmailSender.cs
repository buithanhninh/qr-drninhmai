using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Text;
using System.Text.Json;
using QR.Backend.Models;

namespace QR.Backend.Services
{
    /// <summary>The organiser's Google token was rejected (expired or revoked): stop and ask them to reconnect.</summary>
    public class GmailAuthException : Exception
    {
        public GmailAuthException(string message) : base(message) { }
    }

    /// <summary>One ticket could not be sent (bad address, Gmail refused it...). Other tickets may still go through.</summary>
    public class TicketEmailException : Exception
    {
        public TicketEmailException(string message) : base(message) { }
    }

    /// <summary>Sends ticket emails through the Gmail API with the organiser's own OAuth access token.</summary>
    public class TicketEmailSender
    {
        public const string GmailExpiredMessage =
            "Quyền gửi Gmail đã hết hạn (Google chỉ cấp trong 60 phút). Vui lòng bấm \"Cho phép gửi bằng Gmail\" rồi gửi lại.";

        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ILogger<TicketEmailSender> _logger;

        public TicketEmailSender(IHttpClientFactory httpClientFactory, ILogger<TicketEmailSender> logger)
        {
            _httpClientFactory = httpClientFactory;
            _logger = logger;
        }

        public async Task SendAsync(string accessToken, Ticket ticket, Event evt, CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(accessToken)) throw new GmailAuthException(GmailExpiredMessage);

            // Header values must never carry CR/LF (header injection) or quotes (display-name breakout).
            var address = CleanHeaderValue(ticket.AttendeeEmail ?? "").Replace(" ", "");
            if (!IsValidEmail(address)) throw new TicketEmailException("Địa chỉ email không hợp lệ");
            var name = string.IsNullOrWhiteSpace(ticket.AttendeeName) ? null : CleanHeaderValue(ticket.AttendeeName);
            var subject = CleanHeaderValue($"🎫 Vé tham dự: {evt.Title}");

            var mime = new StringBuilder();
            // Display name and subject are RFC 2047 encoded, so they cannot inject headers.
            mime.Append($"To: {(name != null ? $"{EncodeWord(name)} <{address}>" : address)}\r\n");
            mime.Append($"Subject: {EncodeWord(subject)}\r\n");
            mime.Append("MIME-Version: 1.0\r\n");
            mime.Append("Content-Type: text/html; charset=UTF-8\r\n");
            mime.Append("Content-Transfer-Encoding: base64\r\n\r\n");
            mime.Append(Convert.ToBase64String(Encoding.UTF8.GetBytes(BuildHtml(ticket, evt))));

            var raw = Convert.ToBase64String(Encoding.UTF8.GetBytes(mime.ToString()))
                .Replace('+', '-').Replace('/', '_').TrimEnd('=');

            var client = _httpClientFactory.CreateClient("gmail");
            using var request = new HttpRequestMessage(HttpMethod.Post, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send")
            {
                Content = new StringContent(JsonSerializer.Serialize(new { raw }), Encoding.UTF8, "application/json"),
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

            HttpResponseMessage response;
            try
            {
                response = await client.SendAsync(request, cancellationToken);
            }
            catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
            {
                // HttpClient timeout: fail this one email, not the whole run.
                _logger.LogWarning(ex, "Gmail API timed out");
                throw new TicketEmailException("Gmail phản hồi quá chậm. Vui lòng thử lại.");
            }
            catch (HttpRequestException ex)
            {
                _logger.LogWarning(ex, "Gmail API unreachable");
                throw new TicketEmailException("Không kết nối được Gmail. Vui lòng thử lại.");
            }

            using (response)
            {
                if (response.IsSuccessStatusCode) return;

                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                var googleMessage = body;
                try
                {
                    using var doc = JsonDocument.Parse(body);
                    googleMessage = doc.RootElement.GetProperty("error").GetProperty("message").GetString() ?? body;
                }
                catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException) { }

                if (response.StatusCode is HttpStatusCode.Unauthorized
                    || googleMessage.Contains("Invalid Credentials", StringComparison.OrdinalIgnoreCase)
                    || (response.StatusCode == HttpStatusCode.Forbidden && googleMessage.Contains("scope", StringComparison.OrdinalIgnoreCase)))
                    throw new GmailAuthException(GmailExpiredMessage);

                _logger.LogWarning("Gmail send failed ({Status}): {Message}", (int)response.StatusCode, googleMessage);
                throw new TicketEmailException(googleMessage.Length > 300 ? googleMessage[..300] : googleMessage);
            }
        }

        private static string CleanHeaderValue(string value) =>
            new string(value.Where(c => c != '\r' && c != '\n' && c != '"' && c != '\0').ToArray()).Trim();

        private static string EncodeWord(string value) =>
            $"=?UTF-8?B?{Convert.ToBase64String(Encoding.UTF8.GetBytes(value))}?=";

        private static bool IsValidEmail(string address)
        {
            try { return new MailAddress(address).Address == address; }
            catch (FormatException) { return false; }
            catch (ArgumentException) { return false; }
        }

        private static string H(string? value) => WebUtility.HtmlEncode(value ?? "");

        private static string BuildHtml(Ticket ticket, Event evt)
        {
            var ticketUrl = $"https://qr.drninhmai.io.vn/ticket/{Uri.EscapeDataString(ticket.TicketCode)}";
            // Event times are stored in UTC; attendees read them in Vietnam time.
            var start = VnTime.ToVn(evt.StartDate);
            var end = VnTime.ToVn(evt.EndDate);
            var timeText = start.Date == end.Date
                ? $"{start:HH:mm} - {end:HH:mm}"
                : $"{start:HH:mm dd/MM} - {end:HH:mm dd/MM}";
            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;'>
                    <div style='background: linear-gradient(135deg, #7c3aed, #4f46e5); color: white; padding: 30px; border-radius: 16px 16px 0 0; text-align: center;'>
                        <h1 style='margin: 0; font-size: 24px;'>🎫 {H(evt.Title)}</h1>
                    </div>
                    <div style='background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;'>
                        <p style='font-size: 16px; color: #374151;'>Xin chào <strong>{H(ticket.AttendeeName ?? "Quý khách")}</strong>,</p>
                        <p style='color: #6b7280;'>Bạn đã được mời tham dự sự kiện. Dưới đây là thông tin vé của bạn:</p>

                        <div style='background: white; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin: 20px 0;'>
                            <table style='width: 100%; border-collapse: collapse;'>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>📅 Ngày</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{H(start.ToString("dd/MM/yyyy"))}</td></tr>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>⏰ Giờ (giờ Việt Nam)</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{H(timeText)}</td></tr>
                                {(evt.Location != null ? $"<tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>📍 Địa điểm</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{H(evt.Location)}</td></tr>" : "")}
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>🏷️ Loại vé</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{H(ticket.TicketType)}</td></tr>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>🔖 Mã vé</td><td style='padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #7c3aed;'>{H(ticket.TicketCode)}</td></tr>
                            </table>
                        </div>

                        <div style='text-align: center; margin: 24px 0;'>
                            <a href='{H(ticketUrl)}'
                               style='display: inline-block; background: linear-gradient(135deg, #7c3aed, #4f46e5); color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 16px;'>
                                🎫 Xem Vé & Mã QR
                            </a>
                        </div>

                        <p style='color: #9ca3af; font-size: 12px; text-align: center; margin-top: 20px;'>
                            Vui lòng mở link trên để xem mã QR và trình tại cổng vào để check-in.<br>
                            Powered by <a href='https://qr.drninhmai.io.vn' style='color: #7c3aed;'>QR.DrNinhMai</a>
                        </p>
                    </div>
                </div>
            ";
        }
    }
}
