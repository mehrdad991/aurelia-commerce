'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { PagedResult, PaymentDto } from '@/types/api';

export default function AdminPaymentsPage() {
  const { price, locale } = useStore();
  const [data, setData] = useState<PagedResult<PaymentDto> | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.admin.getPayments(1, status).then(setData).catch(() => {});
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Payments & Gateway Ledger</h2>
          <p className="text-xs text-zinc-500">Server-verified payment records, capture references, and refund logs.</p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
        >
          <option value="">All Statuses</option>
          <option value="Succeeded">Succeeded</option>
          <option value="Refunded">Refunded</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">Order #</th>
              <th className="p-4 text-start">Gateway ID</th>
              <th className="p-4 text-start">Method</th>
              <th className="p-4 text-start">Amount</th>
              <th className="p-4 text-start">Refunded</th>
              <th className="p-4 text-start">Status</th>
              <th className="p-4 text-end">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data?.items.map((pay) => (
              <tr key={pay.id}>
                <td className="p-4 font-mono font-semibold">{pay.orderNumber}</td>
                <td className="p-4 font-mono text-zinc-500">{pay.externalPaymentId}</td>
                <td className="p-4">{pay.paymentMethod}</td>
                <td className="p-4 font-semibold">{price(pay.amount)}</td>
                <td className="p-4 text-amber-500">{pay.refundedAmount > 0 ? price(pay.refundedAmount) : '—'}</td>
                <td className="p-4">
                  <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 font-medium">
                    {pay.status}
                  </span>
                </td>
                <td className="p-4 text-end text-zinc-500">{formatDate(pay.createdAt, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
