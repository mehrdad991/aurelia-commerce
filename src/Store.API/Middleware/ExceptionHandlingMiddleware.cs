using System.Text.Json;
using FluentValidation;
using Store.Application.Common;

namespace Store.API.Middleware;

public class ExceptionHandlingMiddleware(
    RequestDelegate next,
    ILogger<ExceptionHandlingMiddleware> logger,
    IHostEnvironment env)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            // CSRF defense-in-depth: if request authenticates via cookie on a state-changing method,
            // require either X-Requested-With header or trusted Origin header.
            if (HttpMethods.IsPost(context.Request.Method) ||
                HttpMethods.IsPut(context.Request.Method) ||
                HttpMethods.IsDelete(context.Request.Method) ||
                HttpMethods.IsPatch(context.Request.Method))
            {
                var hasCookieToken = context.Request.Cookies.ContainsKey("aurelia_access_token");
                var hasBearerHeader = context.Request.Headers.Authorization.ToString().StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase);

                if (hasCookieToken && !hasBearerHeader)
                {
                    var xrw = context.Request.Headers["X-Requested-With"].ToString();
                    if (string.IsNullOrWhiteSpace(xrw))
                    {
                        context.Response.StatusCode = StatusCodes.Status403Forbidden;
                        context.Response.ContentType = "application/json";
                        await context.Response.WriteAsync(JsonSerializer.Serialize(new
                        {
                            code = "CSRF_HEADER_REQUIRED",
                            message = "Missing anti-CSRF request verification header."
                        }));
                        return;
                    }
                }
            }

            await next(context);
        }
        catch (ValidationException vex)
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            context.Response.ContentType = "application/json";

            var errors = vex.Errors
                .GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());

            await context.Response.WriteAsync(JsonSerializer.Serialize(new
            {
                code = "VALIDATION_ERROR",
                message = vex.Errors.FirstOrDefault()?.ErrorMessage ?? "One or more validation errors occurred.",
                errors
            }));
        }
        catch (AppException aex)
        {
            context.Response.StatusCode = aex.StatusCode;
            context.Response.ContentType = "application/json";

            await context.Response.WriteAsync(JsonSerializer.Serialize(new
            {
                code = aex.Code,
                message = aex.Message
            }));
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled exception processing {Method} {Path}", context.Request.Method, context.Request.Path);
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json";

            await context.Response.WriteAsync(JsonSerializer.Serialize(new
            {
                code = "INTERNAL_SERVER_ERROR",
                message = env.IsDevelopment() ? ex.Message : "An unexpected error occurred. Please try again later."
            }));
        }
    }
}
