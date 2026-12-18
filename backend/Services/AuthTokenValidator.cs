using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using QR.Backend.Data;

namespace QR.Backend.Services
{
    /// <summary>
    /// Server-side checks for an already signature-valid JWT (hooked into JwtBearerEvents.OnTokenValidated):
    /// the account must still exist and be Active, and the token's "tv" claim must match the account's
    /// TokenVersion. Tokens issued before "tv" existed carry no claim and count as version 0.
    /// </summary>
    public static class AuthTokenValidator
    {
        public const string TokenVersionClaim = "tv";

        public static async Task ValidateAsync(TokenValidatedContext context)
        {
            var principal = context.Principal;
            if (principal == null || !int.TryParse(principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var userId))
            {
                context.Fail("Missing subject.");
                return;
            }

            var tokenVersion = 0;
            var tvClaim = principal.FindFirst(TokenVersionClaim)?.Value;
            if (tvClaim != null && !int.TryParse(tvClaim, out tokenVersion))
            {
                context.Fail("Malformed token version.");
                return;
            }

            var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
            var state = await AuthSchema.GetStateAsync(db, userId, context.HttpContext.RequestAborted);
            if (state == null)
            {
                context.Fail("Unknown account.");
                return;
            }
            if (!string.Equals(state.Status, "Active", StringComparison.Ordinal))
            {
                context.Fail("Account is not active.");
                return;
            }
            if (state.TokenVersion != tokenVersion)
                context.Fail("Token has been revoked.");
        }
    }
}
