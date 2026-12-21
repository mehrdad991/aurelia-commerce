'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, Star, X } from 'lucide-react';
import { api } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { ProductCard } from '@/components/ProductCard';
import type { BrandDto, CategoryDto, PagedResult, ProductSummaryDto } from '@/types/api';

interface CatalogBrowserProps {
  initialSearch?: string;
  lockedCategorySlug?: string;
  lockedBrandSlug?: string;
  initialSpecialOffers?: boolean;
  initialFeatured?: boolean;
  initialTrending?: boolean;
  initialSortBy?: string;
}

export function CatalogBrowser({
  initialSearch = '',
  lockedCategorySlug,
  lockedBrandSlug,
  initialSpecialOffers = false,
  initialFeatured = false,
  initialTrending = false,
  initialSortBy = 'newest',
}: CatalogBrowserProps) {
  const { locale, t } = useStore();

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [brands, setBrands] = useState<BrandDto[]>([]);

  const [search, setSearch] = useState(initialSearch);
  const [categorySlug, setCategorySlug] = useState(lockedCategorySlug || '');
  const [brandSlug, setBrandSlug] = useState(lockedBrandSlug || '');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [specialOffersOnly, setSpecialOffersOnly] = useState(initialSpecialOffers);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [result, setResult] = useState<PagedResult<ProductSummaryDto> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    if (lockedCategorySlug !== undefined) setCategorySlug(lockedCategorySlug);
  }, [lockedCategorySlug]);

  useEffect(() => {
    if (lockedBrandSlug !== undefined) setBrandSlug(lockedBrandSlug);
  }, [lockedBrandSlug]);

  useEffect(() => {
    Promise.all([api.getCategories(), api.getBrands()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getProducts({
        Search: search || undefined,
        CategorySlug: lockedCategorySlug || categorySlug || undefined,
        BrandSlug: lockedBrandSlug || brandSlug || undefined,
        MinPrice: minPrice ? Number(minPrice) : undefined,
        MaxPrice: maxPrice ? Number(maxPrice) : undefined,
        MinRating: minRating,
        InStockOnly: inStockOnly || undefined,
        SpecialOffersOnly: specialOffersOnly || undefined,
        FeaturedOnly: initialFeatured || undefined,
        TrendingOnly: initialTrending || undefined,
        SortBy: sortBy,
        Page: page,
        PageSize: 9,
      });
      setResult(data);
    } catch {
      setResult({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 9,
        totalPages: 0,
        hasPreviousPage: false,
        hasNextPage: false,
      });
    } finally {
      setLoading(false);
    }
  }, [
    brandSlug,
    categorySlug,
    inStockOnly,
    initialFeatured,
    initialTrending,
    lockedBrandSlug,
    lockedCategorySlug,
    maxPrice,
    minPrice,
    minRating,
    page,
    search,
    sortBy,
    specialOffersOnly,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const resetFilters = () => {
    if (!lockedCategorySlug) setCategorySlug('');
    if (!lockedBrandSlug) setBrandSlug('');
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(undefined);
    setInStockOnly(false);
    setSpecialOffersOnly(false);
    setSortBy('newest');
    setPage(1);
  };

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wider">{t.catalog.filters}</h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs text-gold-600 dark:text-gold-400 hover:underline"
        >
          {t.catalog.clearAll}
        </button>
      </div>

      {/* Keyword Filter */}
      <div>
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder={t.nav.searchPlaceholder}
          className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none focus:border-gold-500"
        />
      </div>

      {/* Category Filter */}
      {!lockedCategorySlug && categories.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.nav.categories}</p>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pe-1">
            <button
              type="button"
              onClick={() => {
                setCategorySlug('');
                setPage(1);
              }}
              className={`block w-full text-start text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                categorySlug === ''
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
              }`}
            >
              {t.sections.viewAll}
            </button>
            {categories.map((cat) => (
              <React.Fragment key={cat.id}>
                <button
                  type="button"
                  onClick={() => {
                    setCategorySlug(cat.slug);
                    setPage(1);
                  }}
                  className={`flex items-center justify-between w-full text-start text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
                    categorySlug === cat.slug
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-medium'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span>{localizeField(cat.name, cat.nameFa, locale)}</span>
                  <span className="opacity-60">{cat.productCount}</span>
                </button>
                {cat.subCategories?.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setCategorySlug(sub.slug);
                      setPage(1);
                    }}
                    className={`flex items-center justify-between w-full text-start text-xs ps-5 pe-2.5 py-1 rounded-lg transition-colors ${
                      categorySlug === sub.slug
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-medium'
                        : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <span>↳ {localizeField(sub.name, sub.nameFa, locale)}</span>
                    <span className="opacity-60">{sub.productCount}</span>
                  </button>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Brand Filter */}
      {!lockedBrandSlug && brands.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.nav.brands}</p>
          <select
            value={brandSlug}
            onChange={(e) => {
              setBrandSlug(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
          >
            <option value="">{t.sections.viewAll}</option>
            {brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name} ({b.productCount})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.catalog.priceRange}</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder={t.catalog.minPrice}
            className="px-3 py-2 text-xs rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder={t.catalog.maxPrice}
            className="px-3 py-2 text-xs rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 outline-none"
          />
        </div>
      </div>

      {/* Minimum Rating */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{t.catalog.minimumRating}</p>
        <div className="flex items-center gap-1.5">
          {[4, 3, 2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setMinRating(minRating === r ? undefined : r);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                minRating === r
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-800 hover:border-gold-500'
              }`}
            >
              <Star className="w-3 h-3 fill-gold-400 text-gold-400" />
              <span>{r}+</span>
            </button>
          ))}
        </div>
      </div>

      {/* Availability & Special Offer Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-zinc-900 dark:accent-gold-500"
          />
          <span>{t.catalog.inStockOnly}</span>
        </label>

        <label className="flex items-center gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={specialOffersOnly}
            onChange={(e) => {
              setSpecialOffersOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded accent-zinc-900 dark:accent-gold-500"
          />
          <span>{t.sections.specialOffers}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-3">
        <div className="sticky top-28 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
          {filterPanel}
        </div>
      </aside>

      {/* Main Grid */}
      <div className="lg:col-span-9 space-y-6">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.catalog.filters}</span>
            </button>
            <p className="text-xs text-zinc-500">
              {result ? `${result.totalCount} ${locale === 'fa' ? 'محصول' : 'Instruments'}` : '...'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-zinc-500">
              {t.catalog.sortBy}:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none font-medium"
            >
              <option value="newest">{t.catalog.sortNewest}</option>
              <option value="popularity">{t.catalog.sortPopularity}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="rating">{t.catalog.sortRating}</option>
            </select>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/50 flex justify-end">
            <div className="w-80 max-w-full bg-white dark:bg-zinc-950 h-full p-6 overflow-y-auto space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-zinc-200/60 dark:bg-zinc-900/60 animate-pulse"
              />
            ))}
          </div>
        ) : result && result.items.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {result.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>

            {result.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  type="button"
                  disabled={!result.hasPreviousPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
                >
                  {locale === 'fa' ? 'قبلی' : 'Previous'}
                </button>
                <span className="text-xs px-3 text-zinc-500">
                  {result.page} / {result.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!result.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium disabled:opacity-40"
                >
                  {locale === 'fa' ? 'بعدی' : 'Next'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="py-20 text-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-3">
            <p className="text-sm text-zinc-500">{t.catalog.noResults}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
            >
              {t.catalog.clearAll}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
