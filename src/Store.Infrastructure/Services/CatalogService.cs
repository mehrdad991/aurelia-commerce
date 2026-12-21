using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Store.Application.Common;
using Store.Application.DTOs;
using Store.Application.Interfaces;
using Store.Domain.Entities;
using Store.Domain.Enums;
using Store.Infrastructure.Persistence;

namespace Store.Infrastructure.Services;

public class CatalogService(StoreDbContext db, IAuditService audit) : ICatalogService
{
    public async Task<HomepageDataDto> GetHomepageDataAsync(CancellationToken ct = default)
    {
        var allCategories = await db.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .Include(c => c.ParentCategory)
            .OrderBy(c => c.DisplayOrder)
            .ThenBy(c => c.Name)
            .ToListAsync(ct);

        var categoryCounts = await db.ProductCategories
            .AsNoTracking()
            .Where(pc => pc.Product.IsActive)
            .GroupBy(pc => pc.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Count, ct);

        var featuredCategories = allCategories
            .Where(c => c.IsFeatured || c.ParentCategoryId == null)
            .Take(8)
            .Select(c => MapCategory(c, allCategories, categoryCounts))
            .ToList();

        var activeProductsQuery = BuildProductSummaryBaseQuery(includeInactive: false);

        var bestSellers = await activeProductsQuery
            .Where(p => p.IsBestSeller)
            .OrderByDescending(p => p.SoldCount)
            .Take(8)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var newArrivals = await activeProductsQuery
            .OrderByDescending(p => p.CreatedAt)
            .Take(8)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var specialOffers = await activeProductsQuery
            .Where(p => p.IsSpecialOffer || (p.DiscountedPrice != null && p.DiscountedPrice < p.Price))
            .OrderByDescending(p => p.Price - (p.DiscountedPrice ?? p.Price))
            .Take(8)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var trending = await activeProductsQuery
            .Where(p => p.IsTrending)
            .OrderByDescending(p => p.AverageRating)
            .ThenByDescending(p => p.SoldCount)
            .Take(8)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var recommended = await activeProductsQuery
            .Where(p => p.IsFeatured)
            .OrderByDescending(p => p.AverageRating)
            .Take(8)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var featuredBrands = await db.Brands
            .AsNoTracking()
            .Where(b => b.IsActive)
            .OrderByDescending(b => b.IsFeatured)
            .ThenBy(b => b.Name)
            .Take(10)
            .Select(b => new BrandDto(
                b.Id,
                b.Name,
                b.Slug,
                b.LogoUrl,
                b.Description,
                b.DescriptionFa,
                b.WebsiteUrl,
                b.IsActive,
                b.IsFeatured,
                b.Products.Count(p => p.IsActive)))
            .ToListAsync(ct);

        var featuredReviews = await db.Reviews
            .AsNoTracking()
            .Where(r => r.Status == ReviewStatus.Approved && r.Rating >= 4)
            .OrderByDescending(r => r.CreatedAt)
            .Take(6)
            .Select(r => new ReviewDto(
                r.Id,
                r.ProductId,
                r.Product.Name,
                r.Product.Slug,
                r.UserId,
                (r.User.FirstName + " " + r.User.LastName).Trim(),
                r.Rating,
                r.Title,
                r.Comment,
                r.IsVerifiedPurchase,
                r.Status,
                r.AdminReply,
                r.CreatedAt))
            .ToListAsync(ct);

        var latestArticles = await db.BlogPosts
            .AsNoTracking()
            .Where(p => p.IsPublished)
            .OrderByDescending(p => p.PublishedAt)
            .Take(3)
            .Select(p => new BlogPostDto(
                p.Id,
                p.BlogCategoryId,
                p.Category.Name,
                p.Category.NameFa,
                p.Category.Slug,
                p.Title,
                p.TitleFa,
                p.Slug,
                p.Excerpt,
                p.ExcerptFa,
                p.Content,
                p.ContentFa,
                p.CoverImageUrl,
                p.AuthorName,
                p.ReadingTimeMinutes,
                p.IsPublished,
                p.PublishedAt,
                p.SeoTitle,
                p.SeoDescription))
            .ToListAsync(ct);

        var settings = await db.SiteSettings
            .AsNoTracking()
            .ToDictionaryAsync(s => s.Key, s => s.Value, ct);

        return new HomepageDataDto(
            featuredCategories,
            bestSellers,
            newArrivals,
            specialOffers,
            trending,
            recommended,
            featuredBrands,
            featuredReviews,
            latestArticles,
            settings);
    }

    public async Task<PagedResult<ProductSummaryDto>> GetProductsAsync(ProductFilterQuery query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 60);

        var q = BuildProductSummaryBaseQuery(query.IncludeInactive);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            q = q.Where(p =>
                p.Name.Contains(term) ||
                (p.NameFa != null && p.NameFa.Contains(term)) ||
                p.Sku.Contains(term) ||
                p.ShortDescription.Contains(term) ||
                (p.Brand != null && p.Brand.Name.Contains(term)) ||
                p.ProductCategories.Any(pc => pc.Category.Name.Contains(term) || (pc.Category.NameFa != null && pc.Category.NameFa.Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(query.CategorySlug))
        {
            var category = await db.Categories
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Slug == query.CategorySlug, ct);

            if (category != null)
            {
                var childIds = await db.Categories
                    .AsNoTracking()
                    .Where(c => c.ParentCategoryId == category.Id)
                    .Select(c => c.Id)
                    .ToListAsync(ct);
                childIds.Add(category.Id);

                q = q.Where(p => p.ProductCategories.Any(pc => childIds.Contains(pc.CategoryId)));
            }
            else
            {
                return new PagedResult<ProductSummaryDto>([], 0, page, pageSize);
            }
        }
        else if (query.CategoryId.HasValue)
        {
            var catId = query.CategoryId.Value;
            var childIds = await db.Categories
                .AsNoTracking()
                .Where(c => c.ParentCategoryId == catId)
                .Select(c => c.Id)
                .ToListAsync(ct);
            childIds.Add(catId);
            q = q.Where(p => p.ProductCategories.Any(pc => childIds.Contains(pc.CategoryId)));
        }

        if (!string.IsNullOrWhiteSpace(query.BrandSlug))
            q = q.Where(p => p.Brand != null && p.Brand.Slug == query.BrandSlug);
        else if (query.BrandId.HasValue)
            q = q.Where(p => p.BrandId == query.BrandId.Value);

        if (query.MinPrice.HasValue)
            q = q.Where(p => (p.DiscountedPrice ?? p.Price) >= query.MinPrice.Value);

        if (query.MaxPrice.HasValue)
            q = q.Where(p => (p.DiscountedPrice ?? p.Price) <= query.MaxPrice.Value);

        if (query.MinRating.HasValue)
            q = q.Where(p => p.AverageRating >= query.MinRating.Value);

        if (query.InStockOnly == true)
            q = q.Where(p => p.StockQuantity > 0);

        if (query.FeaturedOnly == true)
            q = q.Where(p => p.IsFeatured);

        if (query.SpecialOffersOnly == true)
            q = q.Where(p => p.IsSpecialOffer || (p.DiscountedPrice != null && p.DiscountedPrice < p.Price));

        if (query.BestSellersOnly == true)
            q = q.Where(p => p.IsBestSeller);

        if (query.TrendingOnly == true)
            q = q.Where(p => p.IsTrending);

        q = query.SortBy?.ToLowerInvariant() switch
        {
            "price_asc" or "price-asc" => q.OrderBy(p => p.DiscountedPrice ?? p.Price),
            "price_desc" or "price-desc" => q.OrderByDescending(p => p.DiscountedPrice ?? p.Price),
            "popularity" or "popular" => q.OrderByDescending(p => p.SoldCount).ThenByDescending(p => p.ReviewCount),
            "rating" => q.OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.ReviewCount),
            "name_asc" => q.OrderBy(p => p.Name),
            _ => q.OrderByDescending(p => p.CreatedAt)
        };

        var totalCount = await q.CountAsync(ct);
        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        return new PagedResult<ProductSummaryDto>(items, totalCount, page, pageSize);
    }

    public async Task<ProductDetailDto> GetProductBySlugAsync(string slug, bool includeInactive = false, CancellationToken ct = default)
    {
        var query = db.Products
            .AsNoTracking()
            .Include(p => p.Brand)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .Include(p => p.Variants)
            .Include(p => p.ProductCategories).ThenInclude(pc => pc.Category)
            .Include(p => p.ProductTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Reviews.Where(r => r.Status == ReviewStatus.Approved)).ThenInclude(r => r.User)
            .AsQueryable();

        if (!includeInactive)
            query = query.Where(p => p.IsActive);

        var product = await query.FirstOrDefaultAsync(p => p.Slug == slug, ct)
            ?? throw new NotFoundException($"Product '{slug}' was not found.");

        return await BuildProductDetailDtoAsync(product, ct);
    }

    public async Task<ProductDetailDto> GetProductByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await db.Products
            .AsNoTracking()
            .Include(p => p.Brand)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .Include(p => p.Variants)
            .Include(p => p.ProductCategories).ThenInclude(pc => pc.Category)
            .Include(p => p.ProductTags).ThenInclude(pt => pt.Tag)
            .Include(p => p.Reviews.Where(r => r.Status == ReviewStatus.Approved)).ThenInclude(r => r.User)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException($"Product '{id}' was not found.");

        return await BuildProductDetailDtoAsync(product, ct);
    }

    public async Task<IReadOnlyList<ProductSummaryDto>> GetProductsByIdsAsync(IReadOnlyList<Guid> ids, CancellationToken ct = default)
    {
        if (ids.Count == 0)
            return [];

        var distinctIds = ids.Distinct().Take(12).ToList();
        var products = await BuildProductSummaryBaseQuery(includeInactive: false)
            .Where(p => distinctIds.Contains(p.Id))
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var map = products.ToDictionary(p => p.Id);
        return distinctIds.Where(map.ContainsKey).Select(id => map[id]).ToList();
    }

    public async Task<SearchSuggestionDto> GetSearchSuggestionsAsync(string term, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(term) || term.Trim().Length < 2)
            return new SearchSuggestionDto([], [], []);

        var q = term.Trim();

        var products = await db.Products
            .AsNoTracking()
            .Where(p => p.IsActive && (
                p.Name.Contains(q) ||
                (p.NameFa != null && p.NameFa.Contains(q)) ||
                p.Sku.Contains(q) ||
                (p.Brand != null && p.Brand.Name.Contains(q))))
            .OrderByDescending(p => p.SoldCount)
            .Take(6)
            .Select(p => new ProductSuggestionItem(
                p.Id,
                p.Name,
                p.NameFa,
                p.Slug,
                p.Sku,
                p.DiscountedPrice != null && p.DiscountedPrice > 0 && p.DiscountedPrice < p.Price ? p.DiscountedPrice.Value : p.Price,
                p.PrimaryImageUrl,
                p.Brand != null ? p.Brand.Name : null))
            .ToListAsync(ct);

        var categories = await db.Categories
            .AsNoTracking()
            .Where(c => c.IsActive && (c.Name.Contains(q) || (c.NameFa != null && c.NameFa.Contains(q))))
            .Take(4)
            .Select(c => new CategorySimpleDto(c.Id, c.Name, c.NameFa, c.Slug, true))
            .ToListAsync(ct);

        var brands = await db.Brands
            .AsNoTracking()
            .Where(b => b.IsActive && b.Name.Contains(q))
            .Take(4)
            .Select(b => new BrandSimpleDto(b.Id, b.Name, b.Slug, b.LogoUrl))
            .ToListAsync(ct);

        return new SearchSuggestionDto(products, categories, brands);
    }

    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var q = db.Categories.AsNoTracking().Include(c => c.ParentCategory).AsQueryable();
        if (!includeInactive)
            q = q.Where(c => c.IsActive);

        var all = await q.OrderBy(c => c.DisplayOrder).ThenBy(c => c.Name).ToListAsync(ct);

        var counts = await db.ProductCategories
            .AsNoTracking()
            .Where(pc => includeInactive || pc.Product.IsActive)
            .GroupBy(pc => pc.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Count, ct);

        return all
            .Where(c => c.ParentCategoryId == null || includeInactive)
            .Select(c => MapCategory(c, all, counts))
            .ToList();
    }

    public async Task<CategoryDto> GetCategoryBySlugAsync(string slug, CancellationToken ct = default)
    {
        var all = await db.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .Include(c => c.ParentCategory)
            .OrderBy(c => c.DisplayOrder)
            .ToListAsync(ct);

        var cat = all.FirstOrDefault(c => c.Slug == slug)
            ?? throw new NotFoundException($"Category '{slug}' not found.");

        var counts = await db.ProductCategories
            .AsNoTracking()
            .Where(pc => pc.Product.IsActive)
            .GroupBy(pc => pc.CategoryId)
            .Select(g => new { CategoryId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Count, ct);

        return MapCategory(cat, all, counts);
    }

    public async Task<IReadOnlyList<BrandDto>> GetBrandsAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var q = db.Brands.AsNoTracking().AsQueryable();
        if (!includeInactive)
            q = q.Where(b => b.IsActive);

        return await q
            .OrderByDescending(b => b.IsFeatured)
            .ThenBy(b => b.Name)
            .Select(b => new BrandDto(
                b.Id,
                b.Name,
                b.Slug,
                b.LogoUrl,
                b.Description,
                b.DescriptionFa,
                b.WebsiteUrl,
                b.IsActive,
                b.IsFeatured,
                b.Products.Count(p => includeInactive || p.IsActive)))
            .ToListAsync(ct);
    }

    public async Task<BrandDto> GetBrandBySlugAsync(string slug, CancellationToken ct = default)
    {
        var brand = await db.Brands
            .AsNoTracking()
            .Where(b => b.IsActive && b.Slug == slug)
            .Select(b => new BrandDto(
                b.Id,
                b.Name,
                b.Slug,
                b.LogoUrl,
                b.Description,
                b.DescriptionFa,
                b.WebsiteUrl,
                b.IsActive,
                b.IsFeatured,
                b.Products.Count(p => p.IsActive)))
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException($"Brand '{slug}' not found.");

        return brand;
    }

    public async Task<ReviewDto> CreateReviewAsync(Guid userId, CreateReviewRequest request, CancellationToken ct = default)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive, ct)
            ?? throw new NotFoundException("Product not found.");

        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new UnauthorizedAppException();

        var existing = await db.Reviews.AnyAsync(r => r.ProductId == request.ProductId && r.UserId == userId, ct);
        if (existing)
            throw new ConflictException("You have already submitted a review for this product.");

        var verifiedPurchase = await db.Orders
            .AsNoTracking()
            .AnyAsync(o =>
                o.UserId == userId &&
                (o.Status == OrderStatus.Paid || o.Status == OrderStatus.Processing || o.Status == OrderStatus.Shipped || o.Status == OrderStatus.Delivered) &&
                o.Items.Any(i => i.ProductId == request.ProductId), ct);

        var review = new Review
        {
            ProductId = product.Id,
            UserId = userId,
            Rating = Math.Clamp(request.Rating, 1, 5),
            Title = SlugHelper.SanitizePlainText(request.Title),
            Comment = SlugHelper.SanitizePlainText(request.Comment),
            IsVerifiedPurchase = verifiedPurchase,
            Status = ReviewStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.Reviews.Add(review);
        await db.SaveChangesAsync(ct);

        return new ReviewDto(
            review.Id,
            product.Id,
            product.Name,
            product.Slug,
            user.Id,
            user.FullName,
            review.Rating,
            review.Title,
            review.Comment,
            review.IsVerifiedPurchase,
            review.Status,
            review.AdminReply,
            review.CreatedAt);
    }

    // Admin CRUD
    public async Task<ProductDetailDto> CreateProductAsync(UpsertProductRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var slug = await EnsureUniqueProductSlugAsync(
            string.IsNullOrWhiteSpace(request.Slug) ? SlugHelper.GenerateSlug(request.Name) : SlugHelper.GenerateSlug(request.Slug),
            null, ct);

        if (await db.Products.AnyAsync(p => p.Sku == request.Sku.Trim(), ct))
            throw new ConflictException($"SKU '{request.Sku}' is already in use.");

        var product = new Product
        {
            Name = SlugHelper.SanitizePlainText(request.Name),
            NameFa = string.IsNullOrWhiteSpace(request.NameFa) ? null : SlugHelper.SanitizePlainText(request.NameFa),
            Slug = slug,
            Sku = request.Sku.Trim(),
            ShortDescription = SlugHelper.SanitizePlainText(request.ShortDescription),
            ShortDescriptionFa = string.IsNullOrWhiteSpace(request.ShortDescriptionFa) ? null : SlugHelper.SanitizePlainText(request.ShortDescriptionFa),
            FullDescription = SlugHelper.SanitizePlainText(request.FullDescription),
            FullDescriptionFa = string.IsNullOrWhiteSpace(request.FullDescriptionFa) ? null : SlugHelper.SanitizePlainText(request.FullDescriptionFa),
            Price = request.Price,
            DiscountedPrice = request.DiscountedPrice,
            StockQuantity = request.StockQuantity,
            LowStockThreshold = request.LowStockThreshold,
            PrimaryImageUrl = request.PrimaryImageUrl,
            BrandId = request.BrandId,
            Weight = request.Weight,
            Dimensions = request.Dimensions,
            SpecificationsJson = request.Specifications is null ? null : JsonSerializer.Serialize(request.Specifications),
            IsFeatured = request.IsFeatured,
            IsBestSeller = request.IsBestSeller,
            IsTrending = request.IsTrending,
            IsSpecialOffer = request.IsSpecialOffer,
            IsActive = request.IsActive,
            SeoTitle = request.SeoTitle,
            SeoDescription = request.SeoDescription,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow,
            RowVersion = Guid.NewGuid().ToByteArray()
        };

        await SyncProductRelationsAsync(product, request, ct);

        db.Products.Add(product);
        if (product.StockQuantity > 0)
        {
            db.InventoryTransactions.Add(new InventoryTransaction
            {
                ProductId = product.Id,
                QuantityChange = product.StockQuantity,
                StockAfter = product.StockQuantity,
                TransactionType = InventoryTransactionType.InitialSeed,
                Note = "Initial product creation stock",
                PerformedByUserId = adminUserId,
                CreatedAt = DateTime.UtcNow
            });
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Product.Created", "Product", product.Id.ToString(), new { product.Name, product.Sku, product.Price }, adminUserId, adminEmail, null, ct);

        return await GetProductByIdAsync(product.Id, ct);
    }

    public async Task<ProductDetailDto> UpdateProductAsync(Guid id, UpsertProductRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var product = await db.Products
            .Include(p => p.Images)
            .Include(p => p.Variants)
            .Include(p => p.ProductCategories)
            .Include(p => p.ProductTags)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Product not found.");

        if (await db.Products.AnyAsync(p => p.Id != id && p.Sku == request.Sku.Trim(), ct))
            throw new ConflictException($"SKU '{request.Sku}' is already in use.");

        var slug = await EnsureUniqueProductSlugAsync(
            string.IsNullOrWhiteSpace(request.Slug) ? SlugHelper.GenerateSlug(request.Name) : SlugHelper.GenerateSlug(request.Slug),
            id, ct);

        var stockDelta = request.StockQuantity - product.StockQuantity;

        product.Name = SlugHelper.SanitizePlainText(request.Name);
        product.NameFa = string.IsNullOrWhiteSpace(request.NameFa) ? null : SlugHelper.SanitizePlainText(request.NameFa);
        product.Slug = slug;
        product.Sku = request.Sku.Trim();
        product.ShortDescription = SlugHelper.SanitizePlainText(request.ShortDescription);
        product.ShortDescriptionFa = string.IsNullOrWhiteSpace(request.ShortDescriptionFa) ? null : SlugHelper.SanitizePlainText(request.ShortDescriptionFa);
        product.FullDescription = SlugHelper.SanitizePlainText(request.FullDescription);
        product.FullDescriptionFa = string.IsNullOrWhiteSpace(request.FullDescriptionFa) ? null : SlugHelper.SanitizePlainText(request.FullDescriptionFa);
        product.Price = request.Price;
        product.DiscountedPrice = request.DiscountedPrice;
        product.StockQuantity = request.StockQuantity;
        product.LowStockThreshold = request.LowStockThreshold;
        product.PrimaryImageUrl = request.PrimaryImageUrl;
        product.BrandId = request.BrandId;
        product.Weight = request.Weight;
        product.Dimensions = request.Dimensions;
        product.SpecificationsJson = request.Specifications is null ? null : JsonSerializer.Serialize(request.Specifications);
        product.IsFeatured = request.IsFeatured;
        product.IsBestSeller = request.IsBestSeller;
        product.IsTrending = request.IsTrending;
        product.IsSpecialOffer = request.IsSpecialOffer;
        product.IsActive = request.IsActive;
        product.SeoTitle = request.SeoTitle;
        product.SeoDescription = request.SeoDescription;
        product.UpdatedAt = DateTime.UtcNow;

        db.ProductImages.RemoveRange(product.Images);
        db.ProductCategories.RemoveRange(product.ProductCategories);
        db.ProductTags.RemoveRange(product.ProductTags);
        product.Images.Clear();
        product.ProductCategories.Clear();
        product.ProductTags.Clear();

        await SyncProductRelationsAsync(product, request, ct);

        if (stockDelta != 0)
        {
            db.InventoryTransactions.Add(new InventoryTransaction
            {
                ProductId = product.Id,
                QuantityChange = stockDelta,
                StockAfter = product.StockQuantity,
                TransactionType = InventoryTransactionType.ManualAdjustment,
                Note = "Updated via Product Administration",
                PerformedByUserId = adminUserId,
                CreatedAt = DateTime.UtcNow
            });
        }

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Product.Updated", "Product", product.Id.ToString(), new { product.Name, product.Sku, product.Price, product.StockQuantity }, adminUserId, adminEmail, null, ct);

        return await GetProductByIdAsync(product.Id, ct);
    }

    public async Task DeleteProductAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var product = await db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Product not found.");

        var hasOrders = await db.OrderItems.AnyAsync(oi => oi.ProductId == id, ct);
        if (hasOrders)
        {
            // Preserve relational order history integrity by soft-deactivating ordered products
            product.IsActive = false;
            product.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            await audit.LogAsync("Product.Archived", "Product", id.ToString(), new { product.Name, Reason = "Referenced by historical orders" }, adminUserId, adminEmail, null, ct);
            return;
        }

        db.Products.Remove(product);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Product.Deleted", "Product", id.ToString(), new { product.Name, product.Sku }, adminUserId, adminEmail, null, ct);
    }

    public async Task<CategoryDto> CreateCategoryAsync(UpsertCategoryRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var slug = SlugHelper.GenerateSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Name : request.Slug);
        if (await db.Categories.AnyAsync(c => c.Slug == slug, ct))
            slug = $"{slug}-{Guid.NewGuid().ToString("N")[..4]}";

        var cat = new Category
        {
            Name = SlugHelper.SanitizePlainText(request.Name),
            NameFa = request.NameFa,
            Slug = slug,
            Description = request.Description,
            DescriptionFa = request.DescriptionFa,
            ImageUrl = request.ImageUrl,
            ParentCategoryId = request.ParentCategoryId,
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive,
            IsFeatured = request.IsFeatured,
            SeoTitle = request.SeoTitle,
            SeoDescription = request.SeoDescription,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        db.Categories.Add(cat);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Category.Created", "Category", cat.Id.ToString(), new { cat.Name, cat.Slug }, adminUserId, adminEmail, null, ct);

        return MapCategory(cat, [cat], new Dictionary<Guid, int>());
    }

    public async Task<CategoryDto> UpdateCategoryAsync(Guid id, UpsertCategoryRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var cat = await db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Category not found.");

        if (request.ParentCategoryId == id)
            throw new BadRequestException("A category cannot be its own parent.");

        cat.Name = SlugHelper.SanitizePlainText(request.Name);
        cat.NameFa = request.NameFa;
        if (!string.IsNullOrWhiteSpace(request.Slug))
            cat.Slug = SlugHelper.GenerateSlug(request.Slug);
        cat.Description = request.Description;
        cat.DescriptionFa = request.DescriptionFa;
        cat.ImageUrl = request.ImageUrl;
        cat.ParentCategoryId = request.ParentCategoryId;
        cat.DisplayOrder = request.DisplayOrder;
        cat.IsActive = request.IsActive;
        cat.IsFeatured = request.IsFeatured;
        cat.SeoTitle = request.SeoTitle;
        cat.SeoDescription = request.SeoDescription;
        cat.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Category.Updated", "Category", cat.Id.ToString(), new { cat.Name, cat.IsActive }, adminUserId, adminEmail, null, ct);

        var all = await db.Categories.AsNoTracking().Include(c => c.ParentCategory).ToListAsync(ct);
        return MapCategory(cat, all, new Dictionary<Guid, int>());
    }

    public async Task DeleteCategoryAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var cat = await db.Categories.Include(c => c.SubCategories).FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Category not found.");

        if (cat.SubCategories.Count > 0)
            throw new BadRequestException("Cannot delete a category that has child subcategories. Reassign or remove subcategories first.");

        db.Categories.Remove(cat);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Category.Deleted", "Category", id.ToString(), new { cat.Name }, adminUserId, adminEmail, null, ct);
    }

    public async Task<BrandDto> CreateBrandAsync(UpsertBrandRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var slug = SlugHelper.GenerateSlug(string.IsNullOrWhiteSpace(request.Slug) ? request.Name : request.Slug);
        if (await db.Brands.AnyAsync(b => b.Slug == slug, ct))
            slug = $"{slug}-{Guid.NewGuid().ToString("N")[..4]}";

        var brand = new Brand
        {
            Name = SlugHelper.SanitizePlainText(request.Name),
            Slug = slug,
            LogoUrl = request.LogoUrl,
            Description = request.Description,
            DescriptionFa = request.DescriptionFa,
            WebsiteUrl = request.WebsiteUrl,
            IsActive = request.IsActive,
            IsFeatured = request.IsFeatured,
            CreatedAt = DateTime.UtcNow
        };

        db.Brands.Add(brand);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Brand.Created", "Brand", brand.Id.ToString(), new { brand.Name }, adminUserId, adminEmail, null, ct);

        return new BrandDto(brand.Id, brand.Name, brand.Slug, brand.LogoUrl, brand.Description, brand.DescriptionFa, brand.WebsiteUrl, brand.IsActive, brand.IsFeatured, 0);
    }

    public async Task<BrandDto> UpdateBrandAsync(Guid id, UpsertBrandRequest request, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var brand = await db.Brands.FirstOrDefaultAsync(b => b.Id == id, ct)
            ?? throw new NotFoundException("Brand not found.");

        brand.Name = SlugHelper.SanitizePlainText(request.Name);
        if (!string.IsNullOrWhiteSpace(request.Slug))
            brand.Slug = SlugHelper.GenerateSlug(request.Slug);
        brand.LogoUrl = request.LogoUrl;
        brand.Description = request.Description;
        brand.DescriptionFa = request.DescriptionFa;
        brand.WebsiteUrl = request.WebsiteUrl;
        brand.IsActive = request.IsActive;
        brand.IsFeatured = request.IsFeatured;

        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Brand.Updated", "Brand", brand.Id.ToString(), new { brand.Name, brand.IsActive }, adminUserId, adminEmail, null, ct);

        var count = await db.Products.CountAsync(p => p.BrandId == id, ct);
        return new BrandDto(brand.Id, brand.Name, brand.Slug, brand.LogoUrl, brand.Description, brand.DescriptionFa, brand.WebsiteUrl, brand.IsActive, brand.IsFeatured, count);
    }

    public async Task DeleteBrandAsync(Guid id, Guid adminUserId, string adminEmail, CancellationToken ct = default)
    {
        var brand = await db.Brands.FirstOrDefaultAsync(b => b.Id == id, ct)
            ?? throw new NotFoundException("Brand not found.");

        db.Brands.Remove(brand);
        await db.SaveChangesAsync(ct);
        await audit.LogAsync("Brand.Deleted", "Brand", id.ToString(), new { brand.Name }, adminUserId, adminEmail, null, ct);
    }

    // Helpers
    private IQueryable<Product> BuildProductSummaryBaseQuery(bool includeInactive)
    {
        var q = db.Products.AsNoTracking().AsQueryable();
        if (!includeInactive)
            q = q.Where(p => p.IsActive);
        return q;
    }

    private static System.Linq.Expressions.Expression<Func<Product, ProductSummaryDto>> ProductSummaryProjection => p => new ProductSummaryDto(
        p.Id,
        p.Name,
        p.NameFa,
        p.Slug,
        p.Sku,
        p.ShortDescription,
        p.ShortDescriptionFa,
        p.Price,
        p.DiscountedPrice,
        p.DiscountedPrice != null && p.DiscountedPrice > 0 && p.DiscountedPrice < p.Price ? p.DiscountedPrice.Value : p.Price,
        p.StockQuantity,
        p.LowStockThreshold,
        p.StockQuantity > 0,
        p.StockQuantity > 0 && p.StockQuantity <= p.LowStockThreshold,
        p.PrimaryImageUrl,
        p.Images.OrderBy(i => i.DisplayOrder).Where(i => !i.IsPrimary).Select(i => i.Url).FirstOrDefault(),
        p.BrandId,
        p.Brand != null ? p.Brand.Name : null,
        p.Brand != null ? p.Brand.Slug : null,
        p.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.Name).FirstOrDefault(),
        p.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.NameFa).FirstOrDefault(),
        p.ProductCategories.OrderByDescending(pc => pc.IsPrimary).Select(pc => pc.Category.Slug).FirstOrDefault(),
        p.IsFeatured,
        p.IsBestSeller,
        p.IsTrending,
        p.IsSpecialOffer,
        p.IsActive,
        p.AverageRating,
        p.ReviewCount,
        p.SoldCount,
        p.CreatedAt);

    private static CategoryDto MapCategory(Category cat, IReadOnlyList<Category> allCategories, Dictionary<Guid, int> productCounts)
    {
        var children = allCategories
            .Where(c => c.ParentCategoryId == cat.Id)
            .OrderBy(c => c.DisplayOrder)
            .Select(child => MapCategory(child, allCategories, productCounts))
            .ToList();

        var ownCount = productCounts.GetValueOrDefault(cat.Id, 0);
        var totalCount = ownCount + children.Sum(ch => ch.ProductCount);

        return new CategoryDto(
            cat.Id,
            cat.Name,
            cat.NameFa,
            cat.Slug,
            cat.Description,
            cat.DescriptionFa,
            cat.ImageUrl,
            cat.ParentCategoryId,
            cat.ParentCategory?.Name,
            cat.DisplayOrder,
            cat.IsActive,
            cat.IsFeatured,
            cat.SeoTitle,
            cat.SeoDescription,
            totalCount,
            children);
    }

    private async Task<ProductDetailDto> BuildProductDetailDtoAsync(Product product, CancellationToken ct)
    {
        var specs = new Dictionary<string, string>();
        if (!string.IsNullOrWhiteSpace(product.SpecificationsJson))
        {
            try
            {
                specs = JsonSerializer.Deserialize<Dictionary<string, string>>(product.SpecificationsJson) ?? new();
            }
            catch
            {
                specs = new();
            }
        }

        var primaryCatIds = product.ProductCategories.Select(pc => pc.CategoryId).ToList();
        var related = await BuildProductSummaryBaseQuery(includeInactive: false)
            .Where(p => p.Id != product.Id && (
                p.ProductCategories.Any(pc => primaryCatIds.Contains(pc.CategoryId)) ||
                (product.BrandId != null && p.BrandId == product.BrandId)))
            .OrderByDescending(p => p.AverageRating)
            .Take(4)
            .Select(ProductSummaryProjection)
            .ToListAsync(ct);

        var baseEffective = product.EffectivePrice;

        return new ProductDetailDto(
            product.Id,
            product.Name,
            product.NameFa,
            product.Slug,
            product.Sku,
            product.ShortDescription,
            product.ShortDescriptionFa,
            product.FullDescription,
            product.FullDescriptionFa,
            product.Price,
            product.DiscountedPrice,
            baseEffective,
            product.StockQuantity,
            product.LowStockThreshold,
            product.StockQuantity > 0,
            product.StockQuantity > 0 && product.StockQuantity <= product.LowStockThreshold,
            product.PrimaryImageUrl,
            product.BrandId,
            product.Brand?.Name,
            product.Brand?.Slug,
            product.Weight,
            product.Dimensions,
            specs,
            product.IsFeatured,
            product.IsBestSeller,
            product.IsTrending,
            product.IsSpecialOffer,
            product.IsActive,
            product.AverageRating,
            product.ReviewCount,
            product.SoldCount,
            product.SeoTitle,
            product.SeoDescription,
            product.CreatedAt,
            product.UpdatedAt,
            product.Images.OrderBy(i => i.DisplayOrder).Select(i => new ProductImageDto(i.Id, i.Url, i.AltText, i.DisplayOrder, i.IsPrimary)).ToList(),
            product.Variants.Select(v => new ProductVariantDto(
                v.Id,
                v.Sku,
                v.Name,
                v.Color,
                v.ColorHex,
                v.Size,
                v.PriceAdjustment,
                v.PriceOverride,
                v.PriceOverride ?? (baseEffective + v.PriceAdjustment),
                v.StockQuantity,
                v.IsActive)).ToList(),
            product.ProductCategories.OrderByDescending(pc => pc.IsPrimary)
                .Select(pc => new CategorySimpleDto(pc.CategoryId, pc.Category.Name, pc.Category.NameFa, pc.Category.Slug, pc.IsPrimary))
                .ToList(),
            product.ProductTags.Select(pt => pt.Tag.Name).ToList(),
            product.Reviews.OrderByDescending(r => r.CreatedAt)
                .Select(r => new ReviewDto(
                    r.Id,
                    product.Id,
                    product.Name,
                    product.Slug,
                    r.UserId,
                    r.User?.FullName ?? "Verified Customer",
                    r.Rating,
                    r.Title,
                    r.Comment,
                    r.IsVerifiedPurchase,
                    r.Status,
                    r.AdminReply,
                    r.CreatedAt))
                .ToList(),
            related);
    }

    private async Task<string> EnsureUniqueProductSlugAsync(string baseSlug, Guid? excludeProductId, CancellationToken ct)
    {
        var candidate = baseSlug;
        var suffix = 1;
        while (await db.Products.AnyAsync(p => p.Slug == candidate && (!excludeProductId.HasValue || p.Id != excludeProductId.Value), ct))
        {
            suffix++;
            candidate = $"{baseSlug}-{suffix}";
        }
        return candidate;
    }

    private async Task SyncProductRelationsAsync(Product product, UpsertProductRequest request, CancellationToken ct)
    {
        var distinctCatIds = request.CategoryIds.Distinct().ToList();
        for (var i = 0; i < distinctCatIds.Count; i++)
        {
            var pc = new ProductCategory
            {
                ProductId = product.Id,
                CategoryId = distinctCatIds[i],
                IsPrimary = i == 0
            };
            product.ProductCategories.Add(pc);
            db.ProductCategories.Add(pc);
        }

        if (request.Images is { Count: > 0 })
        {
            foreach (var img in request.Images)
            {
                var pImg = new ProductImage
                {
                    ProductId = product.Id,
                    Url = img.Url,
                    AltText = img.AltText,
                    DisplayOrder = img.DisplayOrder,
                    IsPrimary = img.IsPrimary
                };
                product.Images.Add(pImg);
                db.ProductImages.Add(pImg);
            }

            if (string.IsNullOrWhiteSpace(product.PrimaryImageUrl))
                product.PrimaryImageUrl = request.Images.OrderByDescending(x => x.IsPrimary).ThenBy(x => x.DisplayOrder).First().Url;
        }
        else if (!string.IsNullOrWhiteSpace(product.PrimaryImageUrl))
        {
            var pImg = new ProductImage
            {
                ProductId = product.Id,
                Url = product.PrimaryImageUrl,
                AltText = product.Name,
                DisplayOrder = 0,
                IsPrimary = true
            };
            product.Images.Add(pImg);
            db.ProductImages.Add(pImg);
        }

        if (request.Tags is { Count: > 0 })
        {
            foreach (var rawTag in request.Tags.Where(t => !string.IsNullOrWhiteSpace(t)).Select(t => t.Trim()).Distinct(StringComparer.OrdinalIgnoreCase))
            {
                var tagSlug = SlugHelper.GenerateSlug(rawTag);
                var existingTag = await db.Tags.FirstOrDefaultAsync(t => t.Slug == tagSlug, ct);
                if (existingTag is null)
                {
                    existingTag = new Tag { Name = rawTag, Slug = tagSlug };
                    db.Tags.Add(existingTag);
                }
                var pt = new ProductTag { ProductId = product.Id, Tag = existingTag };
                product.ProductTags.Add(pt);
                db.ProductTags.Add(pt);
            }
        }

        if (request.Variants is not null)
        {
            var incomingIds = request.Variants.Where(v => v.Id.HasValue).Select(v => v.Id!.Value).ToHashSet();
            var toRemove = product.Variants.Where(v => !incomingIds.Contains(v.Id)).ToList();
            foreach (var rem in toRemove)
            {
                var referencedInOrder = await db.OrderItems.AnyAsync(oi => oi.ProductVariantId == rem.Id, ct);
                if (referencedInOrder)
                    rem.IsActive = false;
                else
                {
                    product.Variants.Remove(rem);
                    db.ProductVariants.Remove(rem);
                }
            }

            foreach (var vReq in request.Variants)
            {
                var existingVar = vReq.Id.HasValue ? product.Variants.FirstOrDefault(v => v.Id == vReq.Id.Value) : null;
                if (existingVar != null)
                {
                    existingVar.Sku = vReq.Sku.Trim();
                    existingVar.Name = vReq.Name.Trim();
                    existingVar.Color = vReq.Color;
                    existingVar.ColorHex = vReq.ColorHex;
                    existingVar.Size = vReq.Size;
                    existingVar.PriceAdjustment = vReq.PriceAdjustment;
                    existingVar.PriceOverride = vReq.PriceOverride;
                    existingVar.StockQuantity = vReq.StockQuantity;
                    existingVar.IsActive = vReq.IsActive;
                }
                else
                {
                    product.Variants.Add(new ProductVariant
                    {
                        ProductId = product.Id,
                        Sku = vReq.Sku.Trim(),
                        Name = vReq.Name.Trim(),
                        Color = vReq.Color,
                        ColorHex = vReq.ColorHex,
                        Size = vReq.Size,
                        PriceAdjustment = vReq.PriceAdjustment,
                        PriceOverride = vReq.PriceOverride,
                        StockQuantity = vReq.StockQuantity,
                        IsActive = vReq.IsActive,
                        RowVersion = Guid.NewGuid().ToByteArray()
                    });
                }
            }
        }
    }
}
