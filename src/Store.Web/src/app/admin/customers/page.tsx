'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { AdminCustomerDto, OrderDto, PagedResult } from '@/types/api';

export default function AdminCustomersPage() {
  const { price, locale, notify } = useStore();
  const [data, setData] = useState<PagedResult<AdminCustomerDto> | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [customerOrders, setCustomerOrders] = useState<OrderDto[] | null>(null);
  const [inspectedEmail, setInspectedEmail] = useState('');

  const load = useCallback(() => {
    api.admin.getCustomers(page, search).then(setData).catch(() => {});
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const inspectOrders = async (c: AdminCustomerDto) => {
    setInspectedEmail(c.email);
    const orders = await api.admin.getCustomerOrders(c.id);
    setCustomerOrders(orders);
  };

  const toggleActive = async (c: AdminCustomerDto) => {
    try {
      await api.admin.toggleCustomerActive(c.id, !c.isActive);
      notify('Account status updated.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Customer Directory</h2>
        <p className="text-xs text-zinc-500">View lifetime spend, order history, and account status.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search customer name or email..."
          className="w-full ps-10 pe-4 py-2.5 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
        />
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Customer</th>
              <th className="p-4 text-start">Joined</th>
              <th className="p-4 text-start">Orders</th>
              <th className="p-4 text-start">Lifetime Spend</th>
              <th className="p-4 text-start">Status</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data?.items.map((c) => (
              <tr key={c.id}>
                <td className="p-4">
                  <p className="font-semibold">{c.fullName}</p>
                  <p className="text-zinc-500">{c.email}</p>
                </td>
                <td className="p-4 text-zinc-500">{formatDate(c.createdAt, locale)}</td>
                <td className="p-4 font-semibold">{c.totalOrders}</td>
                <td className="p-4 font-semibold">{price(c.totalSpent)}</td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      c.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td className="p-4 text-end space-x-2">
                  <button
                    type="button"
                    onClick={() => inspectOrders(c)}
                    className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-gold-500"
                  >
                    Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800"
                  >
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {customerOrders && (
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-3">
          <div className="flex justify-between">
            <h3 className="text-sm font-semibold">Order History for {inspectedEmail}</h3>
            <button type="button" onClick={() => setCustomerOrders(null)} className="text-xs text-zinc-400">
              Close
            </button>
          </div>
          {customerOrders.length === 0 ? (
            <p className="text-xs text-zinc-500">No orders placed by this account.</p>
          ) : (
            customerOrders.map((o) => (
              <div key={o.id} className="flex justify-between text-xs py-2 border-t border-zinc-100 dark:border-zinc-800">
                <span className="font-mono font-semibold">{o.orderNumber}</span>
                <span>{o.status}</span>
                <span className="font-semibold">{price(o.totalAmount)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
