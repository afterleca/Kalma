import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ArrowRight, ArrowLeft, Lock, Copy, Check, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, Currency, Order } from '../types';
import { formatCurrency, calculateCartTotals } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  currency: Currency;
  onOrderSuccess: (order: Order) => Promise<void> | void;
  onTrackOrder?: (orderId: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  currency,
  onOrderSuccess,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: 'Alexander Vance',
    email: 'vance@archive.design',
    address: '448 Minimalist Boulevard, Suite 12',
    city: 'Seattle',
    postalCode: '98101',
    country: 'United States',
    shippingMethod: 'dhl-express',
    cardNumber: '4242 •••• •••• 9102',
    cardExpiry: '12/28',
    cardCvc: '842',
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const wasOpenRef = React.useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current && items.length > 0) {
      setStep(1);
      setConfirmedOrder(null);
      setSubmitError(null);
      setFormErrors({});
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, items.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const totals = calculateCartTotals(items);
  const shippingSurcharge = formData.shippingMethod === 'priority-courier' ? 15 : 0;
  const finalTotalUSD = totals.totalUSD + shippingSurcharge;

  const validateStep1 = () => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@') || formData.email.trim().length < 3) {
      errors.email = 'Valid email address is required';
    }
    if (!formData.address.trim()) errors.address = 'Street address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.postalCode.trim()) errors.postalCode = 'Postal code is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = async () => {
    if (isSubmitting) return;
    playTactileClick();
    setSubmitError(null);

    if (step === 1) {
      if (validateStep1()) setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      const newOrder: Order = {
        orderId: `KLM-${Math.floor(100000 + Math.random() * 900000)}`,
        customer: {
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          address: formData.address.trim(),
          city: formData.city.trim(),
          postalCode: formData.postalCode.trim(),
          country: formData.country.trim() || 'United States',
        },
        items: [...items],
        subtotalUSD: totals.subtotalUSD,
        discountUSD: totals.discountUSD,
        shippingUSD: totals.shippingUSD + shippingSurcharge,
        totalUSD: finalTotalUSD,
        currency,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        status: 'Confirmed',
        trackingNumber: `DHL-EXP-${Math.floor(10000000 + Math.random() * 90000000)}`,
        isCloudOrder: true,
      };

      setIsSubmitting(true);
      try {
        await onOrderSuccess(newOrder);
        playAddedToCartTone();
        setConfirmedOrder(newOrder);
        setStep(4);
      } catch (err) {
        setSubmitError(
          err instanceof Error
            ? 'Unable to sync order to archive server. Please check connection and retry.'
            : 'Unable to record order. Please retry.'
        );
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const copyTracking = () => {
    if (!confirmedOrder) return;
    navigator.clipboard.writeText(confirmedOrder.trackingNumber);
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 2000);
  };

  const stepLabels = [
    { num: 1, title: 'Shipping' },
    { num: 2, title: 'Delivery' },
    { num: 3, title: 'Payment' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/62 backdrop-blur-xl overflow-hidden touch-none overscroll-none w-full max-w-full"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl frosted-emerald-dock rounded-xl shadow-2xl text-[#f2f2f2] my-auto max-h-[90vh] flex flex-col overflow-hidden overscroll-contain touch-pan-y"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#9bb0a5]">
                  {step === 4 ? <Package className="w-4 h-4 text-emerald-300" /> : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <h2 id="checkout-title" className="font-display text-lg sm:text-xl font-semibold text-white tracking-tight">
                    {step === 4 ? 'Order Confirmed' : 'Checkout'}
                  </h2>
                  <p className="text-xs font-sans text-[#8d9c94]">
                    {step === 4 ? 'Your dispatch has been scheduled' : `Step ${step} of 3`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (isSubmitting) return;
                  playTactileClick();
                  onClose();
                }}
                className="btn-frosted rounded-lg !p-2 text-[#9bb0a5] hover:text-white cursor-pointer"
                aria-label="Close checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 sm:p-8 overflow-y-auto overscroll-contain touch-pan-y flex-1">
              {/* Calm Step Progress Header */}
              {step < 4 && (
                <div className="grid grid-cols-3 gap-3 mb-7">
                  {stepLabels.map((item) => {
                    const isActive = step === item.num;
                    const isCompleted = step > item.num;
                    return (
                      <div key={item.num} className="space-y-2">
                        <div
                          className={`h-1 rounded-full transition-colors duration-300 ${
                            isCompleted
                              ? 'bg-emerald-400'
                              : isActive
                              ? 'bg-white'
                              : 'bg-white/12'
                          }`}
                        />
                        <div className="flex items-center gap-1.5 text-[11px] font-mono">
                          <span
                            className={
                              isActive
                                ? 'text-white font-semibold'
                                : isCompleted
                                ? 'text-emerald-300'
                                : 'text-[#6c7b73]'
                            }
                          >
                            0{item.num}.
                          </span>
                          <span
                            className={
                              isActive
                                ? 'text-white'
                                : isCompleted
                                ? 'text-[#a5b5ad]'
                                : 'text-[#6c7b73]'
                            }
                          >
                            {item.title}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* STEP 1: Shipping Address */}
              {step === 1 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-white">Shipping Information</h3>
                    <p className="text-xs text-[#8d9c94]">Enter the recipient and delivery address for your order.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Full Name</label>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="Alexander Vance"
                        className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#55635c] focus:outline-none focus:border-emerald-400/70 transition-colors"
                      />
                      {formErrors.fullName && <p className="text-xs text-red-400 mt-1.5">{formErrors.fullName}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Email Address</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@domain.com"
                        className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#55635c] focus:outline-none focus:border-emerald-400/70 transition-colors"
                      />
                      {formErrors.email && <p className="text-xs text-red-400 mt-1.5">{formErrors.email}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Street Address</label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Street, apartment, or suite"
                      className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#55635c] focus:outline-none focus:border-emerald-400/70 transition-colors"
                    />
                    {formErrors.address && <p className="text-xs text-red-400 mt-1.5">{formErrors.address}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">City</label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 transition-colors"
                      />
                      {formErrors.city && <p className="text-xs text-red-400 mt-1.5">{formErrors.city}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Postal Code</label>
                      <input
                        type="text"
                        value={formData.postalCode}
                        onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                        className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 transition-colors font-mono tabular-nums"
                      />
                      {formErrors.postalCode && <p className="text-xs text-red-400 mt-1.5">{formErrors.postalCode}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Country</label>
                      <select
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        className="w-full rounded-lg bg-black/55 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 transition-colors cursor-pointer"
                      >
                        <option>United States</option>
                        <option>United Kingdom</option>
                        <option>Japan</option>
                        <option>Germany</option>
                        <option>France</option>
                        <option>Canada</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Delivery Method */}
              {step === 2 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-white">Delivery Method</h3>
                    <p className="text-xs text-[#8d9c94]">Select your preferred courier speed.</p>
                  </div>

                  <div className="space-y-3.5">
                    <label
                      className={`flex items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border cursor-pointer transition-all ${
                        formData.shippingMethod === 'dhl-express'
                          ? 'border-emerald-400/70 bg-white/[0.06]'
                          : 'border-white/12 bg-black/40 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <input
                          type="radio"
                          name="shipping"
                          checked={formData.shippingMethod === 'dhl-express'}
                          onChange={() => setFormData({ ...formData, shippingMethod: 'dhl-express' })}
                          className="accent-emerald-400 mt-1"
                        />
                        <div className="space-y-1">
                          <span className="font-medium text-white text-sm block">DHL Air Express Global</span>
                          <span className="text-xs text-[#8d9c94] block">3–5 business days · Signature required</span>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-semibold text-white shrink-0 tabular-nums">
                        {totals.shippingUSD === 0 ? 'Free' : formatCurrency(25, currency)}
                      </span>
                    </label>

                    <label
                      className={`flex items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border cursor-pointer transition-all ${
                        formData.shippingMethod === 'priority-courier'
                          ? 'border-emerald-400/70 bg-white/[0.06]'
                          : 'border-white/12 bg-black/40 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <input
                          type="radio"
                          name="shipping"
                          checked={formData.shippingMethod === 'priority-courier'}
                          onChange={() => setFormData({ ...formData, shippingMethod: 'priority-courier' })}
                          className="accent-emerald-400 mt-1"
                        />
                        <div className="space-y-1">
                          <span className="font-medium text-white text-sm block">Priority Direct Courier</span>
                          <span className="text-xs text-[#8d9c94] block">1–2 business days · Insured dispatch</span>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-semibold text-white shrink-0 tabular-nums">
                        +{formatCurrency(15, currency)}
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 3: Payment */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-semibold text-white">Payment Details</h3>
                    <p className="text-xs text-[#8d9c94]">Review card details and authorize your order total.</p>
                  </div>

                  <div className="p-5 rounded-xl bg-black/45 border border-white/12 space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#8d9c94]">
                      <span>Card Information</span>
                      <span className="font-mono text-white/80">Visa · Mastercard</span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Card Number</label>
                      <input
                        type="text"
                        value={formData.cardNumber}
                        onChange={(e) => setFormData({ ...formData, cardNumber: e.target.value })}
                        className="w-full rounded-lg bg-black/70 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 font-mono tabular-nums transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Expiry (MM/YY)</label>
                        <input
                          type="text"
                          value={formData.cardExpiry}
                          onChange={(e) => setFormData({ ...formData, cardExpiry: e.target.value })}
                          className="w-full rounded-lg bg-black/70 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 font-mono tabular-nums transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">Security Code</label>
                        <input
                          type="password"
                          value={formData.cardCvc}
                          onChange={(e) => setFormData({ ...formData, cardCvc: e.target.value })}
                          className="w-full rounded-lg bg-black/70 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400/70 font-mono tabular-nums transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-xl bg-black/45 border border-white/12 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between text-[#8d9c94]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums text-white">{formatCurrency(totals.subtotalUSD, currency)}</span>
                    </div>
                    {totals.discountUSD > 0 && (
                      <div className="flex items-center justify-between text-emerald-300">
                        <span>Archive Discount (10%)</span>
                        <span className="font-mono tabular-nums">-{formatCurrency(totals.discountUSD, currency)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[#8d9c94]">
                      <span>Delivery</span>
                      <span className="font-mono tabular-nums text-white">
                        {totals.shippingUSD + shippingSurcharge === 0
                          ? 'Free'
                          : formatCurrency(totals.shippingUSD + shippingSurcharge, currency)}
                      </span>
                    </div>
                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between font-semibold">
                      <span className="text-white">Total Due</span>
                      <span className="font-mono text-lg text-white tabular-nums">{formatCurrency(finalTotalUSD, currency)}</span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-3.5 rounded-lg bg-red-950/50 border border-red-400/40 text-xs text-red-200">
                      {submitError}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: Spacious, Serene Order Confirmation */}
              {step === 4 && confirmedOrder && (
                <div className="py-4 sm:py-6 space-y-7 animate-fade-in">
                  {/* Top Confirmation Crest */}
                  <div className="text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-300 block">
                        Confirmed
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                        Order {confirmedOrder.orderId}
                      </h3>
                      <p className="text-sm text-[#9bb0a5] max-w-sm mx-auto leading-relaxed">
                        A receipt and dispatch updates have been sent to{' '}
                        <span className="text-white font-medium">{confirmedOrder.customer.email}</span>.
                      </p>
                    </div>
                  </div>

                  {/* Clean Dispatch & Address Summary Card */}
                  <div className="p-5 sm:p-6 rounded-xl bg-black/50 border border-white/12 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <span className="text-xs text-[#8d9c94] block">Tracking Waybill</span>
                        <span className="font-mono text-base sm:text-lg font-semibold text-white tracking-wide break-all block">
                          {confirmedOrder.trackingNumber}
                        </span>
                      </div>
                      <button
                        onClick={copyTracking}
                        className="btn-frosted rounded-lg px-3 py-1.5 text-xs font-mono shrink-0 cursor-pointer"
                      >
                        {copiedTracking ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-1">
                        <span className="text-xs text-[#8d9c94] block">Shipping To</span>
                        <p className="text-white font-medium leading-snug">{confirmedOrder.customer.fullName}</p>
                        <p className="text-xs text-[#9bb0a5] leading-relaxed">
                          {confirmedOrder.customer.address}, {confirmedOrder.customer.city}, {confirmedOrder.customer.country}
                        </p>
                      </div>
                      <div className="sm:text-right space-y-1">
                        <span className="text-xs text-[#8d9c94] block">Total Paid</span>
                        <p className="font-mono text-base font-semibold text-white tabular-nums">
                          {formatCurrency(confirmedOrder.totalUSD, currency)}
                        </p>
                        <p className="text-xs text-[#9bb0a5]">
                          {confirmedOrder.items.reduce((acc, item) => acc + item.quantity, 0)}{' '}
                          {confirmedOrder.items.reduce((acc, item) => acc + item.quantity, 0) === 1 ? 'piece' : 'pieces'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Clean Action Pair */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    {onTrackOrder && (
                      <button
                        onClick={() => {
                          playTactileClick();
                          onTrackOrder(confirmedOrder.orderId);
                          onClose();
                        }}
                        className="btn-frosted-light flex-1 h-11 px-5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer"
                      >
                        <span>Track Order</span>
                        <ArrowRight className="w-4 h-4 text-black" />
                      </button>
                    )}

                    <button
                      onClick={() => {
                        playTactileClick();
                        onClose();
                      }}
                      className={`h-11 px-6 font-mono text-xs uppercase tracking-wider cursor-pointer ${
                        onTrackOrder ? 'btn-frosted' : 'btn-frosted-light w-full font-bold'
                      }`}
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Navigation (Steps 1–3) */}
            {step < 4 && (
              <div className="px-6 sm:px-8 py-4 border-t border-white/10 bg-black/45 flex items-center justify-between gap-4 shrink-0">
                {step > 1 ? (
                  <button
                    onClick={() => {
                      playTactileClick();
                      setStep((step - 1) as 1 | 2);
                    }}
                    disabled={isSubmitting}
                    className="btn-frosted px-4 py-2.5 text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#7d8d84] font-mono tabular-nums">
                    Total · {formatCurrency(finalTotalUSD, currency)}
                  </span>
                )}

                <button
                  onClick={handleNextStep}
                  disabled={isSubmitting}
                  className="btn-frosted-light px-6 py-2.5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {isSubmitting
                      ? 'Confirming...'
                      : step === 3
                      ? `Pay ${formatCurrency(finalTotalUSD, currency)}`
                      : 'Continue'}
                  </span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4 text-black" />}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
