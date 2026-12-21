using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;

namespace Store.API.Controllers;

[ApiController]
[Route("api")]
public class CheckoutAndOrdersController(IOrderService orderService, IServiceProvider services) : ControllerBase
{
    [HttpGet("checkout/shipping-methods")]
    public async Task<ActionResult<IReadOnlyList<ShippingMethodDto>>> GetShippingMethods(CancellationToken ct)
        => Ok(await orderService.GetShippingMethodsAsync(includeInactive: false, ct));

    [HttpPost("checkout/place-order")]
    public async Task<ActionResult<OrderDto>> PlaceOrder([FromBody] PlaceOrderRequest request, CancellationToken ct)
    {
        var resolved = request with { GuestSessionId = this.ResolveGuestSessionId(request.GuestSessionId) };
        await services.ValidateModelAsync(resolved, ct);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var order = await orderService.PlaceOrderAsync(this.TryGetUserId(), resolved, ip, ct);
        return Ok(order);
    }

    [Authorize]
    [HttpGet("orders")]
    public async Task<ActionResult<PagedResult<OrderDto>>> GetMyOrders([FromQuery] int page = 1, [FromQuery] int pageSize = 10, CancellationToken ct = default)
        => Ok(await orderService.GetUserOrdersAsync(this.GetRequiredUserId(), page, pageSize, ct));

    [HttpGet("orders/{orderNumber}")]
    public async Task<ActionResult<OrderDto>> GetOrderByNumber(string orderNumber, CancellationToken ct)
        => Ok(await orderService.GetOrderByNumberAsync(orderNumber, this.TryGetUserId(), this.IsStaff(), ct));

    [HttpPost("orders/track")]
    public async Task<ActionResult<OrderDto>> TrackOrder([FromBody] TrackOrderRequest request, CancellationToken ct)
        => Ok(await orderService.TrackOrderAsync(request, ct));
}
