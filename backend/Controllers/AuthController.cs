using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using QR.Backend.Data;
using QR.Backend.Models;
using QR.Backend.Services;
using Google.Apis.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace QR.Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly IEmailSenderService _emailService;

        public AuthController(AppDbContext context, IConfiguration configuration, IEmailSenderService emailService)
        {
            _context = context;
            _configuration = configuration;
            _emailService = emailService;
        }

        public class GoogleAuthRequest
        {
            /// <summary>Google ID token (JWT) from the "Sign in with Google" button / One Tap. Preferred.</summary>
            public string? Credential { get; set; }
            /// <summary>Legacy: OAuth access token from the popup flow.</summary>
            public string? AccessToken { get; set; }
        }

        private record GoogleIdentity(string Subject, string Email, string Name);

        [HttpPost("google")]
        public async Task<IActionResult> GoogleLogin([FromBody] GoogleAuthRequest request)
        {
            var clientId = _configuration["Authentication:Google:ClientId"];
            if (string.IsNullOrEmpty(clientId))
                return StatusCode(500, new { Message = "Google login chưa được cấu hình." });

            GoogleIdentity? identity;
            try
            {
                identity = !string.IsNullOrEmpty(request.Credential)
                    ? await VerifyGoogleIdToken(request.Credential, clientId)
                    : !string.IsNullOrEmpty(request.AccessToken)
                        ? await VerifyGoogleAccessToken(request.AccessToken, clientId)
                        : null;
            }
            catch (Exception)
            {
                identity = null;
            }
            if (identity == null)
                return BadRequest(new { Message = "Phiên đăng nhập Google không hợp lệ. Vui lòng thử lại." });

            // Match by Google account first, then by email (links an existing email/password account).
            var user = await _context.Users.FirstOrDefaultAsync(u => u.GoogleId == identity.Subject)
                ?? await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == identity.Email.ToLower());
            if (user == null)
            {
                user = new User { Email = identity.Email.Trim().ToLowerInvariant(), Role = "User", CreatedAt = DateTime.UtcNow };
                _context.Users.Add(user);
            }
            user.GoogleId ??= identity.Subject;
            if (!user.IsEmailVerified)
            {
                // A password set on an unverified account was never proven by the mailbox owner
                // (anyone can register someone else's address): drop it before trusting the account.
                user.PasswordHash = null;
                user.ResetPasswordOtp = null;
                user.ResetPasswordOtpExpiry = null;
            }
            // Google has verified this address.
            user.IsEmailVerified = true;
            user.EmailVerificationOtp = null;
            await _context.SaveChangesAsync();

            var state = await AuthSchema.GetStateAsync(_context, user.Id);
            if (state != null && !string.Equals(state.Status, "Active", StringComparison.Ordinal))
                return BadRequest(new { Message = "Tài khoản này đã bị khoá." });
            // Keep a name the user chose at registration; otherwise use the Google profile name.
            if (string.IsNullOrWhiteSpace(state?.DisplayName))
                await AuthSchema.SetDisplayNameAsync(_context, user.Id, identity.Name);

            return await SessionResponse(user);
        }

        // The ID token is signed by Google and its audience must be our own client id,
        // so a token issued to another app cannot be replayed here.
        private static async Task<GoogleIdentity?> VerifyGoogleIdToken(string credential, string clientId)
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(credential,
                new GoogleJsonWebSignature.ValidationSettings { Audience = new[] { clientId } });
            if (string.IsNullOrEmpty(payload.Email) || !payload.EmailVerified) return null;
            var name = string.IsNullOrWhiteSpace(payload.Name) ? payload.Email.Split('@')[0] : payload.Name;
            return new GoogleIdentity(payload.Subject, payload.Email, name);
        }

        private static async Task<GoogleIdentity?> VerifyGoogleAccessToken(string accessToken, string clientId)
        {
            using var httpClient = new HttpClient();
            // tokeninfo tells us which client the token was issued to; reject tokens minted for other apps.
            var info = await httpClient.GetAsync($"https://oauth2.googleapis.com/tokeninfo?access_token={Uri.EscapeDataString(accessToken)}");
            if (!info.IsSuccessStatusCode) return null;
            using (var infoDoc = System.Text.Json.JsonDocument.Parse(await info.Content.ReadAsStringAsync()))
            {
                if (!infoDoc.RootElement.TryGetProperty("aud", out var aud) || aud.GetString() != clientId) return null;
            }

            httpClient.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", accessToken);
            var response = await httpClient.GetAsync("https://www.googleapis.com/oauth2/v3/userinfo");
            if (!response.IsSuccessStatusCode) return null;
            using var doc = System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var p = doc.RootElement;
            var email = p.TryGetProperty("email", out var e) ? e.GetString() : null;
            var verified = p.TryGetProperty("email_verified", out var v) && v.ValueKind == System.Text.Json.JsonValueKind.True;
            var sub = p.TryGetProperty("sub", out var s) ? s.GetString() : null;
            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(sub) || !verified) return null;
            var name = p.TryGetProperty("name", out var n) && !string.IsNullOrWhiteSpace(n.GetString()) ? n.GetString()! : email.Split('@')[0];
            return new GoogleIdentity(sub, email, name);
        }

        // ================= GUEST SESSIONS =================

        public const string GuestRole = "Guest";
        private const string GuestName = "Khách";
        private static readonly TimeSpan GuestTokenLifetime = TimeSpan.FromDays(365);
        private static readonly TimeSpan AccountTokenLifetime = TimeSpan.FromDays(7);

        /// <summary>
        /// Creates an anonymous account so visitors can save and list their QR codes without signing in.
        /// The browser keeps the long-lived token; signing in later moves the projects to the real account.
        /// </summary>
        [HttpPost("guest")]
        [EnableRateLimiting("guest")]
        public async Task<IActionResult> CreateGuest()
        {
            var user = new User { Role = GuestRole, Status = "Active", CreatedAt = DateTime.UtcNow };
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            var token = GenerateJwtToken(user, GuestName, 0, GuestTokenLifetime);
            return Ok(new { token, user = new { user.Id, name = GuestName, user.Role } });
        }

        public class MergeGuestRequest
        {
            public string GuestToken { get; set; } = string.Empty;
        }

        /// <summary>Moves the QR codes of a guest session into the signed-in account.</summary>
        [HttpPost("merge-guest")]
        [Authorize]
        public async Task<IActionResult> MergeGuest([FromBody] MergeGuestRequest request,
            [FromServices] IOptionsMonitor<JwtBearerOptions> jwtOptions)
        {
            if (!int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var currentUserId))
                return Unauthorized();

            int guestId;
            try
            {
                var parameters = jwtOptions.Get(JwtBearerDefaults.AuthenticationScheme).TokenValidationParameters;
                var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
                var principal = handler.ValidateToken(request.GuestToken, parameters, out _);
                if (principal.FindFirst("role")?.Value != GuestRole
                    || !int.TryParse(principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out guestId))
                    return BadRequest(new { Message = "Phiên khách không hợp lệ." });
            }
            catch (Exception)
            {
                return BadRequest(new { Message = "Phiên khách không hợp lệ." });
            }

            var target = await _context.Users.FindAsync(currentUserId);
            if (target == null || target.Role == GuestRole)
                return BadRequest(new { Message = "Cần đăng nhập bằng tài khoản thật để nhận dự án." });

            var guest = await _context.Users.FindAsync(guestId);
            if (guest == null || guest.Role != GuestRole || guest.Id == target.Id)
                return Ok(new { merged = 0 });

            var qrs = await _context.QRCodes.Where(q => q.UserId == guest.Id).ToListAsync();
            foreach (var qr in qrs) qr.UserId = target.Id;
            guest.Status = "Merged";
            await _context.SaveChangesAsync();

            return Ok(new { merged = qrs.Count(q => q.Status == "Active") });
        }

        /// <summary>Display name for tokens and responses: the saved name, else the e-mail's local part.</summary>
        private static string ResolveName(User user, AuthSchema.AccountState? state)
        {
            if (!string.IsNullOrWhiteSpace(state?.DisplayName)) return state.DisplayName.Trim();
            if (user.Role == GuestRole) return GuestName;
            return string.IsNullOrEmpty(user.Email) ? "Người dùng" : user.Email.Split('@')[0];
        }

        /// <summary>Signs a token for the account (current token version and display name) and builds the login body.</summary>
        private async Task<IActionResult> SessionResponse(User user, string? message = null)
        {
            var state = await AuthSchema.GetStateAsync(_context, user.Id);
            var name = ResolveName(user, state);
            var lifetime = user.Role == GuestRole ? GuestTokenLifetime : AccountTokenLifetime;
            var token = GenerateJwtToken(user, name, state?.TokenVersion ?? 0, lifetime);
            var body = new { token, user = new { user.Id, user.Email, name, user.Role } };
            return message == null ? Ok(body) : Ok(new { Message = message, body.token, body.user });
        }

        private string GenerateJwtToken(User user, string name, int tokenVersion, TimeSpan lifetime)
        {
            var jwtSettings = _configuration.GetSection("Authentication:Jwt");
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? ""),
                new Claim("name", name),
                new Claim("role", user.Role),
                new Claim(AuthTokenValidator.TokenVersionClaim, tokenVersion.ToString(System.Globalization.CultureInfo.InvariantCulture)),
                // The client refreshes once a token is past half its life, which it computes from iat.
                new Claim(JwtRegisteredClaimNames.Iat, DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture), ClaimValueTypes.Integer64)
            };

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: DateTime.UtcNow.Add(lifetime),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        /// <summary>
        /// Sliding session: a still-valid token is exchanged for a new one with a fresh expiry
        /// (same account, role and token version). Guests keep 365 days, accounts 7 days.
        /// </summary>
        [HttpPost("refresh")]
        [Authorize]
        public async Task<IActionResult> Refresh()
        {
            if (!int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var userId))
                return Unauthorized();
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            var state = user == null ? null : await AuthSchema.GetStateAsync(_context, user.Id);
            // Checked here too so a revoked token can never be traded for a fresh one.
            var claimedVersion = int.TryParse(User.FindFirst(AuthTokenValidator.TokenVersionClaim)?.Value, out var tv) ? tv : 0;
            if (user == null || state == null || state.Status != "Active" || state.TokenVersion != claimedVersion
                || user.Role != User.FindFirst("role")?.Value)
                return Unauthorized(new { Message = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." });
            return await SessionResponse(user);
        }

        /// <summary>Signs the account out on every device: all tokens issued so far stop working.</summary>
        [HttpPost("logout-all")]
        [Authorize]
        public async Task<IActionResult> LogoutAll()
        {
            if (!int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var userId))
                return Unauthorized();
            if (User.FindFirst("role")?.Value == GuestRole)
                return BadRequest(new { Message = "Phiên khách không có tài khoản để đăng xuất." });
            await AuthSchema.BumpTokenVersionAsync(_context, userId);
            return Ok(new { Message = "Đã đăng xuất khỏi mọi thiết bị." });
        }

        // ================= EMAIL & PASSWORD AUTH =================

        public class RegisterRequest
        {
            public string Name { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class VerifyEmailRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Otp { get; set; } = string.Empty;
            /// <summary>The password chosen at registration: the code only activates that password.</summary>
            public string? Password { get; set; }
        }

        public class LoginRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class ForgotPasswordRequest
        {
            public string Email { get; set; } = string.Empty;
        }

        public class ResetPasswordRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Otp { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
        }

        public class ResendVerificationRequest
        {
            public string Email { get; set; } = string.Empty;
        }

        private static readonly TimeSpan OtpLifetime = TimeSpan.FromMinutes(15);
        private static readonly TimeSpan OtpResendCooldown = TimeSpan.FromSeconds(60);
        private static readonly TimeSpan LockedResendCooldown = TimeSpan.FromMinutes(5);
        private const int MaxOtpAttempts = 5;
        private const string InvalidOtpMessage = "Mã OTP không chính xác hoặc đã hết hạn.";
        private const string TooManyOtpTriesMessage = "Nhập sai quá nhiều lần, mã này đã bị khoá 15 phút. Vui lòng bấm \"Gửi lại mã\" để nhận mã mới.";

        private static string GenerateOtp() =>
            System.Security.Cryptography.RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

        private static string NormalizeEmail(string? email) => (email ?? string.Empty).Trim().ToLowerInvariant();

        private static bool IsPlausibleEmail(string email)
        {
            if (email.Length is < 3 or > 254 || email.Any(char.IsControl)) return false;
            try { return new System.Net.Mail.MailAddress(email).Address == email; }
            catch { return false; }
        }

        /// <summary>True when a code was issued less than the cooldown ago (expiry = issued + lifetime).</summary>
        private static bool RecentlyIssued(DateTime? expiry) => IssuedWithin(expiry, OtpResendCooldown);

        /// <summary>
        /// May a new code be sent now? Normally after the 60 s cooldown. A code locked by wrong guesses
        /// waits longer (5 min), so "lock with 5 guesses, resend, repeat" stays slow per account.
        /// </summary>
        private static bool ResendBlocked(DateTime? expiry, bool locked) =>
            IssuedWithin(expiry, locked ? LockedResendCooldown : OtpResendCooldown);

        private static bool IssuedWithin(DateTime? expiry, TimeSpan window) =>
            expiry.HasValue && expiry.Value.ToUniversalTime() - OtpLifetime + window > DateTime.UtcNow;

        /// <summary>Issues a fresh verification code (resets the wrong-guess counter) and emails it.</summary>
        private async Task IssueVerificationOtp(User user, string name)
        {
            user.EmailVerificationOtp = GenerateOtp();
            user.EmailVerificationOtpExpiry = DateTime.UtcNow.Add(OtpLifetime);
            user.EmailVerificationOtpAttempts = 0;
            await _context.SaveChangesAsync();
            await AuthSchema.ClearLockAsync(_context, user.Id, AuthSchema.OtpKind.EmailVerification);
            try
            {
                await _emailService.SendVerificationOtpAsync(user.Email!, name, user.EmailVerificationOtp);
            }
            catch
            {
                // Not sent: drop the code so the 60 s cooldown does not hide the failure on retry.
                user.EmailVerificationOtp = null;
                user.EmailVerificationOtpExpiry = null;
                await _context.SaveChangesAsync();
                throw;
            }
        }

        [HttpPost("register")]
        [EnableRateLimiting("auth-email")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var email = NormalizeEmail(request.Email);
            if (!IsPlausibleEmail(email))
                return BadRequest(new { Message = "Email không hợp lệ." });
            if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 6 || request.Password.Length > 128)
                return BadRequest(new { Message = "Mật khẩu phải có từ 6 đến 128 ký tự." });
            var chosenName = string.IsNullOrWhiteSpace(request.Name) ? null : request.Name.Trim();
            if (chosenName is { Length: > 100 }) chosenName = chosenName[..100];
            var name = chosenName ?? email.Split('@')[0];

            try
            {
                var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
                if (existingUser != null)
                {
                    if (existingUser.IsEmailVerified)
                        return BadRequest(new { Message = "Email đã được sử dụng." });

                    // Same person retrying: just resend, never touch the stored password.
                    // A different password means someone else is (re)claiming this unverified address;
                    // only the newest request's password can be activated, and only by whoever reads
                    // the mailbox (the new code invalidates the old one).
                    var samePassword = !string.IsNullOrEmpty(existingUser.PasswordHash)
                        && BCrypt.Net.BCrypt.Verify(request.Password, existingUser.PasswordHash);
                    if (!samePassword)
                        existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                    if (chosenName != null)
                        await AuthSchema.SetDisplayNameAsync(_context, existingUser.Id, chosenName);
                    if (samePassword && ResendBlocked(existingUser.EmailVerificationOtpExpiry,
                            (await AuthSchema.GetStateAsync(_context, existingUser.Id))?.IsVerificationLocked == true))
                        return Ok(new { Message = "Mã xác nhận đã được gửi. Vui lòng kiểm tra email (kể cả thư rác)." });

                    await IssueVerificationOtp(existingUser, name);
                    return Ok(new { Message = "Mã xác nhận đã được gửi lại vào email của bạn." });
                }

                var newUser = new User
                {
                    Email = email,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                    Role = "User",
                    CreatedAt = DateTime.UtcNow,
                    IsEmailVerified = false
                };

                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();
                if (chosenName != null)
                    await AuthSchema.SetDisplayNameAsync(_context, newUser.Id, chosenName);
                await IssueVerificationOtp(newUser, name);

                return Ok(new { Message = "Đăng ký thành công. Vui lòng kiểm tra email để nhận mã xác nhận." });
            }
            catch (Exception)
            {
                return StatusCode(500, new { Message = "Lỗi hệ thống, không gửi được email. Vui lòng thử lại sau." });
            }
        }

        /// <summary>Sends a new verification code. Always answers the same way (no account enumeration).</summary>
        [HttpPost("resend-verification")]
        [EnableRateLimiting("auth-email")]
        public async Task<IActionResult> ResendVerification([FromBody] ResendVerificationRequest request)
        {
            const string message = "Nếu email đang chờ xác nhận, mã mới đã được gửi.";
            var email = NormalizeEmail(request.Email);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
            if (user == null || user.IsEmailVerified || string.IsNullOrEmpty(user.PasswordHash))
                return Ok(new { Message = message });
            var state = await AuthSchema.GetStateAsync(_context, user.Id);
            if (ResendBlocked(user.EmailVerificationOtpExpiry, state?.IsVerificationLocked == true))
                return Ok(new { Message = message });

            try
            {
                await IssueVerificationOtp(user, ResolveName(user, state));
            }
            catch (Exception)
            {
                return StatusCode(500, new { Message = "Không gửi được email. Vui lòng thử lại sau." });
            }
            return Ok(new { Message = message });
        }

        [HttpPost("verify-email")]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request)
        {
            var email = NormalizeEmail(request.Email);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
            if (user == null) return BadRequest(new { Message = InvalidOtpMessage });

            if (user.IsEmailVerified) return BadRequest(new { Message = "Email đã được xác nhận trước đó." });

            var expired = user.EmailVerificationOtpExpiry == null
                || user.EmailVerificationOtpExpiry.Value.ToUniversalTime() < DateTime.UtcNow;
            if (string.IsNullOrEmpty(user.EmailVerificationOtp) || expired)
                return BadRequest(new { Message = InvalidOtpMessage });

            // Whoever re-registers an unverified address replaces its password, so the code must come
            // with the password it is activating: a stranger's password can never be switched on.
            if (string.IsNullOrEmpty(user.PasswordHash) || string.IsNullOrEmpty(request.Password)
                || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
                return BadRequest(new { Message = "Mật khẩu không khớp với lần đăng ký gần nhất của email này. Hãy nhập đúng mật khẩu, hoặc đăng ký lại để nhận mã mới." });

            if ((await AuthSchema.GetStateAsync(_context, user.Id))?.IsVerificationLocked == true)
                return BadRequest(new { Message = TooManyOtpTriesMessage });

            // Reserve one attempt atomically before comparing, so parallel guesses cannot exceed the cap.
            var reserved = await _context.Users
                .Where(u => u.Id == user.Id && u.EmailVerificationOtpAttempts < MaxOtpAttempts)
                .ExecuteUpdateAsync(x => x.SetProperty(u => u.EmailVerificationOtpAttempts, u => u.EmailVerificationOtpAttempts + 1));
            if (reserved == 0) return BadRequest(new { Message = TooManyOtpTriesMessage });

            if (!EventAccess.SecretEquals(user.EmailVerificationOtp, (request.Otp ?? string.Empty).Trim()))
            {
                // The code is kept but locked: only a resend (which the mailbox owner can do) unlocks it.
                var locked = await AuthSchema.LockIfExhaustedAsync(_context, user.Id, AuthSchema.OtpKind.EmailVerification, MaxOtpAttempts);
                return BadRequest(new { Message = locked ? TooManyOtpTriesMessage : "Mã OTP không chính xác." });
            }

            user.IsEmailVerified = true;
            user.EmailVerificationOtp = null;
            user.EmailVerificationOtpExpiry = null;
            user.EmailVerificationOtpAttempts = 0;
            _context.Entry(user).Property(u => u.EmailVerificationOtpAttempts).IsModified = true;
            await _context.SaveChangesAsync();
            await AuthSchema.ClearLockAsync(_context, user.Id, AuthSchema.OtpKind.EmailVerification);

            // Auto login after verification
            return await SessionResponse(user, "Xác nhận email thành công.");
        }

        [HttpPost("login-email")]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> LoginEmail([FromBody] LoginRequest request)
        {
            var email = NormalizeEmail(request.Email);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
            if (user == null || string.IsNullOrEmpty(user.PasswordHash) || string.IsNullOrEmpty(request.Password))
            {
                return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
            }

            if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
            }

            // Checked after the password so this answer does not reveal which addresses are registered.
            if (!user.IsEmailVerified)
            {
                return BadRequest(new { Message = "Vui lòng xác nhận email trước khi đăng nhập." });
            }

            var state = await AuthSchema.GetStateAsync(_context, user.Id);
            if (state != null && !string.Equals(state.Status, "Active", StringComparison.Ordinal))
                return Unauthorized(new { Message = "Tài khoản này đã bị khoá." });

            return await SessionResponse(user);
        }

        [HttpPost("forgot-password")]
        [EnableRateLimiting("auth-email")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
        {
            const string message = "Nếu email tồn tại, mã OTP khôi phục đã được gửi.";
            var email = NormalizeEmail(request.Email);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
            // Always the same answer to prevent email enumeration; at most one mail per minute per account.
            if (user == null)
                return Ok(new { Message = message });
            var state = await AuthSchema.GetStateAsync(_context, user.Id);
            if (ResendBlocked(user.ResetPasswordOtpExpiry, state?.IsResetLocked == true))
                return Ok(new { Message = message });

            user.ResetPasswordOtp = GenerateOtp();
            user.ResetPasswordOtpExpiry = DateTime.UtcNow.Add(OtpLifetime);
            user.ResetPasswordOtpAttempts = 0;
            await _context.SaveChangesAsync();
            await AuthSchema.ClearLockAsync(_context, user.Id, AuthSchema.OtpKind.ResetPassword);

            try
            {
                await _emailService.SendPasswordResetOtpAsync(email, ResolveName(user, state), user.ResetPasswordOtp);
            }
            catch (Exception)
            {
                user.ResetPasswordOtp = null;
                user.ResetPasswordOtpExpiry = null;
                await _context.SaveChangesAsync();
                return StatusCode(500, new { Message = "Không gửi được email. Vui lòng thử lại sau." });
            }

            return Ok(new { Message = message });
        }

        [HttpPost("reset-password")]
        [EnableRateLimiting("auth")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
        {
            var email = NormalizeEmail(request.Email);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email!.ToLower() == email);
            if (user == null) return BadRequest(new { Message = InvalidOtpMessage });

            var expired = user.ResetPasswordOtpExpiry == null
                || user.ResetPasswordOtpExpiry.Value.ToUniversalTime() < DateTime.UtcNow;
            if (string.IsNullOrEmpty(user.ResetPasswordOtp) || expired)
                return BadRequest(new { Message = InvalidOtpMessage });

            if ((await AuthSchema.GetStateAsync(_context, user.Id))?.IsResetLocked == true)
                return BadRequest(new { Message = TooManyOtpTriesMessage });

            var reserved = await _context.Users
                .Where(u => u.Id == user.Id && u.ResetPasswordOtpAttempts < MaxOtpAttempts)
                .ExecuteUpdateAsync(x => x.SetProperty(u => u.ResetPasswordOtpAttempts, u => u.ResetPasswordOtpAttempts + 1));
            if (reserved == 0) return BadRequest(new { Message = TooManyOtpTriesMessage });

            if (!EventAccess.SecretEquals(user.ResetPasswordOtp, (request.Otp ?? string.Empty).Trim()))
            {
                // The code is kept but locked: only a new code (forgot-password again) unlocks it.
                var locked = await AuthSchema.LockIfExhaustedAsync(_context, user.Id, AuthSchema.OtpKind.ResetPassword, MaxOtpAttempts);
                return BadRequest(new { Message = locked ? TooManyOtpTriesMessage : "Mã OTP không chính xác." });
            }

            if (string.IsNullOrEmpty(request.NewPassword) || request.NewPassword.Length < 6 || request.NewPassword.Length > 128)
                return BadRequest(new { Message = "Mật khẩu phải có từ 6 đến 128 ký tự." });

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.ResetPasswordOtp = null;
            user.ResetPasswordOtpExpiry = null;
            user.ResetPasswordOtpAttempts = 0;
            _context.Entry(user).Property(u => u.ResetPasswordOtpAttempts).IsModified = true;
            // Reading the reset code proves the mailbox belongs to this user.
            if (!user.IsEmailVerified)
            {
                user.IsEmailVerified = true;
                user.EmailVerificationOtp = null;
                user.EmailVerificationOtpExpiry = null;
            }
            await _context.SaveChangesAsync();
            await AuthSchema.ClearLockAsync(_context, user.Id, AuthSchema.OtpKind.ResetPassword);
            // A new password signs out every device that used the old one.
            await AuthSchema.BumpTokenVersionAsync(_context, user.Id);

            return Ok(new { Message = "Mật khẩu đã được đặt lại thành công. Bạn có thể đăng nhập ngay." });
        }
    }
}
