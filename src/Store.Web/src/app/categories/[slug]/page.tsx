'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import type { CategoryDto } from '@/types/api';

export default function CategoryDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const { locale, t } = useStore();
  const [category, setCategory] = useState<CategoryDto | null>(null);

  useEffect(() => {
    if (!slug) return;
    api.getCategoryBySlug(slug).then(setCategory).catch(() => setCategory(null));
  }, [slug]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: t.nav.categories, href: '/categories' },
          { label: category ? localizeField(category.name, category.nameFa, locale) : slug },
        ]}
      />

      {category && (
        <div className="p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold">
            {localizeField(category.name, category.nameFa, locale)}
          </h1>
          <p className="text-sm text-zinc-500 max-w-2xl">
            {localizeField(category.description, category.descriptionFa, locale)}
          </p>
          {category.subCategories?.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {category.subCategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/categories/${sub.slug}`}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-gold-500"
                >
                  {localizeField(sub.name, sub.nameFa, locale)}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      <CatalogBrowser lockedCategorySlug={slug} />
    </div>
  );
}
