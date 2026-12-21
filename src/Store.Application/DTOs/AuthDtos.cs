namespace Store.Application.DTOs;

public record RegisterRequest(
    string Email,
    string Password,
    string FirstName,
    string LastName,
    string? PhoneNumber,
    string PreferredLanguage = "en",
    string? GuestSessionId = null);

public record LoginRequest(
    string Email,
    string Password,
    bool RememberMe = true,
    string? GuestSessionId = null);

public record AuthResponse(
    string AccessToken,
    DateTime ExpiresAt,
    UserProfileDto User,
    string? DevEmailConfirmationToken = null);

public record UserProfileDto(
    Guid Id,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string? PhoneNumber,
    string? AvatarUrl,
    string PreferredLanguage,
    bool EmailConfirmed,
    IReadOnlyList<string> Roles,
    DateTime CreatedAt);

public record UpdateProfileRequest(
    string FirstName,
    string LastName,
    string? PhoneNumber,
    string PreferredLanguage,
    string? AvatarUrl);

public record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword);

public record ForgotPasswordRequest(string Email);

public record ForgotPasswordResponse(
    string Message,
    string? DevResetToken = null);

public record ResetPasswordRequest(
    string Email,
    string Token,
    string NewPassword);

public record VerifyEmailRequest(
    string Email,
    string Token);

public record AddressDto(
    Guid Id,
    string Label,
    string FullName,
    string PhoneNumber,
    string Line1,
    string? Line2,
    string City,
    string State,
    string PostalCode,
    string Country,
    bool IsDefaultShipping,
    bool IsDefaultBilling);

public record UpsertAddressRequest(
    string Label,
    string FullName,
    string PhoneNumber,
    string Line1,
    string? Line2,
    string City,
    string State,
    string PostalCode,
    string Country,
    bool IsDefaultShipping,
    bool IsDefaultBilling);
