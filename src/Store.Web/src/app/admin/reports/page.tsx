'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { SalesReportDto } from '@/types/api';

export default function AdminReportsPage() {
  const { price } = useStore();
  const [report, setReport] = useState<SalesReportDto | null>(null);

  useEffect(() => {
    api.admin.getSalesReport().then(setReport).catch(() => {});
  }, []);

  if (!report) {
    return <div className="p-12 text-center text-xs text-zinc-500">Generating financial report...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Financial & Inventory Valuation Reports</h2>
        <p className="text-xs text-zinc-500">30-day revenue breakdown, average order value, and warehouse valuation.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-xs text-zinc-500">Gross Revenue (30d)</p>
          <p className="text-2xl font-semibold mt-1">{price(report.grossRevenue)}</p>
        </div>
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-xs text-zinc-500">Average Order Value</p>
          <p className="text-2xl font-semibold mt-1">{price(report.averageOrderValue)}</p>
        </div>
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-xs text-zinc-500">Inventory Valuation</p>
          <p className="text-2xl font-semibold mt-1">{price(report.inventoryTotalValuation)}</p>
        </div>
        <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
          <p className="text-xs text-zinc-500">Total Refunded</p>
          <p className="text-2xl font-semibold mt-1">{price(report.totalRefunded)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-3">
          <h3 className="text-sm font-semibold">Top Categories by Revenue</h3>
          {report.topCategories.map((c) => (
            <div key={c.categoryName} className="flex justify-between text-xs py-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="font-medium">{c.categoryName}</span>
              <span>
                {c.unitsSold} units · <strong>{price(c.revenue)}</strong>
              </span>
            </div>
          ))}
        </div>

        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 space-y-3">
          <h3 className="text-sm font-semibold">Top Partner Brands</h3>
          {report.topBrands.map((b) => (
            <div key={b.brandName} className="flex justify-between text-xs py-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="font-medium">{b.brandName}</span>
              <span>
                {b.unitsSold} units · <strong>{price(b.revenue)}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
