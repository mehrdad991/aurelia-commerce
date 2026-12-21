'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { ShippingMethodDto } from '@/types/api';

export default function AdminShippingPage() {
  const { price, notify } = useStore();
  const [methods, setMethods] = useState<ShippingMethodDto[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [baseCost, setBaseCost] = useState('25');
  const [freeThreshold, setFreeThreshold] = useState('350');

  const load = () => api.admin.getShipping().then(setMethods).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createShipping({
        name,
        code,
        baseCost: Number(baseCost),
        freeShippingThreshold: freeThreshold ? Number(freeThreshold) : null,
        estimatedDaysMin: 2,
        estimatedDaysMax: 4,
        isActive: true,
        displayOrder: methods.length + 1,
      });
      setName('');
      setCode('');
      notify('Shipping method created.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create shipping method.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Shipping Methods & Rates</h2>
        <p className="text-xs text-zinc-500">Manage courier tiers, delivery SLAs, and complimentary shipping thresholds.</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Method Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="International Air"
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="intl-air"
            className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Base Cost</label>
          <input
            type="number"
            required
            value={baseCost}
            onChange={(e) => setBaseCost(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Free Threshold</label>
          <input
            type="number"
            value={freeThreshold}
            onChange={(e) => setFreeThreshold(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Method</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Method</th>
              <th className="p-4 text-start">Code</th>
              <th className="p-4 text-start">Rate</th>
              <th className="p-4 text-start">Free Above</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {methods.map((m) => (
              <tr key={m.id}>
                <td className="p-4 font-semibold">{m.name}</td>
                <td className="p-4 font-mono text-zinc-500">{m.code}</td>
                <td className="p-4 font-semibold">{price(m.baseCost)}</td>
                <td className="p-4">{m.freeShippingThreshold ? price(m.freeShippingThreshold) : '—'}</td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.admin.deleteShipping(m.id);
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
