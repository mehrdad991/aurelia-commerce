'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function CartPage() {
  const {
    cart,
    locale,
    price,
    t,
    updateCartQty,
    removeCartItem,
    applyCouponCode,
    removeCouponCode,
    notify,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim() || applyingCoupon) return;
    setApplyingCoupon(true);
    try {
      await applyCouponCode(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.cart.title }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.cart.title}</h1>

      {cart.items.length === 0 ? (
        <div className="py-20 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <p className="text-base text-zinc-500">{t.cart.empty}</p>
          <Link
            href="/products"
            className="inline-block px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
          >
            {t.cart.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center gap-5"
              >
                <img
                  src={resolveMediaUrl(item.imageUrl)}
                  alt={item.productName}
                  className="w-24 h-24 rounded-2xl object-cover bg-zinc-100 dark:bg-zinc-800 shrink-0"
                />

                <div className="flex-1 min-w-0 space-y-1">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="text-base font-semibold hover:text-gold-600 transition-colors block truncate"
                  >
                    {localizeField(item.productName, item.productNameFa, locale)}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    SKU: {item.sku} {item.variantDescription ? `· ${item.variantDescription}` : ''}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-sm font-semibold">{price(item.unitPrice)}</span>
                    {item.originalUnitPrice > item.unitPrice && (
                      <span className="text-xs text-zinc-400 line-through">
                        {price(item.originalUnitPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-700 px-1.5 py-1">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, item.quantity - 1)}
                      className="p-1.5 hover:text-gold-600"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.availableStock}
                      className="p-1.5 hover:text-gold-600 disabled:opacity-35"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-end min-w-[90px]">
                    <p className="text-base font-semibold">{price(item.lineTotal)}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeCartItem(item.id)}
                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary & Coupon */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-6 shadow-card">
              <h2 className="text-lg font-serif font-semibold">Summary</h2>

              {/* Coupon Form */}
              {cart.appliedCouponCode ? (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Tag className="w-3.5 h-3.5" />
                    {cart.appliedCouponCode}
                  </span>
                  <button type="button" onClick={removeCouponCode} className="hover:text-red-500">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={t.cart.couponPlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none uppercase"
                  />
                  <button
                    type="submit"
                    disabled={applyingCoupon}
                    className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-medium"
                  >
                    {t.cart.apply}
                  </button>
                </form>
              )}

              <div className="space-y-3 text-sm pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{t.cart.subtotal}</span>
                  <span>{price(cart.subtotal)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>{t.cart.discount}</span>
                    <span>-{price(cart.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{t.cart.shipping}</span>
                  <span>{cart.estimatedShipping === 0 ? t.cart.free : price(cart.estimatedShipping)}</span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>{t.cart.tax}</span>
                  <span>{price(cart.estimatedTax)}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  <span>{t.cart.total}</span>
                  <span>{price(cart.finalTotal)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-3.5 px-6 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-medium text-sm inline-flex items-center justify-center gap-2 hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white transition-colors"
              >
                <span>{t.cart.proceedToCheckout}</span>
                <ArrowRight className={`w-4 h-4 ${locale === 'fa' ? 'rotate-180' : ''}`} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
