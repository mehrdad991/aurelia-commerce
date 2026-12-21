namespace Store.Domain.Enums;

public static class RoleNames
{
    public const string SuperAdmin = "SuperAdmin";
    public const string Admin = "Admin";
    public const string Manager = "Manager";
    public const string Customer = "Customer";

    public static readonly string[] All = [SuperAdmin, Admin, Manager, Customer];
    public static readonly string[] StaffRoles = [SuperAdmin, Admin, Manager];
}

public enum OrderStatus
{
    Pending = 0,
    AwaitingPayment = 1,
    Paid = 2,
    Processing = 3,
    Shipped = 4,
    Delivered = 5,
    Cancelled = 6,
    Refunded = 7
}

public enum PaymentStatus
{
    Pending = 0,
    Authorized = 1,
    Succeeded = 2,
    Failed = 3,
    Refunded = 4,
    PartiallyRefunded = 5
}

public enum PaymentTransactionType
{
    Initiation = 0,
    Verification = 1,
    Capture = 2,
    Refund = 3,
    Failure = 4
}

public enum DiscountType
{
    Percentage = 0,
    FixedAmount = 1
}

public enum ReviewStatus
{
    Pending = 0,
    Approved = 1,
    Rejected = 2
}

public enum InventoryTransactionType
{
    InitialSeed = 0,
    OrderReservation = 1,
    OrderCancellationRestock = 2,
    ManualAdjustment = 3,
    Restock = 4,
    RefundReturn = 5
}

public enum ContactMessageStatus
{
    New = 0,
    InProgress = 1,
    Resolved = 2,
    Archived = 3
}
