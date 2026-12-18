using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;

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
            /// <summary>Gate staff secret. Optional when the event owner calls with their JWT.</summary>
            public string? CheckInSecret { get; set; }
            /// <summary>Event the scanner is opened for. Optional for older scanner pages.</summary>
            public string? EventCode { get; set; }
            public string? ScannedBy { get; set; }
            public double? Latitude { get; set; }
            public double? Longitude { get; set; }
        }

        public class ScannerAuthRequest
        {
            public string EventCode { get; set; } = string.Empty;
            public string? CheckInSecret { get; set; }
        }

        /// <summary>Gate staff with the event's secret, or the signed-in owner, may check people in.</summary>
        private bool CanCheckIn(Event evt, string? secret)
        {
            if (EventAccess.SecretEquals(evt.CheckInSecret, secret)) return true;
            var userId = User.GetManagerId();
            return userId != null && evt.OrganizerId == userId;
        }

        // ── POST /api/checkin/auth ── (lets the scanner check the secret before opening the camera)
        [HttpPost("auth")]
        [AllowAnonymous]
        [EnableRateLimiting("checkin-auth")]
        public async Task<IActionResult> AuthorizeScanner([FromBody] ScannerAuthRequest request)
        {
            var evt = await _context.Events
                .FirstOrDefaultAsync(e => e.EventCode == request.EventCode && e.Status != "Deleted");
            if (evt == null || !CanCheckIn(evt, request.CheckInSecret))
                return Unauthorized(new { message = "Mã bảo mật không đúng" });

            var totalTickets = await _context.Tickets.CountAsync(t => t.EventId == evt.Id && t.Status != "Cancelled");
            var checkedInCount = await _context.Tickets.CountAsync(t => t.EventId == evt.Id && t.Status == "CheckedIn");
            return Ok(new { evt.EventCode, evt.Title, checkedInCount, totalTickets });
        }

        // ── POST /api/checkin/verify ──
        [HttpPost("verify")]
        [AllowAnonymous]
        [EnableRateLimiting("checkin-verify")]
        public async Task<IActionResult> Verify([FromBody] VerifyRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.TicketCode))
                return BadRequest(new { status = "error", message = "Thiếu thông tin mã vé" });
            request.TicketCode = NormalizeTicketCode(request.TicketCode);
            if (request.TicketCode.Length > 64)
                return Ok(new { status = "invalid", message = "Mã vé không hợp lệ" });
            if (request.ScannedBy?.Length > 255) request.ScannedBy = request.ScannedBy[..255];

            Ticket? ticket;
            if (!string.IsNullOrWhiteSpace(request.EventCode))
            {
                // Authorise against the scanner's event first, so unauthorised callers learn nothing about tickets.
                var evt = await _context.Events
                    .FirstOrDefaultAsync(e => e.EventCode == request.EventCode && e.Status != "Deleted");
                if (evt == null || !CanCheckIn(evt, request.CheckInSecret))
                    return Unauthorized(new { status = "unauthorized", message = "Mã bảo mật không đúng hoặc phiên quét đã hết hạn" });

                ticket = await LoadTicket(request.TicketCode);
                if (ticket == null || ticket.EventId != evt.Id)
                    return Ok(new { status = "invalid", message = "Vé không tồn tại hoặc không thuộc sự kiện này" });
            }
            else
            {
                ticket = await LoadTicket(request.TicketCode);
                // Same answer for unknown tickets and wrong secrets: no ticket-code oracle.
                if (ticket == null || ticket.Event.Status == "Deleted" || !CanCheckIn(ticket.Event, request.CheckInSecret))
                    return Ok(new { status = "invalid", message = "Vé không hợp lệ hoặc mã bảo mật không khớp với sự kiện này" });
            }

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
                        message = $"Đã check-in cho phiên \"{activeSessionTitle}\" lúc {VnTime.Format(prevCheckIn.Timestamp, "HH:mm dd/MM")}"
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
                        message = $"Vé đã được quét trước đó lúc {VnTime.Format(ticket.CheckedInAt, "HH:mm dd/MM", "—")}"
                    });
                }
            }

            // ✅ Perform check-in. Two scanners may read the same ticket at once: the database decides
            // who wins (conditional update without sessions, unique (TicketId, SessionId) with sessions).
            var checkInTime = DateTime.UtcNow;
            // Without sessions the status update and the log row must land together.
            await using var tx = sessions.Count == 0 ? await _context.Database.BeginTransactionAsync() : null;
            if (sessions.Count == 0)
            {
                var claimed = await _context.Tickets
                    .Where(t => t.Id == ticket.Id && t.Status == "Active")
                    .ExecuteUpdateAsync(u => u
                        .SetProperty(t => t.Status, "CheckedIn")
                        .SetProperty(t => t.CheckedInAt, checkInTime));
                if (claimed == 0)
                {
                    var previous = await _context.Tickets.Where(t => t.Id == ticket.Id).Select(t => t.CheckedInAt).FirstOrDefaultAsync();
                    return Ok(new
                    {
                        status = "already_checked_in",
                        ticket = new { attendeeName = ticket.AttendeeName, ticketType = ticket.TicketType, previousCheckIn = previous },
                        message = $"Vé đã được quét trước đó lúc {VnTime.Format(previous, "HH:mm dd/MM", "—")}"
                    });
                }
                ticket.Status = "CheckedIn";
                ticket.CheckedInAt = checkInTime;
                // Already written by the conditional update above.
                _context.Entry(ticket).State = EntityState.Unchanged;
            }
            else
            {
                ticket.Status = "CheckedIn";
                ticket.CheckedInAt = checkInTime;
            }

            var checkInLog = new EventCheckIn
            {
                EventId = ticket.EventId,
                TicketId = ticket.Id,
                SessionId = activeSessionId,
                Timestamp = checkInTime,
                ScannedBy = request.ScannedBy,
                DeviceInfo = Clip(Request.Headers["User-Agent"].ToString(), 500),
                Latitude = request.Latitude,
                Longitude = request.Longitude
            };
            _context.EventCheckIns.Add(checkInLog);

            try
            {
                await _context.SaveChangesAsync();
                if (tx != null) await tx.CommitAsync();
            }
            catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                // Another scanner checked this ticket in for the same session a moment ago.
                var previous = await _context.EventCheckIns.AsNoTracking()
                    .Where(c => c.TicketId == ticket.Id && c.SessionId == activeSessionId)
                    .Select(c => (DateTime?)c.Timestamp)
                    .FirstOrDefaultAsync();
                return Ok(new
                {
                    status = "already_checked_in",
                    ticket = new { attendeeName = ticket.AttendeeName, ticketType = ticket.TicketType, previousCheckIn = previous },
                    session = new { id = activeSessionId, title = activeSessionTitle },
                    message = $"Đã check-in cho phiên \"{activeSessionTitle}\" lúc {VnTime.Format(previous, "HH:mm dd/MM", "—")}"
                });
            }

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

        /// <summary>Accepts a raw code, a pasted /checkin/{code} link, or lower-case manual input.</summary>
        private static string NormalizeTicketCode(string value)
        {
            var code = value.Trim();
            var marker = code.LastIndexOf("/checkin/", StringComparison.OrdinalIgnoreCase);
            if (marker >= 0) code = code[(marker + "/checkin/".Length)..];
            code = code.Split('?', '#')[0].Trim('/', ' ');
            return code.ToUpperInvariant();
        }

        private static string? Clip(string? value, int max) =>
            value == null ? null : value.Length > max ? value[..max] : value;

        private Task<Ticket?> LoadTicket(string ticketCode) =>
            _context.Tickets
                .Include(t => t.Event)
                    .ThenInclude(e => e.Sessions)
                .Include(t => t.CheckIns)
                .FirstOrDefaultAsync(t => t.TicketCode == ticketCode);

        // ── GET /api/checkin/event/{eventId} ── (Owner only)
        [HttpGet("event/{eventId:int}")]
        [Authorize(Policy = EventAccess.ManagerPolicy)]
        public async Task<IActionResult> GetCheckInHistory(int eventId)
        {
            var userId = User.GetManagerId();
            if (userId == null) return Unauthorized();
            if (!await _context.Events.AnyAsync(e => e.Id == eventId && e.OrganizerId == userId && e.Status != "Deleted"))
                return NotFound(new { message = "Không tìm thấy sự kiện" });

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
