'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { AdminDashboardDto } from '@/types/api';

export default function AdminDashboardPage() {
  const { price, locale } = useStore();
  const [data, setData] = useState<AdminDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.admin
      .getDashboard()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="p-12 text-center text-sm text-zinc-500">Loading real-time SQL analytics...</div>;
  }

  const maxRev = Math.max(1, ...data.revenueChart.map((r) => r.revenue));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Executive Dashboard</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Live SQL Server telemetry across revenue, fulfillment, inventory alerts, and catalog velocity.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        {[
          { label: 'Total Revenue', val: price(data.totalRevenue), icon: DollarSign, accent: 'text-emerald-500' },
          { label: 'Total Orders', val: String(data.totalOrders), icon: Package, accent: 'text-gold-500' },
          { label: 'Pending / Active', val: String(data.pendingOrders), icon: Clock, accent: 'text-blue-500' },
          { label: 'Customers', val: String(data.totalCustomers), icon: Users, accent: 'text-indigo-500' },
          { label: 'Catalog Products', val: String(data.totalProducts), icon: ShoppingBag, accent: 'text-purple-500' },
          { label: 'Low-Stock Alerts', val: String(data.lowStockCount), icon: AlertTriangle, accent: 'text-amber-500' },
        ].map((kpi, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-500">{kpi.label}</span>
              <kpi.icon className={`w-4 h-4 ${kpi.accent}`} />
            </div>
            <p className="text-xl font-semibold">{kpi.val}</p>
          </div>
        ))}
      </div>

      {/* Revenue Chart + Order Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-gold-500" />
                7-Day Revenue Performance
              </h3>
              <p className="text-xs text-zinc-500">Verified paid & fulfilled orders</p>
            </div>
            <Link href="/admin/reports" className="text-xs text-gold-600 hover:underline">
              Full Analytics →
            </Link>
          </div>

          <div className="h-52 flex items-end gap-3 pt-6">
            {data.revenueChart.map((pt, idx) => {
              const heightPct = Math.max(6, Math.round((pt.revenue / maxRev) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] text-zinc-500 font-medium">
                    {pt.revenue > 0 ? price(pt.revenue) : '—'}
                  </span>
                  <div
                    className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-zinc-900 to-gold-500 dark:from-gold-600 dark:to-gold-300 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[11px] text-zinc-500">{pt.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-4">
          <h3 className="text-base font-semibold">Order Status Distribution</h3>
          <div className="space-y-3">
            {data.orderStatusBreakdown.map((item) => (
              <div key={item.status} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{item.status}</span>
                  <span className="text-zinc-500">{item.count}</span>
                </div>
                <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gold-500 rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((item.count / Math.max(1, data.totalOrders)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts & Best Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Low-Stock Inventory Alerts
            </h3>
            <Link href="/admin/inventory" className="text-xs text-gold-600 hover:underline">
              Manage Stock →
            </Link>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <p className="text-xs text-zinc-500">All active products are comfortably stocked.</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.lowStockProducts.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveMediaUrl(p.primaryImageUrl)}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg object-cover bg-zinc-100"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{p.name}</p>
                      <p className="text-[11px] text-zinc-500">{p.sku}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    {p.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Best-Selling Products</h3>
            <Link href="/admin/products" className="text-xs text-gold-600 hover:underline">
              Catalog →
            </Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data.bestSellingProducts.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveMediaUrl(p.primaryImageUrl)}
                    alt={p.name}
                    className="w-10 h-10 rounded-lg object-cover bg-zinc-100"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{p.name}</p>
                    <p className="text-[11px] text-zinc-500">{price(p.effectivePrice)}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold">{p.soldCount} sold</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Recent Orders</h3>
          <Link href="/admin/orders" className="text-xs text-gold-600 hover:underline">
            View All Orders →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="py-2.5 text-start">Order #</th>
                <th className="py-2.5 text-start">Customer</th>
                <th className="py-2.5 text-start">Date</th>
                <th className="py-2.5 text-start">Status</th>
                <th className="py-2.5 text-end">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.recentOrders.map((ord) => (
                <tr key={ord.id}>
                  <td className="py-3 font-mono font-semibold">{ord.orderNumber}</td>
                  <td className="py-3">{ord.customerFullName}</td>
                  <td className="py-3 text-zinc-500">{formatDate(ord.createdAt, locale)}</td>
                  <td className="py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 font-medium">
                      {ord.status}
                    </span>
                  </td>
                  <td className="py-3 text-end font-semibold">{price(ord.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
