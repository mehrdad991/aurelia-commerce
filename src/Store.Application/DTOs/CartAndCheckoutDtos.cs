using Store.Domain.Enums;

namespace Store.Application.DTOs;

public record CartItemDto(
    Guid Id,
    Guid ProductId,
    Guid? ProductVariantId,
    string ProductName,
    string? ProductNameFa,
    string ProductSlug,
    string Sku,
    string? VariantDescription,
    string? ImageUrl,
    decimal UnitPrice,
    decimal OriginalUnitPrice,
    int Quantity,
    int AvailableStock,
    decimal LineTotal);

public record CartDto(
    Guid Id,
    IReadOnlyList<CartItemDto> Items,
    int TotalItems,
    decimal Subtotal,
    string? AppliedCouponCode,
    decimal DiscountAmount,
    decimal EstimatedShipping,
    decimal EstimatedTax,
    decimal FinalTotal,
    string Currency);

public record AddToCartRequest(
    Guid ProductId,
    Guid? ProductVariantId,
    int Quantity = 1,
    string? GuestSessionId = null);

public record UpdateCartItemRequest(
    int Quantity,
    string? GuestSessionId = null);

public record ApplyCouponRequest(
    string Code,
    string? GuestSessionId = null);

public record WishlistItemDto(
    Guid Id,
    Guid ProductId,
    DateTime AddedAt,
    ProductSummaryDto Product);

public record ShippingMethodDto(
    Guid Id,
    string Name,
    string? NameFa,
    string? Description,
    string? DescriptionFa,
    string Code,
    decimal BaseCost,
    decimal? FreeShippingThreshold,
    int EstimatedDaysMin,
    int EstimatedDaysMax,
    bool IsActive,
    int DisplayOrder);

public record UpsertShippingMethodRequest(
    string Name,
    string? NameFa,
    string? Description,
    string? DescriptionFa,
    string Code,
    decimal BaseCost,
    decimal? FreeShippingThreshold,
    int EstimatedDaysMin,
    int EstimatedDaysMax,
    bool IsActive,
    int DisplayOrder);

public record CouponDto(
    Guid Id,
    string Code,
    string Description,
    DiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinimumPurchaseAmount,
    decimal? MaximumDiscountAmount,
    DateTime? StartsAt,
    DateTime? ExpiresAt,
    int? UsageLimit,
    int CurrentUsageCount,
    int? PerCustomerLimit,
    Guid? ApplicableCategoryId,
    string? ApplicableCategoryName,
    Guid? ApplicableProductId,
    string? ApplicableProductName,
    bool IsActive,
    DateTime CreatedAt);

public record UpsertCouponRequest(
    string Code,
    string Description,
    DiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinimumPurchaseAmount,
    decimal? MaximumDiscountAmount,
    DateTime? StartsAt,
    DateTime? ExpiresAt,
    int? UsageLimit,
    int? PerCustomerLimit,
    Guid? ApplicableCategoryId,
    Guid? ApplicableProductId,
    bool IsActive);

public record CouponValidationResultDto(
    bool IsValid,
    string? ErrorMessage,
    string? Code,
    decimal DiscountAmount);

public record PlaceOrderRequest(
    string CustomerEmail,
    string CustomerFullName,
    string CustomerPhone,
    string ShippingAddressLine1,
    string? ShippingAddressLine2,
    string ShippingCity,
    string ShippingState,
    string ShippingPostalCode,
    string ShippingCountry,
    Guid ShippingMethodId,
    string PaymentMethod,
    string PaymentToken,
    string? CouponCode,
    string? OrderNotes,
    string? GuestSessionId,
    string IdempotencyKey,
    bool SaveAddress = false);

public record OrderItemDto(
    Guid Id,
    Guid ProductId,
    Guid? ProductVariantId,
    string ProductName,
    string ProductSlug,
    string Sku,
    string? VariantDescription,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal TotalPrice);

public record OrderStatusHistoryDto(
    Guid Id,
    OrderStatus Status,
    string? Note,
    string? ChangedByEmail,
    DateTime CreatedAt);

public record OrderDto(
    Guid Id,
    string OrderNumber,
    Guid? UserId,
    string CustomerEmail,
    string CustomerFullName,
    string CustomerPhone,
    string ShippingAddressLine1,
    string? ShippingAddressLine2,
    string ShippingCity,
    string ShippingState,
    string ShippingPostalCode,
    string ShippingCountry,
    string ShippingMethodName,
    string? CarrierName,
    string? TrackingNumber,
    decimal Subtotal,
    decimal DiscountAmount,
    decimal ShippingAmount,
    decimal TaxAmount,
    decimal TotalAmount,
    string? CouponCode,
    string Currency,
    string? OrderNotes,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    string? PaymentProvider,
    string? PaymentMethod,
    DateTime CreatedAt,
    DateTime? PaidAt,
    DateTime? ShippedAt,
    DateTime? DeliveredAt,
    IReadOnlyList<OrderItemDto> Items,
    IReadOnlyList<OrderStatusHistoryDto> StatusHistory);

public record TrackOrderRequest(string OrderNumber, string Email);

public record PaymentInitiationRequest(
    Guid OrderId,
    string OrderNumber,
    decimal Amount,
    string Currency,
    string PaymentMethod,
    string ClientToken,
    string CustomerEmail);

public record PaymentInitiationResult(
    bool Initiated,
    Guid PaymentId,
    string ExternalPaymentId,
    string VerificationSignature,
    PaymentStatus Status,
    string? ErrorMessage = null);

public record PaymentVerificationRequest(
    Guid OrderId,
    string ExternalPaymentId,
    string VerificationSignature,
    string ClientToken);

public record PaymentVerificationResult(
    bool Succeeded,
    PaymentStatus Status,
    string ExternalReference,
    string? FailureReason = null);

public record PaymentRefundRequest(
    Guid PaymentId,
    decimal Amount,
    string Reason);

public record PaymentRefundResult(
    bool Succeeded,
    string ExternalRefundReference,
    PaymentStatus NewStatus,
    string? ErrorMessage = null);

public record PaymentDto(
    Guid Id,
    Guid OrderId,
    string OrderNumber,
    string CustomerEmail,
    string Provider,
    string PaymentMethod,
    string ExternalPaymentId,
    decimal Amount,
    decimal RefundedAmount,
    string Currency,
    PaymentStatus Status,
    string? FailureReason,
    DateTime CreatedAt,
    DateTime? CompletedAt,
    IReadOnlyList<PaymentTransactionDto> Transactions);

public record PaymentTransactionDto(
    Guid Id,
    PaymentTransactionType TransactionType,
    string ExternalReference,
    decimal Amount,
    string Status,
    DateTime CreatedAt);
