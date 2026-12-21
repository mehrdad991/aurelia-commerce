'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { InventoryItemDto, InventoryTransactionDto, PagedResult } from '@/types/api';

export default function AdminInventoryPage() {
  const { locale, notify } = useStore();
  const [inventory, setInventory] = useState<PagedResult<InventoryItemDto> | null>(null);
  const [transactions, setTransactions] = useState<PagedResult<InventoryTransactionDto> | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [qtyDelta, setQtyDelta] = useState('10');
  const [note, setNote] = useState('Warehouse restock');

  const load = useCallback(() => {
    api.admin.getInventory(1, '', lowStockOnly).then((res) => {
      setInventory(res);
      if (res.items[0] && !selectedProductId) setSelectedProductId(res.items[0].productId);
    });
    api.admin.getInventoryTransactions(1).then(setTransactions);
  }, [lowStockOnly, selectedProductId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.adjustInventory({
        productId: selectedProductId,
        quantityChange: Number(qtyDelta),
        transactionType: Number(qtyDelta) > 0 ? 'Restock' : 'ManualAdjustment',
        note,
      });
      notify('Inventory updated and transaction logged.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Adjustment failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Inventory & Stock Ledger</h2>
          <p className="text-xs text-zinc-500">Monitor stock levels, execute restocks, and audit stock movements.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          <span>Show Low-Stock Alerts Only</span>
        </label>
      </div>

      <form
        onSubmit={handleAdjust}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Product</label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          >
            {inventory?.items.map((i) => (
              <option key={i.productId} value={i.productId}>
                {i.productName} ({i.stockQuantity})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Quantity Delta (+/-)</label>
          <input
            type="number"
            required
            value={qtyDelta}
            onChange={(e) => setQtyDelta(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Audit Reason</label>
          <input
            type="text"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Record Adjustment</span>
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-4 text-start">Product</th>
                <th className="p-4 text-start">SKU</th>
                <th className="p-4 text-end">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {inventory?.items.map((item) => (
                <tr key={item.productId}>
                  <td className="p-4 font-semibold">{item.productName}</td>
                  <td className="p-4 font-mono text-zinc-500">{item.sku}</td>
                  <td className={`p-4 text-end font-semibold ${item.isLowStock ? 'text-amber-500' : ''}`}>
                    {item.stockQuantity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                <th className="p-4 text-start">Recent Ledger Event</th>
                <th className="p-4 text-start">Delta</th>
                <th className="p-4 text-start">After</th>
                <th className="p-4 text-end">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {transactions?.items.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-4">
                    <p className="font-semibold">{tx.productName}</p>
                    <p className="text-[11px] text-zinc-500">
                      {tx.transactionType} {tx.note ? `· ${tx.note}` : ''}
                    </p>
                  </td>
                  <td className={`p-4 font-mono font-semibold ${tx.quantityChange > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange}
                  </td>
                  <td className="p-4 font-mono">{tx.stockAfter}</td>
                  <td className="p-4 text-end text-zinc-500">{formatDate(tx.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
