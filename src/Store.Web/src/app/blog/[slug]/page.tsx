'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Clock } from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate, localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { BlogPostDto } from '@/types/api';

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const { locale, t } = useStore();
  const [post, setPost] = useState<BlogPostDto | null>(null);

  useEffect(() => {
    if (!slug) return;
    api.getBlogPostBySlug(slug).then(setPost).catch(() => setPost(null));
  }, [slug]);

  if (!post) {
    return <div className="max-w-3xl mx-auto p-12 text-center">Loading article...</div>;
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: t.nav.journal, href: '/blog' },
          { label: localizeField(post.title, post.titleFa, locale) },
        ]}
      />

      <header className="space-y-4">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
          {localizeField(post.categoryName, post.categoryNameFa, locale)}
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-semibold leading-tight">
          {localizeField(post.title, post.titleFa, locale)}
        </h1>
        <div className="flex items-center gap-4 text-xs text-zinc-500">
          <span>{post.authorName}</span>
          <span>·</span>
          <span>{formatDate(post.publishedAt, locale)}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {post.readingTimeMinutes} min read
          </span>
        </div>
      </header>

      <div className="aspect-[16/9] rounded-3xl overflow-hidden bg-zinc-100 border border-zinc-200 dark:border-zinc-800">
        <img
          src={resolveMediaUrl(post.coverImageUrl)}
          alt={post.title}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="space-y-5 text-base text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
        {localizeField(post.content, post.contentFa, locale)}
      </div>
    </article>
  );
}
