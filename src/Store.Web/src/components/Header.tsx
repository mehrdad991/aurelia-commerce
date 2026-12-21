'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Globe,
  Heart,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { api, resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import type { CategoryDto, SearchSuggestionDto } from '@/types/api';

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    locale,
    setLocale,
    t,
    price,
    user,
    isStaff,
    cart,
    wishlist,
    setCartDrawerOpen,
  } = useStore();

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestionDto | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCatMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .getSearchSuggestions(searchQuery.trim())
        .then(setSuggestions)
        .catch(() => setSuggestions(null));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-xl">
      {/* Top Privilege Bar */}
      <div className="bg-zinc-950 text-zinc-200 text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <p className="truncate font-light tracking-wide">{t.sections.promoTitle}</p>
          <div className="flex items-center gap-4 shrink-0">
            <Link href="/track-order" className="hover:text-white transition-colors hidden sm:inline">
              {t.nav.trackOrder}
            </Link>
            {isStaff && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-gold-300 hover:text-gold-200 font-medium"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {t.nav.admin}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'fa' : 'en')}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors font-medium"
              aria-label="Toggle language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'فارسی' : 'English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3.5 flex items-center justify-between gap-4">
        {/* Mobile Menu Trigger + Brand Wordmark */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Open menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-serif text-lg font-semibold tracking-tighter">
              A
            </span>
            <span className="text-xl font-semibold tracking-[0.22em] text-zinc-900 dark:text-white">
              AURELIA
            </span>
          </Link>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 whitespace-nowrap text-sm font-medium text-zinc-600 dark:text-zinc-300">
          <Link href="/products" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            {t.nav.catalog}
          </Link>

          {/* Hierarchical Category Mega Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setCatMenuOpen(true)}
            onMouseLeave={() => setCatMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => setCatMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white transition-colors py-2"
            >
              <span>{t.nav.categories}</span>
              <ChevronDown className="w-4 h-4 opacity-70" />
            </button>

            {catMenuOpen && categories.length > 0 && (
              <div className="absolute top-full start-0 w-[520px] pt-2 z-50">
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-luxury p-5 grid grid-cols-2 gap-4">
                  {categories.map((cat) => (
                    <div key={cat.id} className="space-y-1.5">
                      <Link
                        href={`/categories/${cat.slug}`}
                        className="block font-semibold text-zinc-900 dark:text-zinc-100 hover:text-gold-600 dark:hover:text-gold-400 transition-colors"
                      >
                        {localizeField(cat.name, cat.nameFa, locale)}
                      </Link>
                      {cat.subCategories?.length > 0 && (
                        <div className="space-y-1 ps-2 border-s border-zinc-200 dark:border-zinc-800">
                          {cat.subCategories.map((sub) => (
                            <Link
                              key={sub.id}
                              href={`/categories/${sub.slug}`}
                              className="block text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                            >
                              {localizeField(sub.name, sub.nameFa, locale)}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="col-span-2 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
                    <Link
                      href="/categories"
                      className="text-xs font-semibold uppercase tracking-wider text-gold-600 dark:text-gold-400 hover:underline"
                    >
                      {t.sections.viewAll} →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link href="/brands" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            {t.nav.brands}
          </Link>
          <Link href="/blog" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            {t.nav.journal}
          </Link>
          <Link href="/about" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            {t.nav.about}
          </Link>
          <Link href="/contact" className="hover:text-zinc-950 dark:hover:text-white transition-colors">
            {t.nav.contact}
          </Link>
        </nav>

        {/* Instant Search + Action Icons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Instant Search */}
          <div ref={searchRef} className="relative hidden md:block w-56 xl:w-72">
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={t.nav.searchPlaceholder}
                  className="w-full ps-9 pe-3 py-2 text-xs rounded-full bg-zinc-100 dark:bg-zinc-900 border border-transparent focus:border-zinc-300 dark:focus:border-zinc-700 focus:bg-white dark:focus:bg-zinc-950 outline-none transition-all"
                />
              </div>
            </form>

            {searchOpen && suggestions && (suggestions.products.length > 0 || suggestions.categories.length > 0) && (
              <div className="absolute top-full end-0 mt-2 w-96 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-luxury p-4 z-50 space-y-3">
                {suggestions.products.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      {t.nav.catalog}
                    </p>
                    {suggestions.products.map((item) => (
                      <Link
                        key={item.id}
                        href={`/products/${item.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <img
                          src={resolveMediaUrl(item.primaryImageUrl)}
                          alt={item.name}
                          className="w-11 h-11 rounded-lg object-cover bg-zinc-100 dark:bg-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {localizeField(item.name, item.nameFa, locale)}
                          </p>
                          <p className="text-[11px] text-zinc-500">{item.sku}</p>
                        </div>
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {price(item.effectivePrice)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="w-full py-2 text-center text-xs font-medium text-gold-600 dark:text-gold-400 border-t border-zinc-100 dark:border-zinc-800 hover:underline"
                >
                  {t.sections.viewAll} &ldquo;{searchQuery}&rdquo; →
                </button>
              </div>
            )}
          </div>

          <Link
            href="/search"
            className="md:hidden p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-gold-400" /> : <Moon className="w-5 h-5" />}
          </button>

          <Link
            href="/wishlist"
            className="relative p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={t.nav.wishlist}
          >
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute -top-0.5 -end-0.5 w-4 h-4 rounded-full bg-gold-500 text-white text-[10px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            href={user ? '/account' : '/login'}
            className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5"
            aria-label={t.nav.account}
          >
            <User className="w-5 h-5" />
            {user && (
              <span className="hidden xl:inline text-xs font-medium max-w-[90px] truncate">
                {user.firstName}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative p-2 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:opacity-90 transition-opacity"
            aria-label={t.nav.cart}
          >
            <ShoppingBag className="w-4 h-4" />
            {cart.totalItems > 0 && (
              <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold-500 text-white text-[10px] font-bold flex items-center justify-center">
                {cart.totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-5 space-y-4">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full ps-10 pe-4 py-2.5 text-sm rounded-xl bg-zinc-100 dark:bg-zinc-900 outline-none"
              />
            </div>
          </form>

          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <Link href="/products" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.catalog}
            </Link>
            <Link href="/categories" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.categories}
            </Link>
            <Link href="/brands" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.brands}
            </Link>
            <Link href="/blog" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.journal}
            </Link>
            <Link href="/about" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.about}
            </Link>
            <Link href="/contact" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.contact}
            </Link>
            <Link href="/track-order" className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900">
              {t.nav.trackOrder}
            </Link>
            <Link
              href={user ? '/account' : '/login'}
              className="p-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              {user ? t.nav.account : t.nav.signIn}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
