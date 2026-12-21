using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;

namespace Store.API.Controllers;

[ApiController]
[Route("api")]
public class ContentController(IContentService contentService, IServiceProvider services) : ControllerBase
{
    [HttpGet("blog/categories")]
    public async Task<ActionResult<IReadOnlyList<BlogCategoryDto>>> GetBlogCategories(CancellationToken ct)
        => Ok(await contentService.GetBlogCategoriesAsync(ct));

    [HttpGet("blog/posts")]
    public async Task<ActionResult<PagedResult<BlogPostDto>>> GetBlogPosts(
        [FromQuery] string? categorySlug,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 9,
        CancellationToken ct = default)
        => Ok(await contentService.GetBlogPostsAsync(categorySlug, search, includeUnpublished: false, page, pageSize, ct));

    [HttpGet("blog/posts/{slug}")]
    public async Task<ActionResult<BlogPostDto>> GetBlogPostBySlug(string slug, CancellationToken ct)
        => Ok(await contentService.GetBlogPostBySlugAsync(slug, includeUnpublished: false, ct));

    [HttpPost("contact")]
    [EnableRateLimiting("auth-strict")]
    public async Task<ActionResult<ContactMessageDto>> SubmitContact([FromBody] CreateContactMessageRequest request, CancellationToken ct)
    {
        await services.ValidateModelAsync(request, ct);
        return Ok(await contentService.SubmitContactMessageAsync(request, ct));
    }

    [HttpPost("newsletter/subscribe")]
    [EnableRateLimiting("auth-strict")]
    public async Task<IActionResult> SubscribeNewsletter([FromBody] NewsletterSubscribeRequest request, CancellationToken ct)
    {
        await contentService.SubscribeNewsletterAsync(request, ct);
        return Ok(new { message = "Subscribed successfully." });
    }

    [HttpGet("settings/public")]
    public async Task<ActionResult<Dictionary<string, string>>> GetPublicSettings(CancellationToken ct)
        => Ok(await contentService.GetPublicSettingsAsync(ct));
}
