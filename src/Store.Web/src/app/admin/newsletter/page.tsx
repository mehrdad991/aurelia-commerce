'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { NewsletterSubscriberDto } from '@/types/api';

export default function AdminNewsletterPage() {
  const { locale, notify } = useStore();
  const [subs, setSubs] = useState<NewsletterSubscriberDto[]>([]);

  const load = () => api.admin.getNewsletter(1).then((res) => setSubs(res.items)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const exportCsv = () => {
    const csv = ['Email,Language,Active,SubscribedAt']
      .concat(subs.map((s) => `${s.email},${s.preferredLanguage},${s.isActive},${s.subscribedAt}`))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurelia-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Newsletter Subscribers</h2>
          <p className="text-xs text-zinc-500">Manage Private Dispatch mailing list recipients.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Email</th>
              <th className="p-4 text-start">Locale</th>
              <th className="p-4 text-start">Subscribed</th>
              <th className="p-4 text-end">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {subs.map((s) => (
              <tr key={s.id}>
                <td className="p-4 font-semibold">{s.email}</td>
                <td className="p-4 uppercase">{s.preferredLanguage}</td>
                <td className="p-4 text-zinc-500">{formatDate(s.subscribedAt, locale)}</td>
                <td className="p-4 text-end">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.admin.toggleSubscriber(s.id, !s.isActive);
                      notify('Subscriber updated.', 'info');
                      load();
                    }}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      s.isActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-zinc-200 text-zinc-600'
                    }`}
                  >
                    {s.isActive ? 'Subscribed' : 'Unsubscribed'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
