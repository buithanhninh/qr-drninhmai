using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;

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

        public class RegisterRequest : IValidatableObject
        {
            [Required(AllowEmptyStrings = false, ErrorMessage = "Vui lòng nhập tên")]
            [MaxLength(EventValidation.NameMax, ErrorMessage = "Họ tên tối đa 255 ký tự")]
            public string Name { get; set; } = string.Empty;

            [MaxLength(EventValidation.EmailMax, ErrorMessage = "Email tối đa 255 ký tự")]
            public string? Email { get; set; }

            [MaxLength(EventValidation.PhoneMax, ErrorMessage = "Số điện thoại tối đa 20 ký tự")]
            public string? Phone { get; set; }

            [MaxLength(EventValidation.OrganizationMax, ErrorMessage = "Đơn vị công tác tối đa 255 ký tự")]
            public string? Organization { get; set; }

            public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
            {
                if (!EventValidation.IsOptionalEmailValid(Email))
                    yield return new ValidationResult("Email không hợp lệ", new[] { nameof(Email) });
            }
        }

        // ── POST /api/events/{eventCode}/register ── (Public)
        [HttpPost("events/{eventCode}/register")]
        [EnableRateLimiting("public-register")]
        public async Task<IActionResult> Register(string eventCode, [FromBody] RegisterRequest request)
        {
            var name = request.Name.Trim();
            var email = EventValidation.Clean(request.Email);
            var emailLower = email?.ToLowerInvariant();

            var evt = await _context.Events
                .FirstOrDefaultAsync(e => e.EventCode == eventCode && (e.Status == "Published" || e.Status == "Ongoing"));

            if (evt == null)
                return NotFound(new { message = "Sự kiện không tồn tại hoặc chưa mở đăng ký" });

            // Capacity and duplicate checks run under a row lock on the event, so two people
            // registering for the last seat (or the same email twice) cannot both get a ticket.
            await using var tx = await _context.Database.BeginTransactionAsync();
            await EventAccess.LockEventAsync(_context, evt.Id);

            if (evt.MaxCapacity > 0)
            {
                var currentCount = await _context.Tickets
                    .CountAsync(t => t.EventId == evt.Id && t.Status != "Cancelled");
                if (currentCount >= evt.MaxCapacity)
                    return BadRequest(new { message = "Sự kiện đã đầy, không thể đăng ký thêm" });
            }

            if (emailLower != null)
            {
                var existing = await _context.Tickets
                    .AnyAsync(t => t.EventId == evt.Id && t.AttendeeEmail != null
                        && t.AttendeeEmail.ToLower() == emailLower && t.Status != "Cancelled");
                if (existing)
                    return BadRequest(new { message = "Email này đã đăng ký cho sự kiện này rồi" });
            }

            var ticketCode = EventAccess.NewTicketCode(evt.EventCode);
            var ticket = new Ticket
            {
                EventId = evt.Id,
                TicketCode = ticketCode,
                AttendeeName = name,
                AttendeeEmail = email,
                AttendeePhone = EventValidation.Clean(request.Phone),
                Organization = EventValidation.Clean(request.Organization),
                TicketType = "Standard",
                Status = "Active",
                QRPayload = $"https://qr.drninhmai.io.vn/checkin/{ticketCode}",
                IssuedAt = DateTime.UtcNow
            };

            _context.Tickets.Add(ticket);
            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            return Ok(new
            {
                ticketCode = ticket.TicketCode,
                ticketUrl = $"https://qr.drninhmai.io.vn/ticket/{ticket.TicketCode}",
                message = "Đăng ký thành công! Vui lòng lưu mã vé."
            });
        }
    }
}
