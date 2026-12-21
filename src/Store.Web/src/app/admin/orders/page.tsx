'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Search, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { OrderDto, PagedResult } from '@/types/api';

const ORDER_STATUSES = [
  'Pending',
  'AwaitingPayment',
  'Paid',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Refunded',
];

export default function AdminOrdersPage() {
  const { price, locale, notify } = useStore();
  const [data, setData] = useState<PagedResult<OrderDto> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderDto | null>(null);

  const [carrier, setCarrier] = useState('DHL Express');
  const [tracking, setTracking] = useState('');
  const [refundReason, setRefundReason] = useState('Customer requested return');

  const load = useCallback(() => {
    api.admin.getOrders(page, search, statusFilter).then(setData).catch(() => {});
  }, [page, search, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const updated = await api.admin.updateOrderStatus(orderId, newStatus);
      if (selectedOrder?.id === orderId) setSelectedOrder(updated);
      notify(`Order updated to ${newStatus}.`, 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleTrackingUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      const updated = await api.admin.updateOrderTracking(selectedOrder.id, carrier, tracking, true);
      setSelectedOrder(updated);
      notify('Tracking updated and order marked Shipped.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Tracking update failed.', 'error');
    }
  };

  const handleRefund = async () => {
    if (!selectedOrder) return;
    try {
      const updated = await api.admin.refundOrder(selectedOrder.id, refundReason, undefined, true);
      setSelectedOrder(updated);
      notify('Gateway refund processed & stock restored.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Refund failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Orders & Fulfillment</h2>
        <p className="text-xs text-zinc-500">
          Inspect orders, progress fulfillment states, update courier tracking, and execute gateway refunds.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search order #, customer name, or email..."
            className="w-full ps-10 pe-4 py-2.5 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-4 text-start">Order #</th>
                <th className="p-4 text-start">Customer</th>
                <th className="p-4 text-start">Date</th>
                <th className="p-4 text-start">Status</th>
                <th className="p-4 text-end">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data?.items.map((ord) => (
                <tr
                  key={ord.id}
                  onClick={() => {
                    setSelectedOrder(ord);
                    setCarrier(ord.carrierName || 'DHL Express');
                    setTracking(ord.trackingNumber || '');
                  }}
                  className={`cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900 ${
                    selectedOrder?.id === ord.id ? 'bg-gold-500/10' : ''
                  }`}
                >
                  <td className="p-4 font-mono font-semibold">{ord.orderNumber}</td>
                  <td className="p-4">
                    <p className="font-medium">{ord.customerFullName}</p>
                    <p className="text-[11px] text-zinc-500">{ord.customerEmail}</p>
                  </td>
                  <td className="p-4 text-zinc-500">{formatDate(ord.createdAt, locale)}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 font-medium">
                      {ord.status}
                    </span>
                  </td>
                  <td className="p-4 text-end font-semibold">{price(ord.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Order Inspector Panel */}
        <div className="xl:col-span-5">
          {selectedOrder ? (
            <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-5">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <div>
                  <h3 className="font-mono text-base font-semibold">{selectedOrder.orderNumber}</h3>
                  <p className="text-xs text-zinc-500">Payment: {selectedOrder.paymentStatus}</p>
                </div>

                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs space-y-1">
                <p className="font-semibold">Shipping Address</p>
                <p className="text-zinc-500">
                  {selectedOrder.customerFullName} · {selectedOrder.customerPhone}
                </p>
                <p className="text-zinc-500">
                  {selectedOrder.shippingAddressLine1}, {selectedOrder.shippingCity},{' '}
                  {selectedOrder.shippingState} {selectedOrder.shippingPostalCode}
                </p>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between">
                    <span>
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="font-semibold">{price(item.totalPrice)}</span>
                  </div>
                ))}
              </div>

              {/* Tracking Updater */}
              <form onSubmit={handleTrackingUpdate} className="space-y-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-gold-500" />
                  Courier Tracking
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Carrier"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Tracking Number"
                    value={tracking}
                    onChange={(e) => setTracking(e.target.value)}
                    className="px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
                >
                  Save Tracking & Dispatch
                </button>
              </form>

              {/* Gateway Refund */}
              {selectedOrder.status !== 'Refunded' && selectedOrder.paymentStatus === 'Succeeded' && (
                <div className="space-y-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Refund reason"
                    className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                  <button
                    type="button"
                    onClick={handleRefund}
                    className="w-full py-2 rounded-xl border border-red-500/40 text-red-500 hover:bg-red-500/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Process Full Gateway Refund & Restock</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 text-center text-xs text-zinc-500">
              Select an order from the table to inspect items, update tracking, or issue refunds.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
