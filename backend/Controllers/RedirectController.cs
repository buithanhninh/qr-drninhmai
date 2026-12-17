using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;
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
            var userAgent = Request.Headers["User-Agent"].ToString();
            var uaInfo = UserAgentParser.Parse(userAgent);
            var country = Request.Headers["cf-ipcountry"].FirstOrDefault();
            var analytics = new Analytics
            {
                QRCodeId = qrCode.Id,
                Timestamp = DateTime.UtcNow,
                // Behind Cloudflare -> Next.js the socket address is the proxy, not the scanner.
                IP = Request.Headers["cf-connecting-ip"].FirstOrDefault()
                    ?? Request.Headers["x-forwarded-for"].FirstOrDefault()?.Split(',')[0].Trim()
                    ?? HttpContext.Connection.RemoteIpAddress?.ToString(),
                UserAgent = userAgent,
                DeviceType = uaInfo.Device,
                OS = uaInfo.OS,
                Browser = uaInfo.Browser,
                Country = string.IsNullOrEmpty(country) || country == "XX" ? null : country.ToUpperInvariant(),
            };
            
            _context.Analytics.Add(analytics);
            
            // Fire and forget, or await. Since EF core doesn't allow simultaneous ops well without scoping, just await.
            await _context.SaveChangesAsync();

            // Extract target based on type
            string redirectUrl = string.Empty;
            using (JsonDocument doc = JsonDocument.Parse(qrCode.Content))
            {
                var root = doc.RootElement;
                var type = qrCode.Type.ToUpperInvariant();
                if ((type == "STORE" || type == "APP") && (HasHttpUrl(root, "iosUrl") || HasHttpUrl(root, "androidUrl")))
                {
                    // Smart app link: one QR code for both iOS and Android.
                    var platform = DetectMobilePlatform(analytics.UserAgent);
                    var iosUrl = GetHttpUrl(root, "iosUrl");
                    var androidUrl = GetHttpUrl(root, "androidUrl");
                    if (platform == "ios" && iosUrl != null)
                        redirectUrl = iosUrl;
                    else if (platform == "android" && androidUrl != null)
                        redirectUrl = androidUrl;
                    else
                        // Desktop, iPadOS reporting as Mac, or a store link missing for this OS:
                        // the landing page re-detects client-side and shows both store buttons.
                        redirectUrl = $"/a/{Uri.EscapeDataString(shortCode)}";
                }
                else if (root.TryGetProperty("url", out var urlElement))
                {
                    redirectUrl = urlElement.GetString() ?? "";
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

        internal static string DetectMobilePlatform(string? userAgent)
        {
            var ua = userAgent?.ToLowerInvariant() ?? "";
            if (ua.Contains("android")) return "android";
            if (ua.Contains("iphone") || ua.Contains("ipad") || ua.Contains("ipod")) return "ios";
            return "other";
        }

        private static string? GetHttpUrl(JsonElement root, string property)
        {
            if (!root.TryGetProperty(property, out var el) || el.ValueKind != JsonValueKind.String) return null;
            var value = el.GetString();
            if (!Uri.TryCreate(value, UriKind.Absolute, out var uri)) return null;
            return uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp ? uri.AbsoluteUri : null;
        }

        private static bool HasHttpUrl(JsonElement root, string property) => GetHttpUrl(root, property) != null;
    }
}
