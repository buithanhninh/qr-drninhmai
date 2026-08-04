namespace QR.Backend.Models
{
    public class InternalAd
    {
        public int Id { get; set; }
        public string CampaignName { get; set; } = string.Empty;
        public string CreativeUrl { get; set; } = string.Empty; // URL to the banner image
        public string TargetUrl { get; set; } = string.Empty; // Click destination
        public string Type { get; set; } = "ParallelBanner"; // e.g., ParallelBanner
        public int Weight { get; set; } = 1; // Used for probability if multiple ads active
        public int Views { get; set; } = 0;
        public int Clicks { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }
}
