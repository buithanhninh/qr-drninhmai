using System.Security.Cryptography;
using System.Text;
using System.Net;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using QR.Backend.Data;
using QR.Backend.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    // Validation failures answer 400 with a Vietnamese "message" (what the pages display) plus per-field errors.
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(e => e.Value?.Errors.Count > 0)
            .ToDictionary(
                e => e.Key,
                e => e.Value!.Errors.Select(err => FriendlyValidationMessage(e.Key, err.ErrorMessage)).ToArray());
        var message = errors.Values.SelectMany(v => v).FirstOrDefault() ?? "Dữ liệu gửi lên không hợp lệ.";
        return new Microsoft.AspNetCore.Mvc.BadRequestObjectResult(new { message, errors });
    };
});
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Setup DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// JWT validation must mirror AuthController.GenerateJwtToken (HS256, same key/issuer/audience).
var jwtSection = builder.Configuration.GetSection("Authentication:Jwt");
var jwtKey = jwtSection["Key"];
// With no key configured, use a random one so no token validates (instead of crashing at startup).
var jwtKeyBytes = string.IsNullOrEmpty(jwtKey) ? RandomNumberGenerator.GetBytes(64) : Encoding.UTF8.GetBytes(jwtKey);
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Keep raw claim names ("sub") instead of mapping to the long ClaimTypes URIs.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSection["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwtSection["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(jwtKeyBytes),
            NameClaimType = "name",
            RoleClaimType = "role",
        };
        // Reject tokens of deleted/merged accounts and tokens revoked by "logout everywhere" or a password reset.
        options.Events = new JwtBearerEvents { OnTokenValidated = AuthTokenValidator.ValidateAsync };
    });
builder.Services.AddAuthorization(options =>
{
    // Event management needs a real account: guest tokens are anonymous browser sessions.
    options.AddPolicy(EventAccess.ManagerPolicy, policy => policy
        .RequireAuthenticatedUser()
        .RequireAssertion(ctx => ctx.User.FindFirst("sub") != null && ctx.User.FindFirst("role")?.Value != "Guest"));
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.ContentType = "application/json; charset=utf-8";
        await context.HttpContext.Response.WriteAsync(
            "{\"message\":\"Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.\"}", token);
    };

    void AddIpPolicy(string name, int permits, TimeSpan window) =>
        options.AddPolicy(name, context => RateLimitPartition.GetFixedWindowLimiter(
            ClientIp(context), _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = window,
                QueueLimit = 0,
            }));

    // Guest accounts are created without credentials, so cap how many one client can make.
    AddIpPolicy("guest", 10, TimeSpan.FromHours(1));
    // Credential checks (login, OTP verification, password reset): slows down guessing.
    AddIpPolicy("auth", 20, TimeSpan.FromMinutes(15));
    // Endpoints that send an email (register, resend code, forgot password): limits mail bombing.
    AddIpPolicy("auth-email", 20, TimeSpan.FromMinutes(15));
    // Public self-registration for events.
    AddIpPolicy("public-register", 150, TimeSpan.FromMinutes(10));
    // Gate scanner: secret check, then high-volume scans (a whole gate team may share one IP).
    AddIpPolicy("checkin-auth", 60, TimeSpan.FromMinutes(10));
    AddIpPolicy("ticket-view", 60, TimeSpan.FromMinutes(1));
    AddIpPolicy("checkin-verify", 300, TimeSpan.FromMinutes(1));
});

builder.Services.AddScoped<IEmailSenderService, EmailSenderService>();
builder.Services.AddHttpClient("gmail", client => client.Timeout = TimeSpan.FromSeconds(30));
builder.Services.AddScoped<TicketEmailSender>();
builder.Services.AddSingleton<TicketEmailQueue>();
builder.Services.AddHostedService<TicketEmailWorker>();
builder.Services.AddHostedService<AnalyticsRetentionService>();

var appBuild = builder.Build();

using (var scope = appBuild.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    dbContext.Database.EnsureCreated();
    try { AuthSchema.EnsureColumns(dbContext); }
    catch (Exception ex) { appBuild.Logger.LogError(ex, "AuthSchema.EnsureColumns failed"); }

    // Add new tables for Event Check-in system (EnsureCreated doesn't add to existing DBs)
    var sql = @"
        CREATE TABLE IF NOT EXISTS ""Events"" (
            ""Id"" SERIAL PRIMARY KEY,
            ""OrganizerId"" INT REFERENCES ""Users""(""Id"") ON DELETE SET NULL,
            ""Title"" VARCHAR(255) NOT NULL,
            ""Description"" TEXT,
            ""Location"" VARCHAR(500),
            ""CoverImageUrl"" TEXT,
            ""StartDate"" TIMESTAMP NOT NULL DEFAULT NOW(),
            ""EndDate"" TIMESTAMP NOT NULL DEFAULT NOW(),
            ""MaxCapacity"" INT DEFAULT 0,
            ""Status"" VARCHAR(20) DEFAULT 'Draft',
            ""EventCode"" VARCHAR(20) UNIQUE NOT NULL,
            ""CheckInSecret"" VARCHAR(64) NOT NULL,
            ""CreatedAt"" TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS ""Tickets"" (
            ""Id"" SERIAL PRIMARY KEY,
            ""EventId"" INT NOT NULL REFERENCES ""Events""(""Id"") ON DELETE CASCADE,
            ""TicketCode"" VARCHAR(30) UNIQUE NOT NULL,
            ""AttendeeName"" VARCHAR(255),
            ""AttendeeEmail"" VARCHAR(255),
            ""AttendeePhone"" VARCHAR(20),
            ""Organization"" VARCHAR(255),
            ""TicketType"" VARCHAR(20) DEFAULT 'Standard',
            ""Status"" VARCHAR(20) DEFAULT 'Active',
            ""QRPayload"" TEXT NOT NULL,
            ""IssuedAt"" TIMESTAMP DEFAULT NOW(),
            ""CheckedInAt"" TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS ""EventSessions"" (
            ""Id"" SERIAL PRIMARY KEY,
            ""EventId"" INT NOT NULL REFERENCES ""Events""(""Id"") ON DELETE CASCADE,
            ""Title"" VARCHAR(255) NOT NULL,
            ""Description"" TEXT,
            ""StartTime"" TIMESTAMP NOT NULL,
            ""EndTime"" TIMESTAMP NOT NULL,
            ""SortOrder"" INT DEFAULT 0,
            ""CreatedAt"" TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS ""EventCheckIns"" (
            ""Id"" SERIAL PRIMARY KEY,
            ""EventId"" INT NOT NULL REFERENCES ""Events""(""Id"") ON DELETE CASCADE,
            ""TicketId"" INT NOT NULL REFERENCES ""Tickets""(""Id"") ON DELETE CASCADE,
            ""SessionId"" INT REFERENCES ""EventSessions""(""Id"") ON DELETE SET NULL,
            ""Timestamp"" TIMESTAMP DEFAULT NOW(),
            ""ScannedBy"" VARCHAR(255),
            ""DeviceInfo"" TEXT,
            ""Latitude"" DOUBLE PRECISION,
            ""Longitude"" DOUBLE PRECISION
        );

        -- Safe ALTER for existing tables (add columns if missing)
        DO $$ BEGIN
            ALTER TABLE ""Tickets"" ADD COLUMN IF NOT EXISTS ""Organization"" VARCHAR(255);
            ALTER TABLE ""EventCheckIns"" ADD COLUMN IF NOT EXISTS ""SessionId"" INT REFERENCES ""EventSessions""(""Id"") ON DELETE SET NULL;
            
            -- Add Email Auth columns
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""PasswordHash"" TEXT;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""IsEmailVerified"" BOOLEAN DEFAULT FALSE;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""EmailVerificationOtp"" TEXT;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""ResetPasswordOtp"" TEXT;
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""ResetPasswordOtpExpiry"" TIMESTAMP;
        EXCEPTION WHEN others THEN NULL;
        END $$;
    ";
    dbContext.Database.ExecuteSqlRaw(sql);

    // Project management columns (kept separate so a failure above cannot silently skip them).
    // OTP hardening: expiry for the email-verification code and wrong-guess counters.
    dbContext.Database.ExecuteSqlRaw(@"
        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""EmailVerificationOtpExpiry"" TIMESTAMP WITH TIME ZONE;
        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""EmailVerificationOtpAttempts"" INT NOT NULL DEFAULT 0;
        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""ResetPasswordOtpAttempts"" INT NOT NULL DEFAULT 0;
    ");

    dbContext.Database.ExecuteSqlRaw(@"
        ALTER TABLE ""QRCodes"" ADD COLUMN IF NOT EXISTS ""Name"" VARCHAR(200);
        ALTER TABLE ""QRCodes"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" TIMESTAMP WITH TIME ZONE;
        CREATE INDEX IF NOT EXISTS ""IX_Analytics_QRCodeId_Timestamp"" ON ""Analytics"" (""QRCodeId"", ""Timestamp"");
    ");

    var schemaLog = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("Schema");
    // Each step is idempotent and isolated: a failure is logged and retried on the next start.
    void SchemaStep(string name, string stepSql)
    {
        try { dbContext.Database.ExecuteSqlRaw(stepSql); }
        catch (Exception ex) { schemaLog.LogError(ex, "Schema step {Step} failed", name); }
    }

    SchemaStep("ticket-email-sent", @"
        ALTER TABLE ""Tickets"" ADD COLUMN IF NOT EXISTS ""EmailSentAt"" TIMESTAMP WITH TIME ZONE;
    ");

    // One-time data migrations are recorded here so they never run twice.
    SchemaStep("schema-markers", @"
        CREATE TABLE IF NOT EXISTS ""SchemaMarkers"" (
            ""Key"" VARCHAR(100) PRIMARY KEY,
            ""AppliedAt"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
        );
    ");

    // Event times used to be stored as Vietnam wall-clock in "timestamp" columns while the code compared
    // them with UTC. Convert to timestamptz: organiser-entered times are read as Asia/Ho_Chi_Minh,
    // server-generated ones (CreatedAt, IssuedAt, check-ins) were already UTC. Runs once (marker + lock).
    SchemaStep("event-times-utc-v1", @"
        DO $$
        DECLARE c RECORD;
        BEGIN
            PERFORM pg_advisory_xact_lock(724100001);
            IF EXISTS (SELECT 1 FROM ""SchemaMarkers"" WHERE ""Key"" = 'event-times-utc-v1') THEN RETURN; END IF;
            FOR c IN SELECT * FROM (VALUES
                ('Events', 'StartDate', 'Asia/Ho_Chi_Minh'), ('Events', 'EndDate', 'Asia/Ho_Chi_Minh'),
                ('Events', 'CreatedAt', 'UTC'),
                ('EventSessions', 'StartTime', 'Asia/Ho_Chi_Minh'), ('EventSessions', 'EndTime', 'Asia/Ho_Chi_Minh'),
                ('EventSessions', 'CreatedAt', 'UTC'),
                ('Tickets', 'IssuedAt', 'UTC'), ('Tickets', 'CheckedInAt', 'UTC'),
                ('EventCheckIns', 'Timestamp', 'UTC')) AS v(tbl, col, zone)
            LOOP
                IF EXISTS (SELECT 1 FROM information_schema.columns
                           WHERE table_schema = current_schema() AND table_name = c.tbl AND column_name = c.col
                             AND data_type = 'timestamp without time zone') THEN
                    EXECUTE format('ALTER TABLE %I ALTER COLUMN %I TYPE TIMESTAMP WITH TIME ZONE USING %I AT TIME ZONE %L',
                                   c.tbl, c.col, c.col, c.zone);
                END IF;
            END LOOP;
            INSERT INTO ""SchemaMarkers"" (""Key"") VALUES ('event-times-utc-v1');
        END $$;
    ");

    SchemaStep("indexes", @"
        CREATE INDEX IF NOT EXISTS ""IX_Tickets_EventId"" ON ""Tickets"" (""EventId"");
        CREATE INDEX IF NOT EXISTS ""IX_EventCheckIns_EventId"" ON ""EventCheckIns"" (""EventId"");
        CREATE INDEX IF NOT EXISTS ""IX_EventCheckIns_TicketId"" ON ""EventCheckIns"" (""TicketId"");
        CREATE INDEX IF NOT EXISTS ""IX_EventSessions_EventId"" ON ""EventSessions"" (""EventId"");
        CREATE INDEX IF NOT EXISTS ""IX_Events_OrganizerId"" ON ""Events"" (""OrganizerId"");
        CREATE INDEX IF NOT EXISTS ""IX_QRCodes_UserId"" ON ""QRCodes"" (""UserId"");
        CREATE INDEX IF NOT EXISTS ""IX_Analytics_QRCodeId_Timestamp"" ON ""Analytics"" (""QRCodeId"", ""Timestamp"");
        -- Covered by the (QRCodeId, Timestamp) index above.
        DROP INDEX IF EXISTS ""IX_Analytics_QRCodeId"";
    ");

    // Unique constraints are only added when existing data satisfies them; otherwise a warning is logged.
    void UniqueIndex(string name, string duplicatesSql, string createSql)
    {
        try
        {
            var exists = dbContext.Database.SqlQueryRaw<int>(
                @"SELECT 1 AS ""Value"" FROM pg_indexes WHERE schemaname = current_schema() AND indexname = {0}", name).Any();
            if (exists) return;
            if (dbContext.Database.SqlQueryRaw<int>(duplicatesSql).Any())
            {
                schemaLog.LogWarning("Unique index {Index} skipped: existing rows contain duplicates", name);
                return;
            }
            dbContext.Database.ExecuteSqlRaw(createSql);
        }
        catch (Exception ex) { schemaLog.LogError(ex, "Unique index {Index} failed", name); }
    }

    UniqueIndex("UX_Users_Email_Lower",
        @"SELECT 1 AS ""Value"" FROM ""Users"" WHERE ""Email"" IS NOT NULL GROUP BY lower(""Email"") HAVING COUNT(*) > 1",
        @"CREATE UNIQUE INDEX IF NOT EXISTS ""UX_Users_Email_Lower"" ON ""Users"" (lower(""Email"")) WHERE ""Email"" IS NOT NULL");
    UniqueIndex("UX_Users_GoogleId",
        @"SELECT 1 AS ""Value"" FROM ""Users"" WHERE ""GoogleId"" IS NOT NULL GROUP BY ""GoogleId"" HAVING COUNT(*) > 1",
        @"CREATE UNIQUE INDEX IF NOT EXISTS ""UX_Users_GoogleId"" ON ""Users"" (""GoogleId"") WHERE ""GoogleId"" IS NOT NULL");
    // One check-in per ticket and session (general check-ins have a NULL session and are guarded by the ticket status).
    UniqueIndex("UX_EventCheckIns_TicketId_SessionId",
        @"SELECT 1 AS ""Value"" FROM ""EventCheckIns"" WHERE ""SessionId"" IS NOT NULL GROUP BY ""TicketId"", ""SessionId"" HAVING COUNT(*) > 1",
        @"CREATE UNIQUE INDEX IF NOT EXISTS ""UX_EventCheckIns_TicketId_SessionId"" ON ""EventCheckIns"" (""TicketId"", ""SessionId"")");
}
// Configure the HTTP request pipeline.
if (appBuild.Environment.IsDevelopment())
{
    appBuild.UseSwagger();
    appBuild.UseSwaggerUI();
}

// No UseHttpsRedirection: TLS ends at Cloudflare and the backend only listens on plain HTTP
// (Cloudflare tunnel -> Next.js -> backend:8080), so there is no HTTPS port to redirect to.

appBuild.UseAuthentication();
appBuild.UseAuthorization();
appBuild.UseRateLimiter();

appBuild.MapControllers();

// Liveness + database check for the Docker healthcheck. Not under /api, so it is not reachable through Next.js.
appBuild.MapGet("/healthz", async (AppDbContext db, CancellationToken ct) =>
{
    bool dbOk;
    try { dbOk = await db.Database.CanConnectAsync(ct); }
    catch (Exception) { dbOk = false; }
    return dbOk
        ? Results.Ok(new { status = "ok", db = "ok" })
        : Results.Json(new { status = "error", db = "unreachable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
});

appBuild.Run();

// Only trust cf-connecting-ip when the request comes from our own proxy (Next.js on the
// docker network / localhost); otherwise key on the socket address so the header cannot be spoofed.
static string ClientIp(HttpContext context)
{
    var remote = context.Connection.RemoteIpAddress;
    var fromProxy = remote != null && (IPAddress.IsLoopback(remote) || IsPrivateAddress(remote));
    return (fromProxy ? context.Request.Headers["cf-connecting-ip"].FirstOrDefault() : null)
        ?? remote?.ToString()
        ?? "unknown";
}

static bool IsPrivateAddress(IPAddress address)
{
    if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();
    if (address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetworkV6)
        return address.IsIPv6UniqueLocal || address.IsIPv6LinkLocal;
    var b = address.GetAddressBytes();
    return b[0] == 10 || (b[0] == 172 && b[1] >= 16 && b[1] <= 31) || (b[0] == 192 && b[1] == 168);
}

// Framework messages (bad JSON, wrong types) are English; replace them with a Vietnamese one.
static string FriendlyValidationMessage(string key, string message)
{
    if (string.IsNullOrWhiteSpace(message)) return "Dữ liệu gửi lên không hợp lệ.";
    var isFramework = key.StartsWith('$') || message.StartsWith("The ", StringComparison.Ordinal)
        || message.Contains("JSON", StringComparison.Ordinal) || message.StartsWith("A non-empty request body", StringComparison.Ordinal);
    return isFramework ? "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại các trường đã nhập." : message;
}
