using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;

namespace QR.Backend.Services
{
    /// <summary>Shared helpers for the event check-in controllers (ownership, codes, masking).</summary>
    public static class EventAccess
    {
        /// <summary>
        /// Authorization policy for event management: a signed-in, non-guest account.
        /// Guest sessions are anonymous browser tokens, so they cannot own events.
        /// </summary>
        public const string ManagerPolicy = "EventManager";

        /// <summary>User id from the validated JWT "sub" claim, never from the request body.</summary>
        public static int? GetUserId(this ClaimsPrincipal user) =>
            int.TryParse(user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id) ? id : null;

        public static bool IsGuest(this ClaimsPrincipal user) => user.FindFirst("role")?.Value == "Guest";

        /// <summary>The account id allowed to manage events, or null for anonymous/guest callers.</summary>
        public static int? GetManagerId(this ClaimsPrincipal user) =>
            user.Identity?.IsAuthenticated == true && !user.IsGuest() ? user.GetUserId() : null;

        private const string Base32Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/O/0/1 to avoid misreading

        public static string RandomCode(int length)
        {
            var chars = new char[length];
            for (var i = 0; i < length; i++)
                chars[i] = Base32Alphabet[RandomNumberGenerator.GetInt32(Base32Alphabet.Length)];
            return new string(chars);
        }

        public static string NewTicketCode(string eventCode)
        {
            var suffix = eventCode.Split('-').Last();
            if (suffix.Length > 8) suffix = suffix[..8];
            return $"TKT-{suffix}-{RandomCode(10)}";
        }

        public static string NewCheckInSecret() => Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();

        /// <summary>Constant-time comparison for secrets and OTPs.</summary>
        public static bool SecretEquals(string? expected, string? provided)
        {
            if (string.IsNullOrEmpty(expected) || provided == null) return false;
            return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(provided));
        }

        /// <summary>
        /// Row-locks the event for the current transaction so capacity checks and ticket inserts
        /// for the same event run one at a time (no overbooking when requests race).
        /// </summary>
        public static Task LockEventAsync(AppDbContext db, int eventId) =>
            db.Database.ExecuteSqlInterpolatedAsync($@"SELECT 1 FROM ""Events"" WHERE ""Id"" = {eventId} FOR UPDATE");

        /// <summary>n***@gmail.com — enough for the attendee to recognise, useless for harvesting.</summary>
        public static string? MaskEmail(string? email)
        {
            if (string.IsNullOrWhiteSpace(email)) return null;
            var at = email.IndexOf('@');
            if (at <= 0) return "***";
            return $"{email[0]}***{email[at..]}";
        }
    }
}
