'use client';

import React from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">Privacy Policy</h1>
      <div className="space-y-4 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
        <p>
          Aurelia Commerce respects collector privacy and adheres to strict data minimization standards. We collect only the information necessary to fulfill orders, verify payments, maintain warranty records, and provide optional concierge communications.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          1. Authentication & Payment Security
        </h2>
        <p>
          Account credentials are protected using ASP.NET Core Identity PBKDF2 cryptographic password hashing and HttpOnly session cookies. Payment instruments are tokenized via our payment gateway; Aurelia never stores credit card numbers or CVV security codes.
        </p>
        <h2 className="text-lg font-serif font-semibold text-zinc-900 dark:text-white pt-2">
          2. Data Access & Deletion Rights
        </h2>
        <p>
          Registered collectors may update personal profile details and shipping addresses directly within their Account Dashboard or contact concierge@aurelia.store to request account export or erasure.
        </p>
      </div>
    </div>
  );
}
