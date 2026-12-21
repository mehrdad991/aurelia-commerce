'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useStore } from '@/context/StoreProviders';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const { t, locale } = useStore();

  return (
    <nav aria-label="Breadcrumb" className="py-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <li>
          <Link href="/" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            {t.nav.home}
          </Link>
        </li>
        {items.map((item, idx) => (
          <li key={idx} className="inline-flex items-center gap-1.5">
            <ChevronRight className={`w-3.5 h-3.5 opacity-60 ${locale === 'fa' ? 'rotate-180' : ''}`} />
            {item.href ? (
              <Link href={item.href} className="hover:text-zinc-900 dark:hover:text-white transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className="text-zinc-900 dark:text-zinc-200 font-medium">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
