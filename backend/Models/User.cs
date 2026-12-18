using System.ComponentModel.DataAnnotations;

namespace QR.Backend.Models
{
    public class User
    {
        public int Id { get; set; }
        public string? GoogleId { get; set; } // For guest, this is null. For Google Auth, it's populated.
        [EmailAddress]
        public string? Email { get; set; }  // Nullable because guest users don't have email at first
        public string Role { get; set; } = "User"; // User / Admin
        public string Status { get; set; } = "Active";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Email & Password Auth
        public string? PasswordHash { get; set; }
        public bool IsEmailVerified { get; set; } = false;
        public string? EmailVerificationOtp { get; set; }
        public DateTime? EmailVerificationOtpExpiry { get; set; }
        /// <summary>Wrong guesses against the current verification OTP; the OTP is discarded at 5.</summary>
        public int EmailVerificationOtpAttempts { get; set; }
        public string? ResetPasswordOtp { get; set; }
        public DateTime? ResetPasswordOtpExpiry { get; set; }
        /// <summary>Wrong guesses against the current reset OTP; the OTP is discarded at 5.</summary>
        public int ResetPasswordOtpAttempts { get; set; }

        // Navigation Property
        public ICollection<QRCode> QRCodes { get; set; } = new List<QRCode>();
    }
}
