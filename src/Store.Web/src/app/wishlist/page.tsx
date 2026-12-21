'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function WishlistPage() {
  const { user, wishlist, locale, price, t, toggleWishlist, moveWishlistToCart } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.wishlist }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.nav.wishlist}</h1>

      {!user ? (
        <div className="py-20 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-center space-y-4">
          <p className="text-sm text-zinc-500">
            {locale === 'fa'
              ? 'برای مشاهده لیست علاقه‌مندی‌های ذخیره‌شده خود وارد حساب شوید.'
              : 'Sign in to access your persistent wishlist across devices.'}
          </p>
          <Link
            href="/login"
            className="inline-block px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
          >
            {t.nav.signIn}
          </Link>
        </div>
      ) : wishlist.length === 0 ? (
        <div className="py-20 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-center space-y-4">
          <Heart className="w-10 h-10 mx-auto text-zinc-300" />
          <p className="text-sm text-zinc-500">
            {locale === 'fa' ? 'لیست علاقه‌مندی‌های شما خالی است.' : 'Your wishlist is currently empty.'}
          </p>
          <Link
            href="/products"
            className="inline-block px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
          >
            {t.nav.catalog}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden flex flex-col justify-between"
            >
              <div>
                <Link href={`/products/${item.product.slug}`} className="aspect-square block bg-zinc-100 overflow-hidden">
                  <img
                    src={resolveMediaUrl(item.product.primaryImageUrl)}
                    alt={item.product.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </Link>
                <div className="p-4 space-y-1.5">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="font-semibold text-sm hover:text-gold-600 line-clamp-1"
                  >
                    {localizeField(item.product.name, item.product.nameFa, locale)}
                  </Link>
                  <p className="text-base font-semibold">{price(item.product.effectivePrice)}</p>
                </div>
              </div>

              <div className="p-4 pt-0 flex items-center gap-2">
                <button
                  type="button"
                  disabled={!item.product.inStock}
                  onClick={() => moveWishlistToCart(item.productId)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{t.product.moveToCart}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(item.productId)}
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-red-500"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
