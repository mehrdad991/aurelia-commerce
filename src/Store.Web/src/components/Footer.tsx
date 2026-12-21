'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreProviders';

export function Footer() {
  const { t, settings } = useStore();

  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Manifesto */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-serif text-lg font-semibold">
                A
              </span>
              <span className="text-xl font-semibold tracking-[0.22em]">AURELIA</span>
            </Link>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-sm leading-relaxed">
              {t.brandTagline}. Curated flagship acoustics, connected titanium horology, full-frame optics, and architectural workspace instruments.
            </p>
            <div className="space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400 pt-2">
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-gold-500" />
                <span>{settings.SupportEmail || 'concierge@aurelia.store'}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-gold-500" />
                <span>{settings.SupportPhone || '+1 (800) 555-0199'}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-gold-500" />
                <span>Fifth Avenue & Mercer Atelier, New York</span>
              </p>
            </div>
          </div>

          {/* Shop */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">
              {t.footer.shop}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/products" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.catalog}</Link></li>
              <li><Link href="/categories" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.categories}</Link></li>
              <li><Link href="/brands" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.brands}</Link></li>
              <li><Link href="/products?specialOffersOnly=true" className="hover:text-zinc-900 dark:hover:text-white">{t.sections.specialOffers}</Link></li>
              <li><Link href="/wishlist" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.wishlist}</Link></li>
            </ul>
          </div>

          {/* House of Aurelia */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">
              {t.footer.company}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/about" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.about}</Link></li>
              <li><Link href="/blog" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.journal}</Link></li>
              <li><Link href="/contact" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.contact}</Link></li>
              <li><Link href="/track-order" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.trackOrder}</Link></li>
              <li><Link href="/account" className="hover:text-zinc-900 dark:hover:text-white">{t.nav.account}</Link></li>
            </ul>
          </div>

          {/* Legal & Client Care */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">
              {t.footer.legal}
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/faq" className="hover:text-zinc-900 dark:hover:text-white">{t.footer.faq}</Link></li>
              <li><Link href="/returns" className="hover:text-zinc-900 dark:hover:text-white">{t.footer.returns}</Link></li>
              <li><Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-white">{t.footer.privacy}</Link></li>
              <li><Link href="/terms" className="hover:text-zinc-900 dark:hover:text-white">{t.footer.terms}</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-zinc-200/70 dark:border-zinc-800/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} AURELIA Commerce. {t.footer.rights}</p>
          <div className="flex items-center gap-2 text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-gold-500" />
            <span>256-Bit TLS Encrypted Checkout · Server-Verified Inventory & Payments</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
