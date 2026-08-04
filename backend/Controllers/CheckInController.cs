using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CheckInController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CheckInController(AppDbContext context)
        {
            _context = context;
        }

        public class VerifyRequest
        {
            public string TicketCode { get; set; } = string.Empty;
            public string CheckInSecret { get; set; } = string.Empty;
            public string? ScannedBy { get; set; }
            public double? Latitude { get; set; }
            public double? Longitude { get; set; }
        }

        // ── POST /api/checkin/verify ──
        [HttpPost("verify")]
        public async Task<IActionResult> Verify([FromBody] VerifyRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.TicketCode) || string.IsNullOrWhiteSpace(request.CheckInSecret))
                return BadRequest(new { status = "error", message = "Thiếu thông tin mã vé hoặc mã bảo mật" });

            // Find the ticket
            var ticket = await _context.Tickets
                .Include(t => t.Event)
                    .ThenInclude(e => e.Sessions)
                .Include(t => t.CheckIns)
                .FirstOrDefaultAsync(t => t.TicketCode == request.TicketCode);

            if (ticket == null)
                return Ok(new
                {
                    status = "invalid",
                    message = "Vé không tồn tại trong hệ thống"
                });

            // Verify secret matches the event
            if (ticket.Event.CheckInSecret != request.CheckInSecret)
                return Ok(new
                {
                    status = "invalid",
                    message = "Mã bảo mật không khớp với sự kiện này"
                });

            // Check if ticket is cancelled
            if (ticket.Status == "Cancelled")
                return Ok(new
                {
                    status = "invalid",
                    message = "Vé đã bị huỷ"
                });

            // ── Auto-detect active session ──
            var sessions = ticket.Event.Sessions.OrderBy(s => s.SortOrder).ThenBy(s => s.StartTime).ToList();
            int? activeSessionId = null;
            string? activeSessionTitle = null;

            if (sessions.Count > 0)
            {
                var now = DateTime.UtcNow;
                // Find session currently in progress (with 15min buffer before/after)
                var activeSession = sessions.FirstOrDefault(s =>
                    now >= s.StartTime.AddMinutes(-15) && now <= s.EndTime.AddMinutes(15));

                if (activeSession == null)
                {
                    // No session active right now — find the nearest upcoming session
                    activeSession = sessions.Where(s => s.StartTime > now).OrderBy(s => s.StartTime).FirstOrDefault();
                    if (activeSession == null)
                    {
                        // All sessions passed — use the last one
                        activeSession = sessions.Last();
                    }
                }

                activeSessionId = activeSession.Id;
                activeSessionTitle = activeSession.Title;

                // Check if already checked in for THIS session
                var alreadyCheckedForSession = ticket.CheckIns.Any(ci => ci.SessionId == activeSessionId);
                if (alreadyCheckedForSession)
                {
                    var prevCheckIn = ticket.CheckIns.First(ci => ci.SessionId == activeSessionId);
                    return Ok(new
                    {
                        status = "already_checked_in",
                        ticket = new
                        {
                            attendeeName = ticket.AttendeeName,
                            ticketType = ticket.TicketType,
                            previousCheckIn = prevCheckIn.Timestamp
                        },
                        session = new { id = activeSessionId, title = activeSessionTitle },
                        message = $"Đã check-in cho phiên \"{activeSessionTitle}\" lúc {prevCheckIn.Timestamp:HH:mm dd/MM}"
                    });
                }
            }
            else
            {
                // Single-session event: check if already checked in (any)
                if (ticket.Status == "CheckedIn")
                {
                    return Ok(new
                    {
                        status = "already_checked_in",
                        ticket = new
                        {
                            attendeeName = ticket.AttendeeName,
                            ticketType = ticket.TicketType,
                            previousCheckIn = ticket.CheckedInAt
                        },
                        message = $"Vé đã được quét trước đó lúc {ticket.CheckedInAt:HH:mm dd/MM}"
                    });
                }
            }

            // ✅ Perform check-in
            ticket.Status = "CheckedIn";
            ticket.CheckedInAt = DateTime.UtcNow;

            var checkInLog = new EventCheckIn
            {
                EventId = ticket.EventId,
                TicketId = ticket.Id,
                SessionId = activeSessionId,
                Timestamp = DateTime.UtcNow,
                ScannedBy = request.ScannedBy,
                DeviceInfo = Request.Headers["User-Agent"].ToString(),
                Latitude = request.Latitude,
                Longitude = request.Longitude
            };
            _context.EventCheckIns.Add(checkInLog);

            await _context.SaveChangesAsync();

            // Get updated stats
            var activeTickets = await _context.Tickets
                .CountAsync(t => t.EventId == ticket.EventId && t.Status != "Cancelled");
            var checkedInCount = sessions.Count > 0
                ? await _context.EventCheckIns.CountAsync(c => c.EventId == ticket.EventId && c.SessionId == activeSessionId)
                : await _context.Tickets.CountAsync(t => t.EventId == ticket.EventId && t.Status == "CheckedIn");

            return Ok(new
            {
                status = "success",
                ticket = new
                {
                    attendeeName = ticket.AttendeeName,
                    ticketType = ticket.TicketType,
                    organization = ticket.Organization,
                    checkedInAt = ticket.CheckedInAt
                },
                session = activeSessionId != null ? new { id = activeSessionId, title = activeSessionTitle } : null,
                eventInfo = new
                {
                    title = ticket.Event.Title,
                    checkedInCount,
                    totalTickets = activeTickets
                },
                message = activeSessionTitle != null
                    ? $"Check-in thành công — Phiên: {activeSessionTitle}"
                    : "Check-in thành công!"
            });
        }

        // ── GET /api/checkin/event/{eventId} ──
        [HttpGet("event/{eventId}")]
        public async Task<IActionResult> GetCheckInHistory(int eventId)
        {
            var checkIns = await _context.EventCheckIns
                .Where(c => c.EventId == eventId)
                .OrderByDescending(c => c.Timestamp)
                .Select(c => new
                {
                    c.Id,
                    c.TicketId,
                    c.SessionId,
                    SessionTitle = c.Session != null ? c.Session.Title : null,
                    c.Timestamp,
                    c.ScannedBy,
                    AttendeeName = c.Ticket.AttendeeName,
                    TicketType = c.Ticket.TicketType,
                    TicketCode = c.Ticket.TicketCode
                })
                .ToListAsync();

            return Ok(checkIns);
        }
    }
}
