using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure.Services;

public class AdminService(
    StoreDbContext db,
    UserManager<ApplicationUser> userManager,
    IPaymentGateway paymentGateway,
    IAuditService audit) : IAdminService
{
    private static readonly OrderStatus[] RevenueStatuses =
    [
        OrderStatus.Paid,
        OrderStatus.Processing,
        OrderStatus.Shipped,
        OrderStatus.Delivered
    ];

    public async Task<AdminDashboardDto> GetDashboardAsync(CancellationToken ct = default)
    {
        var totalRevenue = await db.Orders
            .AsNoTracking()
            .Where(o => RevenueStatuses.Contains(o.Status))
            .SumAsync(o => (decimal?)o.TotalAmount, ct) ?? 0m;

        var totalOrders = await db.Orders.AsNoTracking().CountAsync(ct);
        var totalProducts = await db.Products.AsNoTracking().CountAsync(ct);

        var customerRoleId = await db.Roles.AsNoTracking()
            .Where(r => r.Name == RoleNames.Customer)
            .Select(r => r.Id)
            .FirstOrDefaultAsync(ct);

        var totalCustomers = customerRoleId != Guid.Empty
            ? await db.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == customerRoleId, ct)
            : await db.Users.AsNoTracking().CountAsync(ct);

        var pendingOrders = await db.Orders.AsNoTracking()
            .CountAsync(o => o.Status == OrderStatus.Pending || o.Status == OrderStatus.AwaitingPayment || o.Status == OrderStatus.Paid || o.Status == OrderStatus.Processing, ct);

        var lowStockCount = await db.Products.AsNoTracking()
            .CountAsync(p => p.IsActive && p.StockQuantity <= p.LowStockThreshold, ct);

        var recentOrdersEntities = await db.Orders
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .Take(8)
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .ToListAsync(ct);

        var bestSellers = await db.Products
            .AsNoTracking()
            .OrderByDescending(p => p.SoldCount)
            .Take(6)
            .Select(p => MapProductSummary(p))
            .ToListAsync(ct);

        var lowStockProducts = await db.Products
            .AsNoTracking()
            .Where(p => p.IsActive && p.StockQuantity <= p.LowStockThreshold)
            .OrderBy(p => p.StockQuantity)
            .Take(8)
            .Select(p => MapProductSummary(p))
            .ToListAsync(ct);

        var sevenDaysAgo = DateTime.UtcNow.Date.AddDays(-6);
        var recentPaidOrders = await db.Orders
            .AsNoTracking()
            .Where(o => o.CreatedAt >= sevenDaysAgo && RevenueStatuses.Contains(o.Status))
            .Select(o => new { Date = o.CreatedAt.Date, o.TotalAmount })
            .ToListAsync(ct);

        var revenueSeries = Enumerable.Range(0, 7)
            .Select(offset =>
            {
                var day = sevenDaysAgo.AddDays(offset);
                var dayOrders = recentPaidOrders.Where(x => x.Date == day).ToList();
                return new RevenuePointDto(
                    day.ToString("MMM dd"),
                    dayOrders.Sum(x => x.TotalAmount),
                    dayOrders.Count);
            })
            .ToList();

        var statusBreakdownRaw = await db.Orders
            .AsNoTracking()
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var statusBreakdown = statusBreakdownRaw
            .Select(x => new StatusCountDto(x.Status.ToString(), x.Count))
            .ToList();

        return new AdminDashboardDto(
            totalRevenue,
            totalOrders,
            totalCustomers,
            totalProducts,
            pendingOrders,
            lowStockCount,
            recentOrdersEntities.Select(OrderService.MapOrder).ToList(),
            bestSellers,
            lowStockProducts,
            revenueSeries,
            statusBreakdown);
    }

    public async Task<PagedResult<OrderDto>> GetOrdersAsync(string? search, string? status, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Orders.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(o =>
                o.OrderNumber.Contains(term) ||
                o.CustomerEmail.Contains(term) ||
                o.CustomerFullName.Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<OrderStatus>(status, true, out var parsedStatus))
        {
            q = q.Where(o => o.Status == parsedStatus);
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .ToListAsync(ct);

        return new PagedResult<OrderDto>(items.Select(OrderService.MapOrder).ToList(), total, page, pageSize);
    }

    public async Task<OrderDto> UpdateOrderStatusAsync(Guid orderId, AdminUpdateOrderStatusRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var order = await db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException("Order not found.");

        var previousStatus = order.Status;
        if (previousStatus == request.Status && string.IsNullOrWhiteSpace(request.Note))
            return OrderService.MapOrder(order);

        // Restock items automatically if transitioning to Cancelled from a non-cancelled/non-refunded state
        if (request.Status == OrderStatus.Cancelled && previousStatus is not (OrderStatus.Cancelled or OrderStatus.Refunded))
        {
            await RestockOrderItemsAsync(order, InventoryTransactionType.OrderCancellationRestock, adminId, ct);
        }

        order.Status = request.Status;
        order.UpdatedAt = DateTime.UtcNow;
        if (request.Status == OrderStatus.Shipped && !order.ShippedAt.HasValue)
            order.ShippedAt = DateTime.UtcNow;
        if (request.Status == OrderStatus.Delivered && !order.DeliveredAt.HasValue)
            order.DeliveredAt = DateTime.UtcNow;

        var statusHist = new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = request.Status,
            Note = string.IsNullOrWhiteSpace(request.Note) ? $"Status updated from {previousStatus} to {request.Status}." : SlugHelper.SanitizePlainText(request.Note),
            ChangedByUserId = adminId,
            ChangedByEmail = adminEmail,
            CreatedAt = DateTime.UtcNow
        };
        order.StatusHistory.Add(statusHist);
        db.OrderStatusHistories.Add(statusHist);

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Order.StatusChanged", "Order", order.OrderNumber, new { From = previousStatus.ToString(), To = request.Status.ToString(), request.Note }, adminId, adminEmail, null, ct);

        return OrderService.MapOrder(order);
    }

    public async Task<OrderDto> UpdateOrderTrackingAsync(Guid orderId, AdminUpdateOrderTrackingRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var order = await db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException("Order not found.");

        order.CarrierName = SlugHelper.SanitizePlainText(request.CarrierName);
        order.TrackingNumber = SlugHelper.SanitizePlainText(request.TrackingNumber);
        order.UpdatedAt = DateTime.UtcNow;

        if (request.MarkAsShipped && order.Status is OrderStatus.Paid or OrderStatus.Processing)
        {
            order.Status = OrderStatus.Shipped;
            order.ShippedAt = DateTime.UtcNow;
            var shipHist = new OrderStatusHistory
            {
                OrderId = order.Id,
                Status = OrderStatus.Shipped,
                Note = $"Dispatched via {order.CarrierName}. Tracking: {order.TrackingNumber}",
                ChangedByUserId = adminId,
                ChangedByEmail = adminEmail,
                CreatedAt = DateTime.UtcNow
            };
            order.StatusHistory.Add(shipHist);
            db.OrderStatusHistories.Add(shipHist);
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Order.TrackingUpdated", "Order", order.OrderNumber, new { order.CarrierName, order.TrackingNumber }, adminId, adminEmail, null, ct);

        return OrderService.MapOrder(order);
    }

    public async Task<OrderDto> RefundOrderAsync(Guid orderId, AdminRefundOrderRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var order = await db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new NotFoundException("Order not found.");

        if (order.Payment is null)
            throw new BadRequestException("Order has no associated payment record.");

        var refundAmount = request.Amount ?? (order.Payment.Amount - order.Payment.RefundedAmount);
        var refundResult = await paymentGateway.RefundPaymentAsync(new PaymentRefundRequest(
            order.Payment.Id,
            refundAmount,
            SlugHelper.SanitizePlainText(request.Reason)), ct);

        if (!refundResult.Succeeded)
            throw new BadRequestException(refundResult.ErrorMessage ?? "Refund processing failed.");

        if (request.RestockItems && order.Status != OrderStatus.Refunded && order.Status != OrderStatus.Cancelled)
        {
            await RestockOrderItemsAsync(order, InventoryTransactionType.RefundReturn, adminId, ct);
        }

        order.Status = OrderStatus.Refunded;
        order.UpdatedAt = DateTime.UtcNow;
        var refHist = new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = OrderStatus.Refunded,
            Note = $"Refunded {refundAmount:F2} {order.Currency} ({refundResult.ExternalRefundReference}). Reason: {SlugHelper.SanitizePlainText(request.Reason)}",
            ChangedByUserId = adminId,
            ChangedByEmail = adminEmail,
            CreatedAt = DateTime.UtcNow
        };
        order.StatusHistory.Add(refHist);
        db.OrderStatusHistories.Add(refHist);

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Order.Refunded", "Order", order.OrderNumber, new { refundAmount, request.Reason, refundResult.ExternalRefundReference }, adminId, adminEmail, null, ct);

        return OrderService.MapOrder(order);
    }

    public async Task<PagedResult<AdminCustomerDto>> GetCustomersAsync(string? search, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(u =>
                (u.Email != null && u.Email.Contains(term)) ||
                u.FirstName.Contains(term) ||
                u.LastName.Contains(term));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new AdminCustomerDto(
                u.Id,
                u.Email ?? string.Empty,
                u.FirstName,
                u.LastName,
                (u.FirstName + " " + u.LastName).Trim(),
                u.PhoneNumber,
                u.IsActive,
                u.Orders.Count,
                u.Orders.Where(o => RevenueStatuses.Contains(o.Status)).Sum(o => (decimal?)o.TotalAmount) ?? 0m,
                u.CreatedAt,
                u.LastLoginAt))
            .ToListAsync(ct);

        return new PagedResult<AdminCustomerDto>(items, total, page, pageSize);
    }

    public async Task<IReadOnlyList<OrderDto>> GetCustomerOrdersAsync(Guid customerId, CancellationToken ct = default)
    {
        var orders = await db.Orders
            .AsNoTracking()
            .Where(o => o.UserId == customerId)
            .OrderByDescending(o => o.CreatedAt)
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .ToListAsync(ct);

        return orders.Select(OrderService.MapOrder).ToList();
    }

    public async Task ToggleCustomerActiveAsync(Guid customerId, bool isActive, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == customerId, ct)
            ?? throw new NotFoundException("Customer account not found.");

        if (user.Id == adminId && !isActive)
            throw new BadRequestException("You cannot deactivate your own account.");

        user.IsActive = isActive;
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        await audit.LogAsync(isActive ? "Customer.Activated" : "Customer.Deactivated", "User", user.Id.ToString(), new { user.Email, isActive }, adminId, adminEmail, null, ct);
    }

    public async Task<PagedResult<AdminUserDto>> GetUsersAsync(string? search, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Users.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(u => (u.Email != null && u.Email.Contains(term)) || u.FirstName.Contains(term) || u.LastName.Contains(term));
        }

        var total = await q.CountAsync(ct);
        var users = await q
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var userIds = users.Select(u => u.Id).ToList();
        var roleMappings = await (from ur in db.UserRoles.AsNoTracking()
                                  join r in db.Roles.AsNoTracking() on ur.RoleId equals r.Id
                                  where userIds.Contains(ur.UserId)
                                  select new { ur.UserId, RoleName = r.Name! }).ToListAsync(ct);

        var dtos = users.Select(u => new AdminUserDto(
            u.Id,
            u.Email ?? string.Empty,
            u.FirstName,
            u.LastName,
            u.FullName,
            u.IsActive,
            u.EmailConfirmed,
            roleMappings.Where(m => m.UserId == u.Id).Select(m => m.RoleName).ToList(),
            u.CreatedAt,
            u.LastLoginAt)).ToList();

        return new PagedResult<AdminUserDto>(dtos, total, page, pageSize);
    }

    public async Task<AdminUserDto> UpdateUserRolesAsync(Guid targetUserId, AdminUpdateUserRoleRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var user = await userManager.FindByIdAsync(targetUserId.ToString())
            ?? throw new NotFoundException("User not found.");

        if (user.Id == adminId && !request.IsActive)
            throw new BadRequestException("You cannot deactivate your own account.");

        var validRoles = request.Roles.Where(r => RoleNames.All.Contains(r)).Distinct().ToList();
        if (validRoles.Count == 0)
            validRoles.Add(RoleNames.Customer);

        var currentRoles = await userManager.GetRolesAsync(user);
        await userManager.RemoveFromRolesAsync(user, currentRoles);
        await userManager.AddToRolesAsync(user, validRoles);

        user.IsActive = request.IsActive;
        user.UpdatedAt = DateTime.UtcNow;
        await userManager.UpdateAsync(user);

        await audit.LogAsync("User.RolesUpdated", "User", user.Id.ToString(), new { user.Email, Roles = validRoles, user.IsActive }, adminId, adminEmail, null, ct);

        return new AdminUserDto(
            user.Id,
            user.Email ?? string.Empty,
            user.FirstName,
            user.LastName,
            user.FullName,
            user.IsActive,
            user.EmailConfirmed,
            validRoles,
            user.CreatedAt,
            user.LastLoginAt);
    }

    public async Task<PagedResult<ReviewDto>> GetReviewsAsync(string? status, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Reviews.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ReviewStatus>(status, true, out var st))
            q = q.Where(r => r.Status == st);

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(r => r.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(r => new ReviewDto(
                r.Id,
                r.ProductId,
                r.Product.Name,
                r.Product.Slug,
                r.UserId,
                (r.User.FirstName + " " + r.User.LastName).Trim(),
                r.Rating,
                r.Title,
                r.Comment,
                r.IsVerifiedPurchase,
                r.Status,
                r.AdminReply,
                r.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<ReviewDto>(items, total, page, pageSize);
    }

    public async Task<ReviewDto> ModerateReviewAsync(Guid reviewId, ModerateReviewRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var review = await db.Reviews
            .Include(r => r.Product)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == reviewId, ct)
            ?? throw new NotFoundException("Review not found.");

        review.Status = request.Status;
        review.AdminReply = string.IsNullOrWhiteSpace(request.AdminReply) ? null : SlugHelper.SanitizePlainText(request.AdminReply);
        review.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        await RecalculateProductRatingsAsync(review.ProductId, ct);
        await audit.LogAsync("Review.Moderated", "Review", reviewId.ToString(), new { review.Status, review.ProductId }, adminId, adminEmail, null, ct);

        return new ReviewDto(
            review.Id,
            review.ProductId,
            review.Product.Name,
            review.Product.Slug,
            review.UserId,
            review.User.FullName,
            review.Rating,
            review.Title,
            review.Comment,
            review.IsVerifiedPurchase,
            review.Status,
            review.AdminReply,
            review.CreatedAt);
    }

    public async Task DeleteReviewAsync(Guid reviewId, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var review = await db.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId, ct)
            ?? throw new NotFoundException("Review not found.");

        var productId = review.ProductId;
        db.Reviews.Remove(review);
        await db.SaveChangesAsync(ct);
        await RecalculateProductRatingsAsync(productId, ct);
        await audit.LogAsync("Review.Deleted", "Review", reviewId.ToString(), new { productId }, adminId, adminEmail, null, ct);
    }

    public async Task<PagedResult<InventoryItemDto>> GetInventoryAsync(string? search, bool lowStockOnly, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Products.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(p => p.Name.Contains(term) || p.Sku.Contains(term));
        }

        if (lowStockOnly)
            q = q.Where(p => p.StockQuantity <= p.LowStockThreshold);

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderBy(p => p.StockQuantity)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new InventoryItemDto(
                p.Id,
                null,
                p.Name,
                null,
                p.Sku,
                p.PrimaryImageUrl,
                p.StockQuantity,
                p.LowStockThreshold,
                p.StockQuantity <= p.LowStockThreshold,
                p.DiscountedPrice != null && p.DiscountedPrice > 0 && p.DiscountedPrice < p.Price ? p.DiscountedPrice.Value : p.Price))
            .ToListAsync(ct);

        return new PagedResult<InventoryItemDto>(items, total, page, pageSize);
    }

    public async Task AdjustInventoryAsync(AdjustInventoryRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        if (request.QuantityChange == 0)
            throw new BadRequestException("Quantity adjustment must be non-zero.");

        var product = await db.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == request.ProductId, ct)
            ?? throw new NotFoundException("Product not found.");

        int stockAfter;
        if (request.VariantId.HasValue)
        {
            var variant = product.Variants.FirstOrDefault(v => v.Id == request.VariantId.Value)
                ?? throw new NotFoundException("Variant not found.");

            if (variant.StockQuantity + request.QuantityChange < 0)
                throw new BadRequestException("Inventory adjustment cannot result in negative stock.");

            variant.StockQuantity += request.QuantityChange;
            stockAfter = variant.StockQuantity;
        }
        else
        {
            if (product.StockQuantity + request.QuantityChange < 0)
                throw new BadRequestException("Inventory adjustment cannot result in negative stock.");

            product.StockQuantity += request.QuantityChange;
            stockAfter = product.StockQuantity;
        }

        product.UpdatedAt = DateTime.UtcNow;

        db.InventoryTransactions.Add(new InventoryTransaction
        {
            ProductId = product.Id,
            ProductVariantId = request.VariantId,
            QuantityChange = request.QuantityChange,
            StockAfter = stockAfter,
            TransactionType = request.TransactionType,
            Note = SlugHelper.SanitizePlainText(request.Note),
            PerformedByUserId = adminId,
            CreatedAt = DateTime.UtcNow
        });

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Inventory.Adjusted", "Product", product.Id.ToString(), new { product.Sku, request.QuantityChange, stockAfter, request.Note }, adminId, adminEmail, null, ct);
    }

    public async Task<PagedResult<InventoryTransactionDto>> GetInventoryTransactionsAsync(Guid? productId, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.InventoryTransactions.AsNoTracking().AsQueryable();
        if (productId.HasValue)
            q = q.Where(t => t.ProductId == productId.Value);

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(t => t.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new InventoryTransactionDto(
                t.Id,
                t.ProductId,
                t.Product.Name,
                t.Product.Sku,
                t.ProductVariantId,
                t.QuantityChange,
                t.StockAfter,
                t.TransactionType,
                t.ReferenceOrderNumber,
                t.Note,
                t.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<InventoryTransactionDto>(items, total, page, pageSize);
    }

    public async Task ApplyProductDiscountAsync(ApplyProductDiscountRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == request.ProductId, ct)
            ?? throw new NotFoundException("Product not found.");

        if (request.DiscountedPrice.HasValue && (request.DiscountedPrice.Value <= 0 || request.DiscountedPrice.Value >= product.Price))
            throw new BadRequestException("Discounted price must be greater than zero and lower than the regular price.");

        product.DiscountedPrice = request.DiscountedPrice;
        product.IsSpecialOffer = request.DiscountedPrice.HasValue && request.IsSpecialOffer;
        product.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Discount.ProductUpdated", "Product", product.Id.ToString(), new { product.Name, product.Price, product.DiscountedPrice }, adminId, adminEmail, null, ct);
    }

    public async Task<int> ApplyCategoryBulkDiscountAsync(ApplyCategoryBulkDiscountRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        if (request.DiscountPercentage < 0 || request.DiscountPercentage > 90)
            throw new BadRequestException("Bulk discount percentage must be between 0 and 90.");

        var products = await db.Products
            .Where(p => p.ProductCategories.Any(pc => pc.CategoryId == request.CategoryId))
            .ToListAsync(ct);

        foreach (var p in products)
        {
            if (request.DiscountPercentage == 0)
            {
                p.DiscountedPrice = null;
                p.IsSpecialOffer = false;
            }
            else
            {
                p.DiscountedPrice = Math.Round(p.Price * (1m - (request.DiscountPercentage / 100m)), 2, MidpointRounding.AwayFromZero);
                p.IsSpecialOffer = request.MarkAsSpecialOffer;
            }
            p.UpdatedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Discount.CategoryBulkApplied", "Category", request.CategoryId.ToString(), new { request.DiscountPercentage, Count = products.Count }, adminId, adminEmail, null, ct);
        return products.Count;
    }

    public async Task<PagedResult<PaymentDto>> GetPaymentsAsync(string? status, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Payments.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<PaymentStatus>(status, true, out var st))
            q = q.Where(p => p.Status == st);

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PaymentDto(
                p.Id,
                p.OrderId,
                p.Order.OrderNumber,
                p.Order.CustomerEmail,
                p.Provider,
                p.PaymentMethod,
                p.ExternalPaymentId,
                p.Amount,
                p.RefundedAmount,
                p.Currency,
                p.Status,
                p.FailureReason,
                p.CreatedAt,
                p.CompletedAt,
                p.Transactions.OrderByDescending(t => t.CreatedAt)
                    .Select(t => new PaymentTransactionDto(t.Id, t.TransactionType, t.ExternalReference, t.Amount, t.Status, t.CreatedAt))
                    .ToList()))
            .ToListAsync(ct);

        return new PagedResult<PaymentDto>(items, total, page, pageSize);
    }

    public async Task<ShippingMethodDto> CreateShippingMethodAsync(UpsertShippingMethodRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var code = SlugHelper.GenerateSlug(request.Code);
        if (await db.ShippingMethods.AnyAsync(s => s.Code == code, ct))
            throw new ConflictException($"Shipping code '{code}' already exists.");

        var method = new ShippingMethod
        {
            Name = SlugHelper.SanitizePlainText(request.Name),
            NameFa = request.NameFa,
            Description = request.Description,
            DescriptionFa = request.DescriptionFa,
            Code = code,
            BaseCost = request.BaseCost,
            FreeShippingThreshold = request.FreeShippingThreshold,
            EstimatedDaysMin = request.EstimatedDaysMin,
            EstimatedDaysMax = request.EstimatedDaysMax,
            IsActive = request.IsActive,
            DisplayOrder = request.DisplayOrder
        };

        db.ShippingMethods.Add(method);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("ShippingMethod.Created", "ShippingMethod", method.Id.ToString(), new { method.Name, method.BaseCost }, adminId, adminEmail, null, ct);

        return new ShippingMethodDto(method.Id, method.Name, method.NameFa, method.Description, method.DescriptionFa, method.Code, method.BaseCost, method.FreeShippingThreshold, method.EstimatedDaysMin, method.EstimatedDaysMax, method.IsActive, method.DisplayOrder);
    }

    public async Task<ShippingMethodDto> UpdateShippingMethodAsync(Guid id, UpsertShippingMethodRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var method = await db.ShippingMethods.FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Shipping method not found.");

        method.Name = SlugHelper.SanitizePlainText(request.Name);
        method.NameFa = request.NameFa;
        method.Description = request.Description;
        method.DescriptionFa = request.DescriptionFa;
        method.BaseCost = request.BaseCost;
        method.FreeShippingThreshold = request.FreeShippingThreshold;
        method.EstimatedDaysMin = request.EstimatedDaysMin;
        method.EstimatedDaysMax = request.EstimatedDaysMax;
        method.IsActive = request.IsActive;
        method.DisplayOrder = request.DisplayOrder;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("ShippingMethod.Updated", "ShippingMethod", method.Id.ToString(), new { method.Name, method.BaseCost, method.IsActive }, adminId, adminEmail, null, ct);

        return new ShippingMethodDto(method.Id, method.Name, method.NameFa, method.Description, method.DescriptionFa, method.Code, method.BaseCost, method.FreeShippingThreshold, method.EstimatedDaysMin, method.EstimatedDaysMax, method.IsActive, method.DisplayOrder);
    }

    public async Task DeleteShippingMethodAsync(Guid id, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var method = await db.ShippingMethods.FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Shipping method not found.");

        db.ShippingMethods.Remove(method);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("ShippingMethod.Deleted", "ShippingMethod", id.ToString(), new { method.Name }, adminId, adminEmail, null, ct);
    }

    public async Task<SalesReportDto> GetSalesReportAsync(DateTime? fromDate, DateTime? toDate, CancellationToken ct = default)
    {
        var from = (fromDate ?? DateTime.UtcNow.AddDays(-30)).Date;
        var to = (toDate ?? DateTime.UtcNow).Date.AddDays(1).AddTicks(-1);

        var orders = await db.Orders
            .AsNoTracking()
            .Where(o => o.CreatedAt >= from && o.CreatedAt <= to && RevenueStatuses.Contains(o.Status))
            .ToListAsync(ct);

        var totalRefunded = await db.Payments
            .AsNoTracking()
            .Where(p => p.CreatedAt >= from && p.CreatedAt <= to)
            .SumAsync(p => (decimal?)p.RefundedAmount, ct) ?? 0m;

        var grossRevenue = orders.Sum(o => o.TotalAmount);
        var totalDiscounts = orders.Sum(o => o.DiscountAmount);
        var totalShipping = orders.Sum(o => o.ShippingAmount);
        var totalTax = orders.Sum(o => o.TaxAmount);
        var count = orders.Count;
        var aov = count > 0 ? Math.Round(grossRevenue / count, 2) : 0m;

        var inventoryValuation = await db.Products
            .AsNoTracking()
            .Where(p => p.IsActive)
            .SumAsync(p => (decimal?)((p.DiscountedPrice ?? p.Price) * p.StockQuantity), ct) ?? 0m;

        var daily = orders
            .GroupBy(o => o.CreatedAt.Date)
            .OrderBy(g => g.Key)
            .Select(g => new RevenuePointDto(g.Key.ToString("MMM dd"), g.Sum(x => x.TotalAmount), g.Count()))
            .ToList();

        var orderIds = orders.Select(o => o.Id).ToList();
        var topCategories = await db.OrderItems
            .AsNoTracking()
            .Where(oi => orderIds.Contains(oi.OrderId))
            .SelectMany(oi => oi.Product.ProductCategories.Where(pc => pc.IsPrimary).Select(pc => new { CatName = pc.Category.Name, oi.Quantity, oi.TotalPrice }))
            .GroupBy(x => x.CatName)
            .Select(g => new CategorySalesStatDto(g.Key, g.Sum(x => x.Quantity), g.Sum(x => x.TotalPrice)))
            .OrderByDescending(x => x.Revenue)
            .Take(6)
            .ToListAsync(ct);

        var topBrands = await db.OrderItems
            .AsNoTracking()
            .Where(oi => orderIds.Contains(oi.OrderId) && oi.Product.Brand != null)
            .GroupBy(oi => oi.Product.Brand!.Name)
            .Select(g => new BrandSalesStatDto(g.Key, g.Sum(x => x.Quantity), g.Sum(x => x.TotalPrice)))
            .OrderByDescending(x => x.Revenue)
            .Take(6)
            .ToListAsync(ct);

        return new SalesReportDto(
            from,
            to,
            grossRevenue,
            totalDiscounts,
            totalShipping,
            totalTax,
            totalRefunded,
            count,
            aov,
            inventoryValuation,
            daily,
            topCategories,
            topBrands);
    }

    public async Task<PagedResult<AuditLogDto>> GetAuditLogsAsync(string? search, string? entityName, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var q = db.AuditLogs.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(entityName))
            q = q.Where(a => a.EntityName == entityName);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(a =>
                a.Action.Contains(term) ||
                (a.UserEmail != null && a.UserEmail.Contains(term)) ||
                (a.EntityId != null && a.EntityId.Contains(term)));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AuditLogDto(a.Id, a.UserId, a.UserEmail, a.Action, a.EntityName, a.EntityId, a.DetailsJson, a.IpAddress, a.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<AuditLogDto>(items, total, page, pageSize);
    }

    private async Task RestockOrderItemsAsync(Order order, InventoryTransactionType txType, Guid adminId, CancellationToken ct)
    {
        var productIds = order.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await db.Products
            .Include(p => p.Variants)
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, ct);

        foreach (var item in order.Items)
        {
            if (!products.TryGetValue(item.ProductId, out var product))
                continue;

            product.StockQuantity += item.Quantity;
            product.SoldCount = Math.Max(0, product.SoldCount - item.Quantity);
            var stockAfter = product.StockQuantity;

            if (item.ProductVariantId.HasValue)
            {
                var variant = product.Variants.FirstOrDefault(v => v.Id == item.ProductVariantId.Value);
                if (variant != null)
                {
                    variant.StockQuantity += item.Quantity;
                    stockAfter = variant.StockQuantity;
                }
            }

            db.InventoryTransactions.Add(new InventoryTransaction
            {
                ProductId = product.Id,
                ProductVariantId = item.ProductVariantId,
                QuantityChange = item.Quantity,
                StockAfter = stockAfter,
                TransactionType = txType,
                ReferenceOrderNumber = order.OrderNumber,
                Note = $"Restocked from {order.OrderNumber}",
                PerformedByUserId = adminId,
                CreatedAt = DateTime.UtcNow
            });
        }
    }

    private async Task RecalculateProductRatingsAsync(Guid productId, CancellationToken ct)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == productId, ct);
        if (product is null) return;

        var approvedRatings = await db.Reviews
            .AsNoTracking()
            .Where(r => r.ProductId == productId && r.Status == ReviewStatus.Approved)
            .Select(r => r.Rating)
            .ToListAsync(ct);

        product.ReviewCount = approvedRatings.Count;
        product.AverageRating = approvedRatings.Count > 0
            ? Math.Round((decimal)approvedRatings.Average(), 2)
            : 0m;
        await db.SaveChangesAsync(ct);
    }

    private static ProductSummaryDto MapProductSummary(Product p) => new(
        p.Id,
        p.Name,
        p.NameFa,
        p.Slug,
        p.Sku,
        p.ShortDescription,
        p.ShortDescriptionFa,
        p.Price,
        p.DiscountedPrice,
        p.DiscountedPrice != null && p.DiscountedPrice > 0 && p.DiscountedPrice < p.Price ? p.DiscountedPrice.Value : p.Price,
        p.StockQuantity,
        p.LowStockThreshold,
        p.StockQuantity > 0,
        p.StockQuantity > 0 && p.StockQuantity <= p.LowStockThreshold,
        p.PrimaryImageUrl,
        null,
        p.BrandId,
        null,
        null,
        null,
        null,
        null,
        p.IsFeatured,
        p.IsBestSeller,
        p.IsTrending,
        p.IsSpecialOffer,
        p.IsActive,
        p.AverageRating,
        p.ReviewCount,
        p.SoldCount,
        p.CreatedAt);
}

public class ContentService(StoreDbContext db, IAuditService audit) : IContentService
{
    public async Task<IReadOnlyList<BlogCategoryDto>> GetBlogCategoriesAsync(CancellationToken ct = default)
    {
        return await db.BlogCategories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new BlogCategoryDto(c.Id, c.Name, c.NameFa, c.Slug, c.Description, c.Posts.Count(p => p.IsPublished)))
            .ToListAsync(ct);
    }

    public async Task<PagedResult<BlogPostDto>> GetBlogPostsAsync(string? categorySlug, string? search, bool includeUnpublished, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.BlogPosts.AsNoTracking().AsQueryable();
        if (!includeUnpublished)
            q = q.Where(p => p.IsPublished);

        if (!string.IsNullOrWhiteSpace(categorySlug))
            q = q.Where(p => p.Category.Slug == categorySlug);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            q = q.Where(p => p.Title.Contains(term) || (p.TitleFa != null && p.TitleFa.Contains(term)) || p.Excerpt.Contains(term));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(p => p.PublishedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new BlogPostDto(
                p.Id,
                p.BlogCategoryId,
                p.Category.Name,
                p.Category.NameFa,
                p.Category.Slug,
                p.Title,
                p.TitleFa,
                p.Slug,
                p.Excerpt,
                p.ExcerptFa,
                p.Content,
                p.ContentFa,
                p.CoverImageUrl,
                p.AuthorName,
                p.ReadingTimeMinutes,
                p.IsPublished,
                p.PublishedAt,
                p.SeoTitle,
                p.SeoDescription))
            .ToListAsync(ct);

        return new PagedResult<BlogPostDto>(items, total, page, pageSize);
    }

    public async Task<BlogPostDto> GetBlogPostBySlugAsync(string slug, bool includeUnpublished = false, CancellationToken ct = default)
    {
        var q = db.BlogPosts.AsNoTracking().AsQueryable();
        if (!includeUnpublished)
            q = q.Where(p => p.IsPublished);

        var post = await q
            .Where(p => p.Slug == slug)
            .Select(p => new BlogPostDto(
                p.Id,
                p.BlogCategoryId,
                p.Category.Name,
                p.Category.NameFa,
                p.Category.Slug,
                p.Title,
                p.TitleFa,
                p.Slug,
                p.Excerpt,
                p.ExcerptFa,
                p.Content,
                p.ContentFa,
                p.CoverImageUrl,
                p.AuthorName,
                p.ReadingTimeMinutes,
                p.IsPublished,
                p.PublishedAt,
                p.SeoTitle,
                p.SeoDescription))
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Article not found.");

        return post;
    }

    public async Task<BlogCategoryDto> CreateBlogCategoryAsync(UpsertBlogCategoryRequest request, CancellationToken ct = default)
    {
        var slug = SlugHelper.GenerateSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Name : request.Slug);
        if (await db.BlogCategories.AnyAsync(c => c.Slug == slug, ct))
            slug = $"{slug}-{Guid.NewGuid().ToString("N")[..4]}";

        var cat = new BlogCategory
        {
            Name = SlugHelper.SanitizePlainText(request.Name),
            NameFa = request.NameFa,
            Slug = slug,
            Description = request.Description
        };
        db.BlogCategories.Add(cat);
        await db.SaveChangesAsync(ct);

        return new BlogCategoryDto(cat.Id, cat.Name, cat.NameFa, cat.Slug, cat.Description, 0);
    }

    public async Task<BlogPostDto> CreateBlogPostAsync(UpsertBlogPostRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var slug = SlugHelper.GenerateSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Title : request.Slug);
        if (await db.BlogPosts.AnyAsync(p => p.Slug == slug, ct))
            slug = $"{slug}-{Guid.NewGuid().ToString("N")[..4]}";

        var post = new BlogPost
        {
            BlogCategoryId = request.BlogCategoryId,
            Title = SlugHelper.SanitizePlainText(request.Title),
            TitleFa = request.TitleFa,
            Slug = slug,
            Excerpt = SlugHelper.SanitizePlainText(request.Excerpt),
            ExcerptFa = request.ExcerptFa,
            Content = SlugHelper.SanitizePlainText(request.Content),
            ContentFa = request.ContentFa,
            CoverImageUrl = request.CoverImageUrl,
            AuthorName = string.IsNullOrWhiteSpace(request.AuthorName) ? "Aurelia Editorial" : SlugHelper.SanitizePlainText(request.AuthorName),
            ReadingTimeMinutes = Math.Max(1, request.ReadingTimeMinutes),
            IsPublished = request.IsPublished,
            PublishedAt = DateTime.UtcNow,
            SeoTitle = request.SeoTitle,
            SeoDescription = request.SeoDescription,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.BlogPosts.Add(post);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("BlogPost.Created", "BlogPost", post.Id.ToString(), new { post.Title, post.Slug }, adminId, adminEmail, null, ct);

        return await GetBlogPostBySlugAsync(post.Slug, includeUnpublished: true, ct);
    }

    public async Task<BlogPostDto> UpdateBlogPostAsync(Guid id, UpsertBlogPostRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var post = await db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Blog post not found.");

        post.BlogCategoryId = request.BlogCategoryId;
        post.Title = SlugHelper.SanitizePlainText(request.Title);
        post.TitleFa = request.TitleFa;
        if (!string.IsNullOrWhiteSpace(request.Slug))
            post.Slug = SlugHelper.GenerateSlug(request.Slug);
        post.Excerpt = SlugHelper.SanitizePlainText(request.Excerpt);
        post.ExcerptFa = request.ExcerptFa;
        post.Content = SlugHelper.SanitizePlainText(request.Content);
        post.ContentFa = request.ContentFa;
        post.CoverImageUrl = request.CoverImageUrl;
        post.AuthorName = SlugHelper.SanitizePlainText(request.AuthorName);
        post.ReadingTimeMinutes = Math.Max(1, request.ReadingTimeMinutes);
        post.IsPublished = request.IsPublished;
        post.SeoTitle = request.SeoTitle;
        post.SeoDescription = request.SeoDescription;
        post.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("BlogPost.Updated", "BlogPost", post.Id.ToString(), new { post.Title, post.IsPublished }, adminId, adminEmail, null, ct);

        return await GetBlogPostBySlugAsync(post.Slug, includeUnpublished: true, ct);
    }

    public async Task DeleteBlogPostAsync(Guid id, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var post = await db.BlogPosts.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Blog post not found.");

        db.BlogPosts.Remove(post);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("BlogPost.Deleted", "BlogPost", id.ToString(), new { post.Title }, adminId, adminEmail, null, ct);
    }

    public async Task<ContactMessageDto> SubmitContactMessageAsync(CreateContactMessageRequest request, CancellationToken ct = default)
    {
        var msg = new ContactMessage
        {
            FullName = SlugHelper.SanitizePlainText(request.FullName),
            Email = request.Email.Trim().ToLowerInvariant(),
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : SlugHelper.SanitizePlainText(request.Phone),
            Subject = SlugHelper.SanitizePlainText(request.Subject),
            Message = SlugHelper.SanitizePlainText(request.Message),
            Status = ContactMessageStatus.New,
            CreatedAt = DateTime.UtcNow
        };

        db.ContactMessages.Add(msg);
        await db.SaveChangesAsync(ct);

        return new ContactMessageDto(msg.Id, msg.FullName, msg.Email, msg.Phone, msg.Subject, msg.Message, msg.Status, msg.AdminReply, msg.CreatedAt, msg.RepliedAt);
    }

    public async Task<PagedResult<ContactMessageDto>> GetContactMessagesAsync(string? status, int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.ContactMessages.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ContactMessageStatus>(status, true, out var st))
            q = q.Where(m => m.Status == st);

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(m => m.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(m => new ContactMessageDto(m.Id, m.FullName, m.Email, m.Phone, m.Subject, m.Message, m.Status, m.AdminReply, m.CreatedAt, m.RepliedAt))
            .ToListAsync(ct);

        return new PagedResult<ContactMessageDto>(items, total, page, pageSize);
    }

    public async Task<ContactMessageDto> ReplyContactMessageAsync(Guid id, ReplyContactMessageRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var msg = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id, ct)
            ?? throw new NotFoundException("Contact message not found.");

        msg.Status = request.Status;
        if (!string.IsNullOrWhiteSpace(request.AdminReply))
        {
            msg.AdminReply = SlugHelper.SanitizePlainText(request.AdminReply);
            msg.RepliedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("ContactMessage.Updated", "ContactMessage", id.ToString(), new { msg.Email, msg.Status }, adminId, adminEmail, null, ct);

        return new ContactMessageDto(msg.Id, msg.FullName, msg.Email, msg.Phone, msg.Subject, msg.Message, msg.Status, msg.AdminReply, msg.CreatedAt, msg.RepliedAt);
    }

    public async Task SubscribeNewsletterAsync(NewsletterSubscribeRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || !request.Email.Contains('@'))
            throw new BadRequestException("A valid email address is required.");

        var normalized = request.Email.Trim().ToLowerInvariant();
        var existing = await db.NewsletterSubscribers.FirstOrDefaultAsync(n => n.Email == normalized, ct);
        if (existing != null)
        {
            existing.IsActive = true;
            existing.UnsubscribedAt = null;
            existing.PreferredLanguage = request.PreferredLanguage is "fa" ? "fa" : "en";
        }
        else
        {
            db.NewsletterSubscribers.Add(new NewsletterSubscriber
            {
                Email = normalized,
                PreferredLanguage = request.PreferredLanguage is "fa" ? "fa" : "en",
                IsActive = true,
                SubscribedAt = DateTime.UtcNow
            });
        }

        await db.SaveChangesAsync(ct);
    }

    public async Task<PagedResult<NewsletterSubscriberDto>> GetNewsletterSubscribersAsync(int page, int pageSize, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var q = db.NewsletterSubscribers.AsNoTracking().OrderByDescending(n => n.SubscribedAt);
        var total = await q.CountAsync(ct);
        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(n => new NewsletterSubscriberDto(n.Id, n.Email, n.PreferredLanguage, n.IsActive, n.SubscribedAt))
            .ToListAsync(ct);

        return new PagedResult<NewsletterSubscriberDto>(items, total, page, pageSize);
    }

    public async Task ToggleNewsletterSubscriberAsync(Guid id, bool isActive, CancellationToken ct = default)
    {
        var sub = await db.NewsletterSubscribers.FirstOrDefaultAsync(n => n.Id == id, ct)
            ?? throw new NotFoundException("Subscriber not found.");

        sub.IsActive = isActive;
        sub.UnsubscribedAt = isActive ? null : DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<Dictionary<string, string>> GetPublicSettingsAsync(CancellationToken ct = default)
    {
        return await db.SiteSettings
            .AsNoTracking()
            .ToDictionaryAsync(s => s.Key, s => s.Value, ct);
    }

    public async Task<IReadOnlyList<SiteSettingDto>> GetAllSettingsAsync(CancellationToken ct = default)
    {
        return await db.SiteSettings
            .AsNoTracking()
            .OrderBy(s => s.Group)
            .ThenBy(s => s.Key)
            .Select(s => new SiteSettingDto(s.Id, s.Key, s.Value, s.Group, s.Description, s.UpdatedAt))
            .ToListAsync(ct);
    }

    public async Task UpdateSettingsAsync(UpdateSiteSettingsRequest request, Guid adminId, string adminEmail, CancellationToken ct = default)
    {
        var all = await db.SiteSettings.ToDictionaryAsync(s => s.Key, ct);
        foreach (var (key, val) in request.Settings)
        {
            var cleanVal = SlugHelper.SanitizePlainText(val);
            if (all.TryGetValue(key, out var existing))
            {
                existing.Value = cleanVal;
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                db.SiteSettings.Add(new SiteSetting
                {
                    Key = SlugHelper.SanitizePlainText(key),
                    Value = cleanVal,
                    Group = "General",
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("SiteSettings.Updated", "SiteSetting", "Global", new { Keys = request.Settings.Keys.ToList() }, adminId, adminEmail, null, ct);
    }
}
