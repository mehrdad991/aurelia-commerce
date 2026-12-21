using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;

namespace Store.API.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "StaffOnly")]
public class AdminController(
    IAdminService adminService,
    ICatalogService catalogService,
    ICouponService couponService,
    IOrderService orderService,
    IContentService contentService,
    IFileStorageService fileStorage,
    IServiceProvider services) : ControllerBase
{
    // 1. Dashboard Overview
    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard(CancellationToken ct)
        => Ok(await adminService.GetDashboardAsync(ct));

    // File & Image Uploads
    [HttpPost("uploads")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<ActionResult<UploadedFileDto>> UploadImage(IFormFile file, [FromQuery] string category = "product", CancellationToken ct = default)
    {
        if (file is null || file.Length == 0)
            throw new BadRequestException("Please select an image file to upload.");

        await using var stream = file.OpenReadStream();
        var result = await fileStorage.SaveImageAsync(
            stream,
            file.FileName,
            file.ContentType,
            file.Length,
            category,
            this.GetRequiredUserId(),
            ct);

        return Ok(result);
    }

    // 2. Products Module
    [HttpGet("products")]
    public async Task<ActionResult<PagedResult<ProductSummaryDto>>> GetProducts([FromQuery] ProductFilterQuery query, CancellationToken ct)
        => Ok(await catalogService.GetProductsAsync(query with { IncludeInactive = true }, ct));

    [HttpGet("products/{id:guid}")]
    public async Task<ActionResult<ProductDetailDto>> GetProductById(Guid id, CancellationToken ct)
        => Ok(await catalogService.GetProductByIdAsync(id, ct));

    [HttpPost("products")]
    public async Task<ActionResult<ProductDetailDto>> CreateProduct([FromBody] UpsertProductRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);
        return Ok(await catalogService.CreateProductAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));
    }

    [HttpPut("products/{id:guid}")]
    public async Task<ActionResult<ProductDetailDto>> UpdateProduct(Guid id, [FromBody] UpsertProductRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);
        return Ok(await catalogService.UpdateProductAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));
    }

    [HttpDelete("products/{id:guid}")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> DeleteProduct(Guid id, CancellationToken ct)
    {
        await catalogService.DeleteProductAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 3. Categories Module
    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetCategories(CancellationToken ct)
        => Ok(await catalogService.GetCategoriesAsync(includeInactive: true, ct));

    [HttpPost("categories")]
    public async Task<ActionResult<CategoryDto>> CreateCategory([FromBody] UpsertCategoryRequest request, CancellationToken ct)
        => Ok(await catalogService.CreateCategoryAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPut("categories/{id:guid}")]
    public async Task<ActionResult<CategoryDto>> UpdateCategory(Guid id, [FromBody] UpsertCategoryRequest request, CancellationToken ct)
        => Ok(await catalogService.UpdateCategoryAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpDelete("categories/{id:guid}")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> DeleteCategory(Guid id, CancellationToken ct)
    {
        await catalogService.DeleteCategoryAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 4. Brands Module
    [HttpGet("brands")]
    public async Task<ActionResult<IReadOnlyList<BrandDto>>> GetBrands(CancellationToken ct)
        => Ok(await catalogService.GetBrandsAsync(includeInactive: true, ct));

    [HttpPost("brands")]
    public async Task<ActionResult<BrandDto>> CreateBrand([FromBody] UpsertBrandRequest request, CancellationToken ct)
        => Ok(await catalogService.CreateBrandAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPut("brands/{id:guid}")]
    public async Task<ActionResult<BrandDto>> UpdateBrand(Guid id, [FromBody] UpsertBrandRequest request, CancellationToken ct)
        => Ok(await catalogService.UpdateBrandAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpDelete("brands/{id:guid}")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> DeleteBrand(Guid id, CancellationToken ct)
    {
        await catalogService.DeleteBrandAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 5. Orders Module
    [HttpGet("orders")]
    public async Task<ActionResult<PagedResult<OrderDto>>> GetOrders(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await adminService.GetOrdersAsync(search, status, page, pageSize, ct));

    [HttpPut("orders/{id:guid}/status")]
    public async Task<ActionResult<OrderDto>> UpdateOrderStatus(Guid id, [FromBody] AdminUpdateOrderStatusRequest request, CancellationToken ct)
        => Ok(await adminService.UpdateOrderStatusAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPut("orders/{id:guid}/tracking")]
    public async Task<ActionResult<OrderDto>> UpdateOrderTracking(Guid id, [FromBody] AdminUpdateOrderTrackingRequest request, CancellationToken ct)
        => Ok(await adminService.UpdateOrderTrackingAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPost("orders/{id:guid}/refund")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<ActionResult<OrderDto>> RefundOrder(Guid id, [FromBody] AdminRefundOrderRequest request, CancellationToken ct)
        => Ok(await adminService.RefundOrderAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    // 6. Customers Module
    [HttpGet("customers")]
    public async Task<ActionResult<PagedResult<AdminCustomerDto>>> GetCustomers(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await adminService.GetCustomersAsync(search, page, pageSize, ct));

    [HttpGet("customers/{id:guid}/orders")]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetCustomerOrders(Guid id, CancellationToken ct)
        => Ok(await adminService.GetCustomerOrdersAsync(id, ct));

    [HttpPut("customers/{id:guid}/active")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> ToggleCustomerActive(Guid id, [FromQuery] bool isActive, CancellationToken ct)
    {
        await adminService.ToggleCustomerActiveAsync(id, isActive, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return Ok(new { isActive });
    }

    // 7. Users & Roles Module
    [HttpGet("users")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<ActionResult<PagedResult<AdminUserDto>>> GetUsers(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await adminService.GetUsersAsync(search, page, pageSize, ct));

    [HttpPut("users/{id:guid}/roles")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<ActionResult<AdminUserDto>> UpdateUserRoles(Guid id, [FromBody] AdminUpdateUserRoleRequest request, CancellationToken ct)
        => Ok(await adminService.UpdateUserRolesAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    // 8. Coupons Module
    [HttpGet("coupons")]
    public async Task<ActionResult<IReadOnlyList<CouponDto>>> GetCoupons(CancellationToken ct)
        => Ok(await couponService.GetAllCouponsAsync(ct));

    [HttpPost("coupons")]
    public async Task<ActionResult<CouponDto>> CreateCoupon([FromBody] UpsertCouponRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);
        return Ok(await couponService.CreateCouponAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));
    }

    [HttpPut("coupons/{id:guid}")]
    public async Task<ActionResult<CouponDto>> UpdateCoupon(Guid id, [FromBody] UpsertCouponRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);
        return Ok(await couponService.UpdateCouponAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));
    }

    [HttpDelete("coupons/{id:guid}")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> DeleteCoupon(Guid id, CancellationToken ct)
    {
        await couponService.DeleteCouponAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 9. Discounts Module
    [HttpPost("discounts/product")]
    public async Task<IActionResult> ApplyProductDiscount([FromBody] ApplyProductDiscountRequest request, CancellationToken ct)
    {
        await adminService.ApplyProductDiscountAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return Ok(new { message = "Product discount updated." });
    }

    [HttpPost("discounts/category-bulk")]
    public async Task<IActionResult> ApplyCategoryBulkDiscount([FromBody] ApplyCategoryBulkDiscountRequest request, CancellationToken ct)
    {
        var updatedCount = await adminService.ApplyCategoryBulkDiscountAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return Ok(new { updatedCount });
    }

    // 10. Reviews Module
    [HttpGet("reviews")]
    public async Task<ActionResult<PagedResult<ReviewDto>>> GetReviews(
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await adminService.GetReviewsAsync(status, page, pageSize, ct));

    [HttpPut("reviews/{id:guid}/moderate")]
    public async Task<ActionResult<ReviewDto>> ModerateReview(Guid id, [FromBody] ModerateReviewRequest request, CancellationToken ct)
        => Ok(await adminService.ModerateReviewAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpDelete("reviews/{id:guid}")]
    public async Task<IActionResult> DeleteReview(Guid id, CancellationToken ct)
    {
        await adminService.DeleteReviewAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 11. Inventory Module
    [HttpGet("inventory")]
    public async Task<ActionResult<PagedResult<InventoryItemDto>>> GetInventory(
        [FromQuery] string? search,
        [FromQuery] bool lowStockOnly = false,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
        => Ok(await adminService.GetInventoryAsync(search, lowStockOnly, page, pageSize, ct));

    [HttpPost("inventory/adjust")]
    public async Task<IActionResult> AdjustInventory([FromBody] AdjustInventoryRequest request, CancellationToken ct)
    {
        await adminService.AdjustInventoryAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return Ok(new { message = "Inventory adjusted." });
    }

    [HttpGet("inventory/transactions")]
    public async Task<ActionResult<PagedResult<InventoryTransactionDto>>> GetInventoryTransactions(
        [FromQuery] Guid? productId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
        => Ok(await adminService.GetInventoryTransactionsAsync(productId, page, pageSize, ct));

    // 12. Payments Module
    [HttpGet("payments")]
    public async Task<ActionResult<PagedResult<PaymentDto>>> GetPayments(
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await adminService.GetPaymentsAsync(status, page, pageSize, ct));

    // 13. Shipping Module
    [HttpGet("shipping")]
    public async Task<ActionResult<IReadOnlyList<ShippingMethodDto>>> GetShippingMethods(CancellationToken ct)
        => Ok(await orderService.GetShippingMethodsAsync(includeInactive: true, ct));

    [HttpPost("shipping")]
    public async Task<ActionResult<ShippingMethodDto>> CreateShippingMethod([FromBody] UpsertShippingMethodRequest request, CancellationToken ct)
        => Ok(await adminService.CreateShippingMethodAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPut("shipping/{id:guid}")]
    public async Task<ActionResult<ShippingMethodDto>> UpdateShippingMethod(Guid id, [FromBody] UpsertShippingMethodRequest request, CancellationToken ct)
        => Ok(await adminService.UpdateShippingMethodAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpDelete("shipping/{id:guid}")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> DeleteShippingMethod(Guid id, CancellationToken ct)
    {
        await adminService.DeleteShippingMethodAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 14. Blog Module
    [HttpGet("blog/posts")]
    public async Task<ActionResult<PagedResult<BlogPostDto>>> GetBlogPosts(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await contentService.GetBlogPostsAsync(null, search, includeUnpublished: true, page, pageSize, ct));

    [HttpPost("blog/categories")]
    public async Task<ActionResult<BlogCategoryDto>> CreateBlogCategory([FromBody] UpsertBlogCategoryRequest request, CancellationToken ct)
        => Ok(await contentService.CreateBlogCategoryAsync(request, ct));

    [HttpPost("blog/posts")]
    public async Task<ActionResult<BlogPostDto>> CreateBlogPost([FromBody] UpsertBlogPostRequest request, CancellationToken ct)
        => Ok(await contentService.CreateBlogPostAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpPut("blog/posts/{id:guid}")]
    public async Task<ActionResult<BlogPostDto>> UpdateBlogPost(Guid id, [FromBody] UpsertBlogPostRequest request, CancellationToken ct)
        => Ok(await contentService.UpdateBlogPostAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    [HttpDelete("blog/posts/{id:guid}")]
    public async Task<IActionResult> DeleteBlogPost(Guid id, CancellationToken ct)
    {
        await contentService.DeleteBlogPostAsync(id, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return NoContent();
    }

    // 15. Contact Messages Module
    [HttpGet("messages")]
    public async Task<ActionResult<PagedResult<ContactMessageDto>>> GetMessages(
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 15,
        CancellationToken ct = default)
        => Ok(await contentService.GetContactMessagesAsync(status, page, pageSize, ct));

    [HttpPut("messages/{id:guid}")]
    public async Task<ActionResult<ContactMessageDto>> ReplyMessage(Guid id, [FromBody] ReplyContactMessageRequest request, CancellationToken ct)
        => Ok(await contentService.ReplyContactMessageAsync(id, request, this.GetRequiredUserId(), this.GetUserEmail(), ct));

    // 16. Newsletter Subscribers Module
    [HttpGet("newsletter")]
    public async Task<ActionResult<PagedResult<NewsletterSubscriberDto>>> GetNewsletterSubscribers(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken ct = default)
        => Ok(await contentService.GetNewsletterSubscribersAsync(page, pageSize, ct));

    [HttpPut("newsletter/{id:guid}/active")]
    public async Task<IActionResult> ToggleSubscriber(Guid id, [FromQuery] bool isActive, CancellationToken ct)
    {
        await contentService.ToggleNewsletterSubscriberAsync(id, isActive, ct);
        return Ok(new { isActive });
    }

    // 17. Reports Module
    [HttpGet("reports/sales")]
    public async Task<ActionResult<SalesReportDto>> GetSalesReport([FromQuery] DateTime? fromDate, [FromQuery] DateTime? toDate, CancellationToken ct)
        => Ok(await adminService.GetSalesReportAsync(fromDate, toDate, ct));

    // 18. Settings Module
    [HttpGet("settings")]
    public async Task<ActionResult<IReadOnlyList<SiteSettingDto>>> GetSettings(CancellationToken ct)
        => Ok(await contentService.GetAllSettingsAsync(ct));

    [HttpPut("settings")]
    [Authorize(Policy = "FullAdmin")]
    public async Task<IActionResult> UpdateSettings([FromBody] UpdateSiteSettingsRequest request, CancellationToken ct)
    {
        await contentService.UpdateSettingsAsync(request, this.GetRequiredUserId(), this.GetUserEmail(), ct);
        return Ok(new { message = "Settings saved." });
    }

    // 19. Activity Logs Module
    [HttpGet("logs")]
    public async Task<ActionResult<PagedResult<AuditLogDto>>> GetLogs(
        [FromQuery] string? search,
        [FromQuery] string? entityName,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken ct = default)
        => Ok(await adminService.GetAuditLogsAsync(search, entityName, page, pageSize, ct));
}
