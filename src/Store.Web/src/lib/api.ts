import type {
  AddressDto,
  AdminCustomerDto,
  AdminDashboardDto,
  AdminUserDto,
  AuditLogDto,
  AuthResponse,
  BlogCategoryDto,
  BlogPostDto,
  BrandDto,
  CartDto,
  CategoryDto,
  ContactMessageDto,
  CouponDto,
  HomepageDataDto,
  InventoryItemDto,
  InventoryTransactionDto,
  NewsletterSubscriberDto,
  OrderDto,
  PagedResult,
  PaymentDto,
  ProductDetailDto,
  ProductSummaryDto,
  ReviewDto,
  SalesReportDto,
  SearchSuggestionDto,
  ShippingMethodDto,
  SiteSettingDto,
  UploadedFileDto,
  UserProfileDto,
  WishlistItemDto,
} from '@/types/api';

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:5050';
const API_BASE = `${API_ORIGIN}/api`;

export class ApiClientError extends Error {
  status: number;
  code: string;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, code = 'API_ERROR', errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function getOrCreateGuestSessionId(): string {
  if (typeof window === 'undefined') return '';
  let sid = window.localStorage.getItem('aurelia_guest_sid');
  if (!sid) {
    sid = `gst_${crypto.randomUUID()}`;
    window.localStorage.setItem('aurelia_guest_sid', sid);
  }
  return sid;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('aurelia_jwt');
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem('aurelia_jwt', token);
  else window.localStorage.removeItem('aurelia_jwt');
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '/images/catalog/hero-desk.jpg';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${url}`;
  return url;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'AureliaWeb');

  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (typeof window !== 'undefined') {
    const guestSid = getOrCreateGuestSessionId();
    if (guestSid) headers.set('X-Guest-Session', guestSid);
    const jwt = getStoredToken();
    if (jwt && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${jwt}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: init.cache ?? 'no-store',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errObj = (data as { message?: string; code?: string; errors?: Record<string, string[]> }) || {};
    throw new ApiClientError(
      errObj.message || `Request failed with status ${res.status}`,
      res.status,
      errObj.code || 'API_ERROR',
      errObj.errors
    );
  }

  return data as T;
}

export const api = {
  // Public Storefront & Catalog
  getHomepage: () => request<HomepageDataDto>('/homepage'),
  getProducts: (params: Record<string, string | number | boolean | undefined>) => {
    const usp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) usp.set(k, String(v));
    });
    return request<PagedResult<ProductSummaryDto>>(`/products?${usp.toString()}`);
  },
  getProductsByIds: (ids: string[]) =>
    ids.length === 0 ? Promise.resolve([]) : request<ProductSummaryDto[]>(`/products/by-ids?ids=${ids.join(',')}`),
  getProductBySlug: (slug: string) => request<ProductDetailDto>(`/products/${encodeURIComponent(slug)}`),
  createReview: (productId: string, body: { rating: number; title: string; comment: string }) =>
    request<ReviewDto>(`/products/${productId}/reviews`, { method: 'POST', body: JSON.stringify(body) }),
  getCategories: () => request<CategoryDto[]>('/categories'),
  getCategoryBySlug: (slug: string) => request<CategoryDto>(`/categories/${encodeURIComponent(slug)}`),
  getBrands: () => request<BrandDto[]>('/brands'),
  getBrandBySlug: (slug: string) => request<BrandDto>(`/brands/${encodeURIComponent(slug)}`),
  getSearchSuggestions: (q: string) => request<SearchSuggestionDto>(`/search/suggestions?q=${encodeURIComponent(q)}`),

  // Auth & Profile
  login: (body: { email: string; password: string; rememberMe?: boolean; guestSessionId?: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    preferredLanguage?: string;
    guestSessionId?: string;
  }) => request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => request<UserProfileDto>('/auth/me'),
  forgotPassword: (email: string) =>
    request<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (body: { email: string; token: string; newPassword: string }) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  verifyEmail: (body: { email: string; token: string }) =>
    request<{ message: string }>('/auth/verify-email', { method: 'POST', body: JSON.stringify(body) }),
  updateProfile: (body: {
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    preferredLanguage: string;
    avatarUrl?: string;
  }) => request<UserProfileDto>('/users/profile', { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request<{ message: string }>('/users/change-password', { method: 'POST', body: JSON.stringify(body) }),
  getAddresses: () => request<AddressDto[]>('/users/addresses'),
  addAddress: (body: Omit<AddressDto, 'id'>) =>
    request<AddressDto>('/users/addresses', { method: 'POST', body: JSON.stringify(body) }),
  deleteAddress: (id: string) => request<void>(`/users/addresses/${id}`, { method: 'DELETE' }),

  // Cart & Wishlist
  getCart: () => request<CartDto>('/cart'),
  addToCart: (productId: string, productVariantId?: string, quantity = 1) =>
    request<CartDto>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, productVariantId, quantity }),
    }),
  updateCartItem: (itemId: string, quantity: number) =>
    request<CartDto>(`/cart/items/${itemId}`, { method: 'PUT', body: JSON.stringify({ quantity }) }),
  removeCartItem: (itemId: string) => request<CartDto>(`/cart/items/${itemId}`, { method: 'DELETE' }),
  clearCart: () => request<CartDto>('/cart', { method: 'DELETE' }),
  applyCoupon: (code: string) =>
    request<CartDto>('/cart/coupon', { method: 'POST', body: JSON.stringify({ code }) }),
  removeCoupon: () => request<CartDto>('/cart/coupon', { method: 'DELETE' }),

  getWishlist: () => request<WishlistItemDto[]>('/wishlist'),
  addToWishlist: (productId: string) => request<WishlistItemDto[]>(`/wishlist/${productId}`, { method: 'POST' }),
  removeFromWishlist: (productId: string) =>
    request<WishlistItemDto[]>(`/wishlist/${productId}`, { method: 'DELETE' }),
  moveWishlistToCart: (productId: string) =>
    request<CartDto>(`/wishlist/${productId}/move-to-cart`, { method: 'POST' }),

  // Checkout & Orders
  getShippingMethods: () => request<ShippingMethodDto[]>('/checkout/shipping-methods'),
  placeOrder: (body: Record<string, unknown>) =>
    request<OrderDto>('/checkout/place-order', { method: 'POST', body: JSON.stringify(body) }),
  getMyOrders: (page = 1, pageSize = 10) =>
    request<PagedResult<OrderDto>>(`/orders?page=${page}&pageSize=${pageSize}`),
  getOrderByNumber: (orderNumber: string) => request<OrderDto>(`/orders/${encodeURIComponent(orderNumber)}`),
  trackOrder: (orderNumber: string, email: string) =>
    request<OrderDto>('/orders/track', { method: 'POST', body: JSON.stringify({ orderNumber, email }) }),

  // Content & Marketing
  getBlogCategories: () => request<BlogCategoryDto[]>('/blog/categories'),
  getBlogPosts: (params?: { categorySlug?: string; search?: string; page?: number; pageSize?: number }) => {
    const usp = new URLSearchParams();
    if (params?.categorySlug) usp.set('categorySlug', params.categorySlug);
    if (params?.search) usp.set('search', params.search);
    if (params?.page) usp.set('page', String(params.page));
    if (params?.pageSize) usp.set('pageSize', String(params.pageSize));
    return request<PagedResult<BlogPostDto>>(`/blog/posts?${usp.toString()}`);
  },
  getBlogPostBySlug: (slug: string) => request<BlogPostDto>(`/blog/posts/${encodeURIComponent(slug)}`),
  submitContact: (body: { fullName: string; email: string; phone?: string; subject: string; message: string }) =>
    request<ContactMessageDto>('/contact', { method: 'POST', body: JSON.stringify(body) }),
  subscribeNewsletter: (email: string, preferredLanguage = 'en') =>
    request<{ message: string }>('/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email, preferredLanguage }),
    }),
  getPublicSettings: () => request<Record<string, string>>('/settings/public'),

  // Admin Console (19 Modules)
  admin: {
    getDashboard: () => request<AdminDashboardDto>('/admin/dashboard'),
    uploadImage: (file: File, category = 'product') => {
      const fd = new FormData();
      fd.append('file', file);
      return request<UploadedFileDto>(`/admin/uploads?category=${encodeURIComponent(category)}`, {
        method: 'POST',
        body: fd,
      });
    },
    getProducts: (page = 1, search = '') =>
      request<PagedResult<ProductSummaryDto>>(
        `/admin/products?page=${page}&pageSize=15&search=${encodeURIComponent(search)}`
      ),
    getProductById: (id: string) => request<ProductDetailDto>(`/admin/products/${id}`),
    createProduct: (body: Record<string, unknown>) =>
      request<ProductDetailDto>('/admin/products', { method: 'POST', body: JSON.stringify(body) }),
    updateProduct: (id: string, body: Record<string, unknown>) =>
      request<ProductDetailDto>(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteProduct: (id: string) => request<void>(`/admin/products/${id}`, { method: 'DELETE' }),

    getCategories: () => request<CategoryDto[]>('/admin/categories'),
    createCategory: (body: Record<string, unknown>) =>
      request<CategoryDto>('/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
    updateCategory: (id: string, body: Record<string, unknown>) =>
      request<CategoryDto>(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteCategory: (id: string) => request<void>(`/admin/categories/${id}`, { method: 'DELETE' }),

    getBrands: () => request<BrandDto[]>('/admin/brands'),
    createBrand: (body: Record<string, unknown>) =>
      request<BrandDto>('/admin/brands', { method: 'POST', body: JSON.stringify(body) }),
    updateBrand: (id: string, body: Record<string, unknown>) =>
      request<BrandDto>(`/admin/brands/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteBrand: (id: string) => request<void>(`/admin/brands/${id}`, { method: 'DELETE' }),

    getOrders: (page = 1, search = '', status = '') =>
      request<PagedResult<OrderDto>>(
        `/admin/orders?page=${page}&pageSize=15&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`
      ),
    updateOrderStatus: (id: string, status: string, note?: string) =>
      request<OrderDto>(`/admin/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, note }),
      }),
    updateOrderTracking: (id: string, carrierName: string, trackingNumber: string, markAsShipped = true) =>
      request<OrderDto>(`/admin/orders/${id}/tracking`, {
        method: 'PUT',
        body: JSON.stringify({ carrierName, trackingNumber, markAsShipped }),
      }),
    refundOrder: (id: string, reason: string, amount?: number, restockItems = true) =>
      request<OrderDto>(`/admin/orders/${id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ amount, reason, restockItems }),
      }),

    getCustomers: (page = 1, search = '') =>
      request<PagedResult<AdminCustomerDto>>(
        `/admin/customers?page=${page}&pageSize=15&search=${encodeURIComponent(search)}`
      ),
    getCustomerOrders: (id: string) => request<OrderDto[]>(`/admin/customers/${id}/orders`),
    toggleCustomerActive: (id: string, isActive: boolean) =>
      request<{ isActive: boolean }>(`/admin/customers/${id}/active?isActive=${isActive}`, { method: 'PUT' }),

    getUsers: (page = 1, search = '') =>
      request<PagedResult<AdminUserDto>>(`/admin/users?page=${page}&pageSize=15&search=${encodeURIComponent(search)}`),
    updateUserRoles: (id: string, roles: string[], isActive: boolean) =>
      request<AdminUserDto>(`/admin/users/${id}/roles`, {
        method: 'PUT',
        body: JSON.stringify({ roles, isActive }),
      }),

    getCoupons: () => request<CouponDto[]>('/admin/coupons'),
    createCoupon: (body: Record<string, unknown>) =>
      request<CouponDto>('/admin/coupons', { method: 'POST', body: JSON.stringify(body) }),
    updateCoupon: (id: string, body: Record<string, unknown>) =>
      request<CouponDto>(`/admin/coupons/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteCoupon: (id: string) => request<void>(`/admin/coupons/${id}`, { method: 'DELETE' }),

    applyProductDiscount: (productId: string, discountedPrice: number | null, isSpecialOffer: boolean) =>
      request<{ message: string }>('/admin/discounts/product', {
        method: 'POST',
        body: JSON.stringify({ productId, discountedPrice, isSpecialOffer }),
      }),
    applyCategoryBulkDiscount: (categoryId: string, discountPercentage: number, markAsSpecialOffer = true) =>
      request<{ updatedCount: number }>('/admin/discounts/category-bulk', {
        method: 'POST',
        body: JSON.stringify({ categoryId, discountPercentage, markAsSpecialOffer }),
      }),

    getReviews: (page = 1, status = '') =>
      request<PagedResult<ReviewDto>>(`/admin/reviews?page=${page}&pageSize=15&status=${encodeURIComponent(status)}`),
    moderateReview: (id: string, status: 'Approved' | 'Rejected' | 'Pending', adminReply?: string) =>
      request<ReviewDto>(`/admin/reviews/${id}/moderate`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminReply }),
      }),
    deleteReview: (id: string) => request<void>(`/admin/reviews/${id}`, { method: 'DELETE' }),

    getInventory: (page = 1, search = '', lowStockOnly = false) =>
      request<PagedResult<InventoryItemDto>>(
        `/admin/inventory?page=${page}&pageSize=20&search=${encodeURIComponent(search)}&lowStockOnly=${lowStockOnly}`
      ),
    adjustInventory: (body: {
      productId: string;
      variantId?: string;
      quantityChange: number;
      transactionType: string;
      note: string;
    }) => request<{ message: string }>('/admin/inventory/adjust', { method: 'POST', body: JSON.stringify(body) }),
    getInventoryTransactions: (page = 1) =>
      request<PagedResult<InventoryTransactionDto>>(`/admin/inventory/transactions?page=${page}&pageSize=20`),

    getPayments: (page = 1, status = '') =>
      request<PagedResult<PaymentDto>>(`/admin/payments?page=${page}&pageSize=15&status=${encodeURIComponent(status)}`),

    getShipping: () => request<ShippingMethodDto[]>('/admin/shipping'),
    createShipping: (body: Record<string, unknown>) =>
      request<ShippingMethodDto>('/admin/shipping', { method: 'POST', body: JSON.stringify(body) }),
    updateShipping: (id: string, body: Record<string, unknown>) =>
      request<ShippingMethodDto>(`/admin/shipping/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteShipping: (id: string) => request<void>(`/admin/shipping/${id}`, { method: 'DELETE' }),

    getBlogPosts: (page = 1, search = '') =>
      request<PagedResult<BlogPostDto>>(`/admin/blog/posts?page=${page}&pageSize=15&search=${encodeURIComponent(search)}`),
    createBlogCategory: (body: Record<string, unknown>) =>
      request<BlogCategoryDto>('/admin/blog/categories', { method: 'POST', body: JSON.stringify(body) }),
    createBlogPost: (body: Record<string, unknown>) =>
      request<BlogPostDto>('/admin/blog/posts', { method: 'POST', body: JSON.stringify(body) }),
    updateBlogPost: (id: string, body: Record<string, unknown>) =>
      request<BlogPostDto>(`/admin/blog/posts/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteBlogPost: (id: string) => request<void>(`/admin/blog/posts/${id}`, { method: 'DELETE' }),

    getMessages: (page = 1, status = '') =>
      request<PagedResult<ContactMessageDto>>(
        `/admin/messages?page=${page}&pageSize=15&status=${encodeURIComponent(status)}`
      ),
    replyMessage: (id: string, status: string, adminReply?: string) =>
      request<ContactMessageDto>(`/admin/messages/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminReply }),
      }),

    getNewsletter: (page = 1) =>
      request<PagedResult<NewsletterSubscriberDto>>(`/admin/newsletter?page=${page}&pageSize=25`),
    toggleSubscriber: (id: string, isActive: boolean) =>
      request<{ isActive: boolean }>(`/admin/newsletter/${id}/active?isActive=${isActive}`, { method: 'PUT' }),

    getSalesReport: (fromDate?: string, toDate?: string) => {
      const usp = new URLSearchParams();
      if (fromDate) usp.set('fromDate', fromDate);
      if (toDate) usp.set('toDate', toDate);
      return request<SalesReportDto>(`/admin/reports/sales?${usp.toString()}`);
    },

    getSettings: () => request<SiteSettingDto[]>('/admin/settings'),
    updateSettings: (settings: Record<string, string>) =>
      request<{ message: string }>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ settings }),
      }),

    getLogs: (page = 1, search = '', entityName = '') =>
      request<PagedResult<AuditLogDto>>(
        `/admin/logs?page=${page}&pageSize=25&search=${encodeURIComponent(search)}&entityName=${encodeURIComponent(entityName)}`
      ),
  },
};
