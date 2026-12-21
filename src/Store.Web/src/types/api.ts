export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface UserProfileDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phoneNumber?: string;
  avatarUrl?: string;
  preferredLanguage: 'en' | 'fa';
  emailConfirmed: boolean;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  user: UserProfileDto;
  devEmailConfirmationToken?: string;
}

export interface AddressDto {
  id: string;
  label: string;
  fullName: string;
  phoneNumber: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefaultShipping: boolean;
  isDefaultBilling: boolean;
}

export interface CategoryDto {
  id: string;
  name: string;
  nameFa?: string;
  slug: string;
  description?: string;
  descriptionFa?: string;
  imageUrl?: string;
  parentCategoryId?: string;
  parentCategoryName?: string;
  displayOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  seoTitle?: string;
  seoDescription?: string;
  productCount: number;
  subCategories: CategoryDto[];
}

export interface BrandDto {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  descriptionFa?: string;
  websiteUrl?: string;
  isActive: boolean;
  isFeatured: boolean;
  productCount: number;
}

export interface ProductImageDto {
  id: string;
  url: string;
  altText?: string;
  displayOrder: number;
  isPrimary: boolean;
}

export interface ProductVariantDto {
  id: string;
  sku: string;
  name: string;
  color?: string;
  colorHex?: string;
  size?: string;
  priceAdjustment: number;
  priceOverride?: number;
  effectivePrice: number;
  stockQuantity: number;
  isActive: boolean;
}

export interface ProductSummaryDto {
  id: string;
  name: string;
  nameFa?: string;
  slug: string;
  sku: string;
  shortDescription: string;
  shortDescriptionFa?: string;
  price: number;
  discountedPrice?: number;
  effectivePrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  inStock: boolean;
  isLowStock: boolean;
  primaryImageUrl?: string;
  secondaryImageUrl?: string;
  brandId?: string;
  brandName?: string;
  brandSlug?: string;
  primaryCategoryName?: string;
  primaryCategoryNameFa?: string;
  primaryCategorySlug?: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
  isSpecialOffer: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  soldCount: number;
  createdAt: string;
}

export interface CategorySimpleDto {
  id: string;
  name: string;
  nameFa?: string;
  slug: string;
  isPrimary: boolean;
}

export interface ReviewDto {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  userId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminReply?: string;
  createdAt: string;
}

export interface ProductDetailDto {
  id: string;
  name: string;
  nameFa?: string;
  slug: string;
  sku: string;
  shortDescription: string;
  shortDescriptionFa?: string;
  fullDescription: string;
  fullDescriptionFa?: string;
  price: number;
  discountedPrice?: number;
  effectivePrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  inStock: boolean;
  isLowStock: boolean;
  primaryImageUrl?: string;
  brandId?: string;
  brandName?: string;
  brandSlug?: string;
  weight?: number;
  dimensions?: string;
  specifications: Record<string, string>;
  isFeatured: boolean;
  isBestSeller: boolean;
  isTrending: boolean;
  isSpecialOffer: boolean;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
  soldCount: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
  images: ProductImageDto[];
  variants: ProductVariantDto[];
  categories: CategorySimpleDto[];
  tags: string[];
  reviews: ReviewDto[];
  relatedProducts: ProductSummaryDto[];
}

export interface SearchSuggestionDto {
  products: {
    id: string;
    name: string;
    nameFa?: string;
    slug: string;
    sku: string;
    effectivePrice: number;
    primaryImageUrl?: string;
    brandName?: string;
  }[];
  categories: CategorySimpleDto[];
  brands: { id: string; name: string; slug: string; logoUrl?: string }[];
}

export interface BlogCategoryDto {
  id: string;
  name: string;
  nameFa?: string;
  slug: string;
  description?: string;
  postCount: number;
}

export interface BlogPostDto {
  id: string;
  blogCategoryId: string;
  categoryName: string;
  categoryNameFa?: string;
  categorySlug: string;
  title: string;
  titleFa?: string;
  slug: string;
  excerpt: string;
  excerptFa?: string;
  content: string;
  contentFa?: string;
  coverImageUrl?: string;
  authorName: string;
  readingTimeMinutes: number;
  isPublished: boolean;
  publishedAt: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface HomepageDataDto {
  featuredCategories: CategoryDto[];
  bestSellers: ProductSummaryDto[];
  newArrivals: ProductSummaryDto[];
  specialOffers: ProductSummaryDto[];
  trendingProducts: ProductSummaryDto[];
  recommendedProducts: ProductSummaryDto[];
  featuredBrands: BrandDto[];
  featuredReviews: ReviewDto[];
  latestArticles: BlogPostDto[];
  siteSettings: Record<string, string>;
}

export interface CartItemDto {
  id: string;
  productId: string;
  productVariantId?: string;
  productName: string;
  productNameFa?: string;
  productSlug: string;
  sku: string;
  variantDescription?: string;
  imageUrl?: string;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  availableStock: number;
  lineTotal: number;
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
  totalItems: number;
  subtotal: number;
  appliedCouponCode?: string;
  discountAmount: number;
  estimatedShipping: number;
  estimatedTax: number;
  finalTotal: number;
  currency: string;
}

export interface WishlistItemDto {
  id: string;
  productId: string;
  addedAt: string;
  product: ProductSummaryDto;
}

export interface ShippingMethodDto {
  id: string;
  name: string;
  nameFa?: string;
  description?: string;
  descriptionFa?: string;
  code: string;
  baseCost: number;
  freeShippingThreshold?: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  isActive: boolean;
  displayOrder: number;
}

export type OrderStatus =
  | 'Pending'
  | 'AwaitingPayment'
  | 'Paid'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus =
  | 'Pending'
  | 'Authorized'
  | 'Succeeded'
  | 'Failed'
  | 'Refunded'
  | 'PartiallyRefunded';

export interface OrderItemDto {
  id: string;
  productId: string;
  productVariantId?: string;
  productName: string;
  productSlug: string;
  sku: string;
  variantDescription?: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface OrderStatusHistoryDto {
  id: string;
  status: OrderStatus;
  note?: string;
  changedByEmail?: string;
  createdAt: string;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  userId?: string;
  customerEmail: string;
  customerFullName: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingAddressLine2?: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingMethodName: string;
  carrierName?: string;
  trackingNumber?: string;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string;
  currency: string;
  orderNotes?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider?: string;
  paymentMethod?: string;
  createdAt: string;
  paidAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  items: OrderItemDto[];
  statusHistory: OrderStatusHistoryDto[];
}

export interface CouponDto {
  id: string;
  code: string;
  description: string;
  discountType: 'Percentage' | 'FixedAmount';
  discountValue: number;
  minimumPurchaseAmount?: number;
  maximumDiscountAmount?: number;
  startsAt?: string;
  expiresAt?: string;
  usageLimit?: number;
  currentUsageCount: number;
  perCustomerLimit?: number;
  applicableCategoryId?: string;
  applicableCategoryName?: string;
  applicableProductId?: string;
  applicableProductName?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminDashboardDto {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  lowStockCount: number;
  recentOrders: OrderDto[];
  bestSellingProducts: ProductSummaryDto[];
  lowStockProducts: ProductSummaryDto[];
  revenueChart: { label: string; revenue: number; orderCount: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
}

export interface AdminCustomerDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phoneNumber?: string;
  isActive: boolean;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  lastLoginAt?: string;
}

export interface AdminUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  isActive: boolean;
  emailConfirmed: boolean;
  roles: string[];
  createdAt: string;
  lastLoginAt?: string;
}

export interface InventoryItemDto {
  productId: string;
  variantId?: string;
  productName: string;
  variantName?: string;
  sku: string;
  imageUrl?: string;
  stockQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  effectivePrice: number;
}

export interface InventoryTransactionDto {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  productVariantId?: string;
  quantityChange: number;
  stockAfter: number;
  transactionType: string;
  referenceOrderNumber?: string;
  note?: string;
  createdAt: string;
}

export interface PaymentDto {
  id: string;
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  provider: string;
  paymentMethod: string;
  externalPaymentId: string;
  amount: number;
  refundedAmount: number;
  currency: string;
  status: PaymentStatus;
  failureReason?: string;
  createdAt: string;
  completedAt?: string;
  transactions: {
    id: string;
    transactionType: string;
    externalReference: string;
    amount: number;
    status: string;
    createdAt: string;
  }[];
}

export interface ContactMessageDto {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'New' | 'InProgress' | 'Resolved' | 'Archived';
  adminReply?: string;
  createdAt: string;
  repliedAt?: string;
}

export interface NewsletterSubscriberDto {
  id: string;
  email: string;
  preferredLanguage: string;
  isActive: boolean;
  subscribedAt: string;
}

export interface SiteSettingDto {
  id: string;
  key: string;
  value: string;
  group: string;
  description?: string;
  updatedAt: string;
}

export interface SalesReportDto {
  fromDate: string;
  toDate: string;
  grossRevenue: number;
  totalDiscounts: number;
  totalShipping: number;
  totalTax: number;
  totalRefunded: number;
  completedOrdersCount: number;
  averageOrderValue: number;
  inventoryTotalValuation: number;
  dailyRevenue: { label: string; revenue: number; orderCount: number }[];
  topCategories: { categoryName: string; unitsSold: number; revenue: number }[];
  topBrands: { brandName: string; unitsSold: number; revenue: number }[];
}

export interface AuditLogDto {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  entityName: string;
  entityId?: string;
  detailsJson?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface UploadedFileDto {
  id: string;
  originalFileName: string;
  relativeUrl: string;
  contentType: string;
  sizeBytes: number;
}
