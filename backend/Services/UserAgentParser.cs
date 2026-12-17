namespace QR.Backend.Services
{
    /// <summary>Small, dependency-free User-Agent classifier for scan statistics.</summary>
    public static class UserAgentParser
    {
        public record Info(string Device, string OS, string Browser);

        public static Info Parse(string? userAgent)
        {
            var ua = userAgent ?? "";
            var l = ua.ToLowerInvariant();

            string os =
                l.Contains("android") ? "Android" :
                l.Contains("iphone") || l.Contains("ipad") || l.Contains("ipod") ? "iOS" :
                l.Contains("windows") ? "Windows" :
                l.Contains("mac os x") || l.Contains("macintosh") ? "macOS" :
                l.Contains("cros") ? "ChromeOS" :
                l.Contains("linux") ? "Linux" : "Khác";

            string device =
                l.Contains("ipad") || l.Contains("tablet") || (l.Contains("android") && !l.Contains("mobile")) ? "Máy tính bảng" :
                l.Contains("mobi") || l.Contains("iphone") || l.Contains("ipod") ? "Điện thoại" :
                string.IsNullOrWhiteSpace(ua) ? "Khác" : "Máy tính";

            string browser =
                l.Contains("zalo") ? "Zalo" :
                l.Contains("fban") || l.Contains("fbav") || l.Contains("fb_iab") ? "Facebook" :
                l.Contains("instagram") ? "Instagram" :
                l.Contains("line/") ? "Line" :
                l.Contains("tiktok") || l.Contains("musical_ly") ? "TikTok" :
                l.Contains("edg/") || l.Contains("edga/") || l.Contains("edgios/") ? "Edge" :
                l.Contains("opr/") || l.Contains("opera") ? "Opera" :
                l.Contains("samsungbrowser") ? "Samsung Internet" :
                l.Contains("coc_coc") || l.Contains("coccoc") ? "Cốc Cốc" :
                l.Contains("firefox") || l.Contains("fxios") ? "Firefox" :
                l.Contains("crios") || l.Contains("chrome") ? "Chrome" :
                l.Contains("safari") ? "Safari" : "Khác";

            return new Info(device, os, browser);
        }
    }
}
