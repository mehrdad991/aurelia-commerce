'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Terms & Conditions' }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">Terms & Conditions</h1>
      <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        <p>
          By placing an order through Aurelia Commerce, you agree to the terms governing product availability, authoritative server-side pricing, insured courier delivery, and intellectual property.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          1. Pricing & Inventory Integrity
        </h2>
        <p>
          All prices, promotional discounts, taxes, and stock reservations are verified on our backend at the moment of order submission. Orders are confirmed only upon successful server-side payment verification.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          2. Limited Editions & Fair Allocation
        </h2>
        <p>
          Certain numbered releases and promotional coupons carry per-customer limits enforced automatically during checkout.
        </p>
      </div>
    </div>
  );
}
