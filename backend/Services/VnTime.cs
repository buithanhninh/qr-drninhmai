namespace QR.Backend.Services
{
    /// <summary>
    /// Time convention for events: every instant is stored in UTC (timestamptz). Organisers think
    /// in Vietnam wall-clock time, so input without an offset is read as Asia/Ho_Chi_Minh and
    /// anything shown to people (emails, Excel, scanner messages) is converted back to it.
    /// </summary>
    public static class VnTime
    {
        public static readonly TimeZoneInfo Zone = FindZone();

        private static TimeZoneInfo FindZone()
        {
            foreach (var id in new[] { "Asia/Ho_Chi_Minh", "SE Asia Standard Time" })
            {
                try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
                catch (TimeZoneNotFoundException) { }
                catch (InvalidTimeZoneException) { }
            }
            // Vietnam has used UTC+7 without daylight saving since 1975.
            return TimeZoneInfo.CreateCustomTimeZone("ICT", TimeSpan.FromHours(7), "Giờ Việt Nam", "Giờ Việt Nam");
        }

        /// <summary>
        /// Normalises a client-supplied time to UTC. "…Z" / "+07:00" values are exact instants;
        /// a bare "2026-05-01T08:00" (older clients, datetime-local) is Vietnam wall-clock time.
        /// </summary>
        public static DateTime ToUtc(DateTime value) => value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => TimeZoneInfo.ConvertTimeToUtc(value, Zone),
        };

        /// <summary>UTC (or unspecified-as-UTC, as read from the DB) to Vietnam wall-clock time.</summary>
        public static DateTime ToVn(DateTime utc) =>
            TimeZoneInfo.ConvertTimeFromUtc(utc.Kind == DateTimeKind.Local ? utc.ToUniversalTime() : DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone);

        public static string Format(DateTime utc, string format) => ToVn(utc).ToString(format);

        public static string Format(DateTime? utc, string format, string fallback = "") =>
            utc.HasValue ? Format(utc.Value, format) : fallback;
    }
}
