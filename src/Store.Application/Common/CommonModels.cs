namespace Store.Application.Common;

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize)
{
    public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasPreviousPage => Page > 1;
    public bool HasNextPage => Page < TotalPages;
}

public abstract class AppException(string message, int statusCode, string code = "APP_ERROR") : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public string Code { get; } = code;
}

public sealed class NotFoundException(string message) : AppException(message, 404, "NOT_FOUND");
public sealed class BadRequestException(string message, string code = "BAD_REQUEST") : AppException(message, 400, code);
public sealed class ConflictException(string message) : AppException(message, 409, "CONFLICT");
public sealed class UnauthorizedAppException(string message = "Authentication is required.") : AppException(message, 401, "UNAUTHORIZED");
public sealed class ForbiddenAppException(string message = "You do not have permission to perform this action.") : AppException(message, 403, "FORBIDDEN");
