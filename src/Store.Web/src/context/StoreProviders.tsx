'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getOrCreateGuestSessionId, setStoredToken } from '@/lib/api';
import { formatMoney, type Locale, translations } from '@/lib/i18n';
import type { CartDto, UserProfileDto, WishlistItemDto } from '@/types/api';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (typeof translations)['en'] | (typeof translations)['fa'];
  dir: 'ltr' | 'rtl';
  price: (amount: number) => string;
  settings: Record<string, string>;

  user: UserProfileDto | null;
  authLoading: boolean;
  isStaff: boolean;
  login: (email: string, password: string) => Promise<UserProfileDto>;
  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  }) => Promise<UserProfileDto>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;

  cart: CartDto;
  wishlist: WishlistItemDto[];
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, variantId?: string, quantity?: number) => Promise<void>;
  updateCartQty: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCouponCode: (code: string) => Promise<void>;
  removeCouponCode: () => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  moveWishlistToCart: (productId: string) => Promise<void>;

  recentlyViewedIds: string[];
  recordRecentlyViewed: (productId: string) => void;

  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const emptyCart: CartDto = {
  id: '',
  items: [],
  totalItems: 0,
  subtotal: 0,
  discountAmount: 0,
  estimatedShipping: 0,
  estimatedTax: 0,
  finalTotal: 0,
  currency: 'USD',
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProviders({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [locale, setLocaleState] = useState<Locale>('en');
  const [settings, setSettings] = useState<Record<string, string>>({
    StoreName: 'AURELIA',
    CurrencyCode: 'USD',
    CurrencySymbol: '$',
  });

  const [user, setUser] = useState<UserProfileDto | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartDto>(emptyCart);
  const [wishlist, setWishlist] = useState<WishlistItemDto[]>([]);
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4000);
  }, []);

  // Hydrate theme, locale, recently viewed
  useEffect(() => {
    const savedTheme = (window.localStorage.getItem('aurelia_theme') as 'light' | 'dark' | null) || 'light';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');

    const savedLocale = (window.localStorage.getItem('aurelia_locale') as Locale | null) || 'en';
    setLocaleState(savedLocale);
    document.documentElement.lang = savedLocale;
    document.documentElement.dir = savedLocale === 'fa' ? 'rtl' : 'ltr';

    try {
      const rv = JSON.parse(window.localStorage.getItem('aurelia_recent_products') || '[]');
      if (Array.isArray(rv)) setRecentlyViewedIds(rv);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      window.localStorage.setItem('aurelia_theme', next);
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    window.localStorage.setItem('aurelia_locale', l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'fa' ? 'rtl' : 'ltr';
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await api.getCart();
      setCart(data);
    } catch {
      // keep fallback state if API unreachable
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await api.me();
      setUser(profile);
      const wl = await api.getWishlist().catch(() => []);
      setWishlist(wl);
    } catch {
      setUser(null);
      setWishlist([]);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    api.getPublicSettings().then(setSettings).catch(() => {});
    refreshUser();
    refreshCart();
  }, [refreshUser, refreshCart]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login({
        email,
        password,
        rememberMe: true,
        guestSessionId: getOrCreateGuestSessionId(),
      });
      setStoredToken(res.accessToken);
      setUser(res.user);
      await refreshCart();
      const wl = await api.getWishlist().catch(() => []);
      setWishlist(wl);
      notify(locale === 'fa' ? 'خوش آمدید!' : `Welcome back, ${res.user.firstName}.`, 'success');
      return res.user;
    },
    [locale, notify, refreshCart]
  );

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phoneNumber?: string;
    }) => {
      const res = await api.register({
        ...payload,
        preferredLanguage: locale,
        guestSessionId: getOrCreateGuestSessionId(),
      });
      setStoredToken(res.accessToken);
      setUser(res.user);
      await refreshCart();
      notify(locale === 'fa' ? 'حساب کاربری با موفقیت ایجاد شد.' : 'Account created successfully.', 'success');
      return res.user;
    },
    [locale, notify, refreshCart]
  );

  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    setStoredToken(null);
    setUser(null);
    setWishlist([]);
    await refreshCart();
    notify(locale === 'fa' ? 'با موفقیت خارج شدید.' : 'You have signed out.', 'info');
  }, [locale, notify, refreshCart]);

  const addToCart = useCallback(
    async (productId: string, variantId?: string, quantity = 1) => {
      try {
        const updated = await api.addToCart(productId, variantId, quantity);
        setCart(updated);
        setCartDrawerOpen(true);
        notify(locale === 'fa' ? 'به سبد خرید اضافه شد.' : 'Added to your bag.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to add item.', 'error');
        throw err;
      }
    },
    [locale, notify]
  );

  const updateCartQty = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        const updated = await api.updateCartItem(itemId, quantity);
        setCart(updated);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to update quantity.', 'error');
      }
    },
    [notify]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      try {
        const updated = await api.removeCartItem(itemId);
        setCart(updated);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to remove item.', 'error');
      }
    },
    [notify]
  );

  const applyCouponCode = useCallback(
    async (code: string) => {
      const updated = await api.applyCoupon(code);
      setCart(updated);
      notify(locale === 'fa' ? 'کد تخفیف اعمال شد.' : `Privilege code ${updated.appliedCouponCode} applied.`, 'success');
    },
    [locale, notify]
  );

  const removeCouponCode = useCallback(async () => {
    const updated = await api.removeCoupon();
    setCart(updated);
  }, []);

  const isInWishlist = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        notify(
          locale === 'fa' ? 'برای افزودن به علاقه‌مندی‌ها وارد حساب شوید.' : 'Please sign in to save items to your wishlist.',
          'info'
        );
        return;
      }
      try {
        if (isInWishlist(productId)) {
          const updated = await api.removeFromWishlist(productId);
          setWishlist(updated);
          notify(locale === 'fa' ? 'از علاقه‌مندی‌ها حذف شد.' : 'Removed from wishlist.', 'info');
        } else {
          const updated = await api.addToWishlist(productId);
          setWishlist(updated);
          notify(locale === 'fa' ? 'به علاقه‌مندی‌ها اضافه شد.' : 'Saved to wishlist.', 'success');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Wishlist update failed.', 'error');
      }
    },
    [isInWishlist, locale, notify, user]
  );

  const moveWishlistToCart = useCallback(
    async (productId: string) => {
      try {
        const updatedCart = await api.moveWishlistToCart(productId);
        setCart(updatedCart);
        setWishlist((prev) => prev.filter((w) => w.productId !== productId));
        setCartDrawerOpen(true);
        notify(locale === 'fa' ? 'به سبد خرید منتقل شد.' : 'Moved to your bag.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not move item to bag.', 'error');
      }
    },
    [locale, notify]
  );

  const recordRecentlyViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('aurelia_recent_products', JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const price = useCallback(
    (amount: number) =>
      formatMoney(amount, locale, settings.CurrencyCode || 'USD', settings.CurrencySymbol || '$'),
    [locale, settings.CurrencyCode, settings.CurrencySymbol]
  );

  const isStaff = useMemo(
    () => Boolean(user?.roles?.some((r) => ['SuperAdmin', 'Admin', 'Manager'].includes(r))),
    [user]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      theme,
      toggleTheme,
      locale,
      setLocale,
      t: translations[locale],
      dir: locale === 'fa' ? 'rtl' : 'ltr',
      price,
      settings,
      user,
      authLoading,
      isStaff,
      login,
      register,
      logout,
      refreshUser,
      cart,
      wishlist,
      isCartDrawerOpen,
      setCartDrawerOpen,
      refreshCart,
      addToCart,
      updateCartQty,
      removeCartItem,
      applyCouponCode,
      removeCouponCode,
      isInWishlist,
      toggleWishlist,
      moveWishlistToCart,
      recentlyViewedIds,
      recordRecentlyViewed,
      notify,
    }),
    [
      theme,
      toggleTheme,
      locale,
      setLocale,
      price,
      settings,
      user,
      authLoading,
      isStaff,
      login,
      register,
      logout,
      refreshUser,
      cart,
      wishlist,
      isCartDrawerOpen,
      refreshCart,
      addToCart,
      updateCartQty,
      removeCartItem,
      applyCouponCode,
      removeCouponCode,
      isInWishlist,
      toggleWishlist,
      moveWishlistToCart,
      recentlyViewedIds,
      recordRecentlyViewed,
      notify,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Floating Luxury Toast Stack (positioned start-6 so it never overlaps end-0 CartDrawer buttons) */}
      <div className="fixed bottom-6 start-6 z-[100] flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-luxury border text-sm font-medium backdrop-blur-md transition-all ${
              toast.type === 'error'
                ? 'bg-red-950/90 border-red-800 text-red-100'
                : toast.type === 'success'
                ? 'bg-zinc-900/95 dark:bg-zinc-100/95 border-zinc-800 dark:border-zinc-200 text-white dark:text-zinc-900'
                : 'bg-white/95 dark:bg-zinc-900/95 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProviders');
  return ctx;
}
