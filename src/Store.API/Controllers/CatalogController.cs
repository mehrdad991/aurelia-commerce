using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;

namespace Store.API.Controllers;

[ApiController]
[Route("api")]
public class CatalogController(ICatalogService catalogService, IServiceProvider services) : ControllerBase
{
    [HttpGet("homepage")]
    public async Task<ActionResult<HomepageDataDto>> GetHomepage(CancellationToken ct)
        => Ok(await catalogService.GetHomepageDataAsync(ct));

    [HttpGet("products")]
    public async Task<ActionResult<PagedResult<ProductSummaryDto>>> GetProducts([FromQuery] ProductFilterQuery query, CancellationToken ct)
    {
        var safeQuery = query with { IncludeInactive = false };
        return Ok(await catalogService.GetProductsAsync(safeQuery, ct));
    }

    [HttpGet("products/by-ids")]
    public async Task<ActionResult<IReadOnlyList<ProductSummaryDto>>> GetProductsByIds([FromQuery] string? ids, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(ids))
            return Ok(Array.Empty<ProductSummaryDto>());

        var parsed = ids.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(s => Guid.TryParse(s, out var g) ? g : Guid.Empty)
            .Where(g => g != Guid.Empty)
            .ToList();

        return Ok(await catalogService.GetProductsByIdsAsync(parsed, ct));
    }

    [HttpGet("products/{slug}")]
    public async Task<ActionResult<ProductDetailDto>> GetProductBySlug(string slug, CancellationToken ct)
        => Ok(await catalogService.GetProductBySlugAsync(slug, includeInactive: false, ct));

    [Authorize]
    [HttpPost("products/{id:guid}/reviews")]
    public async Task<ActionResult<ReviewDto>> CreateReview(Guid id, [FromBody] CreateReviewRequest body, CancellationToken ct)
    {
        var req = body with { ProductId = id };
        await services.ValidateModelAsync(req, ct);
        return Ok(await catalogService.CreateReviewAsync(this.GetRequiredUserId(), req, ct));
    }

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> GetCategories(CancellationToken ct)
        => Ok(await catalogService.GetCategoriesAsync(includeInactive: false, ct));

    [HttpGet("categories/{slug}")]
    public async Task<ActionResult<CategoryDto>> GetCategoryBySlug(string slug, CancellationToken ct)
        => Ok(await catalogService.GetCategoryBySlugAsync(slug, ct));

    [HttpGet("brands")]
    public async Task<ActionResult<IReadOnlyList<BrandDto>>> GetBrands(CancellationToken ct)
        => Ok(await catalogService.GetBrandsAsync(includeInactive: false, ct));

    [HttpGet("brands/{slug}")]
    public async Task<ActionResult<BrandDto>> GetBrandBySlug(string slug, CancellationToken ct)
        => Ok(await catalogService.GetBrandBySlugAsync(slug, ct));

    [HttpGet("search/suggestions")]
    public async Task<ActionResult<SearchSuggestionDto>> GetSearchSuggestions([FromQuery] string? q, CancellationToken ct)
        => Ok(await catalogService.GetSearchSuggestionsAsync(q ?? string.Empty, ct));
}
