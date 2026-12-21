using Store.Domain.Enums;

namespace Store.Application.DTOs;

public record RevenuePointDto(string Label, decimal Revenue, int OrderCount);
public record StatusCountDto(string Status, int Count);

public record AdminDashboardDto(
    decimal TotalRevenue,
    int TotalOrders,
    int TotalCustomers,
    int TotalProducts,
    int PendingOrders,
    int LowStockCount,
    IReadOnlyList<OrderDto> RecentOrders,
    IReadOnlyList<ProductSummaryDto> BestSellingProducts,
    IReadOnlyList<ProductSummaryDto> LowStockProducts,
    IReadOnlyList<RevenuePointDto> RevenueChart,
    IReadOnlyList<StatusCountDto> OrderStatusBreakdown);

public record AdminUpdateOrderStatusRequest(
    OrderStatus Status,
    string? Note);

public record AdminUpdateOrderTrackingRequest(
    string CarrierName,
    string TrackingNumber,
    bool MarkAsShipped = true);

public record AdminRefundOrderRequest(
    decimal? Amount,
    string Reason,
    bool RestockItems = true);

public record AdminCustomerDto(
    Guid Id,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string? PhoneNumber,
    bool IsActive,
    int TotalOrders,
    decimal TotalSpent,
    DateTime CreatedAt,
    DateTime? LastLoginAt);

public record AdminUserDto(
    Guid Id,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    bool IsActive,
    bool EmailConfirmed,
    IReadOnlyList<string> Roles,
    DateTime CreatedAt,
    DateTime? LastLoginAt);

public record AdminUpdateUserRoleRequest(
    IReadOnlyList<string> Roles,
    bool IsActive);

public record InventoryItemDto(
    Guid ProductId,
    Guid? VariantId,
    string ProductName,
    string? VariantName,
    string Sku,
    string? ImageUrl,
    int StockQuantity,
    int LowStockThreshold,
    bool IsLowStock,
    decimal EffectivePrice);

public record AdjustInventoryRequest(
    Guid ProductId,
    Guid? VariantId,
    int QuantityChange,
    InventoryTransactionType TransactionType,
    string Note);

public record InventoryTransactionDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string Sku,
    Guid? ProductVariantId,
    int QuantityChange,
    int StockAfter,
    InventoryTransactionType TransactionType,
    string? ReferenceOrderNumber,
    string? Note,
    DateTime CreatedAt);

public record ApplyProductDiscountRequest(
    Guid ProductId,
    decimal? DiscountedPrice,
    bool IsSpecialOffer);

public record ApplyCategoryBulkDiscountRequest(
    Guid CategoryId,
    decimal DiscountPercentage,
    bool MarkAsSpecialOffer = true);

public record BlogCategoryDto(
    Guid Id,
    string Name,
    string? NameFa,
    string Slug,
    string? Description,
    int PostCount);

public record UpsertBlogCategoryRequest(
    string Name,
    string? NameFa,
    string? Slug,
    string? Description);

public record BlogPostDto(
    Guid Id,
    Guid BlogCategoryId,
    string CategoryName,
    string? CategoryNameFa,
    string CategorySlug,
    string Title,
    string? TitleFa,
    string Slug,
    string Excerpt,
    string? ExcerptFa,
    string Content,
    string? ContentFa,
    string? CoverImageUrl,
    string AuthorName,
    int ReadingTimeMinutes,
    bool IsPublished,
    DateTime PublishedAt,
    string? SeoTitle,
    string? SeoDescription);

public record UpsertBlogPostRequest(
    Guid BlogCategoryId,
    string Title,
    string? TitleFa,
    string? Slug,
    string Excerpt,
    string? ExcerptFa,
    string Content,
    string? ContentFa,
    string? CoverImageUrl,
    string AuthorName,
    int ReadingTimeMinutes,
    bool IsPublished,
    string? SeoTitle,
    string? SeoDescription);

public record CreateContactMessageRequest(
    string FullName,
    string Email,
    string? Phone,
    string Subject,
    string Message);

public record ContactMessageDto(
    Guid Id,
    string FullName,
    string Email,
    string? Phone,
    string Subject,
    string Message,
    ContactMessageStatus Status,
    string? AdminReply,
    DateTime CreatedAt,
    DateTime? RepliedAt);

public record ReplyContactMessageRequest(
    ContactMessageStatus Status,
    string? AdminReply);

public record NewsletterSubscribeRequest(
    string Email,
    string PreferredLanguage = "en");

public record NewsletterSubscriberDto(
    Guid Id,
    string Email,
    string PreferredLanguage,
    bool IsActive,
    DateTime SubscribedAt);

public record SiteSettingDto(
    Guid Id,
    string Key,
    string Value,
    string Group,
    string? Description,
    DateTime UpdatedAt);

public record UpdateSiteSettingsRequest(
    Dictionary<string, string> Settings);

public record CategorySalesStatDto(string CategoryName, int UnitsSold, decimal Revenue);
public record BrandSalesStatDto(string BrandName, int UnitsSold, decimal Revenue);

public record SalesReportDto(
    DateTime FromDate,
    DateTime ToDate,
    decimal GrossRevenue,
    decimal TotalDiscounts,
    decimal TotalShipping,
    decimal TotalTax,
    decimal TotalRefunded,
    int CompletedOrdersCount,
    decimal AverageOrderValue,
    decimal InventoryTotalValuation,
    IReadOnlyList<RevenuePointDto> DailyRevenue,
    IReadOnlyList<CategorySalesStatDto> TopCategories,
    IReadOnlyList<BrandSalesStatDto> TopBrands);

public record AuditLogDto(
    Guid Id,
    Guid? UserId,
    string? UserEmail,
    string Action,
    string EntityName,
    string? EntityId,
    string? DetailsJson,
    string? IpAddress,
    DateTime CreatedAt);

public record UploadedFileDto(
    Guid Id,
    string OriginalFileName,
    string RelativeUrl,
    string ContentType,
    long SizeBytes);
