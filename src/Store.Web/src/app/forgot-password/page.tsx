'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';

export default function ForgotPasswordPage() {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [busy, setBusy] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.forgotPassword(email.trim());
      if (res.devResetToken) {
        setResetToken(res.devResetToken);
      }
      setStep('reset');
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Request failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.resetPassword({
        email: email.trim(),
        token: resetToken.trim(),
        newPassword,
      });
      setStep('done');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Password reset failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-luxury space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-serif font-semibold">Password Recovery</h1>
        </div>

        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-xs text-zinc-500 text-center">
              Enter your account email to generate a secure ASP.NET Core Identity recovery token.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
            >
              {busy ? 'Dispatching...' : 'Send Recovery Token'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Recovery Token</label>
              <textarea
                rows={2}
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs font-mono bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
            >
              {busy ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4">
            <p className="text-sm text-emerald-600 dark:text-emerald-400">
              Your password has been securely updated.
            </p>
            <Link
              href="/login"
              className="inline-block px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
