'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import { useStore } from '@/context/StoreProviders';

function CatalogContent() {
  const searchParams = useSearchParams();
  const { t, locale } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs items={[{ label: t.nav.catalog }]} />
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.nav.catalog}</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          {locale === 'fa'
            ? 'کلکسیون کامل ابزارهای صوتی، ساعت‌های هوشمند، اپتیک و تجهیزات میز کار.'
            : 'Explore our complete collection of precision acoustics, connected horology, optics, and workspace instruments.'}
        </p>
      </div>

      <CatalogBrowser
        initialSearch={searchParams.get('q') || ''}
        initialSpecialOffers={searchParams.get('specialOffersOnly') === 'true'}
        initialFeatured={searchParams.get('featuredOnly') === 'true'}
        initialTrending={searchParams.get('trendingOnly') === 'true'}
        initialSortBy={searchParams.get('sortBy') || 'newest'}
      />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-8">Loading catalog...</div>}>
      <CatalogContent />
    </Suspense>
  );
}
