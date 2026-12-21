using FluentValidation;
using Store.Application.DTOs;

namespace Store.Application.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Password)
            .NotEmpty()
            .MinimumLength(8)
            .MaximumLength(100)
            .Matches("[A-Z]").WithMessage("Password must contain at least one uppercase letter.")
            .Matches("[a-z]").WithMessage("Password must contain at least one lowercase letter.")
            .Matches("[0-9]").WithMessage("Password must contain at least one digit.");
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.PreferredLanguage).Must(l => l is "en" or "fa").WithMessage("Supported languages are 'en' and 'fa'.");
    }
}

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public class UpsertProductRequestValidator : AbstractValidator<UpsertProductRequest>
{
    public UpsertProductRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(250);
        RuleFor(x => x.Sku).NotEmpty().MaximumLength(80);
        RuleFor(x => x.ShortDescription).NotEmpty().MaximumLength(600);
        RuleFor(x => x.FullDescription).NotEmpty();
        RuleFor(x => x.Price).GreaterThan(0).LessThanOrEqualTo(1_000_000m);
        RuleFor(x => x.DiscountedPrice)
            .Must((req, dp) => !dp.HasValue || (dp.Value > 0 && dp.Value < req.Price))
            .WithMessage("Discounted price must be greater than zero and strictly less than the regular price.");
        RuleFor(x => x.StockQuantity).GreaterThanOrEqualTo(0);
        RuleFor(x => x.LowStockThreshold).GreaterThanOrEqualTo(0);
        RuleFor(x => x.CategoryIds).NotEmpty().WithMessage("Product must belong to at least one category.");
    }
}

public class AddToCartRequestValidator : AbstractValidator<AddToCartRequest>
{
    public AddToCartRequestValidator()
    {
        RuleFor(x => x.ProductId).NotEmpty();
        RuleFor(x => x.Quantity).InclusiveBetween(1, 50);
    }
}

public class PlaceOrderRequestValidator : AbstractValidator<PlaceOrderRequest>
{
    public PlaceOrderRequestValidator()
    {
        RuleFor(x => x.CustomerEmail).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.CustomerFullName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CustomerPhone).NotEmpty().MaximumLength(40);
        RuleFor(x => x.ShippingAddressLine1).NotEmpty().MaximumLength(300);
        RuleFor(x => x.ShippingCity).NotEmpty().MaximumLength(120);
        RuleFor(x => x.ShippingState).NotEmpty().MaximumLength(120);
        RuleFor(x => x.ShippingPostalCode).NotEmpty().MaximumLength(30);
        RuleFor(x => x.ShippingCountry).NotEmpty().MaximumLength(120);
        RuleFor(x => x.ShippingMethodId).NotEmpty();
        RuleFor(x => x.PaymentMethod).NotEmpty().MaximumLength(60);
        RuleFor(x => x.PaymentToken).NotEmpty().MaximumLength(200);
        RuleFor(x => x.IdempotencyKey).NotEmpty().MaximumLength(128);
    }
}

public class CreateReviewRequestValidator : AbstractValidator<CreateReviewRequest>
{
    public CreateReviewRequestValidator()
    {
        RuleFor(x => x.ProductId).NotEmpty();
        RuleFor(x => x.Rating).InclusiveBetween(1, 5);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(160);
        RuleFor(x => x.Comment).NotEmpty().MinimumLength(10).MaximumLength(3000);
    }
}

public class UpsertCouponRequestValidator : AbstractValidator<UpsertCouponRequest>
{
    public UpsertCouponRequestValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MinimumLength(3).MaximumLength(40);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(300);
        RuleFor(x => x.DiscountValue).GreaterThan(0);
        RuleFor(x => x)
            .Must(x => x.DiscountType != Store.Domain.Enums.DiscountType.Percentage || x.DiscountValue <= 95)
            .WithMessage("Percentage discount cannot exceed 95%.");
    }
}

public class CreateContactMessageRequestValidator : AbstractValidator<CreateContactMessageRequest>
{
    public CreateContactMessageRequestValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Subject).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Message).NotEmpty().MinimumLength(10).MaximumLength(4000);
    }
}
