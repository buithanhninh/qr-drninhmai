using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Services;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Authorize(Policy = EventAccess.ManagerPolicy)]
    [Route("api")]
    public class EmailController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly TicketEmailSender _sender;
        private readonly TicketEmailQueue _queue;

        public EmailController(AppDbContext context, TicketEmailSender sender, TicketEmailQueue queue)
        {
            _context = context;
            _sender = sender;
            _queue = queue;
        }

        public class SendTicketEmailRequest
        {
            public int TicketId { get; set; }
            /// <summary>Google OAuth access token with the gmail.send scope (from the organiser's browser).</summary>
            public string AccessToken { get; set; } = string.Empty;
        }

        public class SendBulkEmailRequest
        {
            public int EventId { get; set; }
            /// <summary>Google OAuth access token with the gmail.send scope.</summary>
            public string AccessToken { get; set; } = string.Empty;
            /// <summary>false (default): only tickets never emailed. true: every active ticket with an email.</summary>
            public bool Resend { get; set; }
        }

        private static object GmailExpired() => new { message = TicketEmailSender.GmailExpiredMessage, code = "gmail_token_expired" };

        // POST /api/events/send-ticket
        [HttpPost("events/send-ticket")]
        public async Task<IActionResult> SendTicketEmail([FromBody] SendTicketEmailRequest request)
        {
            var userId = User.GetManagerId();
            if (userId == null) return Unauthorized();
            var ticket = await _context.Tickets
                .Include(t => t.Event)
                .FirstOrDefaultAsync(t => t.Id == request.TicketId && t.Event.OrganizerId == userId && t.Event.Status != "Deleted");

            if (ticket == null)
                return NotFound(new { message = "Không tìm thấy vé" });
            if (ticket.Status == "Cancelled")
                return BadRequest(new { message = "Vé đã bị huỷ" });
            if (string.IsNullOrWhiteSpace(ticket.AttendeeEmail))
                return BadRequest(new { message = "Vé không có email người nhận" });

            try
            {
                await _sender.SendAsync(request.AccessToken, ticket, ticket.Event, HttpContext.RequestAborted);
            }
            catch (GmailAuthException)
            {
                return StatusCode(StatusCodes.Status401Unauthorized, GmailExpired());
            }
            catch (TicketEmailException ex)
            {
                return BadRequest(new { message = $"Không gửi được email: {ex.Message}" });
            }

            ticket.EmailSentAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return Ok(new { message = $"Đã gửi vé đến {ticket.AttendeeEmail}", emailSentAt = ticket.EmailSentAt });
        }

        // POST /api/events/send-all-tickets
        // Queues the run and answers at once (202); the page polls GET /api/events/{eventId}/email-progress.
        [HttpPost("events/send-all-tickets")]
        public async Task<IActionResult> SendAllTickets([FromBody] SendBulkEmailRequest request)
        {
            var userId = User.GetManagerId();
            if (userId == null) return Unauthorized();
            if (!await _context.Events.AnyAsync(e => e.Id == request.EventId && e.OrganizerId == userId && e.Status != "Deleted"))
                return NotFound(new { message = "Không tìm thấy sự kiện" });
            if (string.IsNullOrWhiteSpace(request.AccessToken))
                return StatusCode(StatusCodes.Status401Unauthorized, GmailExpired());

            var ticketIds = await _context.Tickets
                .Where(t => t.EventId == request.EventId && t.Status != "Cancelled"
                    && t.AttendeeEmail != null && t.AttendeeEmail != ""
                    && (request.Resend || t.EmailSentAt == null))
                .OrderBy(t => t.Id)
                .Select(t => t.Id)
                .ToListAsync();

            if (ticketIds.Count == 0)
                return BadRequest(new
                {
                    message = request.Resend
                        ? "Không có vé nào có email để gửi"
                        : "Tất cả vé có email đều đã được gửi. Chọn \"Gửi lại cho tất cả\" nếu muốn gửi lại."
                });

            if (!_queue.TryEnqueue(request.EventId, request.AccessToken, ticketIds, request.Resend, out var progress))
                return Conflict(new { message = "Đang gửi email cho sự kiện này, vui lòng chờ hoàn tất.", progress = progress.Snapshot() });

            return Accepted(new
            {
                message = $"Đang gửi {ticketIds.Count} email...",
                total = ticketIds.Count,
                progress = progress.Snapshot()
            });
        }

        // GET /api/events/{eventId}/email-progress
        [HttpGet("events/{eventId:int}/email-progress")]
        public async Task<IActionResult> GetEmailProgress(int eventId)
        {
            var userId = User.GetManagerId();
            if (userId == null) return Unauthorized();
            if (!await _context.Events.AnyAsync(e => e.Id == eventId && e.OrganizerId == userId && e.Status != "Deleted"))
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            var progress = _queue.GetProgress(eventId);
            var counts = await _context.Tickets
                .Where(t => t.EventId == eventId && t.Status != "Cancelled" && t.AttendeeEmail != null && t.AttendeeEmail != "")
                .GroupBy(t => 1)
                .Select(g => new { withEmail = g.Count(), sent = g.Count(t => t.EmailSentAt != null) })
                .FirstOrDefaultAsync();

            return Ok(new
            {
                progress = progress?.Snapshot(),
                withEmail = counts?.withEmail ?? 0,
                alreadySent = counts?.sent ?? 0,
                notSent = (counts?.withEmail ?? 0) - (counts?.sent ?? 0)
            });
        }
    }
}
