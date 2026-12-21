'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import type { BrandDto } from '@/types/api';

export default function BrandDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const { locale, t } = useStore();
  const [brand, setBrand] = useState<BrandDto | null>(null);

  useEffect(() => {
    if (!slug) return;
    api.getBrandBySlug(slug).then(setBrand).catch(() => setBrand(null));
  }, [slug]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: t.nav.brands, href: '/brands' },
          { label: brand?.name || slug },
        ]}
      />

      {brand && (
        <div className="p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{brand.name}</h1>
            <p className="text-sm text-zinc-500">
              {localizeField(brand.description, brand.descriptionFa, locale)}
            </p>
          </div>
          {brand.websiteUrl && (
            <a
              href={brand.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gold-600 hover:underline shrink-0"
            >
              <span>Official Atelier</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      <CatalogBrowser lockedBrandSlug={slug} />
    </div>
  );
}
