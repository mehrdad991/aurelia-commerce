'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { OrderDto, PagedResult } from '@/types/api';

export default function OrderHistoryPage() {
  const router = useRouter();
  const { user, authLoading, price, locale, t } = useStore();
  const [data, setData] = useState<PagedResult<OrderDto> | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      api.getMyOrders(page, 8).then(setData).catch(() => {});
    }
  }, [authLoading, page, router, user]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: t.nav.account, href: '/account' },
          { label: 'Order History' },
        ]}
      />
      <h1 className="text-3xl font-serif font-semibold">Order History</h1>

      {!data || data.items.length === 0 ? (
        <div className="p-12 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-center space-y-4">
          <p className="text-sm text-zinc-500">No orders recorded yet.</p>
          <Link
            href="/products"
            className="inline-block px-6 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
          >
            {t.nav.catalog}
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {data.items.map((order) => (
            <div
              key={order.id}
              className="p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div>
                  <Link
                    href={`/checkout/confirmation/${order.orderNumber}`}
                    className="font-mono text-base font-semibold hover:text-gold-600"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="text-xs text-zinc-500">{formatDate(order.createdAt, locale)}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gold-500/15 text-gold-700 dark:text-gold-300">
                    {order.status}
                  </span>
                  <span className="text-base font-semibold">{price(order.totalAmount)}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.imageUrl)}
                      alt={item.productName}
                      className="w-14 h-14 rounded-xl object-cover bg-zinc-100"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="text-xs font-semibold hover:text-gold-600 block truncate"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-[11px] text-zinc-500">
                        Qty {item.quantity} · {price(item.unitPrice)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {data.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={!data.hasPreviousPage}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-xl border text-xs disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!data.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-xl border text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
