using Microsoft.EntityFrameworkCore;
using QR.Backend.Data;
using QR.Backend.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Setup DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddSingleton<QRCodeGeneratorService>();
builder.Services.AddScoped<GoogleDriveService>();
builder.Services.AddScoped<IEmailSenderService, EmailSenderService>();

var appBuild = builder.Build();

using (var scope = appBuild.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    dbContext.Database.EnsureCreated();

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
}
// Configure the HTTP request pipeline.
if (appBuild.Environment.IsDevelopment())
{
    appBuild.UseSwagger();
    appBuild.UseSwaggerUI();
}

appBuild.UseHttpsRedirection();

appBuild.UseAuthorization();

appBuild.MapControllers();

appBuild.Run();
