'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { SiteSettingDto } from '@/types/api';

export default function AdminSettingsPage() {
  const { notify } = useStore();
  const [settings, setSettings] = useState<SiteSettingDto[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.admin.getSettings().then((list) => {
      setSettings(list);
      const map: Record<string, string> = {};
      list.forEach((s) => {
        map[s.key] = s.value;
      });
      setValues(map);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.admin.updateSettings(values);
      notify('Global site configuration saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-serif font-semibold">Platform Settings</h2>
          <p className="text-xs text-zinc-500">Configure currency, tax rate, complimentary shipping thresholds, and SEO metadata.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 text-xs font-semibold"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 divide-y divide-zinc-100 dark:divide-zinc-800">
        {settings.map((s) => (
          <div key={s.id} className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div>
              <p className="text-xs font-semibold">{s.key}</p>
              <p className="text-[11px] text-zinc-500">{s.description || s.group}</p>
            </div>
            <div className="sm:col-span-2">
              <input
                type="text"
                value={values[s.key] ?? ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [s.key]: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
