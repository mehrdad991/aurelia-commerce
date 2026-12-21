'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { useStore } from '@/context/StoreProviders';

export default function NotFound() {
  const { locale } = useStore();

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center mb-6 text-gold-500">
        <Compass className="w-8 h-8" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-600 dark:text-gold-400">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-semibold">
        {locale === 'fa' ? 'صفحه مورد نظر یافت نشد' : 'This destination does not exist.'}
      </h1>
      <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
        {locale === 'fa'
          ? 'ممکن است نشانی تغییر کرده باشد یا این محصول دیگر در دسترس نباشد.'
          : 'The link you followed may have moved or the edition is no longer listed in our public archive.'}
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'fa' ? 'بازگشت به خانه' : 'Return Home'}</span>
        </Link>
        <Link
          href="/products"
          className="px-6 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900"
        >
          {locale === 'fa' ? 'مشاهده فروشگاه' : 'Browse Catalog'}
        </Link>
      </div>
    </div>
  );
}
