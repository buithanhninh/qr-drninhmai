using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;
using System.Text.Json;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api/q")]
    public class RedirectController : ControllerBase
    {
        private readonly AppDbContext _context;

        public RedirectController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("data/{shortCode}")]
        public async Task<IActionResult> GetQRData(string shortCode)
        {
            var qrCode = await _context.QRCodes.FirstOrDefaultAsync(q => q.ShortCode == shortCode && q.Status == "Active");
            if (qrCode == null) return NotFound();
            return Ok(qrCode.Content);
        }

        [HttpGet("{shortCode}")]
        public async Task<IActionResult> RedirectToTarget(string shortCode)
        {
            var qrCode = await _context.QRCodes.FirstOrDefaultAsync(q => q.ShortCode == shortCode && q.Status == "Active");

            if (qrCode == null)
            {
                return NotFound("QR Code not found or inactive.");
            }

            // Log analytics
            var analytics = new Analytics
            {
                QRCodeId = qrCode.Id,
                Timestamp = DateTime.UtcNow,
                IP = HttpContext.Connection.RemoteIpAddress?.ToString(),
                UserAgent = Request.Headers["User-Agent"].ToString()
            };
            
            _context.Analytics.Add(analytics);
            
            // Fire and forget, or await. Since EF core doesn't allow simultaneous ops well without scoping, just await.
            await _context.SaveChangesAsync();

            // Extract target based on type
            string redirectUrl = string.Empty;
            using (JsonDocument doc = JsonDocument.Parse(qrCode.Content))
            {
                var root = doc.RootElement;
                if (root.TryGetProperty("url", out var urlElement))
                {
                    redirectUrl = urlElement.GetString() ?? "";
                }
                else if (qrCode.Type.ToUpper() == "APP")
                {
                    // Detect device and route
                    var ua = analytics.UserAgent?.ToLower() ?? "";
                    if (ua.Contains("iphone") || ua.Contains("ipad"))
                        redirectUrl = root.GetProperty("iosUrl").GetString() ?? "";
                    else
                        redirectUrl = root.GetProperty("androidUrl").GetString() ?? "";
                }
                else if (qrCode.Type.ToUpper() == "VCARD")
                {
                    // Redirect to the frontend Digital Business Card landing page
                    // Use relative URL so it works seamlessly on any domain/port
                    redirectUrl = $"/vcard/{shortCode}"; 
                }
            }

            if (!string.IsNullOrEmpty(redirectUrl))
            {
                // In full version, this is where we redirect to our Interstitial Ad Page instead of straight redirect
                // redirectUrl = $"/ad?target={Uri.EscapeDataString(redirectUrl)}";
                return Redirect(redirectUrl);
            }

            // If it's a vCard or other type, we just return the payload text for them to consume
            return Ok(qrCode.Content);
        }
    }
}
