'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, LayoutDashboard, LogOut, MapPin, Package, Settings } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { OrderDto } from '@/types/api';

export default function CustomerDashboardPage() {
  const router = useRouter();
  const { user, authLoading, isStaff, wishlist, logout, price, locale, t } = useStore();
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      api
        .getMyOrders(1, 5)
        .then((res) => {
          setOrders(res.items);
          setTotalOrders(res.totalCount);
        })
        .catch(() => {});
    }
  }, [authLoading, router, user]);

  if (authLoading || !user) {
    return <div className="max-w-5xl mx-auto p-12 text-center">Loading account...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.account }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-semibold">
            {locale === 'fa' ? `خوش آمدید، ${user.fullName}` : `Welcome, ${user.fullName}`}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isStaff && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold-500 text-zinc-950 text-xs font-semibold"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>{t.nav.admin}</span>
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:text-red-500"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </div>

      {/* Quick Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Link
          href="/account/orders"
          className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-gold-500 transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-xs text-zinc-500">Total Acquisitions</p>
            <p className="text-2xl font-semibold mt-1">{totalOrders}</p>
          </div>
          <Package className="w-7 h-7 text-gold-500" />
        </Link>

        <Link
          href="/wishlist"
          className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-gold-500 transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-xs text-zinc-500">{t.nav.wishlist}</p>
            <p className="text-2xl font-semibold mt-1">{wishlist.length}</p>
          </div>
          <Heart className="w-7 h-7 text-gold-500" />
        </Link>

        <Link
          href="/account/profile"
          className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-gold-500 transition-colors flex items-center justify-between"
        >
          <div>
            <p className="text-xs text-zinc-500">Profile & Addresses</p>
            <p className="text-sm font-semibold mt-1">Manage Account →</p>
          </div>
          <Settings className="w-7 h-7 text-gold-500" />
        </Link>
      </div>

      {/* Recent Orders */}
      <div className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-serif font-semibold">Recent Orders</h2>
          <Link href="/account/orders" className="text-xs font-semibold text-gold-600 hover:underline">
            View Full Order History →
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500">You have not placed any orders yet.</p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {orders.map((ord) => (
              <div key={ord.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link
                    href={`/checkout/confirmation/${ord.orderNumber}`}
                    className="font-mono text-sm font-semibold hover:text-gold-600"
                  >
                    {ord.orderNumber}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {formatDate(ord.createdAt, locale)} · {ord.items.length} item(s)
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800">
                    {ord.status}
                  </span>
                  <span className="text-sm font-semibold">{price(ord.totalAmount)}</span>
                  <Link
                    href={`/track-order?orderNumber=${encodeURIComponent(ord.orderNumber)}&email=${encodeURIComponent(ord.customerEmail)}`}
                    className="inline-flex items-center gap-1 text-xs text-gold-600 hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Track</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
