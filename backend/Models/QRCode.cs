using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace QR.Backend.Models
{
    public class QRCode
    {
        public int Id { get; set; }
        public int? UserId { get; set; } // Null if created by guest
        public User? User { get; set; }

        /// <summary>Optional project name shown in "Dự án của tôi".</summary>
        [MaxLength(200)]
        public string? Name { get; set; }

        public string ShortCode { get; set; } = string.Empty; // e.g. "aX3k"
        public bool IsDynamic { get; set; }

        public string Type { get; set; } = string.Empty; // URL, WIFI, PDF, VCARD, etc.
        
        [Column(TypeName = "jsonb")]
        public string Content { get; set; } = "{}"; // JSON payload

        [Column(TypeName = "jsonb")]
        public string Design { get; set; } = "{}"; // JSON config for UI (colors, frames)

        public string Status { get; set; } = "Active";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        // Navigation
        public ICollection<Analytics> AnalyticsData { get; set; } = new List<Analytics>();
    }
}
