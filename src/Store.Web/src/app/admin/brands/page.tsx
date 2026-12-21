'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { BrandDto } from '@/types/api';

export default function AdminBrandsPage() {
  const { notify } = useStore();
  const [brands, setBrands] = useState<BrandDto[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const load = () => api.admin.getBrands().then(setBrands).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createBrand({
        name,
        description,
        websiteUrl: websiteUrl || null,
        logoUrl: '/images/catalog/hero-desk.jpg',
        isActive: true,
        isFeatured: true,
      });
      setName('');
      setDescription('');
      setWebsiteUrl('');
      notify('Brand added.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create brand.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Partner Brands & Ateliers</h2>
        <p className="text-xs text-zinc-500">Manage partner houses, websites, and storefront visibility.</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Brand Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Website</label>
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Brand</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Brand</th>
              <th className="p-4 text-start">Slug</th>
              <th className="p-4 text-start">Products</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {brands.map((b) => (
              <tr key={b.id}>
                <td className="p-4 font-semibold">{b.name}</td>
                <td className="p-4 font-mono text-zinc-500">{b.slug}</td>
                <td className="p-4">{b.productCount}</td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.admin.deleteBrand(b.id);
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
