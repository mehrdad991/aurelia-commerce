'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';

export function CartDrawer() {
  const {
    cart,
    isCartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeCartItem,
    price,
    locale,
    t,
  } = useStore();

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: locale === 'fa' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: locale === 'fa' ? '-100%' : '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-0 end-0 bottom-0 z-50 w-full max-w-md bg-white dark:bg-zinc-950 border-s border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col"
          >
            <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-gold-600 dark:text-gold-400" />
                <h2 className="text-base font-semibold">{t.cart.title}</h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
                  {cart.totalItems}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.cart.empty}</p>
                <Link
                  href="/products"
                  onClick={() => setCartDrawerOpen(false)}
                  className="px-6 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
                >
                  {t.cart.continueShopping}
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-900 px-6">
                  {cart.items.map((item) => (
                    <div key={item.id} className="py-4 flex gap-4">
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.productName}
                        className="w-20 h-20 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-900 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:text-gold-600 line-clamp-1"
                        >
                          {localizeField(item.productName, item.productNameFa, locale)}
                        </Link>
                        {item.variantDescription && (
                          <p className="text-xs text-zinc-500 mt-0.5">{item.variantDescription}</p>
                        )}
                        <p className="text-sm font-semibold mt-1">{price(item.unitPrice)}</p>

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-800">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, item.quantity - 1)}
                              className="p-1.5 hover:text-gold-600"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, item.quantity + 1)}
                              disabled={item.quantity >= item.availableStock}
                              className="p-1.5 hover:text-gold-600 disabled:opacity-35"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3">
                  <div className="space-y-1.5 text-sm">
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
                    <div className="flex justify-between font-semibold text-base pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <span>{t.cart.total}</span>
                      <span>{price(cart.finalTotal)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <Link
                      href="/cart"
                      onClick={() => setCartDrawerOpen(false)}
                      className="py-3 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-center text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      {t.nav.cart}
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={() => setCartDrawerOpen(false)}
                      className="py-3 px-4 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-center text-sm font-medium hover:opacity-90 transition-opacity"
                    >
                      {t.checkout.title}
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
