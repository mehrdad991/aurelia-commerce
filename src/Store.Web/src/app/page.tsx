'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { formatDate, localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { ProductCard } from '@/components/ProductCard';
import type { HomepageDataDto } from '@/types/api';

export default function HomePage() {
  const { locale, t, notify } = useStore();
  const [data, setData] = useState<HomepageDataDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    api
      .getHomepage()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || subscribing) return;
    setSubscribing(true);
    try {
      await api.subscribeNewsletter(newsletterEmail.trim(), locale);
      setNewsletterEmail('');
      notify(
        locale === 'fa'
          ? 'عضویت شما در خبرنامه اختصاصی اورلیا ثبت شد.'
          : 'Welcome to the Aurelia Private Dispatch.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Subscription failed.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="space-y-24">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-zinc-200/70 dark:border-zinc-800/70 bg-gradient-to-b from-zinc-100/70 to-[#FAFAFA] dark:from-zinc-950 dark:to-[#09090B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6 space-y-6"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.2em] bg-zinc-900/5 dark:bg-white/10 text-gold-700 dark:text-gold-300 border border-gold-500/20">
                <Sparkles className="w-3.5 h-3.5" />
                {t.hero.eyebrow}
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold tracking-tight leading-[1.1] text-zinc-950 dark:text-white">
                {t.hero.title}
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-sm font-medium hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white transition-colors shadow-luxury"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className={`w-4 h-4 ${locale === 'fa' ? 'rotate-180' : ''}`} />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-white dark:hover:bg-zinc-900 transition-colors"
                >
                  {t.hero.secondaryCta}
                </Link>
              </div>

              {/* Trust Pillars */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-gold-500 shrink-0" />
                  <span>{locale === 'fa' ? 'ارسال بیمه‌شده جهانی' : 'Insured Courier'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-gold-500 shrink-0" />
                  <span>{locale === 'fa' ? '۳ سال گارانتی اصالت' : '3-Year Warranty'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-gold-500 shrink-0" />
                  <span>{locale === 'fa' ? 'تراش تیتانیوم درجه ۵' : 'Grade-5 Titanium'}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl overflow-hidden shadow-luxury border border-zinc-200/80 dark:border-zinc-800 aspect-[16/11] bg-zinc-200 dark:bg-zinc-900">
                <img
                  src="/images/catalog/hero-desk.jpg"
                  alt="Aurelia Flagship Collection"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 start-4 end-4 sm:end-auto rounded-2xl bg-white/90 dark:bg-zinc-950/85 backdrop-blur-md p-4 border border-zinc-200/60 dark:border-zinc-800/80 max-w-xs">
                  <p className="text-[11px] uppercase tracking-widest text-gold-600 dark:text-gold-400 font-semibold">
                    {locale === 'fa' ? 'نسخه کلکسیونی میز کار' : 'Studio Ecosystem'}
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    {locale === 'fa'
                      ? 'هدفون مرجع H1 · ساعت کرونوس · چراغ مرمرین'
                      : 'H1 Reference · Chronos Apex · Cantilever Lamp'}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 rounded-2xl bg-zinc-200/60 dark:bg-zinc-900/60 animate-pulse"
            />
          ))}
        </div>
      ) : (
        data && (
          <>
            {/* 1. FEATURED CATEGORIES */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                    {t.sections.featuredCategories}
                  </h2>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    {t.sections.featuredCategoriesSub}
                  </p>
                </div>
                <Link
                  href="/categories"
                  className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline shrink-0"
                >
                  {t.sections.viewAll} →
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {data.featuredCategories.slice(0, 6).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group relative rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 aspect-[4/5] flex flex-col justify-end p-4"
                  >
                    <img
                      src={resolveMediaUrl(cat.imageUrl)}
                      alt={cat.name}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="relative z-10 text-white">
                      <h3 className="text-sm font-semibold leading-snug">
                        {localizeField(cat.name, cat.nameFa, locale)}
                      </h3>
                      <p className="text-[11px] text-zinc-300 mt-0.5">
                        {cat.productCount} {locale === 'fa' ? 'محصول' : 'Pieces'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* 2. BEST-SELLING PRODUCTS */}
            {data.bestSellers.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                      {t.sections.bestSellers}
                    </h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                      {t.sections.bestSellersSub}
                    </p>
                  </div>
                  <Link
                    href="/products?sortBy=popularity"
                    className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline shrink-0"
                  >
                    {t.sections.viewAll} →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {data.bestSellers.slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {/* 3. NEW ARRIVALS */}
            {data.newArrivals.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                      {t.sections.newArrivals}
                    </h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                      {t.sections.newArrivalsSub}
                    </p>
                  </div>
                  <Link
                    href="/products?sortBy=newest"
                    className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline shrink-0"
                  >
                    {t.sections.viewAll} →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {data.newArrivals.slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}

            {/* 8. PROMOTIONAL BANNER + 4. SPECIAL OFFERS */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
              <div className="rounded-3xl bg-zinc-950 text-white p-8 sm:p-12 lg:p-14 border border-zinc-800 relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-400">
                    {t.sections.promoEyebrow}
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-serif font-semibold leading-tight">
                    {t.sections.promoTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-300 max-w-xl">
                    {t.sections.promoDesc}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href="/products?specialOffersOnly=true"
                      className="px-6 py-3 rounded-full bg-gold-500 text-zinc-950 text-sm font-semibold hover:bg-gold-400 transition-colors"
                    >
                      {t.sections.specialOffers}
                    </Link>
                    <span className="px-5 py-3 rounded-full border border-zinc-700 text-xs font-mono tracking-widest text-gold-300">
                      CODE: AURELIA10 · WELCOME50
                    </span>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <img
                    src="/images/catalog/headphones.jpg"
                    alt="Privilege Offer"
                    className="w-full h-64 object-cover rounded-2xl border border-zinc-800"
                  />
                </div>
              </div>

              {data.specialOffers.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-end justify-between">
                    <h3 className="text-2xl font-serif font-semibold">{t.sections.specialOffers}</h3>
                    <Link
                      href="/products?specialOffersOnly=true"
                      className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline"
                    >
                      {t.sections.viewAll} →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {data.specialOffers.slice(0, 4).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 5. TRENDING PRODUCTS & 6. RECOMMENDED PRODUCTS */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
              {data.trendingProducts.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-end justify-between">
                    <h2 className="text-2xl sm:text-3xl font-serif font-semibold">{t.sections.trending}</h2>
                    <Link
                      href="/products?trendingOnly=true"
                      className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline"
                    >
                      {t.sections.viewAll} →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {data.trendingProducts.slice(0, 4).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </div>
              )}

              {data.recommendedProducts.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-end justify-between">
                    <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                      {t.sections.recommended}
                    </h2>
                    <Link
                      href="/products?featuredOnly=true"
                      className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline"
                    >
                      {t.sections.viewAll} →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {data.recommendedProducts.slice(0, 4).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 7. FEATURED BRANDS */}
            {data.featuredBrands.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex items-end justify-between">
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                    {t.sections.featuredBrands}
                  </h2>
                  <Link
                    href="/brands"
                    className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline"
                  >
                    {t.sections.viewAll} →
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {data.featuredBrands.map((brand) => (
                    <Link
                      key={brand.id}
                      href={`/brands/${brand.slug}`}
                      className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:border-gold-500 transition-colors flex flex-col justify-between gap-3"
                    >
                      <span className="text-base font-serif font-semibold text-zinc-900 dark:text-white">
                        {brand.name}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {brand.productCount} {locale === 'fa' ? 'اثر' : 'Instruments'} →
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 9. VERIFIED CUSTOMER REVIEWS */}
            {data.featuredReviews.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold">{t.sections.reviews}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {data.featuredReviews.slice(0, 4).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-1 text-gold-400">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-4 h-4 fill-current" />
                          ))}
                        </div>
                        <h3 className="text-sm font-semibold">{rev.title}</h3>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-4">
                          &ldquo;{rev.comment}&rdquo;
                        </p>
                      </div>

                      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{rev.authorName}</span>
                          {rev.isVerifiedPurchase && (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              {t.product.verifiedPurchase}
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/products/${rev.productSlug}`}
                          className="text-[11px] text-gold-600 dark:text-gold-400 hover:underline block truncate"
                        >
                          {rev.productName}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 11. LATEST BLOG / JOURNAL ARTICLES */}
            {data.latestArticles.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="flex items-end justify-between">
                  <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                    {t.sections.latestJournal}
                  </h2>
                  <Link
                    href="/blog"
                    className="text-sm font-medium text-gold-600 dark:text-gold-400 hover:underline"
                  >
                    {t.sections.viewAll} →
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {data.latestArticles.map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-col"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                        <img
                          src={resolveMediaUrl(post.coverImageUrl)}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-gold-600 dark:text-gold-400 font-semibold">
                            <span>{localizeField(post.categoryName, post.categoryNameFa, locale)}</span>
                            <span className="inline-flex items-center gap-1 text-zinc-400 font-normal">
                              <Clock className="w-3 h-3" />
                              {post.readingTimeMinutes} min
                            </span>
                          </div>
                          <h3 className="text-lg font-serif font-semibold group-hover:text-gold-600 dark:group-hover:text-gold-400 transition-colors">
                            {localizeField(post.title, post.titleFa, locale)}
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                            {localizeField(post.excerpt, post.excerptFa, locale)}
                          </p>
                        </div>
                        <span className="text-xs text-zinc-400">
                          {formatDate(post.publishedAt, locale)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 10. NEWSLETTER SUBSCRIPTION */}
            <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-8 sm:p-12 text-center space-y-5 shadow-card">
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                  {t.sections.newsletterTitle}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-lg mx-auto">
                  {t.sections.newsletterDesc}
                </p>
                <form
                  onSubmit={handleSubscribe}
                  className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 pt-2"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder={t.sections.newsletterPlaceholder}
                    className="flex-1 px-4 py-3 rounded-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm outline-none focus:border-gold-500"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white transition-colors disabled:opacity-50"
                  >
                    {t.sections.newsletterBtn}
                  </button>
                </form>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
