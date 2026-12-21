using Microsoft.EntityFrameworkCore;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure.Services;

public class CouponService(StoreDbContext db, IAuditService audit) : ICouponService
{
    public async Task<CouponValidationResultDto> ValidateCouponForItemsAsync(
        string code,
        IReadOnlyList<(Guid ProductId, IReadOnlyList<Guid> CategoryIds, decimal LineSubtotal)> items,
        Guid? userId,
        string? customerEmail,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(code))
            return new CouponValidationResultDto(false, "Coupon code is required.", null, 0m);

        var normalizedCode = code.Trim().ToUpperInvariant();
        var coupon = await db.Coupons
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Code == normalizedCode, ct);

        if (coupon is null || !coupon.IsActive)
            return new CouponValidationResultDto(false, "Invalid or inactive coupon code.", null, 0m);

        var now = DateTime.UtcNow;
        if (coupon.StartsAt.HasValue && now < coupon.StartsAt.Value)
            return new CouponValidationResultDto(false, "This coupon is not active yet.", null, 0m);

        if (coupon.ExpiresAt.HasValue && now > coupon.ExpiresAt.Value)
            return new CouponValidationResultDto(false, "This coupon has expired.", null, 0m);

        if (coupon.UsageLimit.HasValue && coupon.CurrentUsageCount >= coupon.UsageLimit.Value)
            return new CouponValidationResultDto(false, "This coupon has reached its maximum usage limit.", null, 0m);

        if (coupon.PerCustomerLimit.HasValue && (userId.HasValue || !string.IsNullOrWhiteSpace(customerEmail)))
        {
            var normalizedEmail = customerEmail?.Trim().ToLowerInvariant();
            var usedByCustomer = await db.CouponUsages
                .AsNoTracking()
                .CountAsync(u =>
                    u.CouponId == coupon.Id &&
                    ((userId.HasValue && u.UserId == userId.Value) ||
                     (normalizedEmail != null && u.CustomerEmail.ToLower() == normalizedEmail)), ct);

            if (usedByCustomer >= coupon.PerCustomerLimit.Value)
                return new CouponValidationResultDto(false, "You have reached the per-customer usage limit for this coupon.", null, 0m);
        }

        var cartSubtotal = items.Sum(i => i.LineSubtotal);
        if (coupon.MinimumPurchaseAmount.HasValue && cartSubtotal < coupon.MinimumPurchaseAmount.Value)
            return new CouponValidationResultDto(
                false,
                $"Minimum order subtotal of {coupon.MinimumPurchaseAmount.Value:F2} is required for this coupon.",
                null,
                0m);

        var eligibleItems = items.AsEnumerable();
        if (coupon.ApplicableProductId.HasValue)
            eligibleItems = eligibleItems.Where(i => i.ProductId == coupon.ApplicableProductId.Value);

        if (coupon.ApplicableCategoryId.HasValue)
            eligibleItems = eligibleItems.Where(i => i.CategoryIds.Contains(coupon.ApplicableCategoryId.Value));

        var eligibleSubtotal = eligibleItems.Sum(i => i.LineSubtotal);
        if (eligibleSubtotal <= 0)
            return new CouponValidationResultDto(false, "No items in your cart qualify for this coupon.", null, 0m);

        var rawDiscount = coupon.DiscountType == DiscountType.Percentage
            ? Math.Round(eligibleSubtotal * (coupon.DiscountValue / 100m), 2, MidpointRounding.AwayFromZero)
            : coupon.DiscountValue;

        if (coupon.MaximumDiscountAmount.HasValue && rawDiscount > coupon.MaximumDiscountAmount.Value)
            rawDiscount = coupon.MaximumDiscountAmount.Value;

        var finalDiscount = Math.Min(rawDiscount, eligibleSubtotal);

        return new CouponValidationResultDto(true, null, coupon.Code, finalDiscount);
    }

    public async Task<IReadOnlyList<CouponDto>> GetAllCouponsAsync(CancellationToken ct = default)
    {
        return await db.Coupons
            .AsNoTracking()
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new CouponDto(
                c.Id,
                c.Code,
                c.Description,
                c.DiscountType,
                c.DiscountValue,
                c.MinimumPurchaseAmount,
                c.MaximumDiscountAmount,
                c.StartsAt,
                c.ExpiresAt,
                c.UsageLimit,
                c.CurrentUsageCount,
                c.PerCustomerLimit,
                c.ApplicableCategoryId,
                c.ApplicableCategory != null ? c.ApplicableCategory.Name : null,
                c.ApplicableProductId,
                c.ApplicableProduct != null ? c.ApplicableProduct.Name : null,
                c.IsActive,
                c.CreatedAt))
            .ToListAsync(ct);
    }

    public async Task<CouponDto> CreateCouponAsync(UpsertCouponRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var code = request.Code.Trim().ToUpperInvariant();
        if (await db.Coupons.AnyAsync(c => c.Code == code, ct))
            throw new ConflictException($"Coupon code '{code}' already exists.");

        var coupon = new Coupon
        {
            Code = code,
            Description = SlugHelper.SanitizePlainText(request.Description),
            DiscountType = request.DiscountType,
            DiscountValue = request.DiscountValue,
            MinimumPurchaseAmount = request.MinimumPurchaseAmount,
            MaximumDiscountAmount = request.MaximumDiscountAmount,
            StartsAt = request.StartsAt,
            ExpiresAt = request.ExpiresAt,
            UsageLimit = request.UsageLimit,
            PerCustomerLimit = request.PerCustomerLimit,
            ApplicableCategoryId = request.ApplicableCategoryId,
            ApplicableProductId = request.ApplicableProductId,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow
        };

        db.Coupons.Add(coupon);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Coupon.Created", "Coupon", coupon.Id.ToString(), new { coupon.Code, coupon.DiscountType, coupon.DiscountValue }, adminUserId, adminEmail, null, ct);

        return (await GetAllCouponsAsync(ct)).First(x => x.Id == coupon.Id);
    }

    public async Task<CouponDto> UpdateCouponAsync(Guid id, UpsertCouponRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Coupon not found.");

        var code = request.Code.Trim().ToUpperInvariant();
        if (await db.Coupons.AnyAsync(c => c.Id != id && c.Code == code, ct))
            throw new ConflictException($"Coupon code '{code}' already exists.");

        coupon.Code = code;
        coupon.Description = SlugHelper.SanitizePlainText(request.Description);
        coupon.DiscountType = request.DiscountType;
        coupon.DiscountValue = request.DiscountValue;
        coupon.MinimumPurchaseAmount = request.MinimumPurchaseAmount;
        coupon.MaximumDiscountAmount = request.MaximumDiscountAmount;
        coupon.StartsAt = request.StartsAt;
        coupon.ExpiresAt = request.ExpiresAt;
        coupon.UsageLimit = request.UsageLimit;
        coupon.PerCustomerLimit = request.PerCustomerLimit;
        coupon.ApplicableCategoryId = request.ApplicableCategoryId;
        coupon.ApplicableProductId = request.ApplicableProductId;
        coupon.IsActive = request.IsActive;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Coupon.Updated", "Coupon", coupon.Id.ToString(), new { coupon.Code, coupon.IsActive }, adminUserId, adminEmail, null, ct);

        return (await GetAllCouponsAsync(ct)).First(x => x.Id == coupon.Id);
    }

    public async Task DeleteCouponAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Coupon not found.");

        var used = await db.CouponUsages.AnyAsync(u => u.CouponId == id, ct);
        if (used)
        {
            coupon.IsActive = false;
            await db.SaveChangesAsync(ct);
            await audit.LogAsync("Coupon.Deactivated", "Coupon", id.ToString(), new { coupon.Code }, adminUserId, adminEmail, null, ct);
            return;
        }

        db.Coupons.Remove(coupon);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Coupon.Deleted", "Coupon", id.ToString(), new { coupon.Code }, adminUserId, adminEmail, null, ct);
    }
}

public class CartService(StoreDbContext db, ICouponService couponService) : ICartService
{
    public async Task<CartDto> GetCartAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, guestSessionId, createIfMissing: false, ct);
        if (cart is null)
        {
            var settings = await GetFinancialSettingsAsync(ct);
            return new CartDto(Guid.Empty, [], 0, 0m, null, 0m, 0m, 0m, 0m, settings.Currency);
        }

        return await BuildCartDtoAsync(cart, userId, ct);
    }

    public async Task<CartDto> AddItemAsync(Guid? userId, AddToCartRequest request, CancellationToken ct = default)
    {
        if (request.Quantity <= 0)
            throw new BadRequestException("Quantity must be at least 1.");

        var product = await db.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive, ct)
            ?? throw new NotFoundException("Product is unavailable.");

        ProductVariant? variant = null;
        if (request.ProductVariantId.HasValue)
        {
            variant = product.Variants.FirstOrDefault(v => v.Id == request.ProductVariantId.Value && v.IsActive)
                ?? throw new BadRequestException("Selected product variant is unavailable.");
        }
        else if (product.Variants.Any(v => v.IsActive))
        {
            // Auto-select default active in-stock variant if caller omitted variant ID
            variant = product.Variants.FirstOrDefault(v => v.IsActive && v.StockQuantity > 0)
                ?? product.Variants.First(v => v.IsActive);
        }

        var availableStock = variant?.StockQuantity ?? product.StockQuantity;
        if (availableStock <= 0)
            throw new BadRequestException("This product is currently out of stock.", "OUT_OF_STOCK");

        var cart = await FindOrCreateCartAsync(userId, request.GuestSessionId, createIfMissing: true, ct);
        var existingItem = cart!.Items.FirstOrDefault(i => i.ProductId == product.Id && i.ProductVariantId == variant?.Id);

        var newQty = (existingItem?.Quantity ?? 0) + request.Quantity;
        if (newQty > availableStock)
            throw new BadRequestException($"Only {availableStock} unit(s) available in stock.", "INSUFFICIENT_STOCK");

        if (existingItem != null)
        {
            existingItem.Quantity = newQty;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            var newItem = new CartItem
            {
                ShoppingCartId = cart.Id,
                ProductId = product.Id,
                ProductVariantId = variant?.Id,
                Quantity = request.Quantity,
                AddedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            cart.Items.Add(newItem);
            db.CartItems.Add(newItem);
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        return await BuildCartDtoAsync(cart, userId, ct);
    }

    public async Task<CartDto> UpdateItemQuantityAsync(Guid? userId, Guid cartItemId, UpdateCartItemRequest request, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, request.GuestSessionId, createIfMissing: false, ct)
            ?? throw new NotFoundException("Shopping cart not found.");

        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId)
            ?? throw new NotFoundException("Cart item not found.");

        if (request.Quantity <= 0)
        {
            db.CartItems.Remove(item);
            cart.Items.Remove(item);
        }
        else
        {
            var product = await db.Products
                .AsNoTracking()
                .Include(p => p.Variants)
                .FirstOrDefaultAsync(p => p.Id == item.ProductId && p.IsActive, ct)
                ?? throw new BadRequestException("Product is no longer available.");

            var availableStock = item.ProductVariantId.HasValue
                ? (product.Variants.FirstOrDefault(v => v.Id == item.ProductVariantId.Value && v.IsActive)?.StockQuantity ?? 0)
                : product.StockQuantity;

            if (request.Quantity > availableStock)
                throw new BadRequestException($"Only {availableStock} unit(s) available in stock.", "INSUFFICIENT_STOCK");

            item.Quantity = request.Quantity;
            item.UpdatedAt = DateTime.UtcNow;
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await BuildCartDtoAsync(cart, userId, ct);
    }

    public async Task<CartDto> RemoveItemAsync(Guid? userId, string? guestSessionId, Guid cartItemId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, guestSessionId, createIfMissing: false, ct)
            ?? throw new NotFoundException("Shopping cart not found.");

        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId);
        if (item != null)
        {
            db.CartItems.Remove(item);
            cart.Items.Remove(item);
            cart.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }

        return await BuildCartDtoAsync(cart, userId, ct);
    }

    public async Task<CartDto> ClearCartAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, guestSessionId, createIfMissing: false, ct);
        if (cart != null)
        {
            db.CartItems.RemoveRange(cart.Items);
            cart.Items.Clear();
            cart.AppliedCouponCode = null;
            cart.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            return await BuildCartDtoAsync(cart, userId, ct);
        }

        var settings = await GetFinancialSettingsAsync(ct);
        return new CartDto(Guid.Empty, [], 0, 0m, null, 0m, 0m, 0m, 0m, settings.Currency);
    }

    public async Task<CartDto> ApplyCouponAsync(Guid? userId, ApplyCouponRequest request, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, request.GuestSessionId, createIfMissing: false, ct)
            ?? throw new BadRequestException("Your shopping cart is empty.");

        if (cart.Items.Count == 0)
            throw new BadRequestException("Add items to your cart before applying a coupon.");

        cart.AppliedCouponCode = request.Code.Trim().ToUpperInvariant();
        var dto = await BuildCartDtoAsync(cart, userId, ct, throwOnInvalidCoupon: true);

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return dto;
    }

    public async Task<CartDto> RemoveCouponAsync(Guid? userId, string? guestSessionId, CancellationToken ct = default)
    {
        var cart = await FindOrCreateCartAsync(userId, guestSessionId, createIfMissing: false, ct);
        if (cart is null)
        {
            var settings = await GetFinancialSettingsAsync(ct);
            return new CartDto(Guid.Empty, [], 0, 0m, null, 0m, 0m, 0m, 0m, settings.Currency);
        }

        cart.AppliedCouponCode = null;
        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return await BuildCartDtoAsync(cart, userId, ct);
    }

    public async Task MergeGuestCartAsync(Guid userId, string guestSessionId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(guestSessionId))
            return;

        var guestCart = await db.ShoppingCarts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == null && c.GuestSessionId == guestSessionId, ct);

        if (guestCart is null || guestCart.Items.Count == 0)
            return;

        var userCart = await FindOrCreateCartAsync(userId, null, createIfMissing: true, ct);

        foreach (var gItem in guestCart.Items)
        {
            var product = await db.Products
                .AsNoTracking()
                .Include(p => p.Variants)
                .FirstOrDefaultAsync(p => p.Id == gItem.ProductId && p.IsActive, ct);

            if (product is null) continue;

            var maxStock = gItem.ProductVariantId.HasValue
                ? (product.Variants.FirstOrDefault(v => v.Id == gItem.ProductVariantId.Value && v.IsActive)?.StockQuantity ?? 0)
                : product.StockQuantity;

            if (maxStock <= 0) continue;

            var existing = userCart!.Items.FirstOrDefault(i => i.ProductId == gItem.ProductId && i.ProductVariantId == gItem.ProductVariantId);
            if (existing != null)
            {
                existing.Quantity = Math.Min(maxStock, existing.Quantity + gItem.Quantity);
                existing.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                var mergedItem = new CartItem
                {
                    ShoppingCartId = userCart.Id,
                    ProductId = gItem.ProductId,
                    ProductVariantId = gItem.ProductVariantId,
                    Quantity = Math.Min(maxStock, gItem.Quantity),
                    AddedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                userCart.Items.Add(mergedItem);
                db.CartItems.Add(mergedItem);
            }
        }

        if (string.IsNullOrWhiteSpace(userCart!.AppliedCouponCode) && !string.IsNullOrWhiteSpace(guestCart.AppliedCouponCode))
            userCart.AppliedCouponCode = guestCart.AppliedCouponCode;

        db.ShoppingCarts.Remove(guestCart);
        await db.SaveChangesAsync(ct);
    }

    // Wishlist
    public async Task<IReadOnlyList<WishlistItemDto>> GetWishlistAsync(Guid userId, CancellationToken ct = default)
    {
        var wishlist = await db.Wishlists
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.UserId == userId, ct);

        if (wishlist is null)
            return [];

        return await db.WishlistItems
            .AsNoTracking()
            .Where(wi => wi.WishlistId == wishlist.Id && wi.Product.IsActive)
            .OrderByDescending(wi => wi.AddedAt)
            .Select(wi => new WishlistItemDto(
                wi.Id,
                wi.ProductId,
                wi.AddedAt,
                new ProductSummaryDto(
                    wi.Product.Id,
                    wi.Product.Name,
                    wi.Product.NameFa,
                    wi.Product.Slug,
                    wi.Product.Sku,
                    wi.Product.ShortDescription,
                    wi.Product.ShortDescriptionFa,
                    wi.Product.Price,
                    wi.Product.DiscountedPrice,
                    wi.Product.DiscountedPrice != null && wi.Product.DiscountedPrice > 0 && wi.Product.DiscountedPrice < wi.Product.Price
                        ? wi.Product.DiscountedPrice.Value
                        : wi.Product.Price,
                    wi.Product.StockQuantity,
                    wi.Product.LowStockThreshold,
                    wi.Product.StockQuantity > 0,
                    wi.Product.StockQuantity > 0 && wi.Product.StockQuantity <= wi.Product.LowStockThreshold,
                    wi.Product.PrimaryImageUrl,
                    null,
                    wi.Product.BrandId,
                    wi.Product.Brand != null ? wi.Product.Brand.Name : null,
                    wi.Product.Brand != null ? wi.Product.Brand.Slug : null,
                    wi.Product.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.Name).FirstOrDefault(),
                    wi.Product.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.NameFa).FirstOrDefault(),
                    wi.Product.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.Slug).FirstOrDefault(),
                    wi.Product.IsFeatured,
                    wi.Product.IsBestSeller,
                    wi.Product.IsTrending,
                    wi.Product.IsSpecialOffer,
                    wi.Product.IsActive,
                    wi.Product.AverageRating,
                    wi.Product.ReviewCount,
                    wi.Product.SoldCount,
                    wi.Product.CreatedAt)))
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<WishlistItemDto>> AddToWishlistAsync(Guid userId, Guid productId, CancellationToken ct = default)
    {
        var exists = await db.Products.AnyAsync(p => p.Id == productId && p.IsActive, ct);
        if (!exists)
            throw new NotFoundException("Product not found.");

        var wishlist = await db.Wishlists
            .Include(w => w.Items)
            .FirstOrDefaultAsync(w => w.UserId == userId, ct);

        if (wishlist is null)
        {
            wishlist = new Wishlist { UserId = userId };
            db.Wishlists.Add(wishlist);
        }

        if (!wishlist.Items.Any(i => i.ProductId == productId))
        {
            var newWlItem = new WishlistItem
            {
                WishlistId = wishlist.Id,
                ProductId = productId,
                AddedAt = DateTime.UtcNow
            };
            wishlist.Items.Add(newWlItem);
            db.WishlistItems.Add(newWlItem);
            wishlist.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }

        return await GetWishlistAsync(userId, ct);
    }

    public async Task<IReadOnlyList<WishlistItemDto>> RemoveFromWishlistAsync(Guid userId, Guid productId, CancellationToken ct = default)
    {
        var wishlist = await db.Wishlists
            .Include(w => w.Items)
            .FirstOrDefaultAsync(w => w.UserId == userId, ct);

        var item = wishlist?.Items.FirstOrDefault(i => i.ProductId == productId);
        if (item != null)
        {
            db.WishlistItems.Remove(item);
            await db.SaveChangesAsync(ct);
        }

        return await GetWishlistAsync(userId, ct);
    }

    public async Task<CartDto> MoveWishlistItemToCartAsync(Guid userId, Guid productId, CancellationToken ct = default)
    {
        var cartDto = await AddItemAsync(userId, new AddToCartRequest(productId, null, 1, null), ct);
        await RemoveFromWishlistAsync(userId, productId, ct);
        return cartDto;
    }

    // Helpers
    private async Task<ShoppingCart?> FindOrCreateCartAsync(Guid? userId, string? guestSessionId, bool createIfMissing, CancellationToken ct)
    {
        ShoppingCart? cart = null;
        if (userId.HasValue)
        {
            cart = await db.ShoppingCarts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.UserId == userId.Value, ct);
        }
        else if (!string.IsNullOrWhiteSpace(guestSessionId))
        {
            cart = await db.ShoppingCarts
                .Include(c => c.Items)
                .FirstOrDefaultAsync(c => c.UserId == null && c.GuestSessionId == guestSessionId, ct);
        }

        if (cart is null && createIfMissing)
        {
            if (!userId.HasValue && string.IsNullOrWhiteSpace(guestSessionId))
                throw new BadRequestException("Either authenticated user or guestSessionId is required.");

            cart = new ShoppingCart
            {
                UserId = userId,
                GuestSessionId = userId.HasValue ? null : guestSessionId,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            db.ShoppingCarts.Add(cart);
            await db.SaveChangesAsync(ct);
        }

        return cart;
    }

    private async Task<CartDto> BuildCartDtoAsync(ShoppingCart cart, Guid? userId, CancellationToken ct, bool throwOnInvalidCoupon = false)
    {
        var settings = await GetFinancialSettingsAsync(ct);
        if (cart.Items.Count == 0)
            return new CartDto(cart.Id, [], 0, 0m, null, 0m, 0m, 0m, 0m, settings.Currency);

        var productIds = cart.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await db.Products
            .AsNoTracking()
            .Include(p => p.Variants)
            .Include(p => p.ProductCategories)
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, ct);

        var itemDtos = new List<CartItemDto>();
        var couponInput = new List<(Guid ProductId, IReadOnlyList<Guid> CategoryIds, decimal LineSubtotal)>();

        foreach (var item in cart.Items.OrderBy(i => i.AddedAt))
        {
            if (!products.TryGetValue(item.ProductId, out var product) || !product.IsActive)
                continue;

            var variant = item.ProductVariantId.HasValue
                ? product.Variants.FirstOrDefault(v => v.Id == item.ProductVariantId.Value && v.IsActive)
                : null;

            var baseEffective = product.EffectivePrice;
            var unitPrice = variant != null
                ? (variant.PriceOverride ?? (baseEffective + variant.PriceAdjustment))
                : baseEffective;

            var originalUnit = variant != null
                ? (variant.PriceOverride ?? (product.Price + variant.PriceAdjustment))
                : product.Price;

            var availableStock = variant?.StockQuantity ?? product.StockQuantity;
            var sku = variant?.Sku ?? product.Sku;
            var lineTotal = unitPrice * item.Quantity;

            itemDtos.Add(new CartItemDto(
                item.Id,
                product.Id,
                variant?.Id,
                product.Name,
                product.NameFa,
                product.Slug,
                sku,
                variant?.Name,
                product.PrimaryImageUrl,
                unitPrice,
                originalUnit,
                item.Quantity,
                availableStock,
                lineTotal));

            couponInput.Add((product.Id, product.ProductCategories.Select(pc => pc.CategoryId).ToList(), lineTotal));
        }

        var subtotal = itemDtos.Sum(i => i.LineTotal);
        var discount = 0m;
        string? appliedCode = null;

        if (!string.IsNullOrWhiteSpace(cart.AppliedCouponCode))
        {
            string? userEmail = null;
            if (userId.HasValue)
                userEmail = await db.Users.AsNoTracking().Where(u => u.Id == userId.Value).Select(u => u.Email).FirstOrDefaultAsync(ct);

            var couponCheck = await couponService.ValidateCouponForItemsAsync(cart.AppliedCouponCode, couponInput, userId, userEmail, ct);
            if (couponCheck.IsValid)
            {
                discount = couponCheck.DiscountAmount;
                appliedCode = couponCheck.Code;
            }
            else if (throwOnInvalidCoupon)
            {
                cart.AppliedCouponCode = null;
                throw new BadRequestException(couponCheck.ErrorMessage ?? "Coupon is not valid.");
            }
            else
            {
                cart.AppliedCouponCode = null;
            }
        }

        var discountedSubtotal = Math.Max(0m, subtotal - discount);
        var estimatedShipping = subtotal == 0m
            ? 0m
            : (discountedSubtotal >= settings.FreeShippingThreshold ? 0m : settings.DefaultShippingFee);
        var estimatedTax = Math.Round(discountedSubtotal * (settings.TaxRatePercent / 100m), 2, MidpointRounding.AwayFromZero);
        var finalTotal = discountedSubtotal + estimatedShipping + estimatedTax;

        return new CartDto(
            cart.Id,
            itemDtos,
            itemDtos.Sum(i => i.Quantity),
            subtotal,
            appliedCode,
            discount,
            estimatedShipping,
            estimatedTax,
            finalTotal,
            settings.Currency);
    }

    private async Task<(string Currency, decimal TaxRatePercent, decimal FreeShippingThreshold, decimal DefaultShippingFee)> GetFinancialSettingsAsync(CancellationToken ct)
    {
        var dict = await db.SiteSettings
            .AsNoTracking()
            .Where(s => s.Group == "Currency" || s.Group == "Tax" || s.Group == "Shipping")
            .ToDictionaryAsync(s => s.Key, s => s.Value, ct);

        var currency = dict.GetValueOrDefault("CurrencyCode", "USD");
        var taxRate = decimal.TryParse(dict.GetValueOrDefault("TaxRatePercent", "8.5"), System.Globalization.CultureInfo.InvariantCulture, out var tr) ? tr : 8.5m;
        var freeThreshold = decimal.TryParse(dict.GetValueOrDefault("FreeShippingThreshold", "250"), System.Globalization.CultureInfo.InvariantCulture, out var ft) ? ft : 250m;
        var defaultShip = decimal.TryParse(dict.GetValueOrDefault("DefaultShippingFee", "18"), System.Globalization.CultureInfo.InvariantCulture, out var ds) ? ds : 18m;

        return (currency, taxRate, freeThreshold, defaultShip);
    }
}
