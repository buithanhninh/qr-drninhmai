using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api")]
    public class EmailController : ControllerBase
    {
        private readonly AppDbContext _context;

        public EmailController(AppDbContext context)
        {
            _context = context;
        }

        public class SendTicketEmailRequest
        {
            public int TicketId { get; set; }
            /// <summary>Google OAuth access token (from frontend localStorage)</summary>
            public string AccessToken { get; set; } = string.Empty;
        }

        public class SendBulkEmailRequest
        {
            public int EventId { get; set; }
            /// <summary>Google OAuth access token</summary>
            public string AccessToken { get; set; } = string.Empty;
        }

        // POST /api/events/send-ticket
        [HttpPost("events/send-ticket")]
        public async Task<IActionResult> SendTicketEmail([FromBody] SendTicketEmailRequest request)
        {
            var ticket = await _context.Tickets
                .Include(t => t.Event)
                .FirstOrDefaultAsync(t => t.Id == request.TicketId);

            if (ticket == null)
                return NotFound(new { message = "Không tìm thấy vé" });

            if (string.IsNullOrWhiteSpace(ticket.AttendeeEmail))
                return BadRequest(new { message = "Vé không có email người nhận" });

            try
            {
                await SendViaGmailApi(request.AccessToken, ticket.AttendeeEmail, ticket.AttendeeName, ticket, ticket.Event);
                return Ok(new { message = $"Đã gửi vé đến {ticket.AttendeeEmail}" });
            }
            catch (UnauthorizedAccessException ex)
            {
                return StatusCode(401, new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = $"Lỗi hệ thống: {ex.Message}" });
            }
        }

        // POST /api/events/send-all-tickets
        [HttpPost("events/send-all-tickets")]
        public async Task<IActionResult> SendAllTickets([FromBody] SendBulkEmailRequest request)
        {
            var evt = await _context.Events
                .Include(e => e.Tickets)
                .FirstOrDefaultAsync(e => e.Id == request.EventId);

            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            var ticketsWithEmail = evt.Tickets
                .Where(t => !string.IsNullOrWhiteSpace(t.AttendeeEmail) && t.Status == "Active")
                .ToList();

            if (ticketsWithEmail.Count == 0)
                return BadRequest(new { message = "Không có vé nào có email để gửi" });

            int sent = 0;
            int failed = 0;
            var errors = new List<string>();

            foreach (var ticket in ticketsWithEmail)
            {
                try
                {
                    await SendViaGmailApi(request.AccessToken, ticket.AttendeeEmail!, ticket.AttendeeName, ticket, evt);
                    sent++;
                    // Small delay to avoid rate limiting
                    await Task.Delay(300);
                }
                catch (UnauthorizedAccessException ex)
                {
                    // If token is expired, abort entire batch immediately
                    return StatusCode(401, new { message = ex.Message });
                }
                catch (Exception ex)
                {
                    failed++;
                    errors.Add($"{ticket.AttendeeEmail}: {ex.Message}");
                }
            }

            return Ok(new
            {
                sent,
                failed,
                total = ticketsWithEmail.Count,
                errors = errors.Take(5),
                message = $"Đã gửi {sent}/{ticketsWithEmail.Count} email"
            });
        }

        /// <summary>
        /// Sends email using Gmail API with the user's OAuth2 access token.
        /// This is the 1-click solution — no App Password needed.
        /// The access token is obtained when the user signs in with Google on the frontend.
        /// </summary>
        private async Task SendViaGmailApi(string accessToken, string recipientEmail, string? recipientName,
            QR.Backend.Models.Ticket ticket, QR.Backend.Models.Event evt)
        {
            // Build MIME email
            var subject = $"🎫 Vé tham dự: {evt.Title}";
            var htmlBody = BuildEmailHtml(ticket, evt);

            var mimeMessage = new StringBuilder();
            mimeMessage.AppendLine($"To: {(recipientName != null ? $"\"{recipientName}\" <{recipientEmail}>" : recipientEmail)}");
            mimeMessage.AppendLine($"Subject: =?UTF-8?B?{Convert.ToBase64String(Encoding.UTF8.GetBytes(subject))}?=");
            mimeMessage.AppendLine("MIME-Version: 1.0");
            mimeMessage.AppendLine("Content-Type: text/html; charset=UTF-8");
            mimeMessage.AppendLine("Content-Transfer-Encoding: base64");
            mimeMessage.AppendLine();
            mimeMessage.AppendLine(Convert.ToBase64String(Encoding.UTF8.GetBytes(htmlBody)));

            // Base64url encode the entire message
            var rawBytes = Encoding.UTF8.GetBytes(mimeMessage.ToString());
            var raw = Convert.ToBase64String(rawBytes)
                .Replace('+', '-')
                .Replace('/', '_')
                .TrimEnd('=');

            // Send via Gmail API
            using var httpClient = new HttpClient();
            httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

            var payload = JsonSerializer.Serialize(new { raw });
            var content = new StringContent(payload, Encoding.UTF8, "application/json");

            var response = await httpClient.PostAsync("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", content);

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                string cleanMessage = errorBody;
                try {
                    using var doc = JsonDocument.Parse(errorBody);
                    cleanMessage = doc.RootElement.GetProperty("error").GetProperty("message").GetString() ?? errorBody;
                } catch { }

                if (response.StatusCode == System.Net.HttpStatusCode.Unauthorized || cleanMessage.Contains("Invalid Credentials", StringComparison.OrdinalIgnoreCase))
                {
                    throw new UnauthorizedAccessException("Phiên kết nối Gmail đã quá hạn (Google chỉ cho phép 60 phút). Vui lòng Đăng Xuất sau đó Đăng Nhập lại Google ở góc trên phải màn hình.");
                }

                throw new Exception(cleanMessage);
            }
        }

        private string BuildEmailHtml(QR.Backend.Models.Ticket ticket, QR.Backend.Models.Event evt)
        {
            return $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;'>
                    <div style='background: linear-gradient(135deg, #7c3aed, #4f46e5); color: white; padding: 30px; border-radius: 16px 16px 0 0; text-align: center;'>
                        <h1 style='margin: 0; font-size: 24px;'>🎫 {evt.Title}</h1>
                    </div>
                    <div style='background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;'>
                        <p style='font-size: 16px; color: #374151;'>Xin chào <strong>{ticket.AttendeeName ?? "Quý khách"}</strong>,</p>
                        <p style='color: #6b7280;'>Bạn đã được mời tham dự sự kiện. Dưới đây là thông tin vé của bạn:</p>
                        
                        <div style='background: white; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin: 20px 0;'>
                            <table style='width: 100%; border-collapse: collapse;'>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>📅 Ngày</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{evt.StartDate:dd/MM/yyyy}</td></tr>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>⏰ Giờ</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{evt.StartDate:HH:mm} - {evt.EndDate:HH:mm}</td></tr>
                                {(evt.Location != null ? $"<tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>📍 Địa điểm</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{evt.Location}</td></tr>" : "")}
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>🏷️ Loại vé</td><td style='padding: 8px 0; text-align: right; font-weight: bold;'>{ticket.TicketType}</td></tr>
                                <tr><td style='padding: 8px 0; color: #9ca3af; font-size: 13px;'>🔖 Mã vé</td><td style='padding: 8px 0; text-align: right; font-weight: bold; font-family: monospace; color: #7c3aed;'>{ticket.TicketCode}</td></tr>
                            </table>
                        </div>

                        <div style='text-align: center; margin: 24px 0;'>
                            <a href='https://qr.drninhmai.io.vn/ticket/{ticket.TicketCode}' 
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
