using Store.Domain.Enums;

namespace Store.Application.DTOs;

public record CategoryDto(
    Guid Id,
    string Name,
    string? NameFa,
    string Slug,
    string? Description,
    string? DescriptionFa,
    string? ImageUrl,
    Guid? ParentCategoryId,
    string? ParentCategoryName,
    int DisplayOrder,
    bool IsActive,
    bool IsFeatured,
    string? SeoTitle,
    string? SeoDescription,
    int ProductCount,
    IReadOnlyList<CategoryDto> SubCategories);

public record UpsertCategoryRequest(
    string Name,
    string? NameFa,
    string? Slug,
    string? Description,
    string? DescriptionFa,
    string? ImageUrl,
    Guid? ParentCategoryId,
    int DisplayOrder,
    bool IsActive,
    bool IsFeatured,
    string? SeoTitle,
    string? SeoDescription);

public record BrandDto(
    Guid Id,
    string Name,
    string Slug,
    string? LogoUrl,
    string? Description,
    string? DescriptionFa,
    string? WebsiteUrl,
    bool IsActive,
    bool IsFeatured,
    int ProductCount);

public record UpsertBrandRequest(
    string Name,
    string? Slug,
    string? LogoUrl,
    string? Description,
    string? DescriptionFa,
    string? WebsiteUrl,
    bool IsActive,
    bool IsFeatured);

public record ProductImageDto(
    Guid Id,
    string Url,
    string? AltText,
    int DisplayOrder,
    bool IsPrimary);

public record ProductVariantDto(
    Guid Id,
    string Sku,
    string Name,
    string? Color,
    string? ColorHex,
    string? Size,
    decimal PriceAdjustment,
    decimal? PriceOverride,
    decimal EffectivePrice,
    int StockQuantity,
    bool IsActive);

public record ProductSummaryDto(
    Guid Id,
    string Name,
    string? NameFa,
    string Slug,
    string Sku,
    string ShortDescription,
    string? ShortDescriptionFa,
    decimal Price,
    decimal? DiscountedPrice,
    decimal EffectivePrice,
    int StockQuantity,
    int LowStockThreshold,
    bool InStock,
    bool IsLowStock,
    string? PrimaryImageUrl,
    string? SecondaryImageUrl,
    Guid? BrandId,
    string? BrandName,
    string? BrandSlug,
    string? PrimaryCategoryName,
    string? PrimaryCategoryNameFa,
    string? PrimaryCategorySlug,
    bool IsFeatured,
    bool IsBestSeller,
    bool IsTrending,
    bool IsSpecialOffer,
    bool IsActive,
    decimal AverageRating,
    int ReviewCount,
    int SoldCount,
    DateTime CreatedAt);

public record ProductDetailDto(
    Guid Id,
    string Name,
    string? NameFa,
    string Slug,
    string Sku,
    string ShortDescription,
    string? ShortDescriptionFa,
    string FullDescription,
    string? FullDescriptionFa,
    decimal Price,
    decimal? DiscountedPrice,
    decimal EffectivePrice,
    int StockQuantity,
    int LowStockThreshold,
    bool InStock,
    bool IsLowStock,
    string? PrimaryImageUrl,
    Guid? BrandId,
    string? BrandName,
    string? BrandSlug,
    decimal? Weight,
    string? Dimensions,
    Dictionary<string, string> Specifications,
    bool IsFeatured,
    bool IsBestSeller,
    bool IsTrending,
    bool IsSpecialOffer,
    bool IsActive,
    decimal AverageRating,
    int ReviewCount,
    int SoldCount,
    string? SeoTitle,
    string? SeoDescription,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    IReadOnlyList<ProductImageDto> Images,
    IReadOnlyList<ProductVariantDto> Variants,
    IReadOnlyList<CategorySimpleDto> Categories,
    IReadOnlyList<string> Tags,
    IReadOnlyList<ReviewDto> Reviews,
    IReadOnlyList<ProductSummaryDto> RelatedProducts);

public record CategorySimpleDto(Guid Id, string Name, string? NameFa, string Slug, bool IsPrimary);

public record ProductFilterQuery(
    string? Search = null,
    string? CategorySlug = null,
    Guid? CategoryId = null,
    string? BrandSlug = null,
    Guid? BrandId = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    decimal? MinRating = null,
    bool? InStockOnly = null,
    bool? FeaturedOnly = null,
    bool? SpecialOffersOnly = null,
    bool? BestSellersOnly = null,
    bool? TrendingOnly = null,
    bool IncludeInactive = false,
    string SortBy = "newest",
    int Page = 1,
    int PageSize = 12);

public record UpsertProductVariantRequest(
    Guid? Id,
    string Sku,
    string Name,
    string? Color,
    string? ColorHex,
    string? Size,
    decimal PriceAdjustment,
    decimal? PriceOverride,
    int StockQuantity,
    bool IsActive = true);

public record UpsertProductImageRequest(
    string Url,
    string? AltText,
    int DisplayOrder,
    bool IsPrimary);

public record UpsertProductRequest(
    string Name,
    string? NameFa,
    string? Slug,
    string Sku,
    string ShortDescription,
    string? ShortDescriptionFa,
    string FullDescription,
    string? FullDescriptionFa,
    decimal Price,
    decimal? DiscountedPrice,
    int StockQuantity,
    int LowStockThreshold,
    string? PrimaryImageUrl,
    Guid? BrandId,
    decimal? Weight,
    string? Dimensions,
    Dictionary<string, string>? Specifications,
    bool IsFeatured,
    bool IsBestSeller,
    bool IsTrending,
    bool IsSpecialOffer,
    bool IsActive,
    string? SeoTitle,
    string? SeoDescription,
    IReadOnlyList<Guid> CategoryIds,
    IReadOnlyList<string>? Tags,
    IReadOnlyList<UpsertProductImageRequest>? Images,
    IReadOnlyList<UpsertProductVariantRequest>? Variants);

public record SearchSuggestionDto(
    IReadOnlyList<ProductSuggestionItem> Products,
    IReadOnlyList<CategorySimpleDto> Categories,
    IReadOnlyList<BrandSimpleDto> Brands);

public record ProductSuggestionItem(
    Guid Id,
    string Name,
    string? NameFa,
    string Slug,
    string Sku,
    decimal EffectivePrice,
    string? PrimaryImageUrl,
    string? BrandName);

public record BrandSimpleDto(Guid Id, string Name, string Slug, string? LogoUrl);

public record ReviewDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string ProductSlug,
    Guid UserId,
    string AuthorName,
    int Rating,
    string Title,
    string Comment,
    bool IsVerifiedPurchase,
    ReviewStatus Status,
    string? AdminReply,
    DateTime CreatedAt);

public record CreateReviewRequest(
    Guid ProductId,
    int Rating,
    string Title,
    string Comment);

public record ModerateReviewRequest(
    ReviewStatus Status,
    string? AdminReply);

public record HomepageDataDto(
    IReadOnlyList<CategoryDto> FeaturedCategories,
    IReadOnlyList<ProductSummaryDto> BestSellers,
    IReadOnlyList<ProductSummaryDto> NewArrivals,
    IReadOnlyList<ProductSummaryDto> SpecialOffers,
    IReadOnlyList<ProductSummaryDto> TrendingProducts,
    IReadOnlyList<ProductSummaryDto> RecommendedProducts,
    IReadOnlyList<BrandDto> FeaturedBrands,
    IReadOnlyList<ReviewDto> FeaturedReviews,
    IReadOnlyList<BlogPostDto> LatestArticles,
    Dictionary<string, string> SiteSettings);
