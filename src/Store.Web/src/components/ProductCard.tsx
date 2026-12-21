'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { ProductSummaryDto } from '@/types/api';

export function ProductCard({ product }: { product: ProductSummaryDto }) {
  const { locale, price, t, addToCart, isInWishlist, toggleWishlist } = useStore();
  const [busy, setBusy] = useState(false);

  const wished = isInWishlist(product.id);
  const hasDiscount =
    product.discountedPrice !== undefined &&
    product.discountedPrice !== null &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price;

  const discountPct = hasDiscount
    ? Math.round(((product.price - product.effectivePrice) / product.price) * 100)
    : 0;

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!product.inStock || busy) return;
    setBusy(true);
    try {
      await addToCart(product.id, undefined, 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="group relative rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800/80 overflow-hidden shadow-card hover:shadow-luxury transition-all duration-300 flex flex-col">
      {/* Studio Image Container */}
      <Link href={`/products/${product.slug}`} className="relative aspect-[4/4.4] overflow-hidden bg-zinc-100 dark:bg-zinc-900 block">
        <img
          src={resolveMediaUrl(product.primaryImageUrl)}
          alt={localizeField(product.name, product.nameFa, locale)}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Badges */}
        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950">
              -{discountPct}%
            </span>
          )}
          {!product.inStock ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-600 text-white">
              {t.product.outOfStock}
            </span>
          ) : product.isLowStock ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/95 text-zinc-950">
              {locale === 'fa' ? `${product.stockQuantity} عدد باقی‌مانده` : `${product.stockQuantity} left`}
            </span>
          ) : null}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label="Toggle wishlist"
          className={`absolute top-3 end-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-colors ${
            wished
              ? 'bg-zinc-900 text-gold-400 dark:bg-white dark:text-red-500'
              : 'bg-white/80 dark:bg-zinc-950/70 text-zinc-700 dark:text-zinc-200 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
        </button>
      </Link>

      {/* Product Info */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1">
            <span className="uppercase tracking-wider font-medium truncate">
              {product.brandName || localizeField(product.primaryCategoryName, product.primaryCategoryNameFa, locale)}
            </span>
            {product.averageRating > 0 && (
              <span className="inline-flex items-center gap-1 shrink-0 text-zinc-700 dark:text-zinc-300">
                <Star className="w-3.5 h-3.5 fill-gold-400 text-gold-400" />
                <span>{product.averageRating.toFixed(1)}</span>
              </span>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-gold-600 dark:group-hover:text-gold-400 transition-colors line-clamp-2"
          >
            {localizeField(product.name, product.nameFa, locale)}
          </Link>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
            {localizeField(product.shortDescription, product.shortDescriptionFa, locale)}
          </p>
        </div>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-zinc-100 dark:border-zinc-800/70">
          <div className="flex flex-col">
            <span className="text-base font-semibold text-zinc-900 dark:text-white">
              {price(product.effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-zinc-400 line-through">{price(product.price)}</span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock || busy}
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white dark:hover:text-zinc-950 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.inStock ? t.product.addToCart : t.product.outOfStock}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
