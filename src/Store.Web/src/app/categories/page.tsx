'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { CategoryDto } from '@/types/api';

export default function CategoriesPage() {
  const { locale, t } = useStore();
  const [categories, setCategories] = useState<CategoryDto[]>([]);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.categories }]} />
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.nav.categories}</h1>
        <p className="text-sm text-zinc-500 mt-1">{t.sections.featuredCategoriesSub}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col"
          >
            <Link href={`/categories/${cat.slug}`} className="aspect-[16/9] overflow-hidden bg-zinc-100 block">
              <img
                src={resolveMediaUrl(cat.imageUrl)}
                alt={cat.name}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </Link>
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="text-xl font-serif font-semibold hover:text-gold-600"
                >
                  {localizeField(cat.name, cat.nameFa, locale)}
                </Link>
                <p className="text-xs text-zinc-500 mt-1">
                  {localizeField(cat.description, cat.descriptionFa, locale)}
                </p>
              </div>

              {cat.subCategories?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {cat.subCategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/categories/${sub.slug}`}
                      className="px-3 py-1 rounded-full text-xs bg-zinc-100 dark:bg-zinc-800 hover:bg-gold-500 hover:text-white transition-colors"
                    >
                      {localizeField(sub.name, sub.nameFa, locale)} ({sub.productCount})
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
