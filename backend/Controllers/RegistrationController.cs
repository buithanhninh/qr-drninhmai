using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api")]
    public class RegistrationController : ControllerBase
    {
        private readonly AppDbContext _context;

        public RegistrationController(AppDbContext context)
        {
            _context = context;
        }

        public class RegisterRequest
        {
            public string Name { get; set; } = string.Empty;
            public string? Email { get; set; }
            public string? Phone { get; set; }
            public string? Organization { get; set; }
        }

        // ── POST /api/events/{eventCode}/register ── (Public)
        [HttpPost("events/{eventCode}/register")]
        public async Task<IActionResult> Register(string eventCode, [FromBody] RegisterRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                return BadRequest(new { message = "Vui lòng nhập tên" });

            var evt = await _context.Events
                .FirstOrDefaultAsync(e => e.EventCode == eventCode && (e.Status == "Published" || e.Status == "Ongoing"));

            if (evt == null)
                return NotFound(new { message = "Sự kiện không tồn tại hoặc chưa mở đăng ký" });

            // Check capacity
            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == evt.Id && t.Status != "Cancelled");
                if (currentCount >= evt.MaxCapacity)
                    return BadRequest(new { message = "Sự kiện đã đầy, không thể đăng ký thêm" });
            }

            // Check duplicate email
            if (!string.IsNullOrWhiteSpace(request.Email))
            {
                var existing = await _context.Tickets
                    .AnyAsync(t => t.EventId == evt.Id && t.AttendeeEmail == request.Email && t.Status != "Cancelled");
                if (existing)
                    return BadRequest(new { message = "Email này đã đăng ký cho sự kiện này rồi" });
            }

            // Generate ticket
            var suffix = evt.EventCode.Split('-').Last();
            var seq = Guid.NewGuid().ToString("N")[..5].ToUpper();
            var ticketCode = $"TKT-{suffix}-{seq}";

            var ticket = new Ticket
            {
                EventId = evt.Id,
                TicketCode = ticketCode,
                AttendeeName = request.Name,
                AttendeeEmail = request.Email,
                AttendeePhone = request.Phone,
                Organization = request.Organization,
                TicketType = "Standard",
                Status = "Active",
                QRPayload = $"https://qr.drninhmai.io.vn/checkin/{ticketCode}",
                IssuedAt = DateTime.UtcNow
            };

            _context.Tickets.Add(ticket);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                ticketCode = ticket.TicketCode,
                ticketUrl = $"https://qr.drninhmai.io.vn/ticket/{ticket.TicketCode}",
                message = "Đăng ký thành công! Vui lòng lưu mã vé."
            });
        }
    }
}
