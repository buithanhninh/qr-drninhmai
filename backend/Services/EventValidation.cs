using System.ComponentModel.DataAnnotations;
using System.Net.Mail;

namespace QR.Backend.Services
{
    /// <summary>Shared input limits and checks for event, session, ticket and registration requests.</summary>
    public static class EventValidation
    {
        public const int TitleMax = 255;
        public const int DescriptionMax = 5000;
        public const int LocationMax = 500;
        public const int UrlMax = 2000;
        public const int NameMax = 255;
        public const int EmailMax = 255;
        public const int PhoneMax = 20;
        public const int OrganizationMax = 255;
        public const int CapacityMax = 100000;

        /// <summary>Empty is allowed (email is optional); anything else must be one plain address.</summary>
        public static bool IsOptionalEmailValid(string? email)
        {
            if (string.IsNullOrWhiteSpace(email)) return true;
            var trimmed = email.Trim();
            if (trimmed.Length > EmailMax) return false;
            try { return new MailAddress(trimmed).Address == trimmed; }
            catch (FormatException) { return false; }
        }

        public static IEnumerable<ValidationResult> CheckRange(DateTime? start, DateTime? end, string startField, string endField, string message)
        {
            if (start.HasValue && end.HasValue && VnTime.ToUtc(end.Value) < VnTime.ToUtc(start.Value))
                yield return new ValidationResult(message, new[] { endField, startField });
        }

        public static string? Clean(string? value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }
    }
}
