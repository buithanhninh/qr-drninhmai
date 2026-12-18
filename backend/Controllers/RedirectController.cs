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
            // The landing pages (/m/{code}) need the type to render the content.
            Response.Headers["X-QR-Type"] = qrCode.Type;
            return Ok(qrCode.Content);
        }

        // Dynamic types whose content is not a web link: shown on the /m/{code} landing page.
        private static readonly HashSet<string> LandingTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            "TEXT", "WIFI", "PHONE", "SMS", "EMAIL", "WHATSAPP",
        };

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
            if (userAgent.Length > 1000) userAgent = userAgent[..1000];
            var uaInfo = UserAgentParser.Parse(userAgent);
            var country = Request.Headers["cf-ipcountry"].FirstOrDefault();
            var analytics = new Analytics
            {
                QRCodeId = qrCode.Id,
                Timestamp = DateTime.UtcNow,
                // Behind Cloudflare -> Next.js the socket address is the proxy, not the scanner.
                // Only the network part is kept (/24 IPv4, /48 IPv6): enough for rough geography, not a person.
                IP = IpAnonymizer.Truncate(Request.Headers["cf-connecting-ip"].FirstOrDefault()
                    ?? Request.Headers["x-forwarded-for"].FirstOrDefault()?.Split(',')[0].Trim()
                    ?? HttpContext.Connection.RemoteIpAddress?.ToString()),
                UserAgent = userAgent,
                DeviceType = uaInfo.Device,
                OS = uaInfo.OS,
                Browser = uaInfo.Browser,
                Country = string.IsNullOrEmpty(country) || country == "XX" ? null : country.ToUpperInvariant(),
            };
            
            _context.Analytics.Add(analytics);
            
            // Fire and forget, or await. Since EF core doesn't allow simultaneous ops well without scoping, just await.
            await _context.SaveChangesAsync();

            // Decide by type first, so fields left over from another type are never followed.
            var type = (qrCode.Type ?? string.Empty).Trim().ToUpperInvariant();
            var landing = $"/m/{Uri.EscapeDataString(shortCode)}";

            if (type == "VCARD")
            {
                // Digital business card page (relative URL: stays on the current domain).
                return Redirect($"/vcard/{Uri.EscapeDataString(shortCode)}");
            }
            if (LandingTypes.Contains(type))
            {
                return Redirect(landing);
            }

            JsonElement root;
            try
            {
                using var doc = JsonDocument.Parse(qrCode.Content);
                root = doc.RootElement.Clone();
            }
            catch (JsonException)
            {
                return Redirect(landing);
            }
            if (root.ValueKind != JsonValueKind.Object) return Redirect(landing);

            if ((type == "STORE" || type == "APP") && (HasHttpUrl(root, "iosUrl") || HasHttpUrl(root, "androidUrl")))
            {
                // Smart app link: one QR code for both iOS and Android.
                var platform = DetectMobilePlatform(analytics.UserAgent);
                var iosUrl = GetHttpUrl(root, "iosUrl");
                var androidUrl = GetHttpUrl(root, "androidUrl");
                if (platform == "ios" && iosUrl != null) return Redirect(iosUrl);
                if (platform == "android" && androidUrl != null) return Redirect(androidUrl);
                // Desktop, iPadOS reporting as Mac, or a store link missing for this OS:
                // the landing page re-detects client-side and shows both store buttons.
                return Redirect($"/a/{Uri.EscapeDataString(shortCode)}");
            }

            // URL-style types (and legacy STORE codes with a single url): only ever http(s).
            // Old codes saved as "google.com" (no scheme) get https:// added.
            var target = GetHttpUrl(root, "url", addSchemeIfMissing: true);
            if (target != null) return Redirect(target);

            // Nothing safe to redirect to: show what there is (or a clean "no content" page).
            return Redirect(landing);
        }

        internal static string DetectMobilePlatform(string? userAgent)
        {
            var ua = userAgent?.ToLowerInvariant() ?? "";
            if (ua.Contains("android")) return "android";
            if (ua.Contains("iphone") || ua.Contains("ipad") || ua.Contains("ipod")) return "ios";
            return "other";
        }

        private static string? GetHttpUrl(JsonElement root, string property, bool addSchemeIfMissing = false)
        {
            if (!root.TryGetProperty(property, out var el) || el.ValueKind != JsonValueKind.String) return null;
            var value = el.GetString()?.Trim();
            if (string.IsNullOrEmpty(value)) return null;
            if (addSchemeIfMissing && !value.Contains("://") && !value.StartsWith("/"))
            {
                // "google.com" / "www.x.vn/path" -> https://...; "javascript:..." stays invalid below.
                var colon = value.IndexOf(':');
                var looksLikeScheme = colon > 0 && !value[..colon].Contains('.') && !(colon + 1 < value.Length && char.IsDigit(value[colon + 1]));
                if (!looksLikeScheme) value = "https://" + value;
            }
            if (!Uri.TryCreate(value, UriKind.Absolute, out var uri)) return null;
            if (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp) return null;
            if (string.IsNullOrEmpty(uri.Host)) return null;
            return uri.AbsoluteUri;
        }

        private static bool HasHttpUrl(JsonElement root, string property) => GetHttpUrl(root, property) != null;
    }
}
