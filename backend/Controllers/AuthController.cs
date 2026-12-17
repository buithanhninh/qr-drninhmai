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
                ?? await _context.Users.FirstOrDefaultAsync(u => u.Email == identity.Email);
            if (user == null)
            {
                user = new User { Email = identity.Email, Role = "User", CreatedAt = DateTime.UtcNow };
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

            var token = GenerateJwtToken(user, identity.Name);
            return Ok(new
            {
                token,
                user = new { user.Id, user.Email, name = identity.Name, user.Role }
            });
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

            const string name = "Khách";
            var token = GenerateJwtToken(user, name, TimeSpan.FromDays(365));
            return Ok(new { token, user = new { user.Id, name, user.Role } });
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

        private string GenerateJwtToken(User user, string name, TimeSpan? lifetime = null)
        {
            var jwtSettings = _configuration.GetSection("Authentication:Jwt");
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? ""),
                new Claim("name", name ?? "Guest"),
                new Claim("role", user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.UtcNow.Add(lifetime ?? TimeSpan.FromDays(7)),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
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

        private string GenerateOtp()
        {
            return new Random().Next(100000, 999999).ToString();
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            try
            {
                var existingUser = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
                if (existingUser != null)
                {
                    if (existingUser.IsEmailVerified)
                        return BadRequest(new { Message = "Email đã được sử dụng." });
                    
                    // Resend OTP if not verified
                    existingUser.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                    existingUser.EmailVerificationOtp = GenerateOtp();
                    existingUser.CreatedAt = DateTime.UtcNow; // Update time
                    await _context.SaveChangesAsync();

                    await _emailService.SendVerificationOtpAsync(request.Email, request.Name, existingUser.EmailVerificationOtp);
                    return Ok(new { Message = "Mã xác nhận đã được gửi lại vào email của bạn." });
                }

                var newUser = new User
                {
                    Email = request.Email,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                    Role = "User",
                    CreatedAt = DateTime.UtcNow,
                    EmailVerificationOtp = GenerateOtp(),
                    IsEmailVerified = false
                };

                _context.Users.Add(newUser);
                await _context.SaveChangesAsync();

                await _emailService.SendVerificationOtpAsync(request.Email, request.Name, newUser.EmailVerificationOtp);

                return Ok(new { Message = "Đăng ký thành công. Vui lòng kiểm tra email để nhận mã xác nhận." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = "Lỗi hệ thống", Details = ex.Message });
            }
        }

        [HttpPost("verify-email")]
        public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
            if (user == null) return NotFound(new { Message = "Không tìm thấy người dùng." });

            if (user.IsEmailVerified) return BadRequest(new { Message = "Email đã được xác nhận trước đó." });

            if (user.EmailVerificationOtp != request.Otp)
            {
                return BadRequest(new { Message = "Mã OTP không chính xác." });
            }

            user.IsEmailVerified = true;
            user.EmailVerificationOtp = null; // Clear OTP
            await _context.SaveChangesAsync();

            // Auto login after verification
            var name = request.Email.Split('@')[0]; // Simple fallback for name
            var token = GenerateJwtToken(user, name);

            return Ok(new { 
                Message = "Xác nhận email thành công.",
                token,
                user = new { user.Id, user.Email, name, user.Role }
            });
        }

        [HttpPost("login-email")]
        public async Task<IActionResult> LoginEmail([FromBody] LoginRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
            if (user == null || string.IsNullOrEmpty(user.PasswordHash))
            {
                return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
            }

            if (!user.IsEmailVerified)
            {
                return BadRequest(new { Message = "Vui lòng xác nhận email trước khi đăng nhập." });
            }

            if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                return Unauthorized(new { Message = "Email hoặc mật khẩu không chính xác." });
            }

            var name = request.Email.Split('@')[0];
            var token = GenerateJwtToken(user, name);

            return Ok(new
            {
                token,
                user = new { user.Id, user.Email, name, user.Role }
            });
        }

        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
            if (user == null) 
            {
                // Always return Ok to prevent email enumeration
                return Ok(new { Message = "Nếu email tồn tại, mã OTP khôi phục đã được gửi." });
            }

            user.ResetPasswordOtp = GenerateOtp();
            user.ResetPasswordOtpExpiry = DateTime.UtcNow.AddMinutes(15);
            await _context.SaveChangesAsync();

            var name = request.Email.Split('@')[0];
            await _emailService.SendPasswordResetOtpAsync(request.Email, name, user.ResetPasswordOtp);

            return Ok(new { Message = "Nếu email tồn tại, mã OTP khôi phục đã được gửi." });
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
            if (user == null) return BadRequest(new { Message = "Yêu cầu không hợp lệ." });

            if (user.ResetPasswordOtp != request.Otp || user.ResetPasswordOtpExpiry < DateTime.UtcNow)
            {
                return BadRequest(new { Message = "Mã OTP không chính xác hoặc đã hết hạn." });
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.ResetPasswordOtp = null;
            user.ResetPasswordOtpExpiry = null;
            await _context.SaveChangesAsync();

            return Ok(new { Message = "Mật khẩu đã được đặt lại thành công. Bạn có thể đăng nhập ngay." });
        }
    }
}
