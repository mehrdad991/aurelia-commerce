'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, Package, ShieldCheck } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { OrderDto } from '@/types/api';

export default function OrderConfirmationPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params?.orderNumber || '';
  const { locale, price } = useStore();
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    api
      .getOrderByNumber(orderNumber)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-center">Loading receipt...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="p-8 sm:p-10 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 text-center space-y-4 shadow-luxury">
        <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-600 dark:text-gold-400">
          Acquisition Confirmed
        </p>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">
          {locale === 'fa' ? 'از خرید شما سپاسگزاریم' : 'Thank you for your order.'}
        </h1>
        <p className="text-sm text-zinc-500">
          Order Number:{' '}
          <strong className="font-mono text-zinc-900 dark:text-white">{orderNumber}</strong>
        </p>

        {order && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>
              Status: {order.status} · Payment: {order.paymentStatus}
            </span>
          </div>
        )}
      </div>

      {order && (
        <div className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4 text-xs text-zinc-500">
            <span>Placed on {formatDate(order.createdAt, locale)}</span>
            <span>Shipping via {order.shippingMethodName}</span>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {order.items.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center gap-4">
                <img
                  src={resolveMediaUrl(item.imageUrl)}
                  alt={item.productName}
                  className="w-16 h-16 rounded-xl object-cover bg-zinc-100"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{item.productName}</p>
                  <p className="text-xs text-zinc-500">
                    SKU: {item.sku} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold">{price(item.totalPrice)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex justify-between text-zinc-500">
              <span>Subtotal</span>
              <span>{price(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({order.couponCode})</span>
                <span>-{price(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-500">
              <span>Shipping</span>
              <span>{price(order.shippingAmount)}</span>
            </div>
            <div className="flex justify-between text-zinc-500">
              <span>Tax</span>
              <span>{price(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span>Total Paid</span>
              <span>{price(order.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}&email=${encodeURIComponent(order.customerEmail)}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
            >
              <Package className="w-4 h-4" />
              <span>Track Shipment</span>
            </Link>
            <Link
              href="/products"
              className="px-6 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
            >
              Continue Exploring
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
