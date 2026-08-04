using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api")]
    public class TicketsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TicketsController(AppDbContext context)
        {
            _context = context;
        }

        // ── Request DTOs ──
        public class IssueTicketRequest
        {
            public string? AttendeeName { get; set; }
            public string? AttendeeEmail { get; set; }
            public string? AttendeePhone { get; set; }
            public string? Organization { get; set; }
            public string TicketType { get; set; } = "Standard";
        }

        public class IssueBatchRequest
        {
            public List<IssueTicketRequest> Attendees { get; set; } = new();
        }

        // ── Helpers ──
        private string GenerateTicketCode(string eventCode)
        {
            var suffix = eventCode.Split('-').Last(); // e.g. "A3K"
            var seq = Guid.NewGuid().ToString("N")[..5].ToUpper();
            return $"TKT-{suffix}-{seq}";
        }

        // ── POST /api/events/{eventId}/tickets ──
        [HttpPost("events/{eventId}/tickets")]
        public async Task<IActionResult> IssueTicket(int eventId, [FromBody] IssueTicketRequest request)
        {
            var evt = await _context.Events.FindAsync(eventId);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            // Check capacity
            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == eventId && t.Status != "Cancelled");
                if (currentCount >= evt.MaxCapacity)
                    return BadRequest(new { message = "Sự kiện đã đạt giới hạn sức chứa" });
            }

            var ticketCode = GenerateTicketCode(evt.EventCode);
            var ticket = new Ticket
            {
                EventId = eventId,
                TicketCode = ticketCode,
                AttendeeName = request.AttendeeName,
                AttendeeEmail = request.AttendeeEmail,
                AttendeePhone = request.AttendeePhone,
                Organization = request.Organization,
                TicketType = request.TicketType,
                Status = "Active",
                QRPayload = $"https://qr.drninhmai.io.vn/checkin/{ticketCode}",
                IssuedAt = DateTime.UtcNow
            };

            _context.Tickets.Add(ticket);
            await _context.SaveChangesAsync();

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
        [HttpPost("events/{eventId}/tickets/batch")]
        public async Task<IActionResult> IssueBatch(int eventId, [FromBody] IssueBatchRequest request)
        {
            var evt = await _context.Events.FindAsync(eventId);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            // Check capacity
            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == eventId && t.Status != "Cancelled");
                var remaining = evt.MaxCapacity - currentCount;
                if (request.Attendees.Count > remaining)
                    return BadRequest(new { message = $"Chỉ còn {remaining} chỗ trống" });
            }

            var tickets = new List<object>();
            foreach (var attendee in request.Attendees)
            {
                var ticketCode = GenerateTicketCode(evt.EventCode);
                var ticket = new Ticket
                {
                    EventId = eventId,
                    TicketCode = ticketCode,
                    AttendeeName = attendee.AttendeeName,
                    AttendeeEmail = attendee.AttendeeEmail,
                    AttendeePhone = attendee.AttendeePhone,
                    Organization = attendee.Organization,
                    TicketType = attendee.TicketType,
                    Status = "Active",
                    QRPayload = $"https://qr.drninhmai.io.vn/checkin/{ticketCode}",
                    IssuedAt = DateTime.UtcNow
                };
                _context.Tickets.Add(ticket);
                tickets.Add(new { ticket.TicketCode, ticket.AttendeeName, ticket.TicketType });
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                count = tickets.Count,
                tickets,
                message = $"Đã phát hành {tickets.Count} vé thành công"
            });
        }

        // ── GET /api/events/{eventId}/tickets ──
        [HttpGet("events/{eventId}/tickets")]
        public async Task<IActionResult> GetTickets(int eventId)
        {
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
                    t.CheckedInAt
                })
                .ToListAsync();

            return Ok(tickets);
        }

        // ── GET /api/tickets/{ticketCode} ── (Public: Digital Ticket Card)
        [HttpGet("tickets/{ticketCode}")]
        public async Task<IActionResult> GetTicket(string ticketCode)
        {
            var ticket = await _context.Tickets
                .Include(t => t.Event)
                .Where(t => t.TicketCode == ticketCode)
                .Select(t => new
                {
                    t.Id,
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

            return Ok(ticket);
        }

        // ── DELETE /api/tickets/{id} ──
        [HttpDelete("tickets/{id:int}")]
        public async Task<IActionResult> CancelTicket(int id)
        {
            var ticket = await _context.Tickets.FindAsync(id);
            if (ticket == null)
                return NotFound(new { message = "Không tìm thấy vé" });

            ticket.Status = "Cancelled";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã huỷ vé" });
        }
    }
}
