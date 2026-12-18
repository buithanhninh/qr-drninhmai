using System.ComponentModel.DataAnnotations;

namespace QR.Backend.Models
{
    public class Ticket
    {
        public int Id { get; set; }

        public int EventId { get; set; }
        public Event Event { get; set; } = null!;

        /// <summary>Unique ticket code, e.g. TKT-A3K-00142</summary>
        [MaxLength(30)]
        public string TicketCode { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? AttendeeName { get; set; }

        [MaxLength(255)]
        public string? AttendeeEmail { get; set; }

        [MaxLength(20)]
        public string? AttendeePhone { get; set; }

        /// <summary>Đơn vị công tác (optional)</summary>
        [MaxLength(255)]
        public string? Organization { get; set; }

        /// <summary>Standard, VIP, Speaker, Staff</summary>
        public string TicketType { get; set; } = "Standard";

        /// <summary>Active, CheckedIn, Cancelled</summary>
        public string Status { get; set; } = "Active";

        /// <summary>Full URL to check-in endpoint: https://qr.drninhmai.io.vn/checkin/{ticketCode}</summary>
        public string QRPayload { get; set; } = string.Empty;

        public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
        public DateTime? CheckedInAt { get; set; }

        /// <summary>When the ticket was last emailed to the attendee (null = never sent).</summary>
        public DateTime? EmailSentAt { get; set; }

        // Navigation
        public ICollection<EventCheckIn> CheckIns { get; set; } = new List<EventCheckIn>();
    }
}
