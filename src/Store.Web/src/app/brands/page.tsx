'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { BrandDto } from '@/types/api';

export default function BrandsPage() {
  const { locale, t } = useStore();
  const [brands, setBrands] = useState<BrandDto[]>([]);

  useEffect(() => {
    api.getBrands().then(setBrands).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.brands }]} />
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.sections.featuredBrands}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {brands.map((brand) => (
          <Link
            key={brand.id}
            href={`/brands/${brand.slug}`}
            className="group p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-gold-500 transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="flex items-center gap-4">
              <img
                src={resolveMediaUrl(brand.logoUrl)}
                alt={brand.name}
                className="w-16 h-16 rounded-2xl object-cover bg-zinc-100 dark:bg-zinc-800"
              />
              <div>
                <h2 className="text-xl font-serif font-semibold group-hover:text-gold-600 transition-colors">
                  {brand.name}
                </h2>
                <p className="text-xs text-zinc-500">{brand.productCount} Instruments</p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {localizeField(brand.description, brand.descriptionFa, locale)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
