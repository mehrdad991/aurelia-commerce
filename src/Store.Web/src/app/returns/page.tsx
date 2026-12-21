'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function ReturnsPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Return & Refund Policy' }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">Return & Refund Policy</h1>
      <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        <p>
          We stand behind every object commissioned by Aurelia. If an acquisition does not meet your expectations, you may initiate a complimentary insured return within 30 days of delivery.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          1. Condition of Returned Pieces
        </h2>
        <p>
          Items must be returned in pristine condition with original presentation boxes, cables, certificates, and protective pouches.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          2. Refund Settlement
        </h2>
        <p>
          Upon atelier inspection, refunds are processed directly through the original payment gateway and reflected on your statement within 3–5 business days, with inventory ledger records updated automatically.
        </p>
      </div>
    </div>
  );
}
