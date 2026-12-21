using System.Security.Claims;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Store.Domain.Enums;

namespace Store.API.Controllers;

public static class ControllerExtensions
{
    public static Guid? TryGetUserId(this ControllerBase controller)
    {
        var raw = controller.User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? controller.User.FindFirstValue("sub");
        return Guid.TryParse(raw, out var id) ? id : null;
    }

    public static Guid GetRequiredUserId(this ControllerBase controller)
        => controller.TryGetUserId() ?? throw new Store.Application.Common.UnauthorizedAppException();

    public static string GetUserEmail(this ControllerBase controller)
        => controller.User.FindFirstValue(ClaimTypes.Email)
           ?? controller.User.FindFirstValue("email")
           ?? "unknown@aurelia.store";

    public static bool IsStaff(this ControllerBase controller)
        => RoleNames.StaffRoles.Any(r => controller.User.IsInRole(r));

    public static string? ResolveGuestSessionId(this ControllerBase controller, string? explicitSessionId = null)
    {
        if (!string.IsNullOrWhiteSpace(explicitSessionId))
            return explicitSessionId.Trim();

        var headerVal = controller.Request.Headers["X-Guest-Session"].ToString();
        return string.IsNullOrWhiteSpace(headerVal) ? null : headerVal.Trim();
    }

    public static async Task ValidateModelAsync<T>(this IServiceProvider services, T instance, CancellationToken ct = default)
    {
        var validator = services.GetService<IValidator<T>>();
        if (validator != null)
        {
            await validator.ValidateAndThrowAsync(instance, ct);
        }
    }
}
