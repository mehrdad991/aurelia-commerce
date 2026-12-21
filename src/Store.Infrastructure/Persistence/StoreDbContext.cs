using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Store.Domain.Entities;

namespace Store.Infrastructure.Persistence;

public class StoreDbContext(DbContextOptions<StoreDbContext> options)
    : IdentityDbContext<ApplicationUser, ApplicationRole, Guid>(options)
{
    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<ProductCategory> ProductCategories => Set<ProductCategory>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<ProductTag> ProductTags => Set<ProductTag>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<ShoppingCart> ShoppingCarts => Set<ShoppingCart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Wishlist> Wishlists => Set<Wishlist>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<ShippingMethod> ShippingMethods => Set<ShippingMethod>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<CouponUsage> CouponUsages => Set<CouponUsage>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderStatusHistory> OrderStatusHistories => Set<OrderStatusHistory>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<InventoryTransaction> InventoryTransactions => Set<InventoryTransaction>();
    public DbSet<BlogCategory> BlogCategories => Set<BlogCategory>();
    public DbSet<BlogPost> BlogPosts => Set<BlogPost>();
    public DbSet<NewsletterSubscriber> NewsletterSubscribers => Set<NewsletterSubscriber>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<StoredFile> StoredFiles => Set<StoredFile>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        var isSqlServer = Database.ProviderName?.Contains("SqlServer", StringComparison.OrdinalIgnoreCase) == true;

        // Identity table names
        builder.Entity<ApplicationUser>(e =>
        {
            e.ToTable("Users");
            e.Property(x => x.FirstName).HasMaxLength(100);
            e.Property(x => x.LastName).HasMaxLength(100);
            e.Property(x => x.PreferredLanguage).HasMaxLength(10);
            e.Property(x => x.AvatarUrl).HasMaxLength(500);
            e.Property(x => x.RefreshTokenHash).HasMaxLength(256);
            e.HasIndex(x => x.Email);
            e.HasIndex(x => x.CreatedAt);
        });

        builder.Entity<ApplicationRole>(e =>
        {
            e.ToTable("Roles");
            e.Property(x => x.Description).HasMaxLength(300);
        });

        builder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles");
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("UserLogins");
        builder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("UserTokens");

        // Address
        builder.Entity<Address>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Label).HasMaxLength(60);
            e.Property(x => x.FullName).HasMaxLength(200);
            e.Property(x => x.PhoneNumber).HasMaxLength(40);
            e.Property(x => x.Line1).HasMaxLength(300);
            e.Property(x => x.Line2).HasMaxLength(300);
            e.Property(x => x.City).HasMaxLength(120);
            e.Property(x => x.State).HasMaxLength(120);
            e.Property(x => x.PostalCode).HasMaxLength(30);
            e.Property(x => x.Country).HasMaxLength(120);
            e.HasOne(x => x.User).WithMany(u => u.Addresses).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // Category
        builder.Entity<Category>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.NameFa).HasMaxLength(150);
            e.Property(x => x.Slug).HasMaxLength(180).IsRequired();
            e.Property(x => x.ImageUrl).HasMaxLength(500);
            e.Property(x => x.SeoTitle).HasMaxLength(200);
            e.Property(x => x.SeoDescription).HasMaxLength(500);
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => new { x.IsActive, x.IsFeatured, x.DisplayOrder });
            e.HasOne(x => x.ParentCategory)
                .WithMany(x => x.SubCategories)
                .HasForeignKey(x => x.ParentCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Brand
        builder.Entity<Brand>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(180).IsRequired();
            e.Property(x => x.LogoUrl).HasMaxLength(500);
            e.Property(x => x.WebsiteUrl).HasMaxLength(300);
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => new { x.IsActive, x.IsFeatured });
        });

        // Product
        builder.Entity<Product>(e =>
        {
            e.HasKey(x => x.Id);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Products_Price", "[Price] >= 0");
                t.HasCheckConstraint("CK_Products_StockQuantity", "[StockQuantity] >= 0");
            });
            e.Property(x => x.Name).HasMaxLength(250).IsRequired();
            e.Property(x => x.NameFa).HasMaxLength(250);
            e.Property(x => x.Slug).HasMaxLength(280).IsRequired();
            e.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            e.Property(x => x.ShortDescription).HasMaxLength(600);
            e.Property(x => x.ShortDescriptionFa).HasMaxLength(600);
            e.Property(x => x.PrimaryImageUrl).HasMaxLength(500);
            e.Property(x => x.Dimensions).HasMaxLength(120);
            e.Property(x => x.SeoTitle).HasMaxLength(200);
            e.Property(x => x.SeoDescription).HasMaxLength(500);

            e.Property(x => x.Price).HasPrecision(18, 2);
            e.Property(x => x.DiscountedPrice).HasPrecision(18, 2);
            e.Property(x => x.Weight).HasPrecision(10, 3);
            e.Property(x => x.AverageRating).HasPrecision(3, 2);
            e.Ignore(x => x.EffectivePrice);

            if (isSqlServer)
                e.Property(x => x.RowVersion).IsRowVersion();
            else
                e.Property(x => x.RowVersion).IsConcurrencyToken();

            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.Sku).IsUnique();
            e.HasIndex(x => new { x.IsActive, x.IsFeatured, x.CreatedAt });
            e.HasIndex(x => new { x.IsActive, x.Price });
            e.HasIndex(x => x.BrandId);

            e.HasOne(x => x.Brand)
                .WithMany(b => b.Products)
                .HasForeignKey(x => x.BrandId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ProductImage
        builder.Entity<ProductImage>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Url).HasMaxLength(500).IsRequired();
            e.Property(x => x.AltText).HasMaxLength(250);
            e.HasOne(x => x.Product).WithMany(p => p.Images).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        // ProductVariant
        builder.Entity<ProductVariant>(e =>
        {
            e.HasKey(x => x.Id);
            e.ToTable(t => t.HasCheckConstraint("CK_ProductVariants_StockQuantity", "[StockQuantity] >= 0"));
            e.Property(x => x.Sku).HasMaxLength(100).IsRequired();
            e.Property(x => x.Name).HasMaxLength(180).IsRequired();
            e.Property(x => x.Color).HasMaxLength(60);
            e.Property(x => x.ColorHex).HasMaxLength(20);
            e.Property(x => x.Size).HasMaxLength(60);
            e.Property(x => x.PriceAdjustment).HasPrecision(18, 2);
            e.Property(x => x.PriceOverride).HasPrecision(18, 2);

            if (isSqlServer)
                e.Property(x => x.RowVersion).IsRowVersion();
            else
                e.Property(x => x.RowVersion).IsConcurrencyToken();

            e.HasIndex(x => x.Sku).IsUnique();
            e.HasOne(x => x.Product).WithMany(p => p.Variants).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        // ProductCategory
        builder.Entity<ProductCategory>(e =>
        {
            e.HasKey(x => new { x.ProductId, x.CategoryId });
            e.HasOne(x => x.Product).WithMany(p => p.ProductCategories).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Category).WithMany(c => c.ProductCategories).HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Cascade);
        });

        // Tag & ProductTag
        builder.Entity<Tag>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(80).IsRequired();
            e.Property(x => x.NameFa).HasMaxLength(80);
            e.Property(x => x.Slug).HasMaxLength(100).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
        });

        builder.Entity<ProductTag>(e =>
        {
            e.HasKey(x => new { x.ProductId, x.TagId });
            e.HasOne(x => x.Product).WithMany(p => p.ProductTags).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Tag).WithMany(t => t.ProductTags).HasForeignKey(x => x.TagId).OnDelete(DeleteBehavior.Cascade);
        });

        // Review
        builder.Entity<Review>(e =>
        {
            e.HasKey(x => x.Id);
            e.ToTable(t => t.HasCheckConstraint("CK_Reviews_Rating", "[Rating] >= 1 AND [Rating] <= 5"));
            e.Property(x => x.Title).HasMaxLength(160);
            e.Property(x => x.Comment).HasMaxLength(3000);
            e.Property(x => x.AdminReply).HasMaxLength(2000);
            e.HasIndex(x => new { x.ProductId, x.UserId }).IsUnique();
            e.HasIndex(x => new { x.ProductId, x.Status, x.CreatedAt });
            e.HasOne(x => x.Product).WithMany(p => p.Reviews).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.User).WithMany(u => u.Reviews).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        });

        // ShoppingCart & CartItem
        builder.Entity<ShoppingCart>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.GuestSessionId).HasMaxLength(120);
            e.Property(x => x.AppliedCouponCode).HasMaxLength(40);
            e.HasIndex(x => x.UserId).IsUnique().HasFilter(isSqlServer ? "[UserId] IS NOT NULL" : null);
            e.HasIndex(x => x.GuestSessionId);
            e.HasOne(x => x.User).WithOne(u => u.ShoppingCart).HasForeignKey<ShoppingCart>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CartItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.ToTable(t => t.HasCheckConstraint("CK_CartItems_Quantity", "[Quantity] > 0"));
            e.HasOne(x => x.ShoppingCart).WithMany(c => c.Items).HasForeignKey(x => x.ShoppingCartId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ProductVariant).WithMany().HasForeignKey(x => x.ProductVariantId).OnDelete(DeleteBehavior.NoAction);
        });

        // Wishlist & WishlistItem
        builder.Entity<Wishlist>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.UserId).IsUnique();
            e.HasOne(x => x.User).WithOne(u => u.Wishlist).HasForeignKey<Wishlist>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<WishlistItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.WishlistId, x.ProductId }).IsUnique();
            e.HasOne(x => x.Wishlist).WithMany(w => w.Items).HasForeignKey(x => x.WishlistId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
        });

        // ShippingMethod
        builder.Entity<ShippingMethod>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.NameFa).HasMaxLength(120);
            e.Property(x => x.Code).HasMaxLength(60).IsRequired();
            e.Property(x => x.BaseCost).HasPrecision(18, 2);
            e.Property(x => x.FreeShippingThreshold).HasPrecision(18, 2);
            e.HasIndex(x => x.Code).IsUnique();
        });

        // Coupon & CouponUsage
        builder.Entity<Coupon>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Code).HasMaxLength(40).IsRequired();
            e.Property(x => x.Description).HasMaxLength(300);
            e.Property(x => x.DiscountValue).HasPrecision(18, 2);
            e.Property(x => x.MinimumPurchaseAmount).HasPrecision(18, 2);
            e.Property(x => x.MaximumDiscountAmount).HasPrecision(18, 2);
            e.HasIndex(x => x.Code).IsUnique();
            e.HasOne(x => x.ApplicableCategory).WithMany().HasForeignKey(x => x.ApplicableCategoryId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.ApplicableProduct).WithMany().HasForeignKey(x => x.ApplicableProductId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<CouponUsage>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.CustomerEmail).HasMaxLength(256);
            e.Property(x => x.DiscountApplied).HasPrecision(18, 2);
            e.HasIndex(x => new { x.CouponId, x.CustomerEmail });
            e.HasOne(x => x.Coupon).WithMany(c => c.Usages).HasForeignKey(x => x.CouponId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Order).WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.SetNull);
        });

        // Order, OrderItem, OrderStatusHistory
        builder.Entity<Order>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.OrderNumber).HasMaxLength(40).IsRequired();
            e.Property(x => x.IdempotencyKey).HasMaxLength(128);
            e.Property(x => x.CustomerEmail).HasMaxLength(256).IsRequired();
            e.Property(x => x.CustomerFullName).HasMaxLength(200).IsRequired();
            e.Property(x => x.CustomerPhone).HasMaxLength(40);
            e.Property(x => x.ShippingAddressLine1).HasMaxLength(300);
            e.Property(x => x.ShippingAddressLine2).HasMaxLength(300);
            e.Property(x => x.ShippingCity).HasMaxLength(120);
            e.Property(x => x.ShippingState).HasMaxLength(120);
            e.Property(x => x.ShippingPostalCode).HasMaxLength(30);
            e.Property(x => x.ShippingCountry).HasMaxLength(120);
            e.Property(x => x.ShippingMethodName).HasMaxLength(120);
            e.Property(x => x.CarrierName).HasMaxLength(100);
            e.Property(x => x.TrackingNumber).HasMaxLength(120);
            e.Property(x => x.CouponCode).HasMaxLength(40);
            e.Property(x => x.Currency).HasMaxLength(10);

            e.Property(x => x.Subtotal).HasPrecision(18, 2);
            e.Property(x => x.DiscountAmount).HasPrecision(18, 2);
            e.Property(x => x.ShippingAmount).HasPrecision(18, 2);
            e.Property(x => x.TaxAmount).HasPrecision(18, 2);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);

            e.HasIndex(x => x.OrderNumber).IsUnique();
            e.HasIndex(x => x.IdempotencyKey).IsUnique().HasFilter(isSqlServer ? "[IdempotencyKey] IS NOT NULL" : null);
            e.HasIndex(x => new { x.Status, x.CreatedAt });
            e.HasIndex(x => x.CustomerEmail);

            e.HasOne(x => x.User).WithMany(u => u.Orders).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.ShippingMethod).WithMany().HasForeignKey(x => x.ShippingMethodId).OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<OrderItem>(e =>
        {
            e.HasKey(x => x.Id);
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0");
                t.HasCheckConstraint("CK_OrderItems_UnitPrice", "[UnitPrice] >= 0");
            });
            e.Property(x => x.ProductName).HasMaxLength(250);
            e.Property(x => x.ProductSlug).HasMaxLength(280);
            e.Property(x => x.Sku).HasMaxLength(100);
            e.Property(x => x.VariantDescription).HasMaxLength(200);
            e.Property(x => x.ImageUrl).HasMaxLength(500);
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
            e.Property(x => x.TotalPrice).HasPrecision(18, 2);

            e.HasOne(x => x.Order).WithMany(o => o.Items).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ProductVariant).WithMany().HasForeignKey(x => x.ProductVariantId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<OrderStatusHistory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Note).HasMaxLength(500);
            e.Property(x => x.ChangedByEmail).HasMaxLength(256);
            e.HasOne(x => x.Order).WithMany(o => o.StatusHistory).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        });

        // Payment & PaymentTransaction
        builder.Entity<Payment>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Provider).HasMaxLength(60);
            e.Property(x => x.PaymentMethod).HasMaxLength(60);
            e.Property(x => x.ExternalPaymentId).HasMaxLength(150);
            e.Property(x => x.VerificationTokenHash).HasMaxLength(256);
            e.Property(x => x.Currency).HasMaxLength(10);
            e.Property(x => x.FailureReason).HasMaxLength(500);
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.Property(x => x.RefundedAmount).HasPrecision(18, 2);
            e.HasIndex(x => x.OrderId).IsUnique();
            e.HasIndex(x => x.ExternalPaymentId);
            e.HasOne(x => x.Order).WithOne(o => o.Payment).HasForeignKey<Payment>(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<PaymentTransaction>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ExternalReference).HasMaxLength(150);
            e.Property(x => x.Status).HasMaxLength(60);
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.HasOne(x => x.Payment).WithMany(p => p.Transactions).HasForeignKey(x => x.PaymentId).OnDelete(DeleteBehavior.Cascade);
        });

        // InventoryTransaction
        builder.Entity<InventoryTransaction>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ReferenceOrderNumber).HasMaxLength(40);
            e.Property(x => x.Note).HasMaxLength(300);
            e.HasIndex(x => new { x.ProductId, x.CreatedAt });
            e.HasOne(x => x.Product).WithMany(p => p.InventoryTransactions).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.ProductVariant).WithMany().HasForeignKey(x => x.ProductVariantId).OnDelete(DeleteBehavior.NoAction);
        });

        // BlogCategory & BlogPost
        builder.Entity<BlogCategory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.NameFa).HasMaxLength(120);
            e.Property(x => x.Slug).HasMaxLength(150).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
        });

        builder.Entity<BlogPost>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(250).IsRequired();
            e.Property(x => x.TitleFa).HasMaxLength(250);
            e.Property(x => x.Slug).HasMaxLength(280).IsRequired();
            e.Property(x => x.Excerpt).HasMaxLength(600);
            e.Property(x => x.ExcerptFa).HasMaxLength(600);
            e.Property(x => x.CoverImageUrl).HasMaxLength(500);
            e.Property(x => x.AuthorName).HasMaxLength(120);
            e.Property(x => x.SeoTitle).HasMaxLength(200);
            e.Property(x => x.SeoDescription).HasMaxLength(500);
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => new { x.IsPublished, x.PublishedAt });
            e.HasOne(x => x.Category).WithMany(c => c.Posts).HasForeignKey(x => x.BlogCategoryId).OnDelete(DeleteBehavior.Restrict);
        });

        // NewsletterSubscriber, ContactMessage, SiteSetting, StoredFile, AuditLog
        builder.Entity<NewsletterSubscriber>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Email).HasMaxLength(256).IsRequired();
            e.Property(x => x.PreferredLanguage).HasMaxLength(10);
            e.HasIndex(x => x.Email).IsUnique();
        });

        builder.Entity<ContactMessage>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.FullName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(256).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(40);
            e.Property(x => x.Subject).HasMaxLength(200).IsRequired();
            e.Property(x => x.Message).HasMaxLength(4000).IsRequired();
            e.HasIndex(x => new { x.Status, x.CreatedAt });
        });

        builder.Entity<SiteSetting>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Key).HasMaxLength(100).IsRequired();
            e.Property(x => x.Value).HasMaxLength(2000);
            e.Property(x => x.Group).HasMaxLength(60);
            e.Property(x => x.Description).HasMaxLength(300);
            e.HasIndex(x => x.Key).IsUnique();
        });

        builder.Entity<StoredFile>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.OriginalFileName).HasMaxLength(255);
            e.Property(x => x.StoredFileName).HasMaxLength(255);
            e.Property(x => x.RelativeUrl).HasMaxLength(500);
            e.Property(x => x.ContentType).HasMaxLength(100);
            e.Property(x => x.Category).HasMaxLength(60);
        });

        builder.Entity<AuditLog>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.UserEmail).HasMaxLength(256);
            e.Property(x => x.Action).HasMaxLength(150);
            e.Property(x => x.EntityName).HasMaxLength(100);
            e.Property(x => x.EntityId).HasMaxLength(100);
            e.Property(x => x.IpAddress).HasMaxLength(60);
            e.HasIndex(x => x.CreatedAt);
            e.HasIndex(x => new { x.EntityName, x.CreatedAt });
        });
    }
}
