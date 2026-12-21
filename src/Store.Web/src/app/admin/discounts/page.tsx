'use client';

import React, { useEffect, useState } from 'react';
import { Percent } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { CategoryDto, ProductSummaryDto } from '@/types/api';

export default function AdminDiscountsPage() {
  const { price, notify } = useStore();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<ProductSummaryDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [bulkPercent, setBulkPercent] = useState('10');

  const load = () => {
    api.admin.getCategories().then((cats) => {
      setCategories(cats);
      if (cats[0] && !selectedCategory) setSelectedCategory(cats[0].id);
    });
    api.admin.getProducts(1, '').then((res) => setProducts(res.items));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBulkApply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.admin.applyCategoryBulkDiscount(selectedCategory, Number(bulkPercent), true);
      notify(`Updated promotional pricing across ${res.updatedCount} product(s).`, 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk discount failed.', 'error');
    }
  };

  const clearDiscount = async (productId: string) => {
    await api.admin.applyProductDiscount(productId, null, false);
    notify('Promotional discount cleared.', 'info');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Promotional Discounts Campaign Manager</h2>
        <p className="text-xs text-zinc-500">
          Launch category-wide markdowns or manage active Special Offer prices.
        </p>
      </div>

      <form
        onSubmit={handleBulkApply}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 flex flex-wrap items-end gap-4"
      >
        <div className="min-w-[220px]">
          <label className="block text-xs font-medium mb-1">Target Category</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="w-40">
          <label className="block text-xs font-medium mb-1">Markdown % (0 resets)</label>
          <input
            type="number"
            min={0}
            max={90}
            value={bulkPercent}
            onChange={(e) => setBulkPercent(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Percent className="w-4 h-4" />
          <span>Apply Category Campaign</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Product</th>
              <th className="p-4 text-start">Regular Price</th>
              <th className="p-4 text-start">Promotional Price</th>
              <th className="p-4 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold">{p.name}</td>
                <td className="p-4">{price(p.price)}</td>
                <td className="p-4 font-semibold text-emerald-600">
                  {p.discountedPrice ? price(p.discountedPrice) : '—'}
                </td>
                <td className="p-4 text-end">
                  {p.discountedPrice && (
                    <button
                      type="button"
                      onClick={() => clearDiscount(p.id)}
                      className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs"
                    >
                      Restore Full Price
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
