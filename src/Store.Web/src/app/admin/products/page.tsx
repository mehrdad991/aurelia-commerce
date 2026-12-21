'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { BrandDto, CategoryDto, PagedResult, ProductSummaryDto } from '@/types/api';

export default function AdminProductsPage() {
  const { price, notify } = useStore();
  const [data, setData] = useState<PagedResult<ProductSummaryDto> | null>(null);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [brands, setBrands] = useState<BrandDto[]>([]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [nameFa, setNameFa] = useState('');
  const [sku, setSku] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState('499');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('20');
  const [primaryImageUrl, setPrimaryImageUrl] = useState('/images/catalog/headphones.jpg');
  const [brandId, setBrandId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isTrending, setIsTrending] = useState(false);
  const [isSpecialOffer, setIsSpecialOffer] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    api.admin.getProducts(page, search).then(setData).catch(() => {});
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([api.admin.getCategories(), api.admin.getBrands()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
        if (cats[0]) setSelectedCategoryId(cats[0].id);
        if (brs[0]) setBrandId(brs[0].id);
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setNameFa('');
    setSku(`AUR-${Math.floor(1000 + Math.random() * 9000)}`);
    setShortDescription('');
    setFullDescription('');
    setRegularPrice('499');
    setDiscountedPrice('');
    setStockQuantity('20');
    setPrimaryImageUrl('/images/catalog/headphones.jpg');
    setIsFeatured(true);
    setIsBestSeller(false);
    setIsTrending(false);
    setIsSpecialOffer(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = async (id: string) => {
    try {
      const detail = await api.admin.getProductById(id);
      setEditingId(detail.id);
      setName(detail.name);
      setNameFa(detail.nameFa || '');
      setSku(detail.sku);
      setShortDescription(detail.shortDescription);
      setFullDescription(detail.fullDescription);
      setRegularPrice(String(detail.price));
      setDiscountedPrice(detail.discountedPrice ? String(detail.discountedPrice) : '');
      setStockQuantity(String(detail.stockQuantity));
      setPrimaryImageUrl(detail.primaryImageUrl || '/images/catalog/headphones.jpg');
      setBrandId(detail.brandId || '');
      setSelectedCategoryId(detail.categories[0]?.id || categories[0]?.id || '');
      setIsFeatured(detail.isFeatured);
      setIsBestSeller(detail.isBestSeller);
      setIsTrending(detail.isTrending);
      setIsSpecialOffer(detail.isSpecialOffer);
      setIsActive(detail.isActive);
      setModalOpen(true);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load product.', 'error');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await api.admin.uploadImage(file, 'product');
      setPrimaryImageUrl(uploaded.relativeUrl);
      notify('Image uploaded and verified.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      nameFa: nameFa || null,
      sku,
      shortDescription,
      fullDescription,
      price: Number(regularPrice),
      discountedPrice: discountedPrice ? Number(discountedPrice) : null,
      stockQuantity: Number(stockQuantity),
      lowStockThreshold: 5,
      primaryImageUrl,
      brandId: brandId || null,
      isFeatured,
      isBestSeller,
      isTrending,
      isSpecialOffer,
      isActive,
      categoryIds: selectedCategoryId ? [selectedCategoryId] : [categories[0]?.id],
    };

    try {
      if (editingId) {
        await api.admin.updateProduct(editingId, payload);
        notify('Product updated.', 'success');
      } else {
        await api.admin.createProduct(payload);
        notify('Product created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.admin.deleteProduct(id);
      notify('Product deleted/archived.', 'info');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Products Management</h2>
          <p className="text-xs text-zinc-500">Create, edit, upload studio images, and manage pricing & stock.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>New Product</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by product name or SKU..."
          className="w-full ps-10 pe-4 py-2.5 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
        />
      </div>

      {/* Products Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs text-start">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Product</th>
              <th className="p-4 text-start">SKU</th>
              <th className="p-4 text-start">Price</th>
              <th className="p-4 text-start">Stock</th>
              <th className="p-4 text-start">Status</th>
              <th className="p-4 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data?.items.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(p.primaryImageUrl)}
                      alt={p.name}
                      className="w-11 h-11 rounded-lg object-cover bg-zinc-100 shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-zinc-900 dark:text-white">{p.name}</p>
                      <p className="text-[11px] text-zinc-500">{p.brandName || p.primaryCategoryName}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 font-mono">{p.sku}</td>
                <td className="p-4 font-semibold">
                  {price(p.effectivePrice)}
                  {p.discountedPrice && (
                    <span className="block text-[10px] text-zinc-400 line-through">{price(p.price)}</span>
                  )}
                </td>
                <td className="p-4">
                  <span className={p.isLowStock ? 'text-amber-500 font-semibold' : ''}>{p.stockQuantity}</span>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      p.isActive
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="p-4 text-end space-x-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p.id)}
                    className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-500 inline-flex"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={!data.hasPreviousPage}
            onClick={() => setPage((p) => p - 1)}
            className="px-3.5 py-1.5 rounded-lg border text-xs disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={!data.hasNextPage}
            onClick={() => setPage((p) => p + 1)}
            className="px-3.5 py-1.5 rounded-lg border text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 space-y-4"
          >
            <h3 className="text-xl font-serif font-semibold">
              {editingId ? 'Edit Product' : 'Create Product'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Name (EN) *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Name (Persian / فارسی)</label>
                <input
                  type="text"
                  value={nameFa}
                  onChange={(e) => setNameFa(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Stock Quantity *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stockQuantity}
                  onChange={(e) => setStockQuantity(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Regular Price *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Discounted Price (Optional)</label>
                <input
                  type="number"
                  step="0.01"
                  value={discountedPrice}
                  onChange={(e) => setDiscountedPrice(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category *</label>
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Brand</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                >
                  <option value="">None</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Image Upload */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium">Primary Image URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={primaryImageUrl}
                  onChange={(e) => setPrimaryImageUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                />
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? '...' : 'Upload'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Short Description *</label>
              <input
                type="text"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Full Description *</label>
              <textarea
                rows={3}
                required
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-1">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Active
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                Featured
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} />
                Best Seller
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={isTrending} onChange={(e) => setIsTrending(e.target.checked)} />
                Trending
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={isSpecialOffer} onChange={(e) => setIsSpecialOffer(e.target.checked)} />
                Special Offer
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
