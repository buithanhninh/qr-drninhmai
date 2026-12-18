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

        public QRCodesController(AppDbContext context)
        {
            _context = context;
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

        // Content + Design are stored as JSON (logos and vCard photos as compressed data URLs).
        // Anything above this is an uncompressed upload, not a QR project.
        private const int MaxStoredJsonChars = 3 * 1024 * 1024;

        private static IActionResult TooLarge() => new ObjectResult(new
        {
            message = "Dữ liệu mã QR quá lớn (tối đa 3 MB). Vui lòng dùng ảnh/logo nhỏ hơn.",
        })
        { StatusCode = StatusCodes.Status413PayloadTooLarge };

        private static bool IsJsonObject(JsonElement? element) =>
            element.HasValue && element.Value.ValueKind == JsonValueKind.Object;

        [HttpPost]
        public async Task<IActionResult> CreateQRCode([FromBody] CreateQRRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();
            if (string.IsNullOrWhiteSpace(request.Type) || request.Content.ValueKind != JsonValueKind.Object)
                return BadRequest(new { message = "Thiếu loại mã hoặc nội dung." });

            var contentJson = request.Content.GetRawText();
            var designJson = request.Design.ValueKind == JsonValueKind.Object ? request.Design.GetRawText() : "{}";
            if (contentJson.Length + designJson.Length > MaxStoredJsonChars) return TooLarge();

            // The short code is the public /q/{code} link: retry on the (very unlikely) collision.
            var shortCode = ShortCodes.New();
            for (var attempt = 0; attempt < 5 && await _context.QRCodes.AnyAsync(q => q.ShortCode == shortCode); attempt++)
                shortCode = ShortCodes.New();

            var qrCode = new QRCode
            {
                UserId = userId,
                Name = CleanName(request.Name),
                IsDynamic = request.IsDynamic,
                Type = request.Type,
                Content = contentJson,
                Design = designJson,
                ShortCode = shortCode,
                Status = "Active",
                CreatedAt = DateTime.UtcNow
            };

            _context.QRCodes.Add(qrCode);
            await _context.SaveChangesAsync();

            // The browser renders the QR image itself; only the identifiers are needed.
            return Ok(new
            {
                id = qrCode.Id,
                shortCode = qrCode.ShortCode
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

            // Embedded images (vCard avatar/cover, product photos, logos) can be megabytes each:
            // the list carries OmittedValue instead and the editor loads the full item from GET mine/{id}.
            return Ok(qrs.Select(q => new
            {
                q.Id, q.Name, q.Type, q.ShortCode, q.IsDynamic, q.CreatedAt, q.UpdatedAt,
                Content = StripDataUrls(q.Content),
                Design = StripDataUrls(q.Design),
                q.Scans, q.Scans7d, q.LastScanAt,
            }));
        }

        /// <summary>Placeholder for large embedded data: URLs in list responses.</summary>
        public const string OmittedValue = "__omitted__";
        private const int MaxListedDataUrlChars = 2048;

        /// <summary>Replaces every large "data:" string inside a JSON document with <see cref="OmittedValue"/>.</summary>
        internal static string StripDataUrls(string? json)
        {
            if (string.IsNullOrEmpty(json) || !json.Contains("data:", StringComparison.Ordinal)) return json ?? "{}";
            try
            {
                var node = System.Text.Json.Nodes.JsonNode.Parse(json);
                if (node == null) return json;
                var replaced = StripNode(node);
                return replaced ? node.ToJsonString() : json;
            }
            catch (JsonException)
            {
                return json;
            }
        }

        private static bool StripNode(System.Text.Json.Nodes.JsonNode node)
        {
            var changed = false;
            switch (node)
            {
                case System.Text.Json.Nodes.JsonObject obj:
                    foreach (var key in obj.Select(p => p.Key).ToList())
                    {
                        var child = obj[key];
                        if (IsLargeDataUrl(child)) { obj[key] = OmittedValue; changed = true; }
                        else if (child != null && StripNode(child)) changed = true;
                    }
                    break;
                case System.Text.Json.Nodes.JsonArray arr:
                    for (var i = 0; i < arr.Count; i++)
                    {
                        var child = arr[i];
                        if (IsLargeDataUrl(child)) { arr[i] = OmittedValue; changed = true; }
                        else if (child != null && StripNode(child)) changed = true;
                    }
                    break;
            }
            return changed;
        }

        private static bool IsLargeDataUrl(System.Text.Json.Nodes.JsonNode? node) =>
            node is System.Text.Json.Nodes.JsonValue value
            && value.TryGetValue<string>(out var text)
            && text.Length > MaxListedDataUrlChars
            && text.StartsWith("data:", StringComparison.OrdinalIgnoreCase);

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
            if ((qr.Content?.Length ?? 0) + (qr.Design?.Length ?? 0) > MaxStoredJsonChars) return TooLarge();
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
