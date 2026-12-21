using Store.Application.Common;
using Store.Application.DTOs;
using Store.Domain.Entities;

namespace Store.Application.Interfaces;

public interface IPaymentGateway
{
    string ProviderName { get; }
    Task<PaymentInitiationResult> InitiatePaymentAsync(PaymentInitiationRequest request, CancellationToken ct = default);
    Task<PaymentVerificationResult> VerifyPaymentAsync(PaymentVerificationRequest request, CancellationToken ct = default);
    Task<PaymentRefundResult> RefundPaymentAsync(PaymentRefundRequest request, CancellationToken ct = default);
}

public interface IFileStorageService
{
    Task<UploadedFileDto> SaveImageAsync(
        Stream fileStream,
        string originalFileName,
        string declaredContentType,
        long length,
        string category,
        Guid? uploadedByUserId,
        CancellationToken ct = default);

    Task DeleteFileAsync(string relativeUrl, CancellationToken ct = default);
}

public interface IAuditService
{
    Task LogAsync(
        string action,
        string entityName,
        string? entityId,
        object? details = null,
        Guid? userId = null,
        string? userEmail = null,
        string? ipAddress = null,
        CancellationToken ct = default);
}

public interface ITokenService
{
    (string Token, DateTime ExpiresAt) GenerateAccessToken(ApplicationUser user, IList<string> roles);
    string GenerateRefreshToken();
    string HashToken(string token);
}

public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken ct = default);
}

public interface ICatalogService
{
    Task<HomepageDataDto> GetHomepageDataAsync(CancellationToken ct = default);
    Task<PagedResult<ProductSummaryDto>> GetProductsAsync(ProductFilterQuery query, CancellationToken ct = default);
    Task<ProductDetailDto> GetProductBySlugAsync(string slug, bool includeInactive = false, CancellationToken ct = default);
    Task<ProductDetailDto> GetProductByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<ProductSummaryDto>> GetProductsByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken ct = default);
    Task<SearchSuggestionDto> GetSearchSuggestionsAsync(string term, CancellationToken ct = default);

    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(bool includeInactive = false, CancellationToken ct = default);
    Task<CategoryDto> GetCategoryBySlugAsync(string slug, CancellationToken ct = default);

    Task<IReadOnlyList<BrandDto>> GetBrandsAsync(bool includeInactive = false, CancellationToken ct = default);
    Task<BrandDto> GetBrandBySlugAsync(string slug, CancellationToken ct = default);

    Task<ReviewDto> CreateReviewAsync(Guid userId, CreateReviewRequest request, CancellationToken ct = default);

    // Admin Catalog CRUD
    Task<ProductDetailDto> CreateProductAsync(UpsertProductRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task<ProductDetailDto> UpdateProductAsync(Guid id, UpsertProductRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task DeleteProductAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default);

    Task<CategoryDto> CreateCategoryAsync(UpsertCategoryRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task<CategoryDto> UpdateCategoryAsync(Guid id, UpsertCategoryRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task DeleteCategoryAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default);

    Task<BrandDto> CreateBrandAsync(UpsertBrandRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task<BrandDto> UpdateBrandAsync(Guid id, UpsertBrandRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task DeleteBrandAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default);
}

public interface ICartService
{
    Task<CartDto> GetCartAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default);
    Task<CartDto> AddItemAsync(Guid? userId, AddToCartRequest request, CancellationToken ct = default);
    Task<CartDto> UpdateItemQuantityAsync(Guid? userId, Guid cartItemId, UpdateCartItemRequest request, CancellationToken ct = default);
    Task<CartDto> RemoveItemAsync(Guid? userId, string? guestSessionId, Guid cartItemId, CancellationToken ct = default);
    Task<CartDto> ClearCartAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default);
    Task<CartDto> ApplyCouponAsync(Guid? userId, ApplyCouponRequest request, CancellationToken ct = default);
    Task<CartDto> RemoveCouponAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default);
    Task MergeGuestCartAsync(Guid userId, string guestSessionId, CancellationToken ct = default);

    // Wishlist
    Task<IReadOnlyList<WishlistItemDto>> GetWishlistAsync(Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<WishlistItemDto>> AddToWishlistAsync(Guid userId, Guid productId, CancellationToken ct = default);
    Task<IReadOnlyList<WishlistItemDto>> RemoveFromWishlistAsync(Guid userId, Guid productId, CancellationToken ct = default);
    Task<CartDto> MoveWishlistItemToCartAsync(Guid userId, Guid productId, CancellationToken ct = default);
}

public interface ICouponService
{
    Task<CouponValidationResultDto> ValidateCouponForItemsAsync(
        string code,
        IReadOnlyList<(Guid ProductId, IReadOnlyList<Guid> CategoryIds, decimal LineSubtotal)> items,
        Guid? userId,
        string? customerEmail,
        CancellationToken ct = default);

    Task<IReadOnlyList<CouponDto>> GetAllCouponsAsync(CancellationToken ct = default);
    Task<CouponDto> CreateCouponAsync(UpsertCouponRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task<CouponDto> UpdateCouponAsync(Guid id, UpsertCouponRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default);
    Task DeleteCouponAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default);
}

public interface IOrderService
{
    Task<IReadOnlyList<ShippingMethodDto>> GetShippingMethodsAsync(bool includeInactive = false, CancellationToken ct = default);
    Task<OrderDto> PlaceOrderAsync(Guid? userId, PlaceOrderRequest request, string? ipAddress, CancellationToken ct = default);
    Task<PagedResult<OrderDto>> GetUserOrdersAsync(Guid userId, int page = 1, int pageSize = 10, CancellationToken ct = default);
    Task<OrderDto> GetOrderByNumberAsync(string orderNumber, Guid? userId, bool isStaff = false, CancellationToken ct = default);
    Task<OrderDto> TrackOrderAsync(TrackOrderRequest request, CancellationToken ct = default);
}

public interface IAdminService
{
    Task<AdminDashboardDto> GetDashboardAsync(CancellationToken ct = default);
    Task<PagedResult<OrderDto>> GetOrdersAsync(string? search, string? status, int page, int pageSize, CancellationToken ct = default);
    Task<OrderDto> UpdateOrderStatusAsync(Guid orderId, AdminUpdateOrderStatusRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<OrderDto> UpdateOrderTrackingAsync(Guid orderId, AdminUpdateOrderTrackingRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<OrderDto> RefundOrderAsync(Guid orderId, AdminRefundOrderRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<PagedResult<AdminCustomerDto>> GetCustomersAsync(string? search, int page, int pageSize, CancellationToken ct = default);
    Task<IReadOnlyList<OrderDto>> GetCustomerOrdersAsync(Guid customerId, CancellationToken ct = default);
    Task ToggleCustomerActiveAsync(Guid customerId, bool isActive, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<PagedResult<AdminUserDto>> GetUsersAsync(string? search, int page, int pageSize, CancellationToken ct = default);
    Task<AdminUserDto> UpdateUserRolesAsync(Guid targetUserId, AdminUpdateUserRoleRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<PagedResult<ReviewDto>> GetReviewsAsync(string? status, int page, int pageSize, CancellationToken ct = default);
    Task<ReviewDto> ModerateReviewAsync(Guid reviewId, ModerateReviewRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task DeleteReviewAsync(Guid reviewId, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<PagedResult<InventoryItemDto>> GetInventoryAsync(string? search, bool lowStockOnly, int page, int pageSize, CancellationToken ct = default);
    Task AdjustInventoryAsync(AdjustInventoryRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<PagedResult<InventoryTransactionDto>> GetInventoryTransactionsAsync(Guid? productId, int page, int pageSize, CancellationToken ct = default);

    Task ApplyProductDiscountAsync(ApplyProductDiscountRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<int> ApplyCategoryBulkDiscountAsync(ApplyCategoryBulkDiscountRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<PagedResult<PaymentDto>> GetPaymentsAsync(string? status, int page, int pageSize, CancellationToken ct = default);

    Task<ShippingMethodDto> CreateShippingMethodAsync(UpsertShippingMethodRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<ShippingMethodDto> UpdateShippingMethodAsync(Guid id, UpsertShippingMethodRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task DeleteShippingMethodAsync(Guid id, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<SalesReportDto> GetSalesReportAsync(DateTime? fromDate, DateTime? toDate, CancellationToken ct = default);
    Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(string? search, string? entityName, int page, int pageSize, CancellationToken ct = default);
}

public interface IContentService
{
    Task<IReadOnlyList<BlogCategoryDto>> GetBlogCategoriesAsync(CancellationToken ct = default);
    Task<PagedResult<BlogPostDto>> GetBlogPostsAsync(string? categorySlug, string? search, bool includeUnpublished, int page, int pageSize, CancellationToken ct = default);
    Task<BlogPostDto> GetBlogPostBySlugAsync(string slug, bool includeUnpublished = false, CancellationToken ct = default);
    Task<BlogCategoryDto> CreateBlogCategoryAsync(UpsertBlogCategoryRequest request, CancellationToken ct = default);
    Task<BlogPostDto> CreateBlogPostAsync(UpsertBlogPostRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task<BlogPostDto> UpdateBlogPostAsync(Guid id, UpsertBlogPostRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
    Task DeleteBlogPostAsync(Guid id, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task<ContactMessageDto> SubmitContactMessageAsync(CreateContactMessageRequest request, CancellationToken ct = default);
    Task<PagedResult<ContactMessageDto>> GetContactMessagesAsync(string? status, int page, int pageSize, CancellationToken ct = default);
    Task<ContactMessageDto> ReplyContactMessageAsync(Guid id, ReplyContactMessageRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);

    Task SubscribeNewsletterAsync(NewsletterSubscribeRequest request, CancellationToken ct = default);
    Task<PagedResult<NewsletterSubscriberDto>> GetNewsletterSubscribersAsync(int page, int pageSize, CancellationToken ct = default);
    Task ToggleNewsletterSubscriberAsync(Guid id, bool isActive, CancellationToken ct = default);

    Task<Dictionary<string, string>> GetPublicSettingsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<SiteSettingDto>> GetAllSettingsAsync(CancellationToken ct = default);
    Task UpdateSettingsAsync(UpdateSiteSettingsRequest request, Guid adminId, string adminEmail, CancellationToken ct = default);
}
