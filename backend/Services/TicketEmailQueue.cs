using System.Collections.Concurrent;
using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;

namespace QR.Backend.Services
{
    /// <summary>A "send tickets by email" run for one event, processed in the background.</summary>
    public sealed class TicketEmailJob
    {
        public required int EventId { get; init; }
        public required string AccessToken { get; init; }
        public required IReadOnlyList<int> TicketIds { get; init; }
        public required bool Resend { get; init; }
        public required EmailJobProgress Progress { get; init; }
    }

    /// <summary>Progress of the latest email run of an event. Mutated by the worker under its own lock.</summary>
    public sealed class EmailJobProgress
    {
        private readonly object _lock = new();
        private const int MaxErrors = 20;

        public string Status { get; private set; } = "queued"; // queued, running, completed, failed
        public int Total { get; }
        public int Sent { get; private set; }
        public int Failed { get; private set; }
        public int Skipped { get; private set; }
        public string? Message { get; private set; }
        /// <summary>Machine-readable reason for a failed run, e.g. "gmail_token_expired".</summary>
        public string? Code { get; private set; }
        public DateTime QueuedAt { get; } = DateTime.UtcNow;
        public DateTime? FinishedAt { get; private set; }
        private readonly List<string> _errors = new();

        public EmailJobProgress(int total) { Total = total; }

        public bool IsActive { get { lock (_lock) return Status is "queued" or "running"; } }

        public void Start() { lock (_lock) Status = "running"; }
        public void AddSent() { lock (_lock) Sent++; }
        public void AddSkipped() { lock (_lock) Skipped++; }

        public void AddFailure(string error)
        {
            lock (_lock)
            {
                Failed++;
                if (_errors.Count < MaxErrors) _errors.Add(error);
            }
        }

        public void Finish(string status, string message, string? code = null)
        {
            lock (_lock)
            {
                Status = status;
                Message = message;
                Code = code;
                FinishedAt = DateTime.UtcNow;
            }
        }

        public object Snapshot()
        {
            lock (_lock)
            {
                return new
                {
                    status = Status,
                    total = Total,
                    sent = Sent,
                    failed = Failed,
                    skipped = Skipped,
                    processed = Sent + Failed + Skipped,
                    errors = _errors.ToArray(),
                    message = Message,
                    code = Code,
                    queuedAt = QueuedAt,
                    finishedAt = FinishedAt,
                };
            }
        }
    }

    /// <summary>In-process queue of email runs. One active run per event; progress is kept for polling.</summary>
    public class TicketEmailQueue
    {
        private readonly Channel<TicketEmailJob> _channel = Channel.CreateUnbounded<TicketEmailJob>(
            new UnboundedChannelOptions { SingleReader = true });
        private readonly ConcurrentDictionary<int, EmailJobProgress> _latest = new();
        private readonly object _enqueueLock = new();

        public ChannelReader<TicketEmailJob> Reader => _channel.Reader;

        /// <summary>Queues a run unless the event already has one in progress (returned in <paramref name="active"/>).</summary>
        public bool TryEnqueue(int eventId, string accessToken, IReadOnlyList<int> ticketIds, bool resend,
            out EmailJobProgress progress)
        {
            lock (_enqueueLock)
            {
                if (_latest.TryGetValue(eventId, out var current) && current.IsActive)
                {
                    progress = current;
                    return false;
                }
                progress = new EmailJobProgress(ticketIds.Count);
                _latest[eventId] = progress;
                _channel.Writer.TryWrite(new TicketEmailJob
                {
                    EventId = eventId,
                    AccessToken = accessToken,
                    TicketIds = ticketIds,
                    Resend = resend,
                    Progress = progress,
                });
                return true;
            }
        }

        public EmailJobProgress? GetProgress(int eventId) => _latest.TryGetValue(eventId, out var p) ? p : null;
    }

    /// <summary>Sends queued ticket emails one by one, recording EmailSentAt after each success.</summary>
    public class TicketEmailWorker : BackgroundService
    {
        private readonly TicketEmailQueue _queue;
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<TicketEmailWorker> _logger;

        public TicketEmailWorker(TicketEmailQueue queue, IServiceScopeFactory scopeFactory, ILogger<TicketEmailWorker> logger)
        {
            _queue = queue;
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            await foreach (var job in _queue.Reader.ReadAllAsync(stoppingToken))
            {
                try
                {
                    await RunJob(job, stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    job.Progress.Finish("failed", "Máy chủ đang khởi động lại. Vé chưa gửi sẽ được gửi khi bạn bấm gửi lại.");
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Ticket email job for event {EventId} crashed", job.EventId);
                    job.Progress.Finish("failed", "Có lỗi khi gửi email. Vé chưa gửi sẽ được gửi khi bạn bấm gửi lại.");
                }
            }
        }

        private async Task RunJob(TicketEmailJob job, CancellationToken ct)
        {
            job.Progress.Start();
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var sender = scope.ServiceProvider.GetRequiredService<TicketEmailSender>();

            var evt = await db.Events.AsNoTracking().FirstOrDefaultAsync(e => e.Id == job.EventId && e.Status != "Deleted", ct);
            if (evt == null)
            {
                job.Progress.Finish("failed", "Sự kiện không còn tồn tại.");
                return;
            }

            var first = true;
            foreach (var ticketId in job.TicketIds)
            {
                var ticket = await db.Tickets.FirstOrDefaultAsync(t => t.Id == ticketId && t.EventId == job.EventId, ct);
                // Re-check at send time: the ticket may have been cancelled or sent meanwhile.
                if (ticket == null || ticket.Status == "Cancelled" || string.IsNullOrWhiteSpace(ticket.AttendeeEmail)
                    || (!job.Resend && ticket.EmailSentAt != null))
                {
                    job.Progress.AddSkipped();
                    continue;
                }

                // Gentle pacing so Gmail does not throttle the organiser's account.
                if (!first) await Task.Delay(300, ct);
                first = false;

                try
                {
                    await sender.SendAsync(job.AccessToken, ticket, evt, ct);
                    ticket.EmailSentAt = DateTime.UtcNow;
                    await db.SaveChangesAsync(ct);
                    job.Progress.AddSent();
                }
                catch (GmailAuthException ex)
                {
                    job.Progress.Finish("failed", ex.Message, "gmail_token_expired");
                    return;
                }
                catch (TicketEmailException ex)
                {
                    job.Progress.AddFailure($"{ticket.AttendeeEmail}: {ex.Message}");
                }
                catch (DbUpdateException ex)
                {
                    // The mail went out but EmailSentAt could not be saved: report it, keep going.
                    _logger.LogWarning(ex, "Could not record EmailSentAt for ticket {TicketId}", ticket.Id);
                    job.Progress.AddFailure($"{ticket.AttendeeEmail}: đã gửi nhưng không lưu được trạng thái.");
                    db.ChangeTracker.Clear();
                }
            }

            var snapshot = job.Progress;
            job.Progress.Finish("completed", snapshot.Failed > 0
                ? $"Đã gửi {snapshot.Sent}/{snapshot.Total} email, {snapshot.Failed} email lỗi."
                : $"Đã gửi {snapshot.Sent}/{snapshot.Total} email.");
        }
    }
}
