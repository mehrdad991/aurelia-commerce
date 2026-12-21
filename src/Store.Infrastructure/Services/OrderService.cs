using System.Globalization;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure.Services;

public class OrderService(
    StoreDbContext db,
    ICouponService couponService,
    IPaymentGateway paymentGateway,
    IAuditService audit) : IOrderService
{
    public async Task<IReadOnlyList<ShippingMethodDto>> GetShippingMethodsAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var q = db.ShippingMethods.AsNoTracking().AsQueryable();
        if (!includeInactive)
            q = q.Where(s => s.IsActive);

        return await q
            .OrderBy(s => s.DisplayOrder)
            .ThenBy(s => s.BaseCost)
            .Select(s => new ShippingMethodDto(
                s.Id,
                s.Name,
                s.NameFa,
                s.Description,
                s.DescriptionFa,
                s.Code,
                s.BaseCost,
                s.FreeShippingThreshold,
                s.EstimatedDaysMin,
                s.EstimatedDaysMax,
                s.IsActive,
                s.DisplayOrder))
            .ToListAsync(ct);
    }

    public async Task<OrderDto> PlaceOrderAsync(Guid? userId, PlaceOrderRequest request, string? ipAddress, CancellationToken ct = default)
    {
        if (!string.IsNullOrWhiteSpace(request.IdempotencyKey))
        {
            var existingOrder = await db.Orders
                .AsNoTracking()
                .FirstOrDefaultAsync(o => o.IdempotencyKey == request.IdempotencyKey.Trim(), ct);

            if (existingOrder != null)
                return await GetOrderByNumberAsync(existingOrder.OrderNumber, userId, isStaff: true, ct);
        }

        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            var isRelational = db.Database.IsRelational();
            var isSqlServer = db.Database.ProviderName?.Contains("SqlServer", StringComparison.OrdinalIgnoreCase) == true;
            await using var tx = isRelational ? await db.Database.BeginTransactionAsync(ct) : null;

            try
            {
                ShoppingCart? cart = null;
            if (userId.HasValue)
            {
                cart = await db.ShoppingCarts
                    .Include(c => c.Items)
                    .FirstOrDefaultAsync(c => c.UserId == userId.Value, ct);
            }
            else if (!string.IsNullOrWhiteSpace(request.GuestSessionId))
            {
                cart = await db.ShoppingCarts
                    .Include(c => c.Items)
                    .FirstOrDefaultAsync(c => c.UserId == null && c.GuestSessionId == request.GuestSessionId, ct);
            }

            if (cart is null || cart.Items.Count == 0)
                throw new BadRequestException("Your shopping cart is empty.", "EMPTY_CART");

            var shippingMethod = await db.ShippingMethods
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == request.ShippingMethodId && s.IsActive, ct)
                ?? throw new BadRequestException("Selected shipping method is invalid or unavailable.");

            var productIds = cart.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await db.Products
                .Include(p => p.Variants)
                .Include(p => p.ProductCategories)
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, ct);

            var orderNumber = GenerateOrderNumber();
            var order = new Order
            {
                OrderNumber = orderNumber,
                IdempotencyKey = string.IsNullOrWhiteSpace(request.IdempotencyKey) ? null : request.IdempotencyKey.Trim(),
                UserId = userId,
                CustomerEmail = request.CustomerEmail.Trim().ToLowerInvariant(),
                CustomerFullName = SlugHelper.SanitizePlainText(request.CustomerFullName),
                CustomerPhone = SlugHelper.SanitizePlainText(request.CustomerPhone),
                ShippingAddressLine1 = SlugHelper.SanitizePlainText(request.ShippingAddressLine1),
                ShippingAddressLine2 = string.IsNullOrWhiteSpace(request.ShippingAddressLine2) ? null : SlugHelper.SanitizePlainText(request.ShippingAddressLine2),
                ShippingCity = SlugHelper.SanitizePlainText(request.ShippingCity),
                ShippingState = SlugHelper.SanitizePlainText(request.ShippingState),
                ShippingPostalCode = SlugHelper.SanitizePlainText(request.ShippingPostalCode),
                ShippingCountry = SlugHelper.SanitizePlainText(request.ShippingCountry),
                ShippingMethodId = shippingMethod.Id,
                ShippingMethodName = shippingMethod.Name,
                OrderNotes = string.IsNullOrWhiteSpace(request.OrderNotes) ? null : SlugHelper.SanitizePlainText(request.OrderNotes),
                Status = OrderStatus.AwaitingPayment,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            var couponInput = new List<(Guid ProductId, IReadOnlyList<Guid> CategoryIds, decimal LineSubtotal)>();

            foreach (var cartItem in cart.Items)
            {
                if (!products.TryGetValue(cartItem.ProductId, out var product) || !product.IsActive)
                    throw new BadRequestException("One or more items in your cart are no longer available.", "PRODUCT_UNAVAILABLE");

                ProductVariant? variant = null;
                if (cartItem.ProductVariantId.HasValue)
                {
                    variant = product.Variants.FirstOrDefault(v => v.Id == cartItem.ProductVariantId.Value && v.IsActive)
                        ?? throw new BadRequestException($"Selected variant for '{product.Name}' is no longer available.");

                    if (variant.StockQuantity < cartItem.Quantity)
                        throw new BadRequestException($"Insufficient stock for '{product.Name} ({variant.Name})'. Available: {variant.StockQuantity}.", "INSUFFICIENT_STOCK");

                    variant.StockQuantity -= cartItem.Quantity;
                    if (!isSqlServer)
                        variant.RowVersion = Guid.NewGuid().ToByteArray();
                }

                if (product.StockQuantity < cartItem.Quantity)
                    throw new BadRequestException($"Insufficient stock for '{product.Name}'. Available: {product.StockQuantity}.", "INSUFFICIENT_STOCK");

                product.StockQuantity -= cartItem.Quantity;
                product.SoldCount += cartItem.Quantity;
                product.UpdatedAt = DateTime.UtcNow;
                if (!isSqlServer)
                    product.RowVersion = Guid.NewGuid().ToByteArray();

                var baseEffective = product.EffectivePrice;
                var unitPrice = variant != null
                    ? (variant.PriceOverride ?? (baseEffective + variant.PriceAdjustment))
                    : baseEffective;

                var lineTotal = unitPrice * cartItem.Quantity;

                order.Items.Add(new OrderItem
                {
                    OrderId = order.Id,
                    ProductId = product.Id,
                    ProductVariantId = variant?.Id,
                    ProductName = product.Name,
                    ProductSlug = product.Slug,
                    Sku = variant?.Sku ?? product.Sku,
                    VariantDescription = variant?.Name,
                    ImageUrl = product.PrimaryImageUrl,
                    UnitPrice = unitPrice,
                    Quantity = cartItem.Quantity,
                    TotalPrice = lineTotal
                });

                db.InventoryTransactions.Add(new InventoryTransaction
                {
                    ProductId = product.Id,
                    ProductVariantId = variant?.Id,
                    QuantityChange = -cartItem.Quantity,
                    StockAfter = variant?.StockQuantity ?? product.StockQuantity,
                    TransactionType = InventoryTransactionType.OrderReservation,
                    ReferenceOrderNumber = order.OrderNumber,
                    Note = $"Reserved for order {order.OrderNumber}",
                    PerformedByUserId = userId,
                    CreatedAt = DateTime.UtcNow
                });

                couponInput.Add((product.Id, product.ProductCategories.Select(pc => pc.CategoryId).ToList(), lineTotal));
            }

            var settingsDict = await db.SiteSettings
                .AsNoTracking()
                .ToDictionaryAsync(s => s.Key, s => s.Value, ct);

            var currency = settingsDict.GetValueOrDefault("CurrencyCode", "USD");
            var taxRate = decimal.TryParse(settingsDict.GetValueOrDefault("TaxRatePercent", "8.5"), CultureInfo.InvariantCulture, out var tr) ? tr : 8.5m;
            var globalFreeShipping = decimal.TryParse(settingsDict.GetValueOrDefault("FreeShippingThreshold", "250"), CultureInfo.InvariantCulture, out var gfs) ? gfs : 250m;

            order.Currency = currency;
            order.Subtotal = order.Items.Sum(i => i.TotalPrice);

            var effectiveCouponCode = !string.IsNullOrWhiteSpace(request.CouponCode)
                ? request.CouponCode.Trim().ToUpperInvariant()
                : cart.AppliedCouponCode;

            Coupon? appliedCouponEntity = null;
            if (!string.IsNullOrWhiteSpace(effectiveCouponCode))
            {
                var couponCheck = await couponService.ValidateCouponForItemsAsync(
                    effectiveCouponCode,
                    couponInput,
                    userId,
                    order.CustomerEmail,
                    ct);

                if (!couponCheck.IsValid)
                    throw new BadRequestException(couponCheck.ErrorMessage ?? "Invalid coupon code.", "INVALID_COUPON");

                order.DiscountAmount = couponCheck.DiscountAmount;
                order.CouponCode = couponCheck.Code;

                appliedCouponEntity = await db.Coupons.FirstAsync(c => c.Code == couponCheck.Code, ct);
                appliedCouponEntity.CurrentUsageCount += 1;
            }

            var discountedSubtotal = Math.Max(0m, order.Subtotal - order.DiscountAmount);
            var freeThreshold = shippingMethod.FreeShippingThreshold ?? globalFreeShipping;
            order.ShippingAmount = discountedSubtotal >= freeThreshold ? 0m : shippingMethod.BaseCost;
            order.TaxAmount = Math.Round(discountedSubtotal * (taxRate / 100m), 2, MidpointRounding.AwayFromZero);
            order.TotalAmount = discountedSubtotal + order.ShippingAmount + order.TaxAmount;

            order.StatusHistory.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                Status = OrderStatus.AwaitingPayment,
                Note = "Order created and awaiting payment verification.",
                ChangedByUserId = userId,
                ChangedByEmail = order.CustomerEmail,
                CreatedAt = DateTime.UtcNow
            });

            db.Orders.Add(order);

            if (appliedCouponEntity != null)
            {
                db.CouponUsages.Add(new CouponUsage
                {
                    CouponId = appliedCouponEntity.Id,
                    UserId = userId,
                    CustomerEmail = order.CustomerEmail,
                    OrderId = order.Id,
                    DiscountApplied = order.DiscountAmount,
                    UsedAt = DateTime.UtcNow
                });
            }

            await db.SaveChangesAsync(ct);

            var initResult = await paymentGateway.InitiatePaymentAsync(new PaymentInitiationRequest(
                order.Id,
                order.OrderNumber,
                order.TotalAmount,
                order.Currency,
                request.PaymentMethod,
                request.PaymentToken,
                order.CustomerEmail), ct);

            var verifyResult = await paymentGateway.VerifyPaymentAsync(new PaymentVerificationRequest(
                order.Id,
                initResult.ExternalPaymentId,
                initResult.VerificationSignature,
                request.PaymentToken), ct);

            if (!verifyResult.Succeeded)
            {
                if (tx != null)
                    await tx.RollbackAsync(ct);

                throw new BadRequestException(
                    verifyResult.FailureReason ?? "Payment could not be verified by the payment gateway.",
                    "PAYMENT_FAILED");
            }

            order.Status = OrderStatus.Paid;
            order.PaidAt = DateTime.UtcNow;
            order.UpdatedAt = DateTime.UtcNow;
            var paidHistory = new OrderStatusHistory
            {
                OrderId = order.Id,
                Status = OrderStatus.Paid,
                Note = $"Payment verified ({verifyResult.ExternalReference}).",
                ChangedByUserId = userId,
                ChangedByEmail = order.CustomerEmail,
                CreatedAt = DateTime.UtcNow
            };
            order.StatusHistory.Add(paidHistory);
            db.OrderStatusHistories.Add(paidHistory);

            if (request.SaveAddress && userId.HasValue)
            {
                var hasAddresses = await db.Addresses.AnyAsync(a => a.UserId == userId.Value, ct);
                db.Addresses.Add(new Address
                {
                    UserId = userId.Value,
                    Label = "Shipping",
                    FullName = order.CustomerFullName,
                    PhoneNumber = order.CustomerPhone,
                    Line1 = order.ShippingAddressLine1,
                    Line2 = order.ShippingAddressLine2,
                    City = order.ShippingCity,
                    State = order.ShippingState,
                    PostalCode = order.ShippingPostalCode,
                    Country = order.ShippingCountry,
                    IsDefaultShipping = !hasAddresses,
                    IsDefaultBilling = !hasAddresses,
                    CreatedAt = DateTime.UtcNow
                });
            }

            db.CartItems.RemoveRange(cart.Items);
            cart.AppliedCouponCode = null;
            cart.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync(ct);
            if (tx != null)
                await tx.CommitAsync(ct);

            await audit.LogAsync(
                "Order.PlacedAndPaid",
                "Order",
                order.OrderNumber,
                new { order.TotalAmount, order.Currency, ItemCount = order.Items.Count },
                userId,
                order.CustomerEmail,
                ipAddress,
                ct);

            return await GetOrderByNumberAsync(order.OrderNumber, userId, isStaff: true, ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            if (tx != null)
                await tx.RollbackAsync(ct);

            throw new ConflictException("Stock levels changed while processing your order. Please review your cart and submit again.");
        }
        });
    }

    public async Task<PagedResult<OrderDto>> GetUserOrdersAsync(Guid userId, int page = 1, int pageSize = 10, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var q = db.Orders
            .AsNoTracking()
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt);

        var total = await q.CountAsync(ct);
        var orders = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Include(o => o.Payment)
            .ToListAsync(ct);

        return new PagedResult<OrderDto>(orders.Select(MapOrder).ToList(), total, page, pageSize);
    }

    public async Task<OrderDto> GetOrderByNumberAsync(string orderNumber, Guid? userId, bool isStaff = false, CancellationToken ct = default)
    {
        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory.OrderBy(h => h.CreatedAt))
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber.Trim().ToUpperInvariant(), ct)
            ?? throw new NotFoundException($"Order '{orderNumber}' was not found.");

        if (!isStaff)
        {
            if (order.UserId.HasValue && (!userId.HasValue || order.UserId.Value != userId.Value))
                throw new ForbiddenAppException("You do not have permission to view this order.");
        }

        return MapOrder(order);
    }

    public async Task<OrderDto> TrackOrderAsync(TrackOrderRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.OrderNumber) || string.IsNullOrWhiteSpace(request.Email))
            throw new BadRequestException("Order number and email address are required.");

        var normalizedNum = request.OrderNumber.Trim().ToUpperInvariant();
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory.OrderBy(h => h.CreatedAt))
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.OrderNumber == normalizedNum && o.CustomerEmail.ToLower() == normalizedEmail, ct)
            ?? throw new NotFoundException("No matching order found for the provided order number and email address.");

        return MapOrder(order);
    }

    internal static OrderDto MapOrder(Order o) => new(
        o.Id,
        o.OrderNumber,
        o.UserId,
        o.CustomerEmail,
        o.CustomerFullName,
        o.CustomerPhone,
        o.ShippingAddressLine1,
        o.ShippingAddressLine2,
        o.ShippingCity,
        o.ShippingState,
        o.ShippingPostalCode,
        o.ShippingCountry,
        o.ShippingMethodName,
        o.CarrierName,
        o.TrackingNumber,
        o.Subtotal,
        o.DiscountAmount,
        o.ShippingAmount,
        o.TaxAmount,
        o.TotalAmount,
        o.CouponCode,
        o.Currency,
        o.OrderNotes,
        o.Status,
        o.Payment?.Status ?? PaymentStatus.Pending,
        o.Payment?.Provider,
        o.Payment?.PaymentMethod,
        o.CreatedAt,
        o.PaidAt,
        o.ShippedAt,
        o.DeliveredAt,
        o.Items.Select(i => new OrderItemDto(
            i.Id,
            i.ProductId,
            i.ProductVariantId,
            i.ProductName,
            i.ProductSlug,
            i.Sku,
            i.VariantDescription,
            i.ImageUrl,
            i.UnitPrice,
            i.Quantity,
            i.TotalPrice)).ToList(),
        o.StatusHistory.OrderBy(h => h.CreatedAt)
            .Select(h => new OrderStatusHistoryDto(h.Id, h.Status, h.Note, h.ChangedByEmail, h.CreatedAt))
            .ToList());

    private static string GenerateOrderNumber()
    {
        var suffix = RandomNumberGenerator.GetInt32(10000, 99999);
        return $"AUR-{DateTime.UtcNow:yyyyMMdd}-{suffix}";
    }
}
