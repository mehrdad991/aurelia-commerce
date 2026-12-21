'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate, localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { BlogCategoryDto, BlogPostDto } from '@/types/api';

export default function BlogListPage() {
  const { locale, t } = useStore();
  const [categories, setCategories] = useState<BlogCategoryDto[]>([]);
  const [posts, setPosts] = useState<BlogPostDto[]>([]);
  const [activeCategory, setActiveCategory] = useState('');

  useEffect(() => {
    api.getBlogCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    api
      .getBlogPosts({ categorySlug: activeCategory || undefined, pageSize: 12 })
      .then((res) => setPosts(res.items))
      .catch(() => {});
  }, [activeCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.journal }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.sections.latestJournal}</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Essays on industrial materials, reference acoustics, and calm architectural living.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              activeCategory === ''
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900'
                : 'border-zinc-200 dark:border-zinc-800'
            }`}
          >
            {t.sections.viewAll}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-800'
              }`}
            >
              {localizeField(cat.name, cat.nameFa, locale)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="group rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col"
          >
            <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
              <img
                src={resolveMediaUrl(post.coverImageUrl)}
                alt={post.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gold-600 font-semibold">
                  <span>{localizeField(post.categoryName, post.categoryNameFa, locale)}</span>
                  <span className="inline-flex items-center gap-1 text-zinc-400 font-normal">
                    <Clock className="w-3.5 h-3.5" />
                    {post.readingTimeMinutes} min
                  </span>
                </div>
                <h2 className="text-xl font-serif font-semibold group-hover:text-gold-600 transition-colors">
                  {localizeField(post.title, post.titleFa, locale)}
                </h2>
                <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3">
                  {localizeField(post.excerpt, post.excerptFa, locale)}
                </p>
              </div>
              <div className="text-xs text-zinc-400 flex justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span>{post.authorName}</span>
                <span>{formatDate(post.publishedAt, locale)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
