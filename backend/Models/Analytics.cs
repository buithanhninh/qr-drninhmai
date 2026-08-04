namespace QR.Backend.Models
{
    public class Analytics
    {
        public int Id { get; set; }
        public int QRCodeId { get; set; }
        public QRCode QRCode { get; set; } = null!;

        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public string? IP { get; set; }
        public string? UserAgent { get; set; }
        public string? Country { get; set; }
        public string? City { get; set; }
        public string? DeviceType { get; set; } // Mobile, Desktop, Tablet
        public string? OS { get; set; }
        public string? Browser { get; set; }
    }
}
