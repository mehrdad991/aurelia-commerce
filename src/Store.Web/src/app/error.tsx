'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-6">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
        500 — Unexpected System Error
      </p>
      <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-semibold">
        Something interrupted your experience.
      </h1>
      <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
        Our engineering team logs system exceptions automatically. You may retry loading this view or return to the main gallery.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
        >
          <RefreshCcw className="w-4 h-4" />
          <span>Try Again</span>
        </button>
        <Link
          href="/"
          className="px-6 py-3 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
