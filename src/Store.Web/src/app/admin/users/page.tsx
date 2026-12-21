'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import type { AdminUserDto, PagedResult } from '@/types/api';

const ROLES = ['SuperAdmin', 'Admin', 'Manager', 'Customer'];

export default function AdminUsersPage() {
  const { notify } = useStore();
  const [data, setData] = useState<PagedResult<AdminUserDto> | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    api.admin.getUsers(1, search).then(setData).catch(() => {});
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = async (user: AdminUserDto, role: string) => {
    try {
      await api.admin.updateUserRoles(user.id, [role], user.isActive);
      notify(`Updated role for ${user.email} to ${role}.`, 'success');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Role update failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-semibold">Users & Role-Based Access Control</h2>
        <p className="text-xs text-zinc-500">Assign SuperAdmin, Admin, Manager, and Customer permissions.</p>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter users..."
        className="w-full max-w-sm px-4 py-2.5 rounded-xl text-xs bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
      />

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
              <th className="p-4 text-start">User</th>
              <th className="p-4 text-start">Current Roles</th>
              <th className="p-4 text-start">Assign Primary Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td className="p-4">
                  <p className="font-semibold">{u.fullName}</p>
                  <p className="text-zinc-500">{u.email}</p>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {u.roles.map((r) => (
                      <span
                        key={r}
                        className="px-2.5 py-0.5 rounded-full bg-gold-500/15 text-gold-700 dark:text-gold-300 font-medium"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-4">
                  <select
                    value={u.roles[0] || 'Customer'}
                    onChange={(e) => handleRoleChange(u, e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
