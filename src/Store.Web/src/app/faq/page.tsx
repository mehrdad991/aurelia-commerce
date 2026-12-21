'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';

const FAQS = [
  {
    q: 'How are Aurelia shipments insured and delivered?',
    a: 'Every order ships with full replacement-value transit insurance and signature confirmation. Orders above $250 qualify automatically for complimentary Standard Insured Courier.',
  },
  {
    q: 'Can I complete an acquisition without creating an account?',
    a: 'Yes. Guest checkout is fully supported. You will receive an unique AUR order number and can track real-time fulfillment milestones on our Track Order page using your email address.',
  },
  {
    q: 'How does server-side payment and price verification protect my order?',
    a: 'All product prices, variant adjustments, stock availability, and coupon conditions are validated strictly on our ASP.NET Core backend inside database transactions. Raw card numbers and CVVs are never stored.',
  },
  {
    q: 'What is covered under the 3-Year Aurelia Atelier Warranty?',
    a: 'All electronic, acoustic, optical, and horological instruments carry a 3-year warranty against manufacturing, sensor, or driver defects, backed by priority replacement or atelier servicing.',
  },
  {
    q: 'What is your return and refund window?',
    a: 'Unused or gently inspected items in original presentation packaging may be returned within 30 calendar days of delivery for a full refund to the original payment method.',
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'FAQ' }]} />
      <div>
        <h1 className="text-3xl sm:text-4xl font-serif font-semibold">Frequently Asked Questions</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Answers regarding acquisitions, insured logistics, warranty care, and returns.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full px-6 py-4 text-start flex items-center justify-between gap-4 font-semibold text-sm"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-zinc-800 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
