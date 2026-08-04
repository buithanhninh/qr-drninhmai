namespace QR.Backend.Models
{
    public class EventCheckIn
    {
        public int Id { get; set; }

        public int EventId { get; set; }
        public Event Event { get; set; } = null!;

        public int TicketId { get; set; }
        public Ticket Ticket { get; set; } = null!;

        /// <summary>Null = general check-in (single session event). Non-null = check-in for specific session.</summary>
        public int? SessionId { get; set; }
        public EventSession? Session { get; set; }

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;

        public string? ScannedBy { get; set; }
        public string? DeviceInfo { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
    }
}
