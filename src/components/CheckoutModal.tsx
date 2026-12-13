import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ShieldCheck, ArrowRight, ArrowLeft, Lock, Copy, Check } from 'lucide-react';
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

  useEffect(() => {
    if (isOpen && items.length > 0 && step === 4) {
      setStep(1);
      setConfirmedOrder(null);
      setSubmitError(null);
    }
  }, [isOpen, items.length]);

  if (!isOpen) return null;

  const totals = calculateCartTotals(items);
  const shippingSurcharge = formData.shippingMethod === 'priority-courier' ? 15 : 0;
  const finalTotalUSD = totals.totalUSD + shippingSurcharge;

  const validateStep1 = () => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (!formData.email.trim() || !formData.email.includes('@') || formData.email.trim().length < 3) {
      errors.email = 'Valid email required';
    }
    if (!formData.address.trim()) errors.address = 'Street address required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.postalCode.trim()) errors.postalCode = 'Postal code required';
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xl overflow-y-auto overscroll-contain w-full max-w-full">
      <div 
        className="relative w-full max-w-2xl bg-[#080808] border border-[#262626] shadow-2xl p-4 sm:p-8 overflow-hidden text-[#f2f2f2] my-auto max-h-[90vh] overflow-y-auto overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1c1c1c] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-white" />
            <div>
              <h2 id="checkout-title" className="font-display font-black text-lg text-white uppercase tracking-tight">
                {step === 4 ? 'Dispatched Protocol Confirmed' : 'Vault Dispatch Protocol'}
              </h2>
              <p className="text-xs font-mono text-[#777777] uppercase">
                {step === 4 ? 'Dossier initialized' : `Step 0${step} / 03 — Encrypted Line`}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="p-1 text-[#888888] hover:text-white border border-transparent hover:border-[#333333] transition-colors cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        {step < 4 && (
          <div className="grid grid-cols-3 gap-1.5 mb-6">
            <div className={`h-1 ${step >= 1 ? 'bg-white' : 'bg-[#1c1c1c]'}`} />
            <div className={`h-1 ${step >= 2 ? 'bg-white' : 'bg-[#1c1c1c]'}`} />
            <div className={`h-1 ${step >= 3 ? 'bg-white' : 'bg-[#1c1c1c]'}`} />
          </div>
        )}

        {/* STEP 1: Delivery Coordinates */}
        {step === 1 && (
          <div className="space-y-4 font-mono">
            <h3 className="font-display text-base font-bold text-white uppercase">Destination Coordinates</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase text-[#777777] mb-1">Recipient Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
                />
                {formErrors.fullName && <p className="text-[10px] text-[#ff5555] mt-1">{formErrors.fullName}</p>}
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#777777] mb-1">Dispatch Contact Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
                />
                {formErrors.email && <p className="text-[10px] text-[#ff5555] mt-1">{formErrors.email}</p>}
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase text-[#777777] mb-1">Street Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
              />
              {formErrors.address && <p className="text-[10px] text-[#ff5555] mt-1">{formErrors.address}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] uppercase text-[#777777] mb-1">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#777777] mb-1">Postal Code</label>
                <input
                  type="text"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase text-[#777777] mb-1">Territory</label>
                <select
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full bg-black border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white uppercase"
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

        {/* STEP 2: Courier Protocol */}
        {step === 2 && (
          <div className="space-y-4 font-mono">
            <h3 className="font-display text-base font-bold text-white uppercase">Freight Protocol</h3>

            <div className="space-y-3">
              <label 
                className={`flex items-center justify-between p-4 border cursor-pointer transition-all ${
                  formData.shippingMethod === 'dhl-express'
                    ? 'border-white bg-[#111111]'
                    : 'border-[#222222] bg-black hover:border-[#444444]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={formData.shippingMethod === 'dhl-express'}
                    onChange={() => setFormData({ ...formData, shippingMethod: 'dhl-express' })}
                    className="accent-white"
                  />
                  <div>
                    <span className="font-bold text-white text-xs sm:text-sm block uppercase">DHL Air Express Global</span>
                    <span className="text-[11px] text-[#777777] uppercase">3-5 Business Days · Physical Signature Required</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-white uppercase">
                  {totals.shippingUSD === 0 ? 'Complimentary' : formatCurrency(25, currency)}
                </span>
              </label>

              <label 
                className={`flex items-center justify-between p-4 border cursor-pointer transition-all ${
                  formData.shippingMethod === 'priority-courier'
                    ? 'border-white bg-[#111111]'
                    : 'border-[#222222] bg-black hover:border-[#444444]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={formData.shippingMethod === 'priority-courier'}
                    onChange={() => setFormData({ ...formData, shippingMethod: 'priority-courier' })}
                    className="accent-white"
                  />
                  <div>
                    <span className="font-bold text-white text-xs sm:text-sm block uppercase">Armored Priority Diplomatic</span>
                    <span className="text-[11px] text-[#777777] uppercase">1-2 Business Days · Tamper-proof Steel Cask</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-white uppercase">
                  +{formatCurrency(15, currency)}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 3: Payment */}
        {step === 3 && (
          <div className="space-y-4 font-mono">
            <h3 className="font-display text-base font-bold text-white uppercase">Card Authorization</h3>

            <div className="p-4 bg-black border border-[#222222] space-y-3">
              <div className="flex items-center justify-between text-xs text-[#777777] uppercase">
                <span>SIMULATED VAULT CHARGE</span>
                <span className="text-white font-bold">[ VISA / MC ]</span>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-[#777777] mb-1">Card Number</label>
                <input
                  type="text"
                  value={formData.cardNumber}
                  onChange={(e) => setFormData({ ...formData, cardNumber: e.target.value })}
                  className="w-full bg-[#080808] border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-[#777777] mb-1">Expiry (MM/YY)</label>
                  <input
                    type="text"
                    value={formData.cardExpiry}
                    onChange={(e) => setFormData({ ...formData, cardExpiry: e.target.value })}
                    className="w-full bg-[#080808] border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#777777] mb-1">Security CVC</label>
                  <input
                    type="password"
                    value={formData.cardCvc}
                    onChange={(e) => setFormData({ ...formData, cardCvc: e.target.value })}
                    className="w-full bg-[#080808] border border-[#222222] p-2.5 text-xs text-white focus:outline-none focus:border-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 bg-black border border-[#222222] text-xs flex items-center justify-between uppercase">
              <span className="text-[#888888]">Total Charge:</span>
              <span className="text-white font-bold text-base">{formatCurrency(finalTotalUSD, currency)}</span>
            </div>

            {submitError && (
              <div className="p-3 bg-[#1f0a0a] border border-[#ff4444]/60 text-[11px] text-[#ff8888] uppercase">
                {submitError}
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Success Confirmed */}
        {step === 4 && confirmedOrder && (
          <div className="text-center py-6 space-y-6 font-mono animate-fade-in">
            <div className="w-14 h-14 bg-white text-black flex items-center justify-center mx-auto font-black text-xl">
              ✓
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-[0.25em] text-[#888888]">Dossier Authorized</span>
              <h3 className="font-display text-3xl font-black text-white mt-1 uppercase">
                Order {confirmedOrder.orderId}
              </h3>
              <p className="text-xs text-[#888888] mt-1 font-normal">
                Dispatched documentation to <strong className="text-white">{confirmedOrder.customer.email}</strong>.
              </p>
            </div>

            {/* Tracking Card */}
            <div className="p-4 bg-black border border-[#222222] text-left text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#777777] uppercase">Tracking Waybill:</span>
                <button
                  onClick={copyTracking}
                  className="flex items-center gap-1 text-white hover:underline uppercase font-bold cursor-pointer"
                >
                  {copiedTracking ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTracking ? 'COPIED' : 'COPY'}</span>
                </button>
              </div>
              <div className="text-sm font-bold text-white tracking-widest">{confirmedOrder.trackingNumber}</div>
              <div className="text-[#666666] text-[10px] uppercase">
                Destination: {confirmedOrder.customer.address}, {confirmedOrder.customer.city}, {confirmedOrder.customer.country}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {onTrackOrder && (
                <button
                  onClick={() => {
                    playTactileClick();
                    onTrackOrder(confirmedOrder.orderId);
                    onClose();
                  }}
                  className="flex-1 py-3.5 bg-white text-black hover:bg-[#d0d0d0] border border-white font-mono text-xs uppercase tracking-widest font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span className="w-1.5 h-1.5 bg-emerald-500 inline-block animate-hud-blink" />
                  <span>[ TRACK DISPATCH TELEMETRY ↗ ]</span>
                </button>
              )}

              <button
                onClick={() => {
                  playTactileClick();
                  onClose();
                }}
                className={`py-3.5 border font-mono text-xs uppercase tracking-widest font-bold transition-colors cursor-pointer ${
                  onTrackOrder
                    ? 'px-6 bg-black text-[#888888] hover:text-white border-[#262626] hover:border-white'
                    : 'w-full bg-white text-black hover:bg-[#d0d0d0] border-white'
                }`}
              >
                [ RETURN TO ARCHIVE ]
              </button>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        {step < 4 && (
          <div className="mt-6 pt-4 border-t border-[#1c1c1c] flex items-center justify-between font-mono">
            {step > 1 ? (
              <button
                onClick={() => {
                  playTactileClick();
                  setStep((step - 1) as 1 | 2);
                }}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs text-[#888888] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer uppercase disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : <div />}

            <button
              onClick={handleNextStep}
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-white text-black hover:bg-[#d0d0d0] border border-white font-mono text-xs uppercase tracking-wider font-black transition-all flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-60"
            >
              <span>
                {isSubmitting
                  ? '[ SYNCING TO VAULT... ]'
                  : step === 3
                  ? `[ AUTHORIZE ${formatCurrency(finalTotalUSD, currency)} ]`
                  : '[ CONTINUE ]'}
              </span>
              {!isSubmitting && <ArrowRight className="w-4 h-4 text-black" />}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
