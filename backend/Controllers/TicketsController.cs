using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Authorize(Policy = EventAccess.ManagerPolicy)]
    [Route("api")]
    public class TicketsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TicketsController(AppDbContext context)
        {
            _context = context;
        }

        // ── Request DTOs ──
        public class IssueTicketRequest : IValidatableObject
        {
            [Required(AllowEmptyStrings = false, ErrorMessage = "Vui lòng nhập tên người tham dự")]
            [MaxLength(EventValidation.NameMax, ErrorMessage = "Tên người tham dự tối đa 255 ký tự")]
            public string? AttendeeName { get; set; }

            [MaxLength(EventValidation.EmailMax, ErrorMessage = "Email tối đa 255 ký tự")]
            public string? AttendeeEmail { get; set; }

            [MaxLength(EventValidation.PhoneMax, ErrorMessage = "Số điện thoại tối đa 20 ký tự")]
            public string? AttendeePhone { get; set; }

            [MaxLength(EventValidation.OrganizationMax, ErrorMessage = "Đơn vị công tác tối đa 255 ký tự")]
            public string? Organization { get; set; }

            public string TicketType { get; set; } = "Standard";

            public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
            {
                if (!EventValidation.IsOptionalEmailValid(AttendeeEmail))
                    yield return new ValidationResult($"Email không hợp lệ: {AttendeeEmail}", new[] { nameof(AttendeeEmail) });
                if (!string.IsNullOrEmpty(TicketType) && !TicketTypes.Contains(TicketType))
                    yield return new ValidationResult("Loại vé không hợp lệ (Standard, VIP, Speaker, Staff)", new[] { nameof(TicketType) });
            }
        }

        public class IssueBatchRequest
        {
            [MaxLength(1000, ErrorMessage = "Tối đa 1000 vé mỗi lần")]
            public List<IssueTicketRequest> Attendees { get; set; } = new();
        }

        // ── Helpers ──
        internal static readonly HashSet<string> TicketTypes = new() { "Standard", "VIP", "Speaker", "Staff" };

        private Task<Event?> FindOwnedEvent(int eventId)
        {
            var userId = User.GetManagerId();
            return _context.Events.FirstOrDefaultAsync(e => e.Id == eventId && userId != null && e.OrganizerId == userId && e.Status != "Deleted");
        }

        private static Ticket BuildTicket(Event evt, IssueTicketRequest r)
        {
            var ticketCode = EventAccess.NewTicketCode(evt.EventCode);
            return new Ticket
            {
                EventId = evt.Id,
                TicketCode = ticketCode,
                AttendeeName = EventValidation.Clean(r.AttendeeName),
                AttendeeEmail = EventValidation.Clean(r.AttendeeEmail),
                AttendeePhone = EventValidation.Clean(r.AttendeePhone),
                Organization = EventValidation.Clean(r.Organization),
                TicketType = TicketTypes.Contains(r.TicketType) ? r.TicketType : "Standard",
                Status = "Active",
                QRPayload = $"https://qr.drninhmai.io.vn/checkin/{ticketCode}",
                IssuedAt = DateTime.UtcNow
            };
        }

        // ── POST /api/events/{eventId}/tickets ──
        [HttpPost("events/{eventId:int}/tickets")]
        public async Task<IActionResult> IssueTicket(int eventId, [FromBody] IssueTicketRequest request)
        {
            var evt = await FindOwnedEvent(eventId);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            await using var tx = await _context.Database.BeginTransactionAsync();
            await EventAccess.LockEventAsync(_context, evt.Id);
            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == eventId && t.Status != "Cancelled");
                if (currentCount >= evt.MaxCapacity)
                    return BadRequest(new { message = "Sự kiện đã đạt giới hạn sức chứa" });
            }

            var ticket = BuildTicket(evt, request);
            _context.Tickets.Add(ticket);
            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new
            {
                ticket.Id,
                ticket.TicketCode,
                ticket.QRPayload,
                ticket.AttendeeName,
                ticket.TicketType,
                ticket.Status,
                message = "Đã phát hành vé thành công"
            });
        }

        // ── POST /api/events/{eventId}/tickets/batch ──
        [HttpPost("events/{eventId:int}/tickets/batch")]
        public async Task<IActionResult> IssueBatch(int eventId, [FromBody] IssueBatchRequest request)
        {
            if (request.Attendees.Count == 0)
                return BadRequest(new { message = "Danh sách khách mời trống" });
            var evt = await FindOwnedEvent(eventId);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            await using var tx = await _context.Database.BeginTransactionAsync();
            await EventAccess.LockEventAsync(_context, evt.Id);
            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == eventId && t.Status != "Cancelled");
                var remaining = Math.Max(0, evt.MaxCapacity - currentCount);
                if (request.Attendees.Count > remaining)
                    return BadRequest(new { message = $"Chỉ còn {remaining} chỗ trống" });
            }

            var tickets = new List<object>();
            foreach (var attendee in request.Attendees)
            {
                var ticket = BuildTicket(evt, attendee);
                _context.Tickets.Add(ticket);
                tickets.Add(new { ticket.TicketCode, ticket.AttendeeName, ticket.TicketType });
            }

            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new
            {
                count = tickets.Count,
                tickets,
                message = $"Đã phát hành {tickets.Count} vé thành công"
            });
        }

        // ── GET /api/events/{eventId}/tickets ──
        [HttpGet("events/{eventId:int}/tickets")]
        public async Task<IActionResult> GetTickets(int eventId)
        {
            if (await FindOwnedEvent(eventId) == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            var tickets = await _context.Tickets
                .Where(t => t.EventId == eventId)
                .OrderByDescending(t => t.IssuedAt)
                .Select(t => new
                {
                    t.Id,
                    t.TicketCode,
                    t.AttendeeName,
                    t.AttendeeEmail,
                    t.AttendeePhone,
                    t.Organization,
                    t.TicketType,
                    t.Status,
                    t.QRPayload,
                    t.IssuedAt,
                    t.CheckedInAt,
                    t.EmailSentAt
                })
                .ToListAsync();

            return Ok(tickets);
        }

        // ── GET /api/tickets/{ticketCode} ── (Public: Digital Ticket Card)
        // Whoever holds the code sees their ticket; the email is masked and no internal ids leak.
        [HttpGet("tickets/{ticketCode}")]
        [AllowAnonymous]
        [EnableRateLimiting("ticket-view")]
        public async Task<IActionResult> GetTicket(string ticketCode)
        {
            var ticket = await _context.Tickets
                .Where(t => t.TicketCode == ticketCode && t.Event.Status != "Deleted")
                .Select(t => new
                {
                    t.TicketCode,
                    t.AttendeeName,
                    t.AttendeeEmail,
                    t.TicketType,
                    t.Status,
                    t.QRPayload,
                    t.IssuedAt,
                    t.CheckedInAt,
                    Event = new
                    {
                        t.Event.Title,
                        t.Event.Description,
                        t.Event.Location,
                        t.Event.CoverImageUrl,
                        t.Event.StartDate,
                        t.Event.EndDate,
                        t.Event.EventCode
                    }
                })
                .FirstOrDefaultAsync();

            if (ticket == null)
                return NotFound(new { message = "Không tìm thấy vé" });

            return Ok(new
            {
                ticket.TicketCode,
                ticket.AttendeeName,
                AttendeeEmail = EventAccess.MaskEmail(ticket.AttendeeEmail),
                ticket.TicketType,
                ticket.Status,
                ticket.QRPayload,
                ticket.IssuedAt,
                ticket.CheckedInAt,
                ticket.Event
            });
        }

        // ── DELETE /api/tickets/{id} ──
        [HttpDelete("tickets/{id:int}")]
        public async Task<IActionResult> CancelTicket(int id)
        {
            var userId = User.GetManagerId();
            var ticket = await _context.Tickets
                .FirstOrDefaultAsync(t => t.Id == id && userId != null && t.Event.OrganizerId == userId && t.Event.Status != "Deleted");
            if (ticket == null)
                return NotFound(new { message = "Không tìm thấy vé" });

            ticket.Status = "Cancelled";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã huỷ vé" });
        }
    }
}
