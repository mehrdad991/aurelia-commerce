'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { CategoryDto } from '@/types/api';

export default function AdminCategoriesPage() {
  const { notify } = useStore();
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [name, setName] = useState('');
  const [nameFa, setNameFa] = useState('');
  const [description, setDescription] = useState('');
  const [parentCategoryId, setParentCategoryId] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);

  const load = () => api.admin.getCategories().then(setCategories).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.createCategory({
        name,
        nameFa: nameFa || null,
        description: description || null,
        imageUrl: '/images/catalog/hero-desk.jpg',
        parentCategoryId: parentCategoryId || null,
        displayOrder: categories.length + 1,
        isActive: true,
        isFeatured,
      });
      setName('');
      setNameFa('');
      setDescription('');
      notify('Category created.', 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create category.', 'error');
    }
  };

  const handleToggleActive = async (cat: CategoryDto) => {
    await api.admin.updateCategory(cat.id, {
      name: cat.name,
      nameFa: cat.nameFa,
      slug: cat.slug,
      description: cat.description,
      imageUrl: cat.imageUrl,
      parentCategoryId: cat.parentCategoryId || null,
      displayOrder: cat.displayOrder,
      isActive: !cat.isActive,
      isFeatured: cat.isFeatured,
    });
    load();
  };

  const handleDelete = async (id: string) => {
    try {
      await api.admin.deleteCategory(id);
      notify('Category deleted.', 'info');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete category.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Categories Hierarchy</h2>
        <p className="text-xs text-zinc-500">Manage parent disciplines, child subcategories, and visibility.</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Name (EN) *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Name (FA)</label>
          <input
            type="text"
            value={nameFa}
            onChange={(e) => setNameFa(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Parent Category</label>
          <select
            value={parentCategoryId}
            onChange={(e) => setParentCategoryId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          >
            <option value="">Top-Level Root</option>
            {categories
              .filter((c) => !c.parentCategoryId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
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
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </form>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Name</th>
              <th className="p-4 text-start">Parent</th>
              <th className="p-4 text-start">Slug</th>
              <th className="p-4 text-start">Status</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="p-4 font-semibold">
                  {cat.name} {cat.nameFa ? `(${cat.nameFa})` : ''}
                </td>
                <td className="p-4 text-zinc-500">{cat.parentCategoryName || '—'}</td>
                <td className="p-4 font-mono text-zinc-500">{cat.slug}</td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      cat.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-zinc-200 text-zinc-600'
                    }`}
                  >
                    {cat.isActive ? 'Active' : 'Disabled'}
                  </button>
                </td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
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
