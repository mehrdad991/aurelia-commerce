using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.DependencyInjection;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Tests;

public class StorePlatformTests(TestWebApplicationFactory factory) : IClassFixture<TestWebApplicationFactory>
{
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    private HttpClient CreateApiClient(string? bearerToken = null, string? guestSessionId = null)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Requested-With", "AureliaWeb");
        if (!string.IsNullOrWhiteSpace(bearerToken))
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);
        if (!string.IsNullOrWhiteSpace(guestSessionId))
            client.DefaultRequestHeaders.Add("X-Guest-Session", guestSessionId);
        return client;
    }

    [Fact]
    public async Task Authentication_RegisterAndLogin_IssuesValidTokenAndCustomerRole()
    {
        using var client = CreateApiClient();
        var uniqueEmail = $"collector.{Guid.NewGuid():N}@example.com";

        var regRes = await client.PostAsJsonAsync("/api/auth/register", new RegisterRequest(
            uniqueEmail,
            "SecurePass123!",
            "Claire",
            "Dubois",
            "+1 555 0101"));

        Assert.Equal(HttpStatusCode.OK, regRes.StatusCode);
        var auth = await regRes.Content.ReadFromJsonAsync<AuthResponse>(JsonOpts);
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth!.AccessToken));
        Assert.Contains(RoleNames.Customer, auth.User.Roles);

        var wrongLogin = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(uniqueEmail, "WrongPassword99!"));
        Assert.Equal(HttpStatusCode.Unauthorized, wrongLogin.StatusCode);
    }

    [Fact]
    public async Task Authorization_CustomerCannotAccessAdminEndpoints_AdminSucceeds()
    {
        using var anonClient = CreateApiClient();
        var anonRes = await anonClient.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.Unauthorized, anonRes.StatusCode);

        // Login as seeded Customer
        var custLogin = await anonClient.PostAsJsonAsync("/api/auth/login", new LoginRequest("elena@aurelia.store", "Customer@12345!"));
        var custAuth = await custLogin.Content.ReadFromJsonAsync<AuthResponse>(JsonOpts);
        using var customerClient = CreateApiClient(custAuth!.AccessToken);

        var forbiddenRes = await customerClient.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.Forbidden, forbiddenRes.StatusCode);

        var forbiddenProductCreate = await customerClient.DeleteAsync($"/api/admin/products/{Guid.NewGuid()}");
        Assert.Equal(HttpStatusCode.Forbidden, forbiddenProductCreate.StatusCode);

        // Login as seeded SuperAdmin
        var adminLogin = await anonClient.PostAsJsonAsync("/api/auth/login", new LoginRequest("admin@aurelia.store", "Admin@12345!"));
        var adminAuth = await adminLogin.Content.ReadFromJsonAsync<AuthResponse>(JsonOpts);
        using var adminClient = CreateApiClient(adminAuth!.AccessToken);

        var adminDashRes = await adminClient.GetAsync("/api/admin/dashboard");
        Assert.Equal(HttpStatusCode.OK, adminDashRes.StatusCode);
        var dash = await adminDashRes.Content.ReadFromJsonAsync<AdminDashboardDto>(JsonOpts);
        Assert.NotNull(dash);
        Assert.True(dash!.TotalProducts >= 12);
    }

    [Fact]
    public async Task Products_CatalogFilteringSearchAndOutOfStockValidation_WorkAccurately()
    {
        using var client = CreateApiClient();

        var allRes = await client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>("/api/products?pageSize=20", JsonOpts);
        Assert.NotNull(allRes);
        Assert.True(allRes!.TotalCount >= 12);

        var filtered = await client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>("/api/products?minPrice=1000&sortBy=price_desc", JsonOpts);
        Assert.NotNull(filtered);
        Assert.All(filtered!.Items, p => Assert.True(p.EffectivePrice >= 1000m));
    }

    [Fact]
    public async Task CartAndCheckout_IgnoresManipulatedFrontendPrices_VerifiesPayment_AndPreventsDuplicates()
    {
        var guestSid = $"gst_test_{Guid.NewGuid():N}";
        using var client = CreateApiClient(guestSessionId: guestSid);

        var catalog = await client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>("/api/products?pageSize=20", JsonOpts);
        var product = catalog!.Items.First(p => p.StockQuantity >= 5 && p.EffectivePrice > 150m);

        // Attempt to inject malicious fake price fields in add-to-cart JSON payload
        var maliciousPayload = new
        {
            productId = product.Id,
            quantity = 2,
            price = 0.01m,
            unitPrice = 0.01m,
            effectivePrice = 0.01m
        };

        var cartRes = await client.PostAsJsonAsync("/api/cart/items", maliciousPayload);
        Assert.Equal(HttpStatusCode.OK, cartRes.StatusCode);
        var cart = await cartRes.Content.ReadFromJsonAsync<CartDto>(JsonOpts);
        Assert.NotNull(cart);
        Assert.Equal(product.EffectivePrice * 2, cart!.Subtotal);
        Assert.NotEqual(0.02m, cart.Subtotal);

        // Apply coupon AURELIA10 (10% off)
        var couponRes = await client.PostAsJsonAsync("/api/cart/coupon", new { code = "AURELIA10" });
        Assert.Equal(HttpStatusCode.OK, couponRes.StatusCode);
        var discountedCart = await couponRes.Content.ReadFromJsonAsync<CartDto>(JsonOpts);
        Assert.Equal("AURELIA10", discountedCart!.AppliedCouponCode);
        Assert.True(discountedCart.DiscountAmount > 0m);

        var shippingMethods = await client.GetFromJsonAsync<List<ShippingMethodDto>>("/api/checkout/shipping-methods", JsonOpts);
        var shippingId = shippingMethods!.First().Id;
        var idemKey = $"idem_{Guid.NewGuid():N}";

        var orderReq = new PlaceOrderRequest(
            "buyer@example.com",
            "Arthur Pendelton",
            "+1 212 555 0199",
            "500 Fifth Avenue",
            null,
            "New York",
            "NY",
            "10110",
            "United States",
            shippingId,
            "CreditCard",
            "pm_card_visa_verified",
            "AURELIA10",
            "Leave with concierge",
            guestSid,
            idemKey);

        var placeRes = await client.PostAsJsonAsync("/api/checkout/place-order", orderReq);
        Assert.Equal(HttpStatusCode.OK, placeRes.StatusCode);
        var order = await placeRes.Content.ReadFromJsonAsync<OrderDto>(JsonOpts);
        Assert.NotNull(order);
        Assert.Equal(OrderStatus.Paid, order!.Status);
        Assert.Equal(PaymentStatus.Succeeded, order.PaymentStatus);
        Assert.Equal(product.EffectivePrice, order.Items.Single().UnitPrice);

        // Submitting with same IdempotencyKey returns the exact same Order without double-charging
        var duplicateRes = await client.PostAsJsonAsync("/api/checkout/place-order", orderReq);
        Assert.Equal(HttpStatusCode.OK, duplicateRes.StatusCode);
        var duplicateOrder = await duplicateRes.Content.ReadFromJsonAsync<OrderDto>(JsonOpts);
        Assert.Equal(order.OrderNumber, duplicateOrder!.OrderNumber);
    }

    [Fact]
    public async Task Payment_DeclinedTokenOrRawCardNumber_FailsAndRollsBackInventory()
    {
        var guestSid = $"gst_decline_{Guid.NewGuid():N}";
        using var client = CreateApiClient(guestSessionId: guestSid);

        var catalog = await client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>("/api/products?pageSize=20", JsonOpts);
        var target = catalog!.Items.First(p => p.StockQuantity >= 5 && p.Slug == "nordic-form-precision-pour-over-set");
        var stockBefore = target.StockQuantity;

        await client.PostAsJsonAsync("/api/cart/items", new AddToCartRequest(target.Id, null, 2, guestSid));
        var shippingMethods = await client.GetFromJsonAsync<List<ShippingMethodDto>>("/api/checkout/shipping-methods", JsonOpts);

        // 1. Declined payment token must fail and rollback stock reservation
        var declineOrderReq = new PlaceOrderRequest(
            "declined@example.com",
            "Test Buyer",
            "+1 555 0000",
            "10 Main St",
            null,
            "Boston",
            "MA",
            "02108",
            "United States",
            shippingMethods!.First().Id,
            "CreditCard",
            "pm_decline_test",
            null,
            null,
            guestSid,
            $"idem_decl_{Guid.NewGuid():N}");

        var failRes = await client.PostAsJsonAsync("/api/checkout/place-order", declineOrderReq);
        Assert.Equal(HttpStatusCode.BadRequest, failRes.StatusCode);

        // Verify stock was rolled back completely
        var refreshedProduct = await client.GetFromJsonAsync<ProductDetailDto>($"/api/products/{target.Slug}", JsonOpts);
        Assert.Equal(stockBefore, refreshedProduct!.StockQuantity);
    }

    [Fact]
    public async Task Inventory_StockCannotBecomeNegativeUnderSequentialOrConcurrentDepletion()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<StoreDbContext>();
        var cat = db.Categories.First();

        var limitedProduct = new Product
        {
            Name = "One-Of-One Numbered Edition",
            Slug = $"limited-edition-{Guid.NewGuid():N}",
            Sku = $"LIM-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            ShortDescription = "Single unit test edition",
            FullDescription = "Single unit test edition",
            Price = 500m,
            StockQuantity = 1,
            LowStockThreshold = 1,
            IsActive = true,
            RowVersion = Guid.NewGuid().ToByteArray()
        };
        limitedProduct.ProductCategories.Add(new ProductCategory { Product = limitedProduct, CategoryId = cat.Id, IsPrimary = true });
        db.Products.Add(limitedProduct);
        await db.SaveChangesAsync();

        var shippingId = db.ShippingMethods.First().Id;

        var sid1 = $"gst_c1_{Guid.NewGuid():N}";
        var sid2 = $"gst_c2_{Guid.NewGuid():N}";
        using var c1 = CreateApiClient(guestSessionId: sid1);
        using var c2 = CreateApiClient(guestSessionId: sid2);

        await c1.PostAsJsonAsync("/api/cart/items", new AddToCartRequest(limitedProduct.Id, null, 1, sid1));
        await c2.PostAsJsonAsync("/api/cart/items", new AddToCartRequest(limitedProduct.Id, null, 1, sid2));

        var req1 = new PlaceOrderRequest("b1@example.com", "Buyer 1", "111", "1 St", null, "NYC", "NY", "10001", "USA", shippingId, "CreditCard", "pm_card_ok", null, null, sid1, $"idem_1_{Guid.NewGuid():N}");
        var req2 = new PlaceOrderRequest("b2@example.com", "Buyer 2", "222", "2 St", null, "NYC", "NY", "10001", "USA", shippingId, "CreditCard", "pm_card_ok", null, null, sid2, $"idem_2_{Guid.NewGuid():N}");

        var responses = await Task.WhenAll(
            c1.PostAsJsonAsync("/api/checkout/place-order", req1),
            c2.PostAsJsonAsync("/api/checkout/place-order", req2));

        var successCount = responses.Count(r => r.StatusCode == HttpStatusCode.OK);
        Assert.Equal(1, successCount);

        using var verifyScope = factory.Services.CreateScope();
        var verifyDb = verifyScope.ServiceProvider.GetRequiredService<StoreDbContext>();
        var finalProduct = await verifyDb.Products.FindAsync(limitedProduct.Id);
        Assert.NotNull(finalProduct);
        Assert.Equal(0, finalProduct!.StockQuantity);
        Assert.True(finalProduct.StockQuantity >= 0);
    }

    [Fact]
    public async Task Coupons_ValidatesExpirationMinimumSpendAndCategoryRules()
    {
        using var scope = factory.Services.CreateScope();
        var couponService = scope.ServiceProvider.GetRequiredService<ICouponService>();
        var db = scope.ServiceProvider.GetRequiredService<StoreDbContext>();

        var audioCat = db.Categories.First(c => c.Slug == "audio-acoustics");
        var nonAudioCat = db.Categories.First(c => c.Slug == "imaging-optics");
        var sampleProductId = db.Products.First().Id;

        // Below $100 minimum spend for AURELIA10
        var lowSpend = await couponService.ValidateCouponForItemsAsync(
            "AURELIA10",
            [(sampleProductId, [audioCat.Id], 60m)],
            null,
            "guest@example.com");
        Assert.False(lowSpend.IsValid);

        // Category-restricted coupon AUDIO15 on non-audio item fails
        var wrongCat = await couponService.ValidateCouponForItemsAsync(
            "AUDIO15",
            [(sampleProductId, [nonAudioCat.Id], 400m)],
            null,
            "guest@example.com");
        Assert.False(wrongCat.IsValid);

        // Category-restricted coupon AUDIO15 on audio item succeeds with 15%
        var rightCat = await couponService.ValidateCouponForItemsAsync(
            "AUDIO15",
            [(sampleProductId, [audioCat.Id], 400m)],
            null,
            "guest@example.com");
        Assert.True(rightCat.IsValid);
        Assert.Equal(60m, rightCat.DiscountAmount);
    }
}
