'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreProviders';

export default function LoginPage() {
  const router = useRouter();
  const { login, t, notify } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const profile = await login(email, password);
      if (profile.roles.some((r) => ['SuperAdmin', 'Admin', 'Manager'].includes(r))) {
        router.push('/admin');
      } else {
        router.push('/account');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign in failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-luxury space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-serif font-semibold">{t.nav.signIn}</h1>
          <p className="text-xs text-zinc-500">Access your Aurelia acquisitions, wishlist, and concierge profile.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none focus:border-gold-500"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium">Password</label>
              <Link href="/forgot-password" className="text-xs text-gold-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none focus:border-gold-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium hover:bg-gold-600 dark:hover:bg-gold-400 hover:text-white transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : t.nav.signIn}
          </button>
        </form>

        {/* Development Demo Quick-Fill Credentials */}
        <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-gold-500" />
            Development Seed Credentials
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@aurelia.store');
                setPassword('Admin@12345!');
              }}
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:border-gold-500 transition-colors"
            >
              Fill SuperAdmin
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('elena@aurelia.store');
                setPassword('Customer@12345!');
              }}
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:border-gold-500 transition-colors"
            >
              Fill Customer
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-zinc-500">
          New to Aurelia?{' '}
          <Link href="/register" className="font-semibold text-gold-600 hover:underline">
            {t.nav.register}
          </Link>
        </p>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 pt-2">
          <ShieldCheck className="w-3.5 h-3.5 text-gold-500" />
          <span>Protected by ASP.NET Core Identity & HttpOnly Cookies</span>
        </div>
      </div>
    </div>
  );
}
