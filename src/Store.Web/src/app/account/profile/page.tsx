'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { AddressDto } from '@/types/api';

export default function UserProfilePage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, setLocale, notify, t } = useStore();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'fa'>('en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const [addresses, setAddresses] = useState<AddressDto[]>([]);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrZip, setAddrZip] = useState('');
  const [addrCountry, setAddrCountry] = useState('United States');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setPhoneNumber(user.phoneNumber || '');
      setPreferredLanguage(user.preferredLanguage || 'en');
      api.getAddresses().then(setAddresses).catch(() => {});
    }
  }, [authLoading, router, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({
        firstName,
        lastName,
        phoneNumber,
        preferredLanguage,
      });
      setLocale(preferredLanguage);
      await refreshUser();
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Password change failed.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const created = await api.addAddress({
        label: addrLabel,
        fullName: `${firstName} ${lastName}`.trim(),
        phoneNumber: phoneNumber || '+1 000 000 0000',
        line1: addrLine1,
        city: addrCity,
        state: addrState,
        postalCode: addrZip,
        country: addrCountry,
        isDefaultShipping: addresses.length === 0,
        isDefaultBilling: addresses.length === 0,
      });
      setAddresses((prev) => [created, ...prev]);
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrZip('');
      notify('Address saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await api.deleteAddress(id);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address removed.', 'info');
  };

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Breadcrumbs items={[{ label: t.nav.account, href: '/account' }, { label: 'Profile & Security' }]} />
      <h1 className="text-3xl font-serif font-semibold">Profile, Security & Addresses</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personal Info */}
        <form
          onSubmit={handleSaveProfile}
          className="p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4"
        >
          <h2 className="text-lg font-serif font-semibold">Personal Details</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">First Name</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Last Name</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone Number</label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Preferred Language</label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'fa')}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            >
              <option value="en">English (LTR)</option>
              <option value="fa">فارسی (RTL)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
          >
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Password Change */}
        <form
          onSubmit={handleChangePassword}
          className="p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4"
        >
          <h2 className="text-lg font-serif font-semibold">Change Password</h2>
          <div>
            <label className="block text-xs font-medium mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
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
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <button
            type="submit"
            disabled={changingPass}
            className="px-6 py-2.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
          >
            {changingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Address Book */}
      <div className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-6">
        <h2 className="text-xl font-serif font-semibold">Saved Addresses</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex justify-between items-start gap-3"
            >
              <div className="text-xs space-y-1">
                <p className="font-semibold text-sm">{addr.label}</p>
                <p className="text-zinc-500">{addr.line1}</p>
                <p className="text-zinc-500">
                  {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAddress(addr.id)}
                className="p-1.5 text-zinc-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddress} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <input
            type="text"
            required
            placeholder="Label (e.g. Studio)"
            value={addrLabel}
            onChange={(e) => setAddrLabel(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            required
            placeholder="Street Address"
            value={addrLine1}
            onChange={(e) => setAddrLine1(e.target.value)}
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            required
            placeholder="City"
            value={addrCity}
            onChange={(e) => setAddrCity(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            required
            placeholder="State"
            value={addrState}
            onChange={(e) => setAddrState(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            required
            placeholder="Postal Code"
            value={addrZip}
            onChange={(e) => setAddrZip(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <input
            type="text"
            required
            placeholder="Country"
            value={addrCountry}
            onChange={(e) => setAddrCountry(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl text-xs bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Address</span>
          </button>
        </form>
      </div>
    </div>
  );
}
