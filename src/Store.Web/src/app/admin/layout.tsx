'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  BarChart3,
  Boxes,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  LayoutDashboard,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Percent,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Sun,
  Ticket,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreProviders';

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: ShoppingBag },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/brands', label: 'Brands', icon: Award },
  { href: '/admin/orders', label: 'Orders', icon: Package },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/users', label: 'Users & Roles', icon: Shield },
  { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { href: '/admin/discounts', label: 'Discounts', icon: Percent },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/shipping', label: 'Shipping', icon: Truck },
  { href: '/admin/blog', label: 'Journal / Blog', icon: FileText },
  { href: '/admin/messages', label: 'Contact Inbox', icon: MessageSquare },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Mail },
  { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/logs', label: 'Activity Logs', icon: Activity },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, isStaff, theme, toggleTheme, locale, setLocale } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || !isStaff)) {
      router.push('/login');
    }
  }, [authLoading, isStaff, router, user]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (authLoading || !user || !isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
        Verifying administrative credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-zinc-100/70 dark:bg-[#09090B]">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-50 w-64 bg-zinc-950 text-zinc-200 border-e border-zinc-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : locale === 'fa' ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-gold-500 text-zinc-950 font-serif font-bold flex items-center justify-center">
              A
            </span>
            <div>
              <p className="text-sm font-semibold tracking-[0.2em] text-white">AURELIA</p>
              <p className="text-[10px] text-gold-400 uppercase tracking-wider">Admin Console</p>
            </div>
          </Link>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {ADMIN_NAV.map((item) => {
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  active
                    ? 'bg-gold-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800 text-xs space-y-2">
          <p className="font-semibold text-white truncate">{user.fullName}</p>
          <p className="text-zinc-400 truncate">{user.roles.join(', ')}</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              Enterprise Operations & Governance
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLocale(locale === 'en' ? 'fa' : 'en')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === 'en' ? 'فارسی' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-gold-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
