using System.ComponentModel.DataAnnotations;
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
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public EventsController(AppDbContext context)
        {
            _context = context;
        }

        // ── Request DTOs ──
        // Times may be sent as UTC ISO strings ("…Z", preferred) or as bare Vietnam wall-clock values.
        public class CreateEventRequest : IValidatableObject
        {
            /// <summary>Ignored (kept so older clients still deserialize); the owner comes from the JWT.</summary>
            public int? UserId { get; set; }

            [Required(AllowEmptyStrings = false, ErrorMessage = "Tên sự kiện không được để trống")]
            [MaxLength(EventValidation.TitleMax, ErrorMessage = "Tên sự kiện tối đa 255 ký tự")]
            public string Title { get; set; } = string.Empty;

            [MaxLength(EventValidation.DescriptionMax, ErrorMessage = "Mô tả tối đa 5000 ký tự")]
            public string? Description { get; set; }

            [MaxLength(EventValidation.LocationMax, ErrorMessage = "Địa điểm tối đa 500 ký tự")]
            public string? Location { get; set; }

            [MaxLength(EventValidation.UrlMax, ErrorMessage = "Đường dẫn ảnh bìa tối đa 2000 ký tự")]
            public string? CoverImageUrl { get; set; }

            [Required(ErrorMessage = "Vui lòng chọn thời gian bắt đầu")]
            public DateTime? StartDate { get; set; }

            [Required(ErrorMessage = "Vui lòng chọn thời gian kết thúc")]
            public DateTime? EndDate { get; set; }

            [Range(0, EventValidation.CapacityMax, ErrorMessage = "Sức chứa phải từ 0 (không giới hạn) đến 100000")]
            public int MaxCapacity { get; set; } = 0;

            public IEnumerable<ValidationResult> Validate(ValidationContext validationContext) =>
                EventValidation.CheckRange(StartDate, EndDate, nameof(StartDate), nameof(EndDate),
                    "Thời gian kết thúc phải sau thời gian bắt đầu");
        }

        public class UpdateEventRequest : IValidatableObject
        {
            [MaxLength(EventValidation.TitleMax, ErrorMessage = "Tên sự kiện tối đa 255 ký tự")]
            public string? Title { get; set; }

            [MaxLength(EventValidation.DescriptionMax, ErrorMessage = "Mô tả tối đa 5000 ký tự")]
            public string? Description { get; set; }

            [MaxLength(EventValidation.LocationMax, ErrorMessage = "Địa điểm tối đa 500 ký tự")]
            public string? Location { get; set; }

            [MaxLength(EventValidation.UrlMax, ErrorMessage = "Đường dẫn ảnh bìa tối đa 2000 ký tự")]
            public string? CoverImageUrl { get; set; }

            public DateTime? StartDate { get; set; }
            public DateTime? EndDate { get; set; }

            [Range(0, EventValidation.CapacityMax, ErrorMessage = "Sức chứa phải từ 0 (không giới hạn) đến 100000")]
            public int? MaxCapacity { get; set; }

            public IEnumerable<ValidationResult> Validate(ValidationContext validationContext) =>
                EventValidation.CheckRange(StartDate, EndDate, nameof(StartDate), nameof(EndDate),
                    "Thời gian kết thúc phải sau thời gian bắt đầu");
        }

        // ── Helpers ──
        private int? CurrentUserId => User.GetManagerId();

        private static string GenerateEventCode() => $"EVT-{DateTime.UtcNow.Year}-{EventAccess.RandomCode(6)}";

        /// <summary>The caller's own, non-deleted event. Others' (and owner-less) events look like they don't exist.</summary>
        private Task<Event?> FindOwnedEvent(int id, int userId) =>
            _context.Events.FirstOrDefaultAsync(e => e.Id == id && e.OrganizerId == userId && e.Status != "Deleted");

        private NotFoundObjectResult EventNotFound() => NotFound(new { message = "Không tìm thấy sự kiện" });

        // ── POST /api/events ──
        [HttpPost]
        public async Task<IActionResult> CreateEvent([FromBody] CreateEventRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            if (!await _context.Users.AnyAsync(u => u.Id == userId && u.Role != "Guest"))
                return Unauthorized();

            var evt = new Event
            {
                // Owner always comes from the token; request.UserId is ignored.
                OrganizerId = userId,
                Title = request.Title.Trim(),
                Description = EventValidation.Clean(request.Description),
                Location = EventValidation.Clean(request.Location),
                CoverImageUrl = EventValidation.Clean(request.CoverImageUrl),
                StartDate = VnTime.ToUtc(request.StartDate!.Value),
                EndDate = VnTime.ToUtc(request.EndDate!.Value),
                MaxCapacity = request.MaxCapacity,
                Status = "Draft",
                EventCode = GenerateEventCode(),
                CheckInSecret = EventAccess.NewCheckInSecret(),
                CreatedAt = DateTime.UtcNow
            };

            _context.Events.Add(evt);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                evt.Id,
                evt.EventCode,
                evt.CheckInSecret,
                evt.Status,
                evt.Title,
                message = "Tạo sự kiện thành công"
            });
        }

        // ── GET /api/events/mine ──
        [HttpGet("mine")]
        public async Task<IActionResult> GetMyEvents()
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            return Ok(await QueryUserEvents(userId.Value));
        }

        // ── GET /api/events/user/{userId} ── (legacy; only your own list)
        [HttpGet("user/{userId:int}")]
        public async Task<IActionResult> GetUserEvents(int userId)
        {
            var current = CurrentUserId;
            if (current == null) return Unauthorized();
            if (current != userId) return NotFound(new { message = "Không tìm thấy" });
            return Ok(await QueryUserEvents(userId));
        }

        private async Task<List<object>> QueryUserEvents(int userId)
        {
            var events = await _context.Events
                .Where(e => e.OrganizerId == userId && e.Status != "Deleted")
                .OrderByDescending(e => e.CreatedAt)
                .Select(e => new
                {
                    e.Id,
                    e.EventCode,
                    e.Title,
                    e.Location,
                    e.StartDate,
                    e.EndDate,
                    e.MaxCapacity,
                    e.Status,
                    e.CreatedAt,
                    TotalTickets = e.Tickets.Count(t => t.Status != "Cancelled"),
                    CheckedIn = e.Tickets.Count(t => t.Status == "CheckedIn")
                })
                .ToListAsync();
            return events.Cast<object>().ToList();
        }

        // ── GET /api/events/{eventCode} ── (Public: registration / scanner pages)
        // Display fields only. Never the check-in secret, organiser, ids or attendee counts.
        [HttpGet("{eventCode}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetPublicEvent(string eventCode)
        {
            var evt = await _context.Events
                .Where(e => e.EventCode == eventCode && e.Status != "Deleted" && e.Status != "Draft")
                .Select(e => new
                {
                    e.EventCode,
                    e.Title,
                    e.Description,
                    e.Location,
                    e.CoverImageUrl,
                    e.StartDate,
                    e.EndDate,
                    e.Status,
                    RegistrationOpen = e.Status == "Published" || e.Status == "Ongoing",
                    SeatsAvailable = e.MaxCapacity <= 0 || e.Tickets.Count(t => t.Status != "Cancelled") < e.MaxCapacity,
                    Sessions = e.Sessions.OrderBy(s => s.SortOrder).ThenBy(s => s.StartTime).Select(s => new
                    {
                        s.Title,
                        s.Description,
                        s.StartTime,
                        s.EndTime
                    })
                })
                .FirstOrDefaultAsync();

            if (evt == null) return EventNotFound();
            return Ok(evt);
        }

        // ── GET /api/events/{eventCode}/manage ── (Owner: full details incl. check-in secret)
        [HttpGet("{eventCode}/manage")]
        public async Task<IActionResult> GetEventForOwner(string eventCode)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();

            var evt = await _context.Events
                .Where(e => e.EventCode == eventCode && e.OrganizerId == userId && e.Status != "Deleted")
                .Select(e => new
                {
                    e.Id,
                    e.EventCode,
                    e.CheckInSecret,
                    e.Title,
                    e.Description,
                    e.Location,
                    e.CoverImageUrl,
                    e.StartDate,
                    e.EndDate,
                    e.MaxCapacity,
                    e.Status,
                    e.OrganizerId,
                    e.CreatedAt,
                    TotalTickets = e.Tickets.Count(t => t.Status != "Cancelled"),
                    CheckedIn = e.Tickets.Count(t => t.Status == "CheckedIn"),
                    Sessions = e.Sessions.OrderBy(s => s.SortOrder).ThenBy(s => s.StartTime).Select(s => new
                    {
                        s.Id,
                        s.Title,
                        s.Description,
                        s.StartTime,
                        s.EndTime,
                        s.SortOrder
                    })
                })
                .FirstOrDefaultAsync();

            if (evt == null) return EventNotFound();
            return Ok(evt);
        }

        // ── PUT /api/events/{id} ──
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateEvent(int id, [FromBody] UpdateEventRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var evt = await FindOwnedEvent(id, userId.Value);
            if (evt == null) return EventNotFound();

            if (request.Title != null)
            {
                if (string.IsNullOrWhiteSpace(request.Title))
                    return BadRequest(new { message = "Tên sự kiện không được để trống" });
                evt.Title = request.Title.Trim();
            }
            if (request.Description != null) evt.Description = EventValidation.Clean(request.Description);
            if (request.Location != null) evt.Location = EventValidation.Clean(request.Location);
            if (request.CoverImageUrl != null) evt.CoverImageUrl = EventValidation.Clean(request.CoverImageUrl);
            var start = request.StartDate.HasValue ? VnTime.ToUtc(request.StartDate.Value) : evt.StartDate;
            var end = request.EndDate.HasValue ? VnTime.ToUtc(request.EndDate.Value) : evt.EndDate;
            if (end < start)
                return BadRequest(new { message = "Thời gian kết thúc phải sau thời gian bắt đầu" });
            evt.StartDate = start;
            evt.EndDate = end;
            if (request.MaxCapacity.HasValue) evt.MaxCapacity = request.MaxCapacity.Value;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật thành công" });
        }

        // ── POST /api/events/{id}/publish ──
        [HttpPost("{id:int}/publish")]
        public async Task<IActionResult> PublishEvent(int id)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var evt = await FindOwnedEvent(id, userId.Value);
            if (evt == null) return EventNotFound();

            evt.Status = "Published";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Sự kiện đã được công bố", status = evt.Status });
        }

        // ── POST /api/events/{id}/rotate-secret ── (Owner: issue a new gate-staff code; the old one stops working)
        [HttpPost("{id:int}/rotate-secret")]
        public async Task<IActionResult> RotateSecret(int id)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var evt = await FindOwnedEvent(id, userId.Value);
            if (evt == null) return EventNotFound();

            evt.CheckInSecret = EventAccess.NewCheckInSecret();
            await _context.SaveChangesAsync();
            return Ok(new
            {
                checkInSecret = evt.CheckInSecret,
                message = "Đã tạo mã bảo mật mới. Mã cũ không còn dùng được."
            });
        }

        // ── DELETE /api/events/{id} ──
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteEvent(int id)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var evt = await FindOwnedEvent(id, userId.Value);
            if (evt == null) return EventNotFound();

            evt.Status = "Deleted";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã xóa sự kiện" });
        }

        // ── GET /api/events/{eventId}/stats ──
        [HttpGet("{eventId:int}/stats")]
        public async Task<IActionResult> GetEventStats(int eventId)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            if (!await _context.Events.AnyAsync(e => e.Id == eventId && e.OrganizerId == userId && e.Status != "Deleted"))
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            // Counts are computed in the database (one row per ticket type) instead of loading every ticket.
            var byType = await _context.Tickets
                .Where(t => t.EventId == eventId && t.Status != "Cancelled")
                .GroupBy(t => t.TicketType)
                .Select(g => new
                {
                    type = g.Key,
                    total = g.Count(),
                    checkedIn = g.Count(t => t.Status == "CheckedIn")
                })
                .OrderBy(g => g.type)
                .ToListAsync();

            var recentCheckIns = await _context.EventCheckIns
                .Where(c => c.EventId == eventId)
                .OrderByDescending(c => c.Timestamp)
                .Take(20)
                .Select(c => new
                {
                    c.Id,
                    c.TicketId,
                    c.SessionId,
                    SessionTitle = c.Session != null ? c.Session.Title : null,
                    c.Timestamp,
                    c.ScannedBy,
                    c.Ticket.AttendeeName
                })
                .ToListAsync();

            var totalTickets = byType.Sum(g => g.total);
            var checkedInCount = byType.Sum(g => g.checkedIn);

            return Ok(new
            {
                totalTickets,
                checkedInCount,
                pendingCount = totalTickets - checkedInCount,
                percentage = totalTickets > 0
                    ? Math.Round((double)checkedInCount / totalTickets * 100, 1)
                    : 0,
                byType,
                recentCheckIns
            });
        }
        // ═══════ SESSION CRUD ═══════

        public class SessionRequest : IValidatableObject
        {
            [Required(AllowEmptyStrings = false, ErrorMessage = "Tên phiên không được để trống")]
            [MaxLength(EventValidation.TitleMax, ErrorMessage = "Tên phiên tối đa 255 ký tự")]
            public string Title { get; set; } = string.Empty;

            [MaxLength(EventValidation.DescriptionMax, ErrorMessage = "Mô tả phiên tối đa 5000 ký tự")]
            public string? Description { get; set; }

            [Required(ErrorMessage = "Vui lòng chọn thời gian bắt đầu phiên")]
            public DateTime? StartTime { get; set; }

            [Required(ErrorMessage = "Vui lòng chọn thời gian kết thúc phiên")]
            public DateTime? EndTime { get; set; }

            [Range(-10000, 10000, ErrorMessage = "Thứ tự phiên không hợp lệ")]
            public int SortOrder { get; set; } = 0;

            public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
            {
                if (StartTime.HasValue && EndTime.HasValue && VnTime.ToUtc(EndTime.Value) <= VnTime.ToUtc(StartTime.Value))
                    yield return new ValidationResult("Thời gian kết thúc phiên phải sau thời gian bắt đầu", new[] { nameof(EndTime) });
            }
        }

        // POST /api/events/{eventId}/sessions
        [HttpPost("{eventId:int}/sessions")]
        public async Task<IActionResult> AddSession(int eventId, [FromBody] SessionRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var evt = await FindOwnedEvent(eventId, userId.Value);
            if (evt == null) return EventNotFound();

            var session = new EventSession
            {
                EventId = eventId,
                Title = request.Title.Trim(),
                Description = EventValidation.Clean(request.Description),
                StartTime = VnTime.ToUtc(request.StartTime!.Value),
                EndTime = VnTime.ToUtc(request.EndTime!.Value),
                SortOrder = request.SortOrder,
                CreatedAt = DateTime.UtcNow
            };
            _context.EventSessions.Add(session);
            await _context.SaveChangesAsync();

            return Ok(new { session.Id, session.Title, message = "Thêm phiên thành công" });
        }

        // PUT /api/events/sessions/{sessionId}
        [HttpPut("sessions/{sessionId:int}")]
        public async Task<IActionResult> UpdateSession(int sessionId, [FromBody] SessionRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var session = await _context.EventSessions
                .FirstOrDefaultAsync(s => s.Id == sessionId && s.Event.OrganizerId == userId && s.Event.Status != "Deleted");
            if (session == null) return NotFound(new { message = "Không tìm thấy phiên" });

            session.Title = request.Title.Trim();
            session.Description = EventValidation.Clean(request.Description);
            session.StartTime = VnTime.ToUtc(request.StartTime!.Value);
            session.EndTime = VnTime.ToUtc(request.EndTime!.Value);
            session.SortOrder = request.SortOrder;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Cập nhật phiên thành công" });
        }

        // DELETE /api/events/sessions/{sessionId}
        [HttpDelete("sessions/{sessionId:int}")]
        public async Task<IActionResult> DeleteSession(int sessionId)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            var session = await _context.EventSessions
                .FirstOrDefaultAsync(s => s.Id == sessionId && s.Event.OrganizerId == userId && s.Event.Status != "Deleted");
            if (session == null) return NotFound(new { message = "Không tìm thấy phiên" });

            _context.EventSessions.Remove(session);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Đã xóa phiên" });
        }
    }
}
