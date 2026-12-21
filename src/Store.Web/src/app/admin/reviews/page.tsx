'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Star, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { PagedResult, ReviewDto } from '@/types/api';

export default function AdminReviewsPage() {
  const { notify } = useStore();
  const [data, setData] = useState<PagedResult<ReviewDto> | null>(null);
  const [status, setStatus] = useState('');

  const load = useCallback(() => {
    api.admin.getReviews(1, status).then(setData).catch(() => {});
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id: string, nextStatus: 'Approved' | 'Rejected') => {
    await api.admin.moderateReview(id, nextStatus);
    notify(`Review marked ${nextStatus}.`, 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Reviews Moderation</h2>
          <p className="text-xs text-zinc-500">Approve verified customer reviews and maintain catalog ratings.</p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
        >
          <option value="">All Reviews</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div className="space-y-4">
        {data?.items.map((rev) => (
          <div
            key={rev.id}
            className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold-500">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {rev.rating}/5
                </span>
                <span className="text-sm font-semibold">{rev.title}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-zinc-100 dark:bg-zinc-800">
                  {rev.status}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">{rev.comment}</p>
              <p className="text-[11px] text-zinc-400">
                By {rev.authorName} on <strong>{rev.productName}</strong>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => moderate(rev.id, 'Approved')}
                className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25"
                title="Approve"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => moderate(rev.id, 'Rejected')}
                className="p-2 rounded-xl bg-amber-500/15 text-amber-600 hover:bg-amber-500/25"
                title="Reject"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.admin.deleteReview(rev.id);
                  load();
                }}
                className="p-2 rounded-xl bg-red-500/10 text-red-500"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
