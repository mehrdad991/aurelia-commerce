'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import { useStore } from '@/context/StoreProviders';

function SearchContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const { locale } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs items={[{ label: locale === 'fa' ? 'نتایج جستجو' : 'Search Results' }]} />
      <div>
        <h1 className="text-3xl font-serif font-semibold">
          {q
            ? locale === 'fa'
              ? `نتایج جستجو برای «${q}»`
              : `Search results for “${q}”`
            : locale === 'fa'
            ? 'جستجوی محصولات'
            : 'Search Collection'}
        </h1>
      </div>
      <CatalogBrowser initialSearch={q} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto p-8">Searching...</div>}>
      <SearchContent />
    </Suspense>
  );
}
