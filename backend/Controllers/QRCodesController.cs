using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;
using System.IdentityModel.Tokens.Jwt;
using System.Text.Json;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public class QRCodesController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly QRCodeGeneratorService _qrService;

        public QRCodesController(AppDbContext context, QRCodeGeneratorService qrService)
        {
            _context = context;
            _qrService = qrService;
        }

        // User id comes from the validated JWT "sub" claim, never from the request.
        private int? CurrentUserId =>
            int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;

        public class CreateQRRequest
        {
            public bool IsDynamic { get; set; }
            public string Type { get; set; } = string.Empty;
            public JsonElement Content { get; set; }
            public JsonElement Design { get; set; }
            public string? Name { get; set; }
        }

        public class UpdateQRRequest
        {
            // Every field is optional: only the ones sent are changed (rename sends just Name).
            public string? Name { get; set; }
            public string? Type { get; set; }
            public JsonElement? Content { get; set; }
            public JsonElement? Design { get; set; }
        }

        private static string? CleanName(string? name)
        {
            var trimmed = name?.Trim();
            if (string.IsNullOrEmpty(trimmed)) return null;
            return trimmed.Length > 200 ? trimmed[..200] : trimmed;
        }

        private static bool IsJsonObject(JsonElement? element) =>
            element.HasValue && element.Value.ValueKind == JsonValueKind.Object;

        [HttpPost]
        public async Task<IActionResult> CreateQRCode([FromBody] CreateQRRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            if (string.IsNullOrWhiteSpace(request.Type) || request.Content.ValueKind != JsonValueKind.Object)
                return BadRequest(new { message = "Thiếu loại mã hoặc nội dung." });

            var qrCode = new QRCode
            {
                UserId = userId,
                Name = CleanName(request.Name),
                IsDynamic = request.IsDynamic,
                Type = request.Type,
                Content = request.Content.GetRawText(),
                Design = request.Design.ValueKind == JsonValueKind.Object ? request.Design.GetRawText() : "{}",
                ShortCode = _qrService.GenerateShortCode(),
                Status = "Active",
                CreatedAt = DateTime.UtcNow
            };

            string payload = string.Empty;

            if (request.IsDynamic)
            {
                // Dynamic QR Codes point to our redirect server domain
                // Hardcoding domain for MVP, should be read from config
                payload = $"https://qr.drninhmai.io.vn/q/{qrCode.ShortCode}";
            }
            else
            {
                // Static QR Codes contain data directly
                payload = _qrService.FormatPayload(request.Type, request.Content);
            }

            // Generate Base64 image
            var base64Image = _qrService.GenerateBase64QRCode(payload);

            _context.QRCodes.Add(qrCode);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = qrCode.Id,
                shortCode = qrCode.ShortCode,
                base64Image = $"data:image/png;base64,{base64Image}",
                payload = payload
            });
        }

        [HttpGet("mine")]
        public async Task<IActionResult> GetMyQRs()
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            return await ListQRsFor(userId.Value);
        }

        // Legacy route kept for clients still calling /api/qrcodes/{userId}; only your own id is allowed.
        [HttpGet("{userId:int}")]
        public async Task<IActionResult> GetUserQRs(int userId)
        {
            var currentUserId = CurrentUserId;
            if (currentUserId == null) return Unauthorized();
            if (currentUserId != userId) return Forbid();
            return await ListQRsFor(userId);
        }

        private async Task<IActionResult> ListQRsFor(int userId)
        {
            var since7 = DateTime.UtcNow.AddDays(-7);
            var qrs = await _context.QRCodes
                .Where(q => q.UserId == userId && q.Status == "Active")
                .OrderByDescending(q => q.CreatedAt)
                .Select(q => new {
                    q.Id, q.Name, q.Type, q.ShortCode, q.IsDynamic, q.CreatedAt, q.UpdatedAt,
                    q.Content, q.Design,
                    Scans = _context.Analytics.Count(a => a.QRCodeId == q.Id),
                    Scans7d = _context.Analytics.Count(a => a.QRCodeId == q.Id && a.Timestamp >= since7),
                    LastScanAt = _context.Analytics.Where(a => a.QRCodeId == q.Id)
                        .Max(a => (DateTime?)a.Timestamp),
                }).ToListAsync();

            return Ok(qrs);
        }

        /// <summary>Loads one of the caller's projects (used by the editor).</summary>
        [HttpGet("mine/{id:int}")]
        public async Task<IActionResult> GetMyQR(int id)
        {
            var qr = await FindOwned(id);
            if (qr == null) return NotFound();
            return Ok(new {
                qr.Id, qr.Name, qr.Type, qr.ShortCode, qr.IsDynamic, qr.CreatedAt, qr.UpdatedAt,
                qr.Content, qr.Design,
            });
        }

        /// <summary>
        /// Updates a project in place. The short code never changes, so a printed dynamic QR
        /// keeps working and simply points to the new content.
        /// </summary>
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateQRCode(int id, [FromBody] UpdateQRRequest request)
        {
            var qr = await FindOwned(id);
            if (qr == null) return NotFound();

            if (request.Name != null) qr.Name = CleanName(request.Name);
            if (!string.IsNullOrWhiteSpace(request.Type)) qr.Type = request.Type.Trim();
            if (request.Content.HasValue)
            {
                if (!IsJsonObject(request.Content)) return BadRequest(new { message = "Nội dung không hợp lệ." });
                qr.Content = request.Content!.Value.GetRawText();
            }
            if (request.Design.HasValue)
            {
                if (!IsJsonObject(request.Design)) return BadRequest(new { message = "Thiết kế không hợp lệ." });
                qr.Design = request.Design!.Value.GetRawText();
            }
            qr.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new { qr.Id, qr.Name, qr.Type, qr.ShortCode, qr.IsDynamic, qr.CreatedAt, qr.UpdatedAt, qr.Content, qr.Design });
        }

        /// <summary>Scan statistics for one project: totals, daily series and device breakdown.</summary>
        [HttpGet("{id:int}/stats")]
        public async Task<IActionResult> GetStats(int id, [FromQuery] int days = 30)
        {
            var qr = await FindOwned(id);
            if (qr == null) return NotFound();

            days = Math.Clamp(days, 7, 365);
            var now = DateTime.UtcNow;
            // Daily buckets are Vietnam days (UTC+7) so "hôm nay" matches what the owner sees.
            var tz = TimeSpan.FromHours(7);
            var startLocal = (now + tz).Date.AddDays(-(days - 1));
            var from = DateTime.SpecifyKind(startLocal - tz, DateTimeKind.Utc);
            var scans = _context.Analytics.Where(a => a.QRCodeId == qr.Id);

            var total = await scans.CountAsync();
            var last7 = await scans.CountAsync(a => a.Timestamp >= now.AddDays(-7));
            var last30 = await scans.CountAsync(a => a.Timestamp >= now.AddDays(-30));
            var lastScanAt = await scans.MaxAsync(a => (DateTime?)a.Timestamp);
            var firstScanAt = await scans.MinAsync(a => (DateTime?)a.Timestamp);

            var recent = await scans.Where(a => a.Timestamp >= from)
                .OrderByDescending(a => a.Timestamp)
                .Take(20000)
                .Select(a => new { a.Timestamp, a.UserAgent, a.DeviceType, a.OS, a.Browser, a.Country })
                .ToListAsync();

            // Older rows were logged without device info: classify them from the stored User-Agent.
            var rows = recent.Select(a =>
            {
                var parsed = UserAgentParser.Parse(a.UserAgent);
                return new
                {
                    a.Timestamp,
                    Device = a.DeviceType ?? parsed.Device,
                    OS = a.OS ?? parsed.OS,
                    Browser = a.Browser ?? parsed.Browser,
                    a.Country,
                };
            }).ToList();

            var daily = Enumerable.Range(0, days)
                .Select(i => startLocal.AddDays(i))
                .Select(d => new
                {
                    date = d.ToString("yyyy-MM-dd"),
                    count = rows.Count(r => (r.Timestamp + tz).Date == d),
                })
                .ToList();

            static object Breakdown(IEnumerable<string> values) => values
                .GroupBy(v => v)
                .Select(g => new { name = g.Key, count = g.Count() })
                .OrderByDescending(g => g.count)
                .Take(8)
                .ToList();

            return Ok(new
            {
                total, last7, last30, lastScanAt, firstScanAt, days,
                daily,
                devices = Breakdown(rows.Select(r => r.Device)),
                os = Breakdown(rows.Select(r => r.OS)),
                browsers = Breakdown(rows.Select(r => r.Browser)),
                countries = Breakdown(rows.Where(r => r.Country != null).Select(r => r.Country!)),
                recent = rows.Take(10).Select(r => new { r.Timestamp, r.Device, r.OS, r.Browser, r.Country }),
            });
        }

        private async Task<QRCode?> FindOwned(int id)
        {
            var userId = CurrentUserId;
            if (userId == null) return null;
            // Another user's QR is reported as not found so ids cannot be probed.
            return await _context.QRCodes.FirstOrDefaultAsync(q => q.Id == id && q.UserId == userId && q.Status == "Active");
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteQRCode(int id)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();

            var qrCode = await _context.QRCodes.FindAsync(id);
            // Another user's QR is reported as not found so ids cannot be probed.
            if (qrCode == null || qrCode.UserId != userId || qrCode.Status == "Deleted")
            {
                return NotFound();
            }

            // Mềm xóa (Soft Delete) hoặc có thể Remove thẳng bằng _context.QRCodes.Remove(qrCode);
            qrCode.Status = "Deleted";
            await _context.SaveChangesAsync();

            return Ok(new { message = "Xóa mã thành công" });
        }
    }
}
