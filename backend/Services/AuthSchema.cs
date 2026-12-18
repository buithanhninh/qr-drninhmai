using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;

namespace QR.Backend.Services
{
    /// <summary>
    /// Account columns used by the auth flow that are not part of the EF model:
    /// display name, token version (JWT revocation) and the per-OTP lock-out deadlines.
    /// They are added idempotently and read/written with SQL so existing rows keep working.
    /// </summary>
    public static class AuthSchema
    {
        /// <summary>How long a code stays locked after too many wrong guesses (a resend unlocks it).</summary>
        public static readonly TimeSpan OtpLockDuration = TimeSpan.FromMinutes(15);

        private const string AlterSql = @"
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""DisplayName"" VARCHAR(100);
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""TokenVersion"" INT NOT NULL DEFAULT 0;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""EmailVerificationOtpLockedUntil"" TIMESTAMP WITH TIME ZONE;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""ResetPasswordOtpLockedUntil"" TIMESTAMP WITH TIME ZONE;
        ";

        private static volatile bool _ensured;
        private static readonly SemaphoreSlim EnsureLock = new(1, 1);

        /// <summary>Adds the columns if missing. Call once at startup, after EnsureCreated.</summary>
        public static void EnsureColumns(AppDbContext db)
        {
            db.Database.ExecuteSqlRaw(AlterSql);
            _ensured = true;
        }

        /// <summary>Same as <see cref="EnsureColumns"/>, run at most once per process on first use.</summary>
        private static async Task EnsureAsync(AppDbContext db)
        {
            if (_ensured) return;
            await EnsureLock.WaitAsync();
            try
            {
                if (_ensured) return;
                await db.Database.ExecuteSqlRawAsync(AlterSql);
                _ensured = true;
            }
            finally
            {
                EnsureLock.Release();
            }
        }

        public sealed class AccountState
        {
            public string Status { get; set; } = "Active";
            public int TokenVersion { get; set; }
            public string? DisplayName { get; set; }
            public DateTime? EmailVerificationOtpLockedUntil { get; set; }
            public DateTime? ResetPasswordOtpLockedUntil { get; set; }

            public bool IsVerificationLocked => EmailVerificationOtpLockedUntil is { } t && t.ToUniversalTime() > DateTime.UtcNow;
            public bool IsResetLocked => ResetPasswordOtpLockedUntil is { } t && t.ToUniversalTime() > DateTime.UtcNow;
        }

        /// <summary>The extra account columns, or null when the user does not exist.</summary>
        public static async Task<AccountState?> GetStateAsync(AppDbContext db, int userId, CancellationToken ct = default)
        {
            await EnsureAsync(db);
            return await db.Database.SqlQuery<AccountState>($@"
                SELECT ""Status"", ""TokenVersion"", ""DisplayName"",
                       ""EmailVerificationOtpLockedUntil"", ""ResetPasswordOtpLockedUntil""
                FROM ""Users"" WHERE ""Id"" = {userId}")
                .FirstOrDefaultAsync(ct);
        }

        public static async Task SetDisplayNameAsync(AppDbContext db, int userId, string displayName)
        {
            await EnsureAsync(db);
            var name = displayName.Trim();
            if (name.Length > 100) name = name[..100];
            await db.Database.ExecuteSqlInterpolatedAsync(
                $@"UPDATE ""Users"" SET ""DisplayName"" = {name} WHERE ""Id"" = {userId}");
        }

        /// <summary>Invalidates every token issued so far for this user; returns the new version.</summary>
        public static async Task<int> BumpTokenVersionAsync(AppDbContext db, int userId)
        {
            await EnsureAsync(db);
            // Not composable (UPDATE ... RETURNING), so materialize as-is.
            var versions = await db.Database.SqlQuery<int>($@"
                UPDATE ""Users"" SET ""TokenVersion"" = ""TokenVersion"" + 1
                WHERE ""Id"" = {userId} RETURNING ""TokenVersion"" AS ""Value""")
                .ToListAsync();
            return versions.FirstOrDefault();
        }

        public enum OtpKind { EmailVerification, ResetPassword }

        /// <summary>Locks the current code once its wrong-guess counter is at the cap. True if it was locked now.</summary>
        public static async Task<bool> LockIfExhaustedAsync(AppDbContext db, int userId, OtpKind kind, int maxAttempts)
        {
            await EnsureAsync(db);
            var until = DateTime.UtcNow.Add(OtpLockDuration);
            var rows = kind == OtpKind.EmailVerification
                ? await db.Database.ExecuteSqlInterpolatedAsync($@"
                    UPDATE ""Users"" SET ""EmailVerificationOtpLockedUntil"" = {until}
                    WHERE ""Id"" = {userId} AND ""EmailVerificationOtpAttempts"" >= {maxAttempts}
                      AND (""EmailVerificationOtpLockedUntil"" IS NULL OR ""EmailVerificationOtpLockedUntil"" <= now())")
                : await db.Database.ExecuteSqlInterpolatedAsync($@"
                    UPDATE ""Users"" SET ""ResetPasswordOtpLockedUntil"" = {until}
                    WHERE ""Id"" = {userId} AND ""ResetPasswordOtpAttempts"" >= {maxAttempts}
                      AND (""ResetPasswordOtpLockedUntil"" IS NULL OR ""ResetPasswordOtpLockedUntil"" <= now())");
            return rows > 0;
        }

        /// <summary>Removes the lock (a new code was issued or the code was used).</summary>
        public static async Task ClearLockAsync(AppDbContext db, int userId, OtpKind kind)
        {
            await EnsureAsync(db);
            if (kind == OtpKind.EmailVerification)
                await db.Database.ExecuteSqlInterpolatedAsync(
                    $@"UPDATE ""Users"" SET ""EmailVerificationOtpLockedUntil"" = NULL WHERE ""Id"" = {userId}");
            else
                await db.Database.ExecuteSqlInterpolatedAsync(
                    $@"UPDATE ""Users"" SET ""ResetPasswordOtpLockedUntil"" = NULL WHERE ""Id"" = {userId}");
        }
    }
}
