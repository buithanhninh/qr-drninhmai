using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public EventsController(AppDbContext context)
        {
            _context = context;
        }

        // ── Request DTOs ──
        public class CreateEventRequest
        {
            public int UserId { get; set; }
            public string Title { get; set; } = string.Empty;
            public string? Description { get; set; }
            public string? Location { get; set; }
            public string? CoverImageUrl { get; set; }
            public DateTime StartDate { get; set; }
            public DateTime EndDate { get; set; }
            public int MaxCapacity { get; set; } = 0;
        }

        public class UpdateEventRequest
        {
            public string? Title { get; set; }
            public string? Description { get; set; }
            public string? Location { get; set; }
            public string? CoverImageUrl { get; set; }
            public DateTime? StartDate { get; set; }
            public DateTime? EndDate { get; set; }
            public int? MaxCapacity { get; set; }
        }

        // ── Helpers ──
        private string GenerateEventCode()
        {
            var year = DateTime.UtcNow.Year;
            var random = Guid.NewGuid().ToString("N")[..4].ToUpper();
            return $"EVT-{year}-{random}";
        }

        private string GenerateCheckInSecret()
        {
            return Guid.NewGuid().ToString("N"); // 32-char hex string
        }

        // ── POST /api/events ──
        [HttpPost]
        public async Task<IActionResult> CreateEvent([FromBody] CreateEventRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Title))
                return BadRequest(new { message = "Tên sự kiện không được để trống" });

            var evt = new Event
            {
                OrganizerId = request.UserId,
                Title = request.Title,
                Description = request.Description,
                Location = request.Location,
                CoverImageUrl = request.CoverImageUrl,
                StartDate = request.StartDate.ToUniversalTime(),
                EndDate = request.EndDate.ToUniversalTime(),
                MaxCapacity = request.MaxCapacity,
                Status = "Draft",
                EventCode = GenerateEventCode(),
                CheckInSecret = GenerateCheckInSecret(),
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

        // ── GET /api/events/user/{userId} ──
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserEvents(int userId)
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

            return Ok(events);
        }

        // ── GET /api/events/{eventCode} ──
        [HttpGet("{eventCode}")]
        public async Task<IActionResult> GetEvent(string eventCode)
        {
            var evt = await _context.Events
                .Where(e => e.EventCode == eventCode && e.Status != "Deleted")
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

            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            return Ok(evt);
        }

        // ── PUT /api/events/{id} ──
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEvent(int id, [FromBody] UpdateEventRequest request)
        {
            var evt = await _context.Events.FindAsync(id);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            if (!string.IsNullOrWhiteSpace(request.Title)) evt.Title = request.Title;
            if (request.Description != null) evt.Description = request.Description;
            if (request.Location != null) evt.Location = request.Location;
            if (request.CoverImageUrl != null) evt.CoverImageUrl = request.CoverImageUrl;
            if (request.StartDate.HasValue) evt.StartDate = request.StartDate.Value.ToUniversalTime();
            if (request.EndDate.HasValue) evt.EndDate = request.EndDate.Value.ToUniversalTime();
            if (request.MaxCapacity.HasValue) evt.MaxCapacity = request.MaxCapacity.Value;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Cập nhật thành công" });
        }

        // ── POST /api/events/{id}/publish ──
        [HttpPost("{id}/publish")]
        public async Task<IActionResult> PublishEvent(int id)
        {
            var evt = await _context.Events.FindAsync(id);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            evt.Status = "Published";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Sự kiện đã được công bố", status = evt.Status });
        }

        // ── DELETE /api/events/{id} ──
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEvent(int id)
        {
            var evt = await _context.Events.FindAsync(id);
            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            evt.Status = "Deleted";
            await _context.SaveChangesAsync();
            return Ok(new { message = "Đã xóa sự kiện" });
        }

        // ── GET /api/events/{eventId}/stats ──
        [HttpGet("{eventId:int}/stats")]
        public async Task<IActionResult> GetEventStats(int eventId)
        {
            var evt = await _context.Events
                .Include(e => e.Tickets)
                .Include(e => e.CheckIns)
                .FirstOrDefaultAsync(e => e.Id == eventId);

            if (evt == null)
                return NotFound(new { message = "Không tìm thấy sự kiện" });

            var activeTickets = evt.Tickets.Where(t => t.Status != "Cancelled").ToList();
            var checkedIn = activeTickets.Where(t => t.Status == "CheckedIn").ToList();

            var recentCheckIns = evt.CheckIns
                .OrderByDescending(c => c.Timestamp)
                .Take(20)
                .Select(c => new
                {
                    c.Id,
                    c.TicketId,
                    c.Timestamp,
                    c.ScannedBy,
                    AttendeeName = evt.Tickets.FirstOrDefault(t => t.Id == c.TicketId)?.AttendeeName
                })
                .ToList();

            return Ok(new
            {
                totalTickets = activeTickets.Count,
                checkedInCount = checkedIn.Count,
                pendingCount = activeTickets.Count - checkedIn.Count,
                percentage = activeTickets.Count > 0
                    ? Math.Round((double)checkedIn.Count / activeTickets.Count * 100, 1)
                    : 0,
                byType = activeTickets.GroupBy(t => t.TicketType).Select(g => new
                {
                    type = g.Key,
                    total = g.Count(),
                    checkedIn = g.Count(t => t.Status == "CheckedIn")
                }),
                recentCheckIns
            });
        }
        // ═══════ SESSION CRUD ═══════

        public class SessionRequest
        {
            public string Title { get; set; } = string.Empty;
            public string? Description { get; set; }
            public DateTime StartTime { get; set; }
            public DateTime EndTime { get; set; }
            public int SortOrder { get; set; } = 0;
        }

        // POST /api/events/{eventId}/sessions
        [HttpPost("{eventId:int}/sessions")]
        public async Task<IActionResult> AddSession(int eventId, [FromBody] SessionRequest request)
        {
            var evt = await _context.Events.FindAsync(eventId);
            if (evt == null) return NotFound(new { message = "Không tìm thấy sự kiện" });

            var session = new EventSession
            {
                EventId = eventId,
                Title = request.Title,
                Description = request.Description,
                StartTime = request.StartTime.ToUniversalTime(),
                EndTime = request.EndTime.ToUniversalTime(),
                SortOrder = request.SortOrder
            };
            _context.EventSessions.Add(session);
            await _context.SaveChangesAsync();

            return Ok(new { session.Id, session.Title, message = "Thêm phiên thành công" });
        }

        // PUT /api/events/sessions/{sessionId}
        [HttpPut("sessions/{sessionId:int}")]
        public async Task<IActionResult> UpdateSession(int sessionId, [FromBody] SessionRequest request)
        {
            var session = await _context.EventSessions.FindAsync(sessionId);
            if (session == null) return NotFound(new { message = "Không tìm thấy phiên" });

            session.Title = request.Title;
            session.Description = request.Description;
            session.StartTime = request.StartTime.ToUniversalTime();
            session.EndTime = request.EndTime.ToUniversalTime();
            session.SortOrder = request.SortOrder;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Cập nhật phiên thành công" });
        }

        // DELETE /api/events/sessions/{sessionId}
        [HttpDelete("sessions/{sessionId:int}")]
        public async Task<IActionResult> DeleteSession(int sessionId)
        {
            var session = await _context.EventSessions.FindAsync(sessionId);
            if (session == null) return NotFound(new { message = "Không tìm thấy phiên" });

            _context.EventSessions.Remove(session);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Đã xóa phiên" });
        }
    }
}
