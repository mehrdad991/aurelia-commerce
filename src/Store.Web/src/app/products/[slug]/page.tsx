'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate, localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ProductCard } from '@/components/ProductCard';
import type { ProductDetailDto, ProductSummaryDto, ProductVariantDto } from '@/types/api';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const {
    locale,
    price,
    t,
    user,
    addToCart,
    isInWishlist,
    toggleWishlist,
    recentlyViewedIds,
    recordRecentlyViewed,
    notify,
  } = useStore();

  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantDto | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const [recentProducts, setRecentProducts] = useState<ProductSummaryDto[]>([]);
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest'>('newest');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getProductBySlug(slug)
      .then((data) => {
        setProduct(data);
        setSelectedImage(data.images[0]?.url || data.primaryImageUrl || '');
        const firstActiveVariant =
          data.variants.find((v) => v.isActive && v.stockQuantity > 0) ||
          data.variants.find((v) => v.isActive) ||
          null;
        setSelectedVariant(firstActiveVariant);
        recordRecentlyViewed(data.id);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [recordRecentlyViewed, slug]);

  useEffect(() => {
    if (!product) return;
    const otherIds = recentlyViewedIds.filter((id) => id !== product.id).slice(0, 4);
    if (otherIds.length === 0) {
      setRecentProducts([]);
      return;
    }
    api.getProductsByIds(otherIds).then(setRecentProducts).catch(() => {});
  }, [product, recentlyViewedIds]);

  const effectivePrice = selectedVariant ? selectedVariant.effectivePrice : product?.effectivePrice || 0;
  const availableStock = selectedVariant ? selectedVariant.stockQuantity : product?.stockQuantity || 0;
  const activeSku = selectedVariant ? selectedVariant.sku : product?.sku || '';

  const sortedReviews = useMemo(() => {
    if (!product) return [];
    return [...product.reviews].sort((a, b) =>
      reviewSort === 'highest'
        ? b.rating - a.rating
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [product, reviewSort]);

  const handleAddToBag = async () => {
    if (!product || availableStock <= 0 || adding) return;
    setAdding(true);
    try {
      await addToCart(product.id, selectedVariant?.id, qty);
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !user || submittingReview) return;
    setSubmittingReview(true);
    try {
      await api.createReview(product.id, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewTitle('');
      setReviewComment('');
      notify(
        locale === 'fa'
          ? 'دیدگاه شما ثبت شد و پس از تایید مدیریت نمایش داده می‌شود.'
          : 'Thank you. Your review has been submitted for moderation.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-square rounded-3xl bg-zinc-200/60 dark:bg-zinc-900/60 animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 bg-zinc-200/60 dark:bg-zinc-900/60 rounded-xl animate-pulse" />
          <div className="h-6 w-1/3 bg-zinc-200/60 dark:bg-zinc-900/60 rounded-xl animate-pulse" />
          <div className="h-40 bg-zinc-200/60 dark:bg-zinc-900/60 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-serif font-semibold">Product Not Found</h1>
        <Link
          href="/products"
          className="inline-block px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm"
        >
          {t.nav.catalog}
        </Link>
      </div>
    );
  }

  const primaryCat = product.categories[0];
  const wished = isInWishlist(product.id);

  // JSON-LD Product Structured Data for SEO
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: activeSku,
    description: product.shortDescription,
    image: resolveMediaUrl(product.primaryImageUrl),
    brand: product.brandName ? { '@type': 'Brand', name: product.brandName } : undefined,
    offers: {
      '@type': 'Offer',
      price: effectivePrice,
      priceCurrency: 'USD',
      availability:
        availableStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating:
      product.reviewCount > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: product.averageRating,
            reviewCount: product.reviewCount,
          }
        : undefined,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div>
        <Breadcrumbs
          items={[
            { label: t.nav.catalog, href: '/products' },
            ...(primaryCat
              ? [
                  {
                    label: localizeField(primaryCat.name, primaryCat.nameFa, locale),
                    href: `/categories/${primaryCat.slug}`,
                  },
                ]
              : []),
            { label: localizeField(product.name, product.nameFa, locale) },
          ]}
        />

        {/* Main Gallery + Buy Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 mt-4">
          {/* Image Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[4/4] rounded-3xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
              <img
                src={resolveMediaUrl(selectedImage || product.primaryImageUrl)}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(img.url)}
                    className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                      selectedImage === img.url
                        ? 'border-gold-500 scale-102'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(img.url)}
                      alt={img.altText || product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Configuration Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              {product.brandName && (
                <Link
                  href={`/brands/${product.brandSlug}`}
                  className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600 dark:text-gold-400 hover:underline"
                >
                  {product.brandName}
                </Link>
              )}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-semibold leading-tight">
                {localizeField(product.name, product.nameFa, locale)}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 pt-1">
                <span>
                  {t.product.sku}: <strong className="text-zinc-800 dark:text-zinc-200">{activeSku}</strong>
                </span>
                {product.averageRating > 0 && (
                  <span className="inline-flex items-center gap-1 text-zinc-800 dark:text-zinc-200">
                    <Star className="w-4 h-4 fill-gold-400 text-gold-400" />
                    <strong>{product.averageRating.toFixed(1)}</strong>
                    <span className="text-zinc-500">({product.reviewCount})</span>
                  </span>
                )}
              </div>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-3xl font-semibold text-zinc-950 dark:text-white">
                {price(effectivePrice)}
              </span>
              {product.discountedPrice && product.discountedPrice < product.price && (
                <span className="text-lg text-zinc-400 line-through">{price(product.price)}</span>
              )}
            </div>

            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {localizeField(product.fullDescription, product.fullDescriptionFa, locale)}
            </p>

            {/* Variants Selector */}
            {product.variants.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {t.product.selectVariant}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {product.variants
                    .filter((v) => v.isActive)
                    .map((variant) => {
                      const active = selectedVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(variant);
                            setQty(1);
                          }}
                          className={`p-3 rounded-xl border text-start transition-all flex items-center justify-between gap-2 ${
                            active
                              ? 'border-zinc-900 dark:border-gold-400 bg-zinc-900/5 dark:bg-gold-500/10'
                              : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {variant.colorHex && (
                              <span
                                className="w-4 h-4 rounded-full border border-zinc-300 shrink-0"
                                style={{ backgroundColor: variant.colorHex }}
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{variant.name}</p>
                              <p className="text-[11px] text-zinc-500">{price(variant.effectivePrice)}</p>
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-gold-600 shrink-0" />}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Stock Status */}
            <div className="flex items-center gap-2 text-xs font-medium">
              {availableStock <= 0 ? (
                <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4" />
                  {t.product.outOfStock}
                </span>
              ) : availableStock <= product.lowStockThreshold ? (
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  {t.product.lowStock.replace('{count}', String(availableStock))}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.product.inStock} ({availableStock})
                </span>
              )}
            </div>

            {/* Quantity + Add to Cart + Wishlist */}
            <div className="flex items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-full border border-zinc-300 dark:border-zinc-700 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2 hover:text-gold-600"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  disabled={qty >= availableStock}
                  className="p-2 hover:text-gold-600 disabled:opacity-35"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={availableStock <= 0 || adding}
                onClick={handleAddToBag}
                className="flex-1 py-3.5 px-6 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-medium text-sm inline-flex items-center justify-center gap-2 hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white transition-colors disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{availableStock > 0 ? t.product.addToCart : t.product.outOfStock}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Wishlist"
                className={`p-3.5 rounded-full border transition-colors ${
                  wished
                    ? 'border-gold-500 bg-gold-500/10 text-gold-600 dark:text-gold-400'
                    : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-900'
                }`}
              >
                <Heart className={`w-5 h-5 ${wished ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Delivery & Guarantee */}
            <div className="p-4 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-zinc-800 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-gold-500 shrink-0" />
                <span>Complimentary insured delivery on orders above $250</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-gold-500 shrink-0" />
                <span>30-day effortless returns · 3-Year Aurelia Atelier Warranty</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specifications */}
      {Object.keys(product.specifications).length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-serif font-semibold">{t.product.specifications}</h2>
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
            {Object.entries(product.specifications).map(([key, val]) => (
              <div key={key} className="grid grid-cols-1 sm:grid-cols-3 px-6 py-4 gap-2 text-sm">
                <span className="font-medium text-zinc-500">{key}</span>
                <span className="sm:col-span-2 text-zinc-900 dark:text-zinc-100">{val}</span>
              </div>
            ))}
            {product.dimensions && (
              <div className="grid grid-cols-1 sm:grid-cols-3 px-6 py-4 gap-2 text-sm">
                <span className="font-medium text-zinc-500">Dimensions</span>
                <span className="sm:col-span-2">{product.dimensions}</span>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Reviews & Write Review */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif font-semibold">
              {t.product.reviews} ({sortedReviews.length})
            </h2>
            <select
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value as 'newest' | 'highest')}
              className="px-3 py-1.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest Rating</option>
            </select>
          </div>

          {sortedReviews.length === 0 ? (
            <p className="text-sm text-zinc-500">No approved reviews yet. Be the first collector to share feedback.</p>
          ) : (
            <div className="space-y-4">
              {sortedReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex text-gold-400">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-sm font-semibold">{rev.title}</span>
                    </div>
                    <span className="text-xs text-zinc-400">{formatDate(rev.createdAt, locale)}</span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">{rev.comment}</p>
                  <div className="flex items-center gap-3 text-xs text-zinc-500">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">{rev.authorName}</span>
                    {rev.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t.product.verifiedPurchase}
                      </span>
                    )}
                  </div>
                  {rev.adminReply && (
                    <div className="mt-3 p-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-950 border-s-2 border-gold-500 text-xs space-y-1">
                      <p className="font-semibold text-gold-600 dark:text-gold-400">Aurelia Concierge Response</p>
                      <p className="text-zinc-600 dark:text-zinc-300">{rev.adminReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Review Form */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
            <h3 className="text-lg font-serif font-semibold">{t.product.writeReview}</h3>
            {!user ? (
              <div className="space-y-3 text-sm text-zinc-500">
                <p>Sign in to your Aurelia account to leave a verified review.</p>
                <Link
                  href="/login"
                  className="inline-block px-5 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
                >
                  {t.nav.signIn}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium mb-1">Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating ? 'fill-gold-400 text-gold-400' : 'text-zinc-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Headline</label>
                  <input
                    type="text"
                    required
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Review (min 10 chars)</label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share build quality, acoustics, and daily impressions..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium disabled:opacity-50"
                >
                  {submittingReview ? 'Submitting...' : t.product.writeReview}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {product.relatedProducts.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-serif font-semibold">{t.product.relatedProducts}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {product.relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-2xl font-serif font-semibold">{t.product.recentlyViewed}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
