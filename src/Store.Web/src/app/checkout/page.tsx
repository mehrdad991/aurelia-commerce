'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { api, getOrCreateGuestSessionId, resolveMediaUrl } from '@/lib/api';
import { localizeField } from '@/lib/i18n';
import { useStore } from '@/context/StoreProviders';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import type { AddressDto, ShippingMethodDto } from '@/types/api';

const PAYMENT_OPTIONS = [
  {
    id: 'CreditCard',
    token: 'pm_card_visa_signature_verified',
    label: 'Visa Signature / Mastercard (Tokenized Vault)',
    desc: 'Instant cryptographic server-side authorization via AureliaMockVault',
  },
  {
    id: 'ApplePay',
    token: 'pm_apple_pay_express_verified',
    label: 'Apple Pay / Express Digital Wallet',
    desc: 'Biometric tokenized express settlement',
  },
  {
    id: 'DeclineSimulation',
    token: 'pm_decline_test_issuer',
    label: 'Simulated Declined Card (QA Verification Mode)',
    desc: 'Tests server-side payment failure handling & transactional stock rollback',
  },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, user, locale, price, t, refreshCart, notify } = useStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [shippingMethods, setShippingMethods] = useState<ShippingMethodDto[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<AddressDto[]>([]);
  const [idempotencyKey] = useState(() => `idem_${crypto.randomUUID()}`);

  // Step 1: Customer Info
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  // Step 2: Shipping Address
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [saveAddress, setSaveAddress] = useState(false);

  // Step 3: Shipping Method
  const [selectedShippingId, setSelectedShippingId] = useState('');

  // Step 4: Payment Method
  const [selectedPaymentIdx, setSelectedPaymentIdx] = useState(0);

  // Step 5: Notes & Submit
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getShippingMethods().then((methods) => {
      setShippingMethods(methods);
      if (methods.length > 0) setSelectedShippingId(methods[0].id);
    });
  }, []);

  useEffect(() => {
    if (user) {
      setEmail(user.email);
      setFullName(user.fullName);
      if (user.phoneNumber) setPhone(user.phoneNumber);

      api
        .getAddresses()
        .then((addrs) => {
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefaultShipping) || addrs[0];
          if (def) {
            setFullName(def.fullName);
            setPhone(def.phoneNumber);
            setLine1(def.line1);
            setLine2(def.line2 || '');
            setCity(def.city);
            setState(def.state);
            setPostalCode(def.postalCode);
            setCountry(def.country);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const activeShipping = useMemo(
    () => shippingMethods.find((m) => m.id === selectedShippingId) || shippingMethods[0],
    [selectedShippingId, shippingMethods]
  );

  const computedTotals = useMemo(() => {
    const discountedSub = Math.max(0, cart.subtotal - cart.discountAmount);
    const freeThresh = activeShipping?.freeShippingThreshold ?? 250;
    const shipFee = activeShipping
      ? discountedSub >= freeThresh
        ? 0
        : activeShipping.baseCost
      : cart.estimatedShipping;
    const tax = Math.round(discountedSub * 0.085 * 100) / 100;
    return {
      shipping: shipFee,
      tax,
      total: discountedSub + shipFee + tax,
    };
  }, [activeShipping, cart.discountAmount, cart.estimatedShipping, cart.subtotal]);

  const applySavedAddress = (addr: AddressDto) => {
    setFullName(addr.fullName);
    setPhone(addr.phoneNumber);
    setLine1(addr.line1);
    setLine2(addr.line2 || '');
    setCity(addr.city);
    setState(addr.state);
    setPostalCode(addr.postalCode);
    setCountry(addr.country);
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    const paymentChoice = PAYMENT_OPTIONS[selectedPaymentIdx];

    try {
      const order = await api.placeOrder({
        customerEmail: email,
        customerFullName: fullName,
        customerPhone: phone,
        shippingAddressLine1: line1,
        shippingAddressLine2: line2 || null,
        shippingCity: city,
        shippingState: state,
        shippingPostalCode: postalCode,
        shippingCountry: country,
        shippingMethodId: selectedShippingId,
        paymentMethod: paymentChoice.id,
        paymentToken: paymentChoice.token,
        couponCode: cart.appliedCouponCode || null,
        orderNotes: orderNotes || null,
        guestSessionId: getOrCreateGuestSessionId(),
        idempotencyKey,
        saveAddress: Boolean(user && saveAddress),
      });

      await refreshCart();
      notify(locale === 'fa' ? 'سفارش شما با موفقیت ثبت و پرداخت شد!' : 'Order confirmed and payment verified!', 'success');
      router.push(`/checkout/confirmation/${encodeURIComponent(order.orderNumber)}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Checkout failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-3xl font-serif font-semibold">{t.cart.empty}</h1>
        <Link
          href="/products"
          className="inline-block px-6 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
        >
          {t.cart.continueShopping}
        </Link>
      </div>
    );
  }

  const steps = [
    { num: 1, label: t.checkout.step1 },
    { num: 2, label: t.checkout.step2 },
    { num: 3, label: t.checkout.step3 },
    { num: 4, label: t.checkout.step4 },
    { num: 5, label: t.checkout.step5 },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: t.nav.cart, href: '/cart' }, { label: t.checkout.title }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold">{t.checkout.title}</h1>

      {/* Multi-Step Progress Indicator */}
      <div className="grid grid-cols-5 gap-2">
        {steps.map((s) => {
          const active = step === s.num;
          const completed = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < step) setStep(s.num);
              }}
              className={`p-3 rounded-2xl border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                active
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                  : completed
                  ? 'border-gold-500/40 bg-gold-500/10 text-gold-700 dark:text-gold-300'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px] shrink-0">
                {completed ? <Check className="w-3 h-3" /> : s.num}
              </span>
              <span className="hidden sm:inline truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Step Container */}
        <div className="lg:col-span-7">
          <div className="p-6 sm:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-6">
            {/* STEP 1: CUSTOMER INFORMATION */}
            {step === 1 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setStep(2);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-serif font-semibold">1. {t.checkout.step1}</h2>
                  {!user && (
                    <Link href="/login" className="text-xs text-gold-600 hover:underline">
                      Have an account? {t.nav.signIn}
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Elena Laurent"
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
                      placeholder="elena@aurelia.store"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (415) 555-0142"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
                  >
                    Continue to Shipping Address →
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: SHIPPING ADDRESS */}
            {step === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setStep(3);
                }}
                className="space-y-4"
              >
                <h2 className="text-xl font-serif font-semibold">2. {t.checkout.step2}</h2>

                {savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-zinc-500">Saved Addresses</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-gold-500 text-start text-xs space-y-0.5"
                        >
                          <p className="font-semibold">{addr.label}</p>
                          <p className="text-zinc-500 truncate">{addr.line1}</p>
                          <p className="text-zinc-500">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="432 Park Avenue"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Suite / Apartment (Optional)</label>
                    <input
                      type="text"
                      value={line2}
                      onChange={(e) => setLine2(e.target.value)}
                      placeholder="Suite 48B"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New York"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">State / Province *</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="NY"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Postal Code *</label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="10022"
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Country *</label>
                    <input
                      type="text"
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                    />
                  </div>
                </div>

                {user && (
                  <label className="flex items-center gap-2 text-xs pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="rounded"
                    />
                    <span>Save this address to my Aurelia profile</span>
                  </label>
                )}

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    className="px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
                  >
                    Continue to Delivery →
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: SHIPPING METHOD */}
            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-xl font-serif font-semibold">3. {t.checkout.step3}</h2>

                <div className="space-y-3">
                  {shippingMethods.map((method) => {
                    const active = selectedShippingId === method.id;
                    const discountedSub = Math.max(0, cart.subtotal - cart.discountAmount);
                    const isFree =
                      method.freeShippingThreshold !== undefined &&
                      method.freeShippingThreshold !== null &&
                      discountedSub >= method.freeShippingThreshold;

                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setSelectedShippingId(method.id)}
                        className={`w-full p-4 rounded-2xl border text-start flex items-center justify-between gap-4 transition-all ${
                          active
                            ? 'border-zinc-900 dark:border-gold-400 bg-zinc-900/5 dark:bg-gold-500/10'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <Truck className="w-5 h-5 text-gold-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-sm font-semibold">
                              {localizeField(method.name, method.nameFa, locale)}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {localizeField(method.description, method.descriptionFa, locale)} ({method.estimatedDaysMin}–{method.estimatedDaysMax} days)
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold shrink-0">
                          {isFree ? t.cart.free : price(method.baseCost)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
                  >
                    Continue to Payment →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT METHOD */}
            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-xl font-serif font-semibold">4. {t.checkout.step4}</h2>
                <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-gold-500" />
                  <span>
                    Zero raw card numbers or CVV values touch Aurelia servers. Payments are tokenized and verified via HMAC signature.
                  </span>
                </p>

                <div className="space-y-3">
                  {PAYMENT_OPTIONS.map((opt, idx) => {
                    const active = selectedPaymentIdx === idx;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedPaymentIdx(idx)}
                        className={`w-full p-4 rounded-2xl border text-start flex items-start gap-3 transition-all ${
                          active
                            ? 'border-zinc-900 dark:border-gold-400 bg-zinc-900/5 dark:bg-gold-500/10'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <CreditCard className="w-5 h-5 text-gold-500 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-semibold">{opt.label}</p>
                          <p className="text-xs text-zinc-500 mt-0.5">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="px-7 py-3 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-sm font-medium"
                  >
                    Review Order →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: ORDER REVIEW & CONFIRM */}
            {step === 5 && (
              <div className="space-y-5">
                <h2 className="text-xl font-serif font-semibold">5. {t.checkout.step5}</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1">
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">Recipient</p>
                    <p className="text-zinc-500">{fullName}</p>
                    <p className="text-zinc-500">{email}</p>
                    <p className="text-zinc-500">{phone}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">Delivery Destination</p>
                    <p className="text-zinc-500">
                      {line1} {line2}
                    </p>
                    <p className="text-zinc-500">
                      {city}, {state} {postalCode}, {country}
                    </p>
                    <p className="text-gold-600 font-medium mt-1">{activeShipping?.name}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    Concierge Delivery Notes / Gift Message (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Gate code, preferred delivery hour, or gift card inscription..."
                    className="w-full px-4 py-2.5 rounded-xl text-sm bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 outline-none"
                  />
                </div>

                <div className="pt-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-5 py-2.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-xs font-medium"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handlePlaceOrder}
                    className="flex-1 sm:flex-none px-8 py-3.5 rounded-full bg-zinc-900 text-white dark:bg-gold-500 dark:text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{submitting ? t.checkout.processing : `${t.checkout.placeOrder} (${price(computedTotals.total)})`}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-5">
            <h3 className="text-lg font-serif font-semibold">
              Order Items ({cart.totalItems})
            </h3>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto pe-1">
              {cart.items.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-3">
                  <img
                    src={resolveMediaUrl(item.imageUrl)}
                    alt={item.productName}
                    className="w-14 h-14 rounded-xl object-cover bg-zinc-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {localizeField(item.productName, item.productNameFa, locale)}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Qty {item.quantity} {item.variantDescription ? `· ${item.variantDescription}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">{price(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex justify-between text-zinc-500">
                <span>{t.cart.subtotal}</span>
                <span>{price(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>
                    {t.cart.discount} ({cart.appliedCouponCode})
                  </span>
                  <span>-{price(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-500">
                <span>{t.cart.shipping}</span>
                <span>{computedTotals.shipping === 0 ? t.cart.free : price(computedTotals.shipping)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>{t.cart.tax}</span>
                <span>{price(computedTotals.tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <span>{t.cart.total}</span>
                <span>{price(computedTotals.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
