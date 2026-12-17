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
        }

        [HttpPost]
        public async Task<IActionResult> CreateQRCode([FromBody] CreateQRRequest request)
        {
            var userId = CurrentUserId;
            if (userId == null) return Unauthorized();

            var qrCode = new QRCode
            {
                UserId = userId,
                IsDynamic = request.IsDynamic,
                Type = request.Type,
                Content = request.Content.GetRawText(),
                Design = request.Design.GetRawText(),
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
            var qrs = await _context.QRCodes
                .Where(q => q.UserId == userId && q.Status == "Active")
                .OrderByDescending(q => q.CreatedAt)
                .Select(q => new {
                    q.Id, q.Type, q.ShortCode, q.IsDynamic, q.CreatedAt,
                    q.Content, q.Design,
                    Scans = _context.Analytics.Count(a => a.QRCodeId == q.Id)
                }).ToListAsync();

            return Ok(qrs);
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
