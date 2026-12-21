using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure.Services;

public class AuditService(StoreDbContext db) : IAuditService
{
    public async Task LogAsync(
        string action,
        string entityName,
        string? entityId,
        object? details = null,
        Guid? userId = null,
        string? userEmail = null,
        string? ipAddress = null,
        CancellationToken ct = default)
    {
        var entry = new AuditLog
        {
            UserId = userId,
            UserEmail = userEmail,
            Action = action,
            EntityName = entityName,
            EntityId = entityId,
            DetailsJson = details is null ? null : JsonSerializer.Serialize(details),
            IpAddress = ipAddress,
            CreatedAt = DateTime.UtcNow
        };

        db.AuditLogs.Add(entry);
        await db.SaveChangesAsync(ct);
    }
}

public class JwtTokenService(IConfiguration config) : ITokenService
{
    public (string Token, DateTime ExpiresAt) GenerateAccessToken(ApplicationUser user, IList<string> roles)
    {
        var jwtKey = config["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(jwtKey))
        {
            throw new InvalidOperationException("Jwt:SecretKey must be configured.");
        }
        var issuer = config["Jwt:Issuer"] ?? "AureliaCommerce";
        var audience = config["Jwt:Audience"] ?? "AureliaCommerceClient";
        var expiryMinutes = int.TryParse(config["Jwt:ExpiryMinutes"], out var mins) ? mins : 1440;

        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.GivenName, user.FirstName),
            new(ClaimTypes.Surname, user.LastName),
            new("lang", user.PreferredLanguage),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        foreach (var role in roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, role));
        }

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: creds);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }

    public string GenerateRefreshToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes);
    }

    public string HashToken(string token)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(hash);
    }
}

public class DevEmailService(ILogger<DevEmailService> logger) : IEmailService
{
    public Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken ct = default)
    {
        logger.LogInformation("[Email Dispatch] To={ToEmail} | Subject={Subject}", toEmail, subject);
        return Task.CompletedTask;
    }
}

public class LocalFileStorageService(
    IWebHostEnvironment env,
    StoreDbContext db) : IFileStorageService
{
    private const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB

    public async Task<UploadedFileDto> SaveImageAsync(
        Stream fileStream,
        string originalFileName,
        string declaredContentType,
        long length,
        string category,
        Guid? uploadedByUserId,
        CancellationToken ct = default)
    {
        if (length <= 0)
            throw new BadRequestException("Uploaded file is empty.");
        if (length > MaxFileSizeBytes)
            throw new BadRequestException("File exceeds maximum allowed size of 5 MB.");

        // Read header magic bytes to verify genuine image content (never trust extension alone)
        using var ms = new MemoryStream();
        await fileStream.CopyToAsync(ms, ct);
        var bytes = ms.ToArray();

        var (detectedMime, safeExt) = DetectImageMagicBytes(bytes)
            ?? throw new BadRequestException("Invalid or unsupported image binary signature. Allowed formats: JPEG, PNG, WebP, GIF.");

        var safeCategory = SlugHelper.GenerateSlug(string.IsNullOrWhiteSpace(category) ? "general" : category);
        var storedFileName = $"{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}{safeExt}";

        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        var targetDir = Path.Combine(webRoot, "uploads", safeCategory);
        Directory.CreateDirectory(targetDir);

        var fullPath = Path.Combine(targetDir, storedFileName);
        await File.WriteAllBytesAsync(fullPath, bytes, ct);

        var relativeUrl = $"/uploads/{safeCategory}/{storedFileName}";
        var storedFile = new StoredFile
        {
            OriginalFileName = Path.GetFileName(originalFileName),
            StoredFileName = storedFileName,
            RelativeUrl = relativeUrl,
            ContentType = detectedMime,
            SizeBytes = bytes.LongLength,
            Category = safeCategory,
            UploadedByUserId = uploadedByUserId,
            CreatedAt = DateTime.UtcNow
        };

        db.StoredFiles.Add(storedFile);
        await db.SaveChangesAsync(ct);

        return new UploadedFileDto(
            storedFile.Id,
            storedFile.OriginalFileName,
            storedFile.RelativeUrl,
            storedFile.ContentType,
            storedFile.SizeBytes);
    }

    public Task DeleteFileAsync(string relativeUrl, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(relativeUrl) || !relativeUrl.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
            return Task.CompletedTask;

        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;

        var sanitizedRelative = relativeUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.GetFullPath(Path.Combine(webRoot, sanitizedRelative));
        var uploadsRoot = Path.GetFullPath(Path.Combine(webRoot, "uploads"));

        // Path traversal guard
        if (fullPath.StartsWith(uploadsRoot, StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }

        return Task.CompletedTask;
    }

    private static (string Mime, string Extension)? DetectImageMagicBytes(byte[] bytes)
    {
        if (bytes.Length < 12)
            return null;

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47)
            return ("image/png", ".png");

        // JPEG: FF D8 FF
        if (bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
            return ("image/jpeg", ".jpg");

        // GIF: GIF87a or GIF89a
        if (bytes[0] == 0x47 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x38)
            return ("image/gif", ".gif");

        // WebP: RIFF....WEBP
        if (bytes[0] == 0x52 && bytes[1] == 0x49 && bytes[2] == 0x46 && bytes[3] == 0x46 &&
            bytes[8] == 0x57 && bytes[9] == 0x45 && bytes[10] == 0x42 && bytes[11] == 0x50)
            return ("image/webp", ".webp");

        return null;
    }
}

public class MockPaymentGateway(
    StoreDbContext db,
    IConfiguration config,
    ILogger<MockPaymentGateway> logger) : IPaymentGateway
{
    public string ProviderName => "AureliaMockVault";

    private string SigningSecret => !string.IsNullOrWhiteSpace(config["Payments:MockGatewaySecret"])
        ? config["Payments:MockGatewaySecret"]!
        : throw new InvalidOperationException("Payments:MockGatewaySecret must be configured.");

    public async Task<PaymentInitiationResult> InitiatePaymentAsync(PaymentInitiationRequest request, CancellationToken ct = default)
    {
        if (request.Amount <= 0)
            throw new BadRequestException("Payment amount must be greater than zero.");

        // Never accept raw card numbers (e.g., 16 digits) — require tokenized payment method
        var cleanDigits = new string(request.ClientToken.Where(char.IsDigit).ToArray());
        if (cleanDigits.Length >= 13 && cleanDigits.Length <= 19)
            throw new BadRequestException("Raw card numbers are prohibited. Submit a gateway payment token.");

        var externalPaymentId = $"pay_{Guid.NewGuid():N}"[..24];
        var signature = ComputeSignature(request.OrderId, externalPaymentId, request.Amount, request.Currency);

        var payment = new Payment
        {
            OrderId = request.OrderId,
            Provider = ProviderName,
            PaymentMethod = request.PaymentMethod,
            ExternalPaymentId = externalPaymentId,
            VerificationTokenHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(signature))),
            Amount = request.Amount,
            Currency = request.Currency,
            Status = PaymentStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        payment.Transactions.Add(new PaymentTransaction
        {
            TransactionType = PaymentTransactionType.Initiation,
            ExternalReference = externalPaymentId,
            Amount = request.Amount,
            Status = "Initiated",
            MetadataJson = JsonSerializer.Serialize(new { request.PaymentMethod, TokenPrefix = request.ClientToken[..Math.Min(12, request.ClientToken.Length)] }),
            CreatedAt = DateTime.UtcNow
        });

        db.Payments.Add(payment);
        await db.SaveChangesAsync(ct);

        logger.LogInformation("Initiated payment {ExternalPaymentId} for Order {OrderNumber}", externalPaymentId, request.OrderNumber);

        return new PaymentInitiationResult(
            true,
            payment.Id,
            externalPaymentId,
            signature,
            PaymentStatus.Pending);
    }

    public async Task<PaymentVerificationResult> VerifyPaymentAsync(PaymentVerificationRequest request, CancellationToken ct = default)
    {
        var payment = await db.Payments
            .Include(p => p.Transactions)
            .FirstOrDefaultAsync(p => p.OrderId == request.OrderId && p.ExternalPaymentId == request.ExternalPaymentId, ct)
            ?? throw new NotFoundException("Payment session not found.");

        var expectedHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(request.VerificationSignature)));
        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(payment.VerificationTokenHash),
                Encoding.UTF8.GetBytes(expectedHash)))
        {
            payment.Status = PaymentStatus.Failed;
            payment.FailureReason = "Invalid cryptographic payment verification signature.";
            var failTx = new PaymentTransaction
            {
                PaymentId = payment.Id,
                TransactionType = PaymentTransactionType.Failure,
                ExternalReference = $"fail_{Guid.NewGuid():N}"[..20],
                Amount = payment.Amount,
                Status = "SignatureMismatch",
                CreatedAt = DateTime.UtcNow
            };
            payment.Transactions.Add(failTx);
            db.PaymentTransactions.Add(failTx);
            await db.SaveChangesAsync(ct);
            return new PaymentVerificationResult(false, PaymentStatus.Failed, payment.ExternalPaymentId, payment.FailureReason);
        }

        // Simulate explicit decline token for testing failure paths
        if (request.ClientToken.Contains("decline", StringComparison.OrdinalIgnoreCase) ||
            request.ClientToken.Contains("fail", StringComparison.OrdinalIgnoreCase))
        {
            payment.Status = PaymentStatus.Failed;
            payment.FailureReason = "Issuer declined the transaction (simulated test decline).";
            var declTx = new PaymentTransaction
            {
                PaymentId = payment.Id,
                TransactionType = PaymentTransactionType.Failure,
                ExternalReference = $"decl_{Guid.NewGuid():N}"[..20],
                Amount = payment.Amount,
                Status = "Declined",
                CreatedAt = DateTime.UtcNow
            };
            payment.Transactions.Add(declTx);
            db.PaymentTransactions.Add(declTx);
            await db.SaveChangesAsync(ct);
            return new PaymentVerificationResult(false, PaymentStatus.Failed, payment.ExternalPaymentId, payment.FailureReason);
        }

        var captureRef = $"cap_{Guid.NewGuid():N}"[..22];
        payment.Status = PaymentStatus.Succeeded;
        payment.CompletedAt = DateTime.UtcNow;
        payment.FailureReason = null;
        var verifyTx = new PaymentTransaction
        {
            PaymentId = payment.Id,
            TransactionType = PaymentTransactionType.Verification,
            ExternalReference = captureRef,
            Amount = payment.Amount,
            Status = "Succeeded",
            CreatedAt = DateTime.UtcNow
        };
        payment.Transactions.Add(verifyTx);
        db.PaymentTransactions.Add(verifyTx);

        await db.SaveChangesAsync(ct);
        return new PaymentVerificationResult(true, PaymentStatus.Succeeded, captureRef);
    }

    public async Task<PaymentRefundResult> RefundPaymentAsync(PaymentRefundRequest request, CancellationToken ct = default)
    {
        var payment = await db.Payments
            .Include(p => p.Transactions)
            .FirstOrDefaultAsync(p => p.Id == request.PaymentId, ct)
            ?? throw new NotFoundException("Payment record not found.");

        if (payment.Status is not (PaymentStatus.Succeeded or PaymentStatus.PartiallyRefunded))
            throw new BadRequestException("Only succeeded payments can be refunded.");

        var refundableRemaining = payment.Amount - payment.RefundedAmount;
        if (request.Amount <= 0 || request.Amount > refundableRemaining)
            throw new BadRequestException($"Refund amount must be between 0.01 and {refundableRemaining:F2}.");

        var refundRef = $"re_{Guid.NewGuid():N}"[..22];
        payment.RefundedAmount += request.Amount;
        payment.Status = payment.RefundedAmount >= payment.Amount
            ? PaymentStatus.Refunded
            : PaymentStatus.PartiallyRefunded;

        var refundTx = new PaymentTransaction
        {
            PaymentId = payment.Id,
            TransactionType = PaymentTransactionType.Refund,
            ExternalReference = refundRef,
            Amount = request.Amount,
            Status = payment.Status.ToString(),
            MetadataJson = JsonSerializer.Serialize(new { request.Reason }),
            CreatedAt = DateTime.UtcNow
        };
        payment.Transactions.Add(refundTx);
        db.PaymentTransactions.Add(refundTx);

        await db.SaveChangesAsync(ct);
        return new PaymentRefundResult(true, refundRef, payment.Status);
    }

    private string ComputeSignature(Guid orderId, string externalPaymentId, decimal amount, string currency)
    {
        var payload = $"{orderId:N}|{externalPaymentId}|{amount:F2}|{currency.ToUpperInvariant()}";
        var hmac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(SigningSecret), Encoding.UTF8.GetBytes(payload));
        return Convert.ToHexString(hmac);
    }
}
