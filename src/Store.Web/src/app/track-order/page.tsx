'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, Search, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { OrderDto } from '@/types/api';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const { locale, price, t, notify } = useStore();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(false);

  const performLookup = async (ord: string, em: string) => {
    if (!ord.trim() || !em.trim()) return;
    setLoading(true);
    try {
      const res = await api.trackOrder(ord.trim(), em.trim());
      setOrder(res);
    } catch (err) {
      setOrder(null);
      notify(err instanceof Error ? err.message : 'Order not found.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = searchParams.get('orderNumber');
    const e = searchParams.get('email');
    if (o && e) {
      performLookup(o, e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.trackOrder }]} />
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.nav.trackOrder}</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Enter your Aurelia order number and checkout email address to inspect real-time fulfillment milestones.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          performLookup(orderNumber, email);
        }}
        className="p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium mb-1">Order Number</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="AUR-20261114-10421"
            className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium mb-1">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="elena@aurelia.store"
            className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Search className="w-4 h-4" />
            <span>Track</span>
          </button>
        </div>
      </form>

      {order && (
        <div className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <p className="text-xs text-zinc-500">Order</p>
              <p className="text-lg font-mono font-semibold">{order.orderNumber}</p>
            </div>
            <span className="px-4 py-1.5 rounded-full text-xs font-semibold bg-gold-500/15 text-gold-700 dark:text-gold-300">
              {order.status}
            </span>
          </div>

          {order.trackingNumber && (
            <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-950 flex items-center gap-3 text-sm">
              <Truck className="w-5 h-5 text-gold-500 shrink-0" />
              <div>
                <p className="font-semibold">{order.carrierName || 'Insured Courier'}</p>
                <p className="text-xs text-zinc-500 font-mono">Tracking: {order.trackingNumber}</p>
              </div>
            </div>
          )}

          {/* Status History Timeline */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Fulfillment Timeline
            </h3>
            <div className="space-y-4 ps-3 border-s-2 border-gold-500/40">
              {order.statusHistory.map((h) => (
                <div key={h.id} className="relative ps-4 space-y-0.5">
                  <CheckCircle2 className="w-4 h-4 text-gold-500 bg-white dark:bg-zinc-900 absolute -start-[9px] top-0.5" />
                  <p className="text-sm font-semibold">{h.status}</p>
                  {h.note && <p className="text-xs text-zinc-500">{h.note}</p>}
                  <p className="text-[11px] text-zinc-400">{formatDate(h.createdAt, locale)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-2 text-zinc-500">
              <Package className="w-4 h-4" />
              {order.items.length} item(s)
            </span>
            <span className="font-semibold">Total: {price(order.totalAmount)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto p-8">Loading tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
