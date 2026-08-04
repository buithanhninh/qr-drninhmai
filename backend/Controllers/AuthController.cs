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
            public string AccessToken { get; set; } = string.Empty;
        }

        [HttpPost("google")]
        public async Task<IActionResult> GoogleLogin([FromBody] GoogleAuthRequest request)
        {
            try
            {
                using var httpClient = new HttpClient();
                httpClient.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", request.AccessToken);
                
                var response = await httpClient.GetAsync("https://www.googleapis.com/oauth2/v3/userinfo");
                if (!response.IsSuccessStatusCode)
                {
                    return BadRequest(new { Message = "Invalid access token from Google." });
                }

                var content = await response.Content.ReadAsStringAsync();
                using var doc = System.Text.Json.JsonDocument.Parse(content);
                var payload = doc.RootElement;
                
                string email = payload.GetProperty("email").GetString() ?? "";
                string name = payload.GetProperty("name").GetString() ?? "Guest";

                // Find or create user
                var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
                if (user == null)
                {
                    user = new User
                    {
                        Email = email,
                        Role = "User",
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.Users.Add(user);
                    await _context.SaveChangesAsync();
                }

                var token = GenerateJwtToken(user, name);

                return Ok(new
                {
                    token,
                    user = new { user.Id, user.Email, name, user.Role }
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = "Authentication failed", Details = ex.Message });
            }
        }

        private string GenerateJwtToken(User user, string name)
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
                expires: DateTime.UtcNow.AddDays(7),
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
