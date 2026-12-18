using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;

namespace QR.Backend.Services
{
    /// <summary>
    /// Daily privacy job: scan rows older than 30 days keep only a truncated IP (/24 or /48).
    /// Rows are never deleted, so scan statistics stay intact.
    /// </summary>
    public class AnalyticsRetentionService : BackgroundService
    {
        public static readonly TimeSpan FullIpRetention = TimeSpan.FromDays(30);
        private static readonly TimeSpan Interval = TimeSpan.FromDays(1);
        private const int BatchSize = 500;

        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<AnalyticsRetentionService> _logger;

        public AnalyticsRetentionService(IServiceScopeFactory scopeFactory, ILogger<AnalyticsRetentionService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            // Let startup (schema checks, first requests) finish before the first pass.
            try { await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken); }
            catch (OperationCanceledException) { return; }

            using var timer = new PeriodicTimer(Interval);
            do
            {
                try
                {
                    var updated = await TruncateOldIpsAsync(stoppingToken);
                    if (updated > 0) _logger.LogInformation("Truncated IP addresses of {Count} old scan rows", updated);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Analytics IP retention pass failed");
                }
            }
            while (await WaitNext(timer, stoppingToken));
        }

        private static async Task<bool> WaitNext(PeriodicTimer timer, CancellationToken ct)
        {
            try { return await timer.WaitForNextTickAsync(ct); }
            catch (OperationCanceledException) { return false; }
        }

        /// <summary>Truncates every full IP older than the retention window. Returns the number of rows changed.</summary>
        public async Task<int> TruncateOldIpsAsync(CancellationToken ct)
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var cutoff = DateTime.UtcNow - FullIpRetention;
            var total = 0;
            var lastId = 0;

            while (true)
            {
                // Already-truncated values end in ".0" (IPv4 /24) or "::" (IPv6 /48) and are skipped.
                var batch = await db.Analytics
                    .Where(a => a.Id > lastId && a.Timestamp < cutoff && a.IP != null
                        && !a.IP.EndsWith(".0") && !a.IP.EndsWith("::"))
                    .OrderBy(a => a.Id)
                    .Take(BatchSize)
                    .ToListAsync(ct);
                if (batch.Count == 0) break;

                foreach (var row in batch)
                {
                    var truncated = IpAnonymizer.Truncate(row.IP);
                    if (truncated != row.IP)
                    {
                        row.IP = truncated;
                        total++;
                    }
                }
                lastId = batch[^1].Id;
                await db.SaveChangesAsync(ct);
                db.ChangeTracker.Clear();
            }
            return total;
        }
    }
}
