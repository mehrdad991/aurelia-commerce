using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.API.Controllers;

[ApiController]
[Route("api")]
public class AuthController(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    StoreDbContext db,
    ITokenService tokenService,
    ICartService cartService,
    IEmailService emailService,
    IAuditService audit,
    IServiceProvider services,
    IHostEnvironment env) : ControllerBase
{
    [HttpPost("auth/register")]
    [EnableRateLimiting("auth-strict")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);

        var email = request.Email.Trim().ToLowerInvariant();
        if (await userManager.FindByEmailAsync(email) != null)
            throw new ConflictException("An account with this email address already exists.");

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FirstName = SlugHelper.SanitizePlainText(request.FirstName),
            LastName = SlugHelper.SanitizePlainText(request.LastName),
            PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : SlugHelper.SanitizePlainText(request.PhoneNumber),
            PreferredLanguage = request.PreferredLanguage is "fa" ? "fa" : "en",
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            LastLoginAt = DateTime.UtcNow
        };

        var createResult = await userManager.CreateAsync(user, request.Password);
        if (!createResult.Succeeded)
            throw new BadRequestException(string.Join(" ", createResult.Errors.Select(e => e.Description)));

        await userManager.AddToRoleAsync(user, RoleNames.Customer);

        var guestSession = this.ResolveGuestSessionId(request.GuestSessionId);
        if (!string.IsNullOrWhiteSpace(guestSession))
            await cartService.MergeGuestCartAsync(user.Id, guestSession, ct);

        var confirmToken = await userManager.GenerateEmailConfirmationTokenAsync(user);
        await emailService.SendEmailAsync(user.Email!, "Verify your AURELIA account", $"Verification token: {confirmToken}", ct);

        await audit.LogAsync("User.Registered", "User", user.Id.ToString(), new { user.Email }, user.Id, user.Email, HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(await IssueSessionAsync(user, rememberMe: true, env.IsDevelopment() ? confirmToken : null, ct));
    }

    [HttpPost("auth/login")]
    [EnableRateLimiting("auth-strict")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);

        var email = request.Email.Trim().ToLowerInvariant();
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
            throw new UnauthorizedAppException("Invalid email or password.");

        if (!user.IsActive)
            throw new ForbiddenAppException("Your account has been deactivated. Please contact concierge support.");

        var signIn = await signInManager.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (signIn.IsLockedOut)
            throw new ForbiddenAppException("Account temporarily locked due to multiple failed sign-in attempts.");
        if (!signIn.Succeeded)
            throw new UnauthorizedAppException("Invalid email or password.");

        user.LastLoginAt = DateTime.UtcNow;
        await userManager.UpdateAsync(user);

        var guestSession = this.ResolveGuestSessionId(request.GuestSessionId);
        if (!string.IsNullOrWhiteSpace(guestSession))
            await cartService.MergeGuestCartAsync(user.Id, guestSession, ct);

        await audit.LogAsync("User.LoggedIn", "User", user.Id.ToString(), new { user.Email }, user.Id, user.Email, HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(await IssueSessionAsync(user, request.RememberMe, null, ct));
    }

    [HttpPost("auth/logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var userId = this.TryGetUserId();
        if (userId.HasValue)
        {
            var user = await userManager.FindByIdAsync(userId.Value.ToString());
            if (user != null)
            {
                user.RefreshTokenHash = null;
                user.RefreshTokenExpiresAt = null;
                await userManager.UpdateAsync(user);
            }
        }

        Response.Cookies.Delete("aurelia_access_token");
        Response.Cookies.Delete("aurelia_refresh_token");
        return Ok(new { message = "Signed out." });
    }

    [Authorize]
    [HttpGet("auth/me")]
    public async Task<ActionResult<UserProfileDto>> Me()
    {
        var userId = this.GetRequiredUserId();
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new UnauthorizedAppException();

        if (!user.IsActive)
            throw new ForbiddenAppException("Account is inactive.");

        var roles = await userManager.GetRolesAsync(user);
        return Ok(MapUser(user, roles));
    }

    [HttpPost("auth/verify-email")]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailRequest request)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim().ToLowerInvariant())
            ?? throw new NotFoundException("Account not found.");

        var res = await userManager.ConfirmEmailAsync(user, request.Token);
        if (!res.Succeeded)
            throw new BadRequestException("Invalid or expired email verification token.");

        return Ok(new { message = "Email verified successfully." });
    }

    [HttpPost("auth/forgot-password")]
    [EnableRateLimiting("auth-strict")]
    public async Task<ActionResult<ForgotPasswordResponse>> ForgotPassword([FromBody] ForgotPasswordRequest request, CancellationToken ct)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim().ToLowerInvariant());
        string? devToken = null;

        if (user != null && user.IsActive)
        {
            var token = await userManager.GeneratePasswordResetTokenAsync(user);
            await emailService.SendEmailAsync(user.Email!, "Reset your AURELIA password", $"Reset token: {token}", ct);
            if (env.IsDevelopment())
                devToken = token;
        }

        return Ok(new ForgotPasswordResponse(
            "If an account exists for that email address, password recovery instructions have been dispatched.",
            devToken));
    }

    [HttpPost("auth/reset-password")]
    [EnableRateLimiting("auth-strict")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request, CancellationToken ct)
    {
        var user = await userManager.FindByEmailAsync(request.Email.Trim().ToLowerInvariant())
            ?? throw new BadRequestException("Invalid password reset request.");

        var res = await userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
        if (!res.Succeeded)
            throw new BadRequestException(string.Join(" ", res.Errors.Select(e => e.Description)));

        await audit.LogAsync("User.PasswordReset", "User", user.Id.ToString(), new { user.Email }, user.Id, user.Email, HttpContext.Connection.RemoteIpAddress?.ToString(), ct);
        return Ok(new { message = "Password has been reset successfully." });
    }

    [Authorize]
    [HttpPut("users/profile")]
    public async Task<ActionResult<UserProfileDto>> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        var userId = this.GetRequiredUserId();
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new UnauthorizedAppException();

        user.FirstName = SlugHelper.SanitizePlainText(request.FirstName);
        user.LastName = SlugHelper.SanitizePlainText(request.LastName);
        user.PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : SlugHelper.SanitizePlainText(request.PhoneNumber);
        user.PreferredLanguage = request.PreferredLanguage is "fa" ? "fa" : "en";
        if (request.AvatarUrl != null)
            user.AvatarUrl = request.AvatarUrl;
        user.UpdatedAt = DateTime.UtcNow;

        await userManager.UpdateAsync(user);
        var roles = await userManager.GetRolesAsync(user);
        return Ok(MapUser(user, roles));
    }

    [Authorize]
    [HttpPost("users/change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userId = this.GetRequiredUserId();
        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new UnauthorizedAppException();

        var res = await userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!res.Succeeded)
            throw new BadRequestException(string.Join(" ", res.Errors.Select(e => e.Description)));

        return Ok(new { message = "Password updated." });
    }

    [Authorize]
    [HttpGet("users/addresses")]
    public async Task<ActionResult<IReadOnlyList<AddressDto>>> GetAddresses(CancellationToken ct)
    {
        var userId = this.GetRequiredUserId();
        var list = await db.Addresses
            .AsNoTracking()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.IsDefaultShipping)
            .ThenByDescending(a => a.CreatedAt)
            .Select(a => new AddressDto(
                a.Id, a.Label, a.FullName, a.PhoneNumber, a.Line1, a.Line2,
                a.City, a.State, a.PostalCode, a.Country, a.IsDefaultShipping, a.IsDefaultBilling))
            .ToListAsync(ct);

        return Ok(list);
    }

    [Authorize]
    [HttpPost("users/addresses")]
    public async Task<ActionResult<AddressDto>> AddAddress([FromBody] UpsertAddressRequest request, CancellationToken ct)
    {
        var userId = this.GetRequiredUserId();
        if (request.IsDefaultShipping)
        {
            await db.Addresses.Where(a => a.UserId == userId && a.IsDefaultShipping)
                .ExecuteUpdateAsync(s => s.SetProperty(a => a.IsDefaultShipping, false), ct);
        }

        var addr = new Address
        {
            UserId = userId,
            Label = SlugHelper.SanitizePlainText(request.Label),
            FullName = SlugHelper.SanitizePlainText(request.FullName),
            PhoneNumber = SlugHelper.SanitizePlainText(request.PhoneNumber),
            Line1 = SlugHelper.SanitizePlainText(request.Line1),
            Line2 = string.IsNullOrWhiteSpace(request.Line2) ? null : SlugHelper.SanitizePlainText(request.Line2),
            City = SlugHelper.SanitizePlainText(request.City),
            State = SlugHelper.SanitizePlainText(request.State),
            PostalCode = SlugHelper.SanitizePlainText(request.PostalCode),
            Country = SlugHelper.SanitizePlainText(request.Country),
            IsDefaultShipping = request.IsDefaultShipping,
            IsDefaultBilling = request.IsDefaultBilling
        };

        db.Addresses.Add(addr);
        await db.SaveChangesAsync(ct);

        return Ok(new AddressDto(
            addr.Id, addr.Label, addr.FullName, addr.PhoneNumber, addr.Line1, addr.Line2,
            addr.City, addr.State, addr.PostalCode, addr.Country, addr.IsDefaultShipping, addr.IsDefaultBilling));
    }

    [Authorize]
    [HttpDelete("users/addresses/{id:guid}")]
    public async Task<IActionResult> DeleteAddress(Guid id, CancellationToken ct)
    {
        var userId = this.GetRequiredUserId();
        var addr = await db.Addresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId, ct)
            ?? throw new NotFoundException("Address not found.");

        db.Addresses.Remove(addr);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task<AuthResponse> IssueSessionAsync(ApplicationUser user, bool rememberMe, string? devConfirmationToken, CancellationToken ct)
    {
        var roles = await userManager.GetRolesAsync(user);
        var (accessToken, expiresAt) = tokenService.GenerateAccessToken(user, roles);
        var refreshToken = tokenService.GenerateRefreshToken();

        user.RefreshTokenHash = tokenService.HashToken(refreshToken);
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(rememberMe ? 30 : 2);
        await userManager.UpdateAsync(user);

        var cookieOptions = new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Expires = rememberMe ? expiresAt : null,
            Path = "/"
        };

        Response.Cookies.Append("aurelia_access_token", accessToken, cookieOptions);
        Response.Cookies.Append("aurelia_refresh_token", refreshToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Lax,
            Expires = user.RefreshTokenExpiresAt,
            Path = "/api/auth"
        });

        return new AuthResponse(accessToken, expiresAt, MapUser(user, roles), devConfirmationToken);
    }

    private static UserProfileDto MapUser(ApplicationUser user, IList<string> roles) => new(
        user.Id,
        user.Email ?? string.Empty,
        user.FirstName,
        user.LastName,
        user.FullName,
        user.PhoneNumber,
        user.AvatarUrl,
        user.PreferredLanguage,
        user.EmailConfirmed,
        roles.ToList(),
        user.CreatedAt);
}
