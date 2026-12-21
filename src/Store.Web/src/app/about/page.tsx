'use client';

import React from 'react';
import Link from 'next/link';
import { Award, Compass, Layers, ShieldCheck } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { useStore } from '@/context/StoreProviders';

export default function AboutPage() {
  const { locale, t } = useStore();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
      <Breadcrumbs items={[{ label: t.nav.about }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-600">
            THE HOUSE OF AURELIA
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-semibold leading-tight">
            {locale === 'fa'
              ? 'فلسفه طراحی پایدار در برابر مصرف‌گرایی گذرا'
              : 'Fewer Objects, Engineered Without Compromise.'}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {locale === 'fa'
              ? 'اورلیا با همکاری برترین استودیوهای مهندسی صدا، اپتیک و ساعت‌سازی در زوریخ، میلان و نیویورک شکل گرفت تا ابزارهایی خلق کند که دهه‌ها ارزش و زیبایی خود را حفظ می‌کنند.'
              : 'Founded across New York, Zurich, and Milan, Aurelia curates and commissions flagship personal technology and architectural instruments built from grade-5 titanium, Carrara stone, sapphire crystal, and vegetable-tanned leather.'}
          </p>
          <Link
            href="/products"
            className="inline-block px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
          >
            {t.hero.primaryCta}
          </Link>
        </div>

        <div className="lg:col-span-6">
          <img
            src="/images/catalog/hero-desk.jpg"
            alt="Aurelia Design Studio"
            className="rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-luxury w-full object-cover aspect-[16/11]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            icon: Layers,
            title: 'Honest Materials',
            desc: 'Solid CNC titanium, anodized billet aluminum, natural marble, and full-grain Tuscan hides.',
          },
          {
            icon: Award,
            title: 'Reference Performance',
            desc: 'Pure beryllium acoustic drivers, 60MP full-frame sensors, and CRI 98 museum illumination.',
          },
          {
            icon: Compass,
            title: 'Timeless Restraint',
            desc: 'Zero visual clutter or disposable plastic trends—designed to harmonize with calm interiors.',
          },
          {
            icon: ShieldCheck,
            title: 'Modular Longevity',
            desc: 'Serviceable batteries, replaceable cushions, and 3-year global concierge warranty care.',
          },
        ].map((item, i) => (
          <div
            key={i}
            className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-3"
          >
            <item.icon className="w-6 h-6 text-gold-500" />
            <h3 className="text-base font-serif font-semibold">{item.title}</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
