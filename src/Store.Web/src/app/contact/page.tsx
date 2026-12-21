'use client';

import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';

export default function ContactPage() {
  const { settings, t, locale, notify } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await api.submitContact({
        fullName,
        email,
        phone: phone || undefined,
        subject,
        message,
      });
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      notify(
        locale === 'fa'
          ? 'پیام شما با موفقیت ثبت شد. تیم پشتیبانی به‌زودی پاسخ خواهد داد.'
          : 'Your inquiry has been logged with Aurelia Concierge.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Breadcrumbs items={[{ label: t.nav.contact }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <h1 className="text-3xl sm:text-4xl font-serif font-semibold">Client Concierge</h1>
          <p className="text-sm text-zinc-500 leading-relaxed">
            Whether advising on studio acoustic setups, corporate architectural gifting, or warranty service, our specialists respond within one business day.
          </p>

          <div className="space-y-4 pt-2 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-gold-500 mt-0.5" />
              <div>
                <p className="font-semibold">Concierge Desk</p>
                <p className="text-zinc-500">{settings.SupportEmail || 'concierge@aurelia.store'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-gold-500 mt-0.5" />
              <div>
                <p className="font-semibold">Private Line</p>
                <p className="text-zinc-500">{settings.SupportPhone || '+1 (800) 555-0199'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gold-500 mt-0.5" />
              <div>
                <p className="font-semibold">Flagship Gallery</p>
                <p className="text-zinc-500">118 Mercer Street, SoHo, New York, NY 10012</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4 shadow-card"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Phone (Optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Order inquiry, studio consultation..."
                  className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Message * (Min 10 characters)</label>
              <textarea
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium hover:bg-gold-600 hover:text-white transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? 'Sending...' : 'Dispatch Inquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
