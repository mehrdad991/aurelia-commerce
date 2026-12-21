'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { CouponDto } from '@/types/api';

export default function AdminCouponsPage() {
  const { notify } = useStore();
  const [coupons, setCoupons] = useState<CouponDto[]>([]);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'Percentage' | 'FixedAmount'>('Percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [minPurchase, setMinPurchase] = useState('100');

  const load = () => api.admin.getCoupons().then(setCoupons).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createCoupon({
        code: code.toUpperCase(),
        description,
        discountType,
        discountValue: Number(discountValue),
        minimumPurchaseAmount: minPurchase ? Number(minPurchase) : null,
        isActive: true,
      });
      setCode('');
      setDescription('');
      notify('Coupon created.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create coupon.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Privilege Coupons Engine</h2>
        <p className="text-xs text-zinc-500">
          Configure percentage and fixed-amount discount codes with server-enforced thresholds.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="VIP20"
            className="w-full px-3 py-2 rounded-xl text-xs uppercase font-mono bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Description *</label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="20% private collector discount"
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as 'Percentage' | 'FixedAmount')}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          >
            <option value="Percentage">Percentage (%)</option>
            <option value="FixedAmount">Fixed ($)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Value / Min ($)</label>
          <div className="flex gap-1.5">
            <input
              type="number"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-1/2 px-2.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
            <input
              type="number"
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
              className="w-1/2 px-2.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" />
          <span>Create</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Code</th>
              <th className="p-4 text-start">Description</th>
              <th className="p-4 text-start">Benefit</th>
              <th className="p-4 text-start">Min Order</th>
              <th className="p-4 text-start">Used</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-mono font-semibold">{c.code}</td>
                <td className="p-4">{c.description}</td>
                <td className="p-4 font-semibold">
                  {c.discountType === 'Percentage' ? `${c.discountValue}%` : `$${c.discountValue}`}
                </td>
                <td className="p-4">{c.minimumPurchaseAmount ? `$${c.minimumPurchaseAmount}` : '—'}</td>
                <td className="p-4">
                  {c.currentUsageCount} {c.usageLimit ? `/ ${c.usageLimit}` : ''}
                </td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.admin.deleteCoupon(c.id);
                      load();
                    }}
                    className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
