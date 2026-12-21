using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.DTOs;
using Store.Application.Interfaces;

namespace Store.API.Controllers;

[ApiController]
[Route("api")]
public class CartAndWishlistController(ICartService cartService, IServiceProvider services) : ControllerBase
{
    [HttpGet("cart")]
    public async Task<ActionResult<CartDto>> GetCart([FromQuery] string? guestSessionId, CancellationToken ct)
        => Ok(await cartService.GetCartAsync(this.TryGetUserId(), this.ResolveGuestSessionId(guestSessionId), ct));

    [HttpPost("cart/items")]
    public async Task<ActionResult<CartDto>> AddItem([FromBody] AddToCartRequest request, CancellationToken ct)
    {
        var resolved = request with { GuestSessionId = this.ResolveGuestSessionId(request.GuestSessionId) };
        await services.ValidateModelAsync(resolved, ct);
        return Ok(await cartService.AddItemAsync(this.TryGetUserId(), resolved, ct));
    }

    [HttpPut("cart/items/{itemId:guid}")]
    public async Task<ActionResult<CartDto>> UpdateItem(Guid itemId, [FromBody] UpdateCartItemRequest request, CancellationToken ct)
    {
        var resolved = request with { GuestSessionId = this.ResolveGuestSessionId(request.GuestSessionId) };
        return Ok(await cartService.UpdateItemQuantityAsync(this.TryGetUserId(), itemId, resolved, ct));
    }

    [HttpDelete("cart/items/{itemId:guid}")]
    public async Task<ActionResult<CartDto>> RemoveItem(Guid itemId, [FromQuery] string? guestSessionId, CancellationToken ct)
        => Ok(await cartService.RemoveItemAsync(this.TryGetUserId(), this.ResolveGuestSessionId(guestSessionId), itemId, ct));

    [HttpDelete("cart")]
    public async Task<ActionResult<CartDto>> ClearCart([FromQuery] string? guestSessionId, CancellationToken ct)
        => Ok(await cartService.ClearCartAsync(this.TryGetUserId(), this.ResolveGuestSessionId(guestSessionId), ct));

    [HttpPost("cart/coupon")]
    public async Task<ActionResult<CartDto>> ApplyCoupon([FromBody] ApplyCouponRequest request, CancellationToken ct)
    {
        var resolved = request with { GuestSessionId = this.ResolveGuestSessionId(request.GuestSessionId) };
        return Ok(await cartService.ApplyCouponAsync(this.TryGetUserId(), resolved, ct));
    }

    [HttpDelete("cart/coupon")]
    public async Task<ActionResult<CartDto>> RemoveCoupon([FromQuery] string? guestSessionId, CancellationToken ct)
        => Ok(await cartService.RemoveCouponAsync(this.TryGetUserId(), this.ResolveGuestSessionId(guestSessionId), ct));

    [Authorize]
    [HttpGet("wishlist")]
    public async Task<ActionResult<IReadOnlyList<WishlistItemDto>>> GetWishlist(CancellationToken ct)
        => Ok(await cartService.GetWishlistAsync(this.GetRequiredUserId(), ct));

    [Authorize]
    [HttpPost("wishlist/{productId:guid}")]
    public async Task<ActionResult<IReadOnlyList<WishlistItemDto>>> AddToWishlist(Guid productId, CancellationToken ct)
        => Ok(await cartService.AddToWishlistAsync(this.GetRequiredUserId(), productId, ct));

    [Authorize]
    [HttpDelete("wishlist/{productId:guid}")]
    public async Task<ActionResult<IReadOnlyList<WishlistItemDto>>> RemoveFromWishlist(Guid productId, CancellationToken ct)
        => Ok(await cartService.RemoveFromWishlistAsync(this.GetRequiredUserId(), productId, ct));

    [Authorize]
    [HttpPost("wishlist/{productId:guid}/move-to-cart")]
    public async Task<ActionResult<CartDto>> MoveToCart(Guid productId, CancellationToken ct)
        => Ok(await cartService.MoveWishlistItemToCartAsync(this.GetRequiredUserId(), productId, ct));
}
