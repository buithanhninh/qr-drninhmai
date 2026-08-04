using System.ComponentModel.DataAnnotations;

namespace QR.Backend.Models
{
    public class Event
    {
        public int Id { get; set; }

        public int? OrganizerId { get; set; }
        public User? Organizer { get; set; }

        [Required]
        [MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }

        [MaxLength(500)]
        public string? Location { get; set; }

        public string? CoverImageUrl { get; set; }

        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }

        /// <summary>0 = unlimited</summary>
        public int MaxCapacity { get; set; } = 0;

        /// <summary>Draft, Published, Ongoing, Completed, Cancelled</summary>
        public string Status { get; set; } = "Draft";

        /// <summary>Unique short code for sharing, e.g. EVT-2026-A3K</summary>
        [MaxLength(20)]
        public string EventCode { get; set; } = string.Empty;

        /// <summary>Secret token Gate Staff must provide to perform check-ins</summary>
        [MaxLength(64)]
        public string CheckInSecret { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation
        public ICollection<Ticket> Tickets { get; set; } = new List<Ticket>();
        public ICollection<EventCheckIn> CheckIns { get; set; } = new List<EventCheckIn>();
        public ICollection<EventSession> Sessions { get; set; } = new List<EventSession>();
    }
}
