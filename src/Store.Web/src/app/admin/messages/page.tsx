'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { ContactMessageDto } from '@/types/api';

export default function AdminMessagesPage() {
  const { locale, notify } = useStore();
  const [messages, setMessages] = useState<ContactMessageDto[]>([]);

  const load = () => api.admin.getMessages(1, '').then((res) => setMessages(res.items)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const markResolved = async (id: string) => {
    await api.admin.replyMessage(id, 'Resolved', 'Resolved by Concierge Desk.');
    notify('Inquiry marked resolved.', 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Concierge Contact Inbox</h2>
        <p className="text-xs text-zinc-500">Customer inquiries submitted through the public Contact page.</p>
      </div>

      <div className="space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{m.subject}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-zinc-100 dark:bg-zinc-800">
                  {m.status}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">{m.message}</p>
              <p className="text-[11px] text-zinc-400">
                {m.fullName} ({m.email}) · {formatDate(m.createdAt, locale)}
              </p>
            </div>

            {m.status !== 'Resolved' && (
              <button
                type="button"
                onClick={() => markResolved(m.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 text-xs font-semibold shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark Resolved</span>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
