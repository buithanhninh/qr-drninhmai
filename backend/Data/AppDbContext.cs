using Microsoft.EntityFrameworkCore;
using QR.Backend.Models;

namespace QR.Backend.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users { get; set; } = null!;
        public DbSet<QRCode> QRCodes { get; set; } = null!;
        public DbSet<Analytics> Analytics { get; set; } = null!;
        public DbSet<InternalAd> InternalAds { get; set; } = null!;

        // Event Check-in System
        public DbSet<Event> Events { get; set; } = null!;
        public DbSet<Ticket> Tickets { get; set; } = null!;
        public DbSet<EventCheckIn> EventCheckIns { get; set; } = null!;
        public DbSet<EventSession> EventSessions { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // ============ Existing QR Code relationships ============
            modelBuilder.Entity<QRCode>()
                .HasIndex(q => q.ShortCode)
                .IsUnique();

            modelBuilder.Entity<QRCode>()
                .HasOne(q => q.User)
                .WithMany(u => u.QRCodes)
                .HasForeignKey(q => q.UserId)
                .OnDelete(DeleteBehavior.SetNull); // If user is deleted, keep QR but orphaned

            modelBuilder.Entity<Analytics>()
                .HasOne(a => a.QRCode)
                .WithMany(q => q.AnalyticsData)
                .HasForeignKey(a => a.QRCodeId)
                .OnDelete(DeleteBehavior.Cascade);

            // ============ Event Check-in relationships ============

            // Event
            modelBuilder.Entity<Event>()
                .HasIndex(e => e.EventCode)
                .IsUnique();

            modelBuilder.Entity<Event>()
                .HasOne(e => e.Organizer)
                .WithMany()
                .HasForeignKey(e => e.OrganizerId)
                .OnDelete(DeleteBehavior.SetNull);

            // Ticket
            modelBuilder.Entity<Ticket>()
                .HasIndex(t => t.TicketCode)
                .IsUnique();

            modelBuilder.Entity<Ticket>()
                .HasOne(t => t.Event)
                .WithMany(e => e.Tickets)
                .HasForeignKey(t => t.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            // EventCheckIn
            modelBuilder.Entity<EventCheckIn>()
                .HasOne(c => c.Event)
                .WithMany(e => e.CheckIns)
                .HasForeignKey(c => c.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<EventCheckIn>()
                .HasOne(c => c.Ticket)
                .WithMany(t => t.CheckIns)
                .HasForeignKey(c => c.TicketId)
                .OnDelete(DeleteBehavior.Cascade);

            // EventSession
            modelBuilder.Entity<EventSession>()
                .HasOne(s => s.Event)
                .WithMany(e => e.Sessions)
                .HasForeignKey(s => s.EventId)
                .OnDelete(DeleteBehavior.Cascade);

            // One check-in per ticket and session (also created idempotently in Program.cs for existing DBs).
            modelBuilder.Entity<EventCheckIn>()
                .HasIndex(c => new { c.TicketId, c.SessionId })
                .IsUnique()
                .HasDatabaseName("UX_EventCheckIns_TicketId_SessionId");

            modelBuilder.Entity<EventCheckIn>()
                .HasOne(c => c.Session)
                .WithMany()
                .HasForeignKey(c => c.SessionId)
                .OnDelete(DeleteBehavior.SetNull);

            base.OnModelCreating(modelBuilder);
        }
    }
}
