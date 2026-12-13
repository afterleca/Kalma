import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  Copy,
  Check,
  Package,
  Banknote,
  Smartphone,
  CreditCard,
  MapPin,
  Mail,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, Currency, Order, PaymentMethod } from '../types';
import {
  formatCurrency,
  calculateCartTotals,
  calculateBangladeshShippingUSD,
  PAYMENT_METHODS,
  isValidBangladeshPhone,
  normalizeBangladeshPhone,
  maskAccountForTracking,
} from '../utils/shopLogic';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshLocations';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  currency: Currency;
  onOrderSuccess: (order: Order) => Promise<void> | void;
  onTrackOrder?: (orderId: string) => void;
  hasGmailConnected?: boolean;
  autoEmailConfigured?: boolean;
  mailedInvoices?: Record<string, string>;
  onRequestSendInvoiceEmail?: (order: Order) => void;
}

const EMPTY_FORM = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  area: '',
  zilla: '',
  postalCode: '',
  country: 'Bangladesh',
  shippingMethod: 'bd-standard',
  paymentMethod: 'cod' as PaymentMethod,
  mfsPhone: '',
  mfsTxId: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvc: '',
};

const ORDER_COOLDOWN_MS = 30_000;

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  currency,
  onOrderSuccess,
  onTrackOrder,
  hasGmailConnected = false,
  autoEmailConfigured = false,
  mailedInvoices = {},
  onRequestSendInvoiceEmail,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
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
  const effectiveShippingUSD = calculateBangladeshShippingUSD(
    formData.zilla,
    formData.shippingMethod,
    totals.subtotalUSD - totals.discountUSD,
    formData.country
  );
  const finalTotalUSD = Math.max(0, totals.subtotalUSD - totals.discountUSD + effectiveShippingUSD);

  const selectedPaymentMeta =
    PAYMENT_METHODS.find((m) => m.id === formData.paymentMethod) || PAYMENT_METHODS[0];

  const updateField = <K extends keyof typeof EMPTY_FORM>(field: K, value: (typeof EMPTY_FORM)[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSelectPaymentMethod = (method: PaymentMethod) => {
    playTactileClick();
    setFormData((prev) => ({
      ...prev,
      paymentMethod: method,
    }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next.mfsPhone;
      delete next.mfsTxId;
      delete next.cardNumber;
      delete next.cardExpiry;
      delete next.cardCvc;
      return next;
    });
  };

  const validateStep1 = () => {
    const errors: Record<string, string> = {};
    const name = formData.fullName.trim();
    const phone = formData.phone.trim();
    const email = formData.email.trim();
    const address = formData.address.trim();
    const area = formData.area.trim();
    const zilla = formData.zilla.trim();

    if (name.length < 2) {
      errors.fullName = 'Please enter your full name';
    }
    if (formData.country === 'Bangladesh') {
      if (!isValidBangladeshPhone(phone)) {
        errors.phone = 'Enter a valid Bangladesh number (e.g. 01712345678)';
      }
      if (!zilla) {
        errors.zilla = 'Please select your Zilla (District)';
      }
      if (area.length < 2) {
        errors.area = 'Please enter your area or thana (e.g. Banani)';
      }
    } else {
      if (phone.replace(/\D/g, '').length < 7) {
        errors.phone = 'Enter a valid contact phone number';
      }
      if (area.length < 2) {
        errors.area = 'Please enter your city';
      }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      errors.email = 'Please enter a valid Gmail or email address';
    }
    if (address.length < 5) {
      errors.address = 'Please enter your house, road & street details';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep3 = () => {
    const errors: Record<string, string> = {};

    if (selectedPaymentMeta.requiresMfs) {
      const mfsPhone = formData.mfsPhone.trim();
      const txId = formData.mfsTxId.trim();

      if (!isValidBangladeshPhone(mfsPhone)) {
        errors.mfsPhone = `Enter a valid ${selectedPaymentMeta.shortLabel} sender number (01XXXXXXXXX)`;
      }
      if (!/^[A-Za-z0-9]{6,20}$/.test(txId)) {
        errors.mfsTxId = 'Enter the valid Transaction ID (TrxID, 6–20 letters/numbers)';
      }
    } else if (selectedPaymentMeta.requiresCard) {
      // Card fields are ONLY required if user selected Credit / Debit Card
      const digitsOnly = formData.cardNumber.replace(/\D/g, '');
      const expiry = formData.cardExpiry.trim();
      const cvc = formData.cardCvc.trim();

      if (digitsOnly.length < 13 || digitsOnly.length > 19) {
        errors.cardNumber = 'Enter a valid 13–19 digit card number';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
        errors.cardExpiry = 'Use MM/YY format';
      }
      if (!/^\d{3,4}$/.test(cvc)) {
        errors.cardCvc = 'Enter 3 or 4 digits';
      }
    }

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
      if (!validateStep3()) return;

      // Anti-spam cooldown check
      try {
        const lastOrderRaw = localStorage.getItem('kalma_last_order_ts');
        if (lastOrderRaw) {
          const elapsed = Date.now() - Number(lastOrderRaw);
          if (!Number.isNaN(elapsed) && elapsed < ORDER_COOLDOWN_MS) {
            const waitSec = Math.ceil((ORDER_COOLDOWN_MS - elapsed) / 1000);
            setSubmitError(`Please wait ${waitSec}s before placing another order.`);
            return;
          }
        }
      } catch {}

      const cleanZilla =
        formData.country === 'Bangladesh' ? formData.zilla.trim() : formData.area.trim();
      const cleanPhone = normalizeBangladeshPhone(formData.phone.trim());
      const cleanMfsPhone = selectedPaymentMeta.requiresMfs
        ? normalizeBangladeshPhone(formData.mfsPhone.trim())
        : '';
      const cleanTxId = selectedPaymentMeta.requiresMfs ? formData.mfsTxId.trim().toUpperCase() : '';
      const cardDigits = formData.cardNumber.replace(/\D/g, '');
      const maskedAccount = selectedPaymentMeta.requiresCard
        ? maskAccountForTracking(cardDigits)
        : selectedPaymentMeta.requiresMfs
        ? maskAccountForTracking(cleanMfsPhone)
        : maskAccountForTracking(cleanPhone);

      const paymentStatus =
        formData.paymentMethod === 'cod'
          ? 'COD · Pay on Delivery'
          : selectedPaymentMeta.requiresMfs
          ? 'MFS TrxID Pending Verify'
          : 'Card Authorized';

      const shippingLabel =
        formData.country !== 'Bangladesh'
          ? 'DHL International Express'
          : formData.shippingMethod === 'priority-courier'
          ? 'Priority Same-Day / Air Express'
          : cleanZilla === 'Dhaka'
          ? 'Dhaka Metro Courier (Steadfast / Pathao)'
          : 'Nationwide 64-Zilla Courier (Steadfast)';

      const newOrder: Order = {
        orderId: `KLM-${Math.floor(100000 + Math.random() * 900000)}`,
        customer: {
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          phone: cleanPhone,
          address: formData.address.trim(),
          city: formData.area.trim() || cleanZilla,
          zilla: cleanZilla,
          postalCode: formData.postalCode.trim() || '1200',
          country: formData.country.trim(),
        },
        items: [...items],
        subtotalUSD: totals.subtotalUSD,
        discountUSD: totals.discountUSD,
        shippingUSD: effectiveShippingUSD,
        totalUSD: finalTotalUSD,
        currency,
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        status: 'Confirmed',
        trackingNumber: `DHL-EXP-${Math.floor(10000000 + Math.random() * 90000000)}`,
        paymentMethod: formData.paymentMethod,
        paymentLabel: selectedPaymentMeta.label,
        paymentStatus,
        paymentPhone: cleanMfsPhone || cleanPhone,
        paymentTxId: cleanTxId,
        paymentAccountMasked: maskedAccount,
        shippingMethod: shippingLabel,
        isCloudOrder: true,
      };

      setIsSubmitting(true);
      try {
        await onOrderSuccess(newOrder);
        try {
          localStorage.setItem('kalma_last_order_ts', String(Date.now()));
        } catch {}
        playAddedToCartTone();
        setConfirmedOrder(newOrder);
        setFormData(EMPTY_FORM);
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
    { num: 1, title: 'Location' },
    { num: 2, title: 'Courier' },
    { num: 3, title: 'Payment' },
  ];

  const inputClass =
    'w-full rounded-xl glossy-obsidian-input px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none transition-colors';

  const payButtonLabel = () => {
    if (isSubmitting) return 'Confirming...';
    if (step < 3) return 'Continue';
    if (formData.paymentMethod === 'cod') return 'Confirm COD Order';
    if (selectedPaymentMeta.requiresMfs) return `Confirm ${selectedPaymentMeta.shortLabel}`;
    return `Pay ${formatCurrency(finalTotalUSD, currency)}`;
  };

  const standardDeliveryRateUSD =
    formData.country !== 'Bangladesh'
      ? 25
      : totals.subtotalUSD - totals.discountUSD >= 250
      ? 0
      : formData.zilla === 'Dhaka'
      ? 0.67
      : 1.25;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 h-dvh flex items-center justify-center p-3 sm:p-5 bg-black/62 backdrop-blur-md overflow-hidden touch-none overscroll-none w-full max-w-full"
          onClick={() => {
            if (!isSubmitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.965, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl glossy-obsidian-panel rounded-2xl text-[#f2f2f2] my-auto max-h-[92dvh] flex flex-col overflow-hidden overscroll-contain touch-pan-y will-change-[transform,opacity]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
          >
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-5 sm:px-7 py-4 border-b border-white/12 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/6 border border-white/14 flex items-center justify-center text-[#9bb0a5]">
                  {step === 4 ? (
                    <Package className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h2 id="checkout-title" className="font-display text-lg font-semibold text-white tracking-tight">
                    {step === 4 ? 'Order Confirmed' : 'Bangladesh Checkout'}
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
                className="btn-frosted rounded-xl !p-2 text-[#9bb0a5] hover:text-white cursor-pointer"
                aria-label="Close checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body (min-h-0 ensures smooth scroll in Chrome) */}
            <div className="relative z-10 p-5 sm:p-7 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
              {/* Calm Step Progress Header */}
              {step < 4 && (
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {stepLabels.map((item) => {
                    const isActive = step === item.num;
                    const isCompleted = step > item.num;
                    return (
                      <div key={item.num} className="space-y-1.5">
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

              {/* STEP 1: Shipping Address & All 64 Zillas of Bangladesh */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <h3 className="font-display text-base font-semibold text-white">
                        Delivery Location &amp; Contact
                      </h3>
                      <p className="text-xs text-[#8d9c94]">
                        Nationwide dispatch across all 64 Zillas of Bangladesh.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-950/50 border border-emerald-400/30 text-[10px] font-mono text-emerald-300 shrink-0">
                      <MapPin className="w-3 h-3" />
                      <span>64 Zillas</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="e.g. Tariqul Islam"
                        className={inputClass}
                      />
                      {formErrors.fullName && (
                        <p className="text-xs text-red-400 mt-1">{formErrors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        inputMode="tel"
                        value={formData.phone}
                        onChange={(e) => updateField('phone', e.target.value)}
                        placeholder="e.g. 01712345678"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                      {formErrors.phone && (
                        <p className="text-xs text-red-400 mt-1">{formErrors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                      Client Gmail / Email <span className="text-emerald-300/90 font-normal">(Invoice &amp; Status Updates)</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="e.g. yourname@gmail.com"
                      className={inputClass}
                    />
                    <p className="text-[11px] text-[#7f9188] mt-1">
                      Your official Kalma order invoice and live dispatch status updates are sent here.
                    </p>
                    {formErrors.email && (
                      <p className="text-xs text-red-400 mt-1">{formErrors.email}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                        Region / Country
                      </label>
                      <select
                        value={formData.country}
                        onChange={(e) => updateField('country', e.target.value)}
                        className="w-full rounded-xl glossy-obsidian-input px-3.5 py-2.5 text-sm text-white focus:outline-none transition-colors cursor-pointer"
                      >
                        <option value="Bangladesh" className="bg-[#0a0f0d] text-white">
                          Bangladesh (All 64 Zillas)
                        </option>
                        <option value="United States" className="bg-[#0a0f0d] text-white">
                          United States (Intl)
                        </option>
                        <option value="United Kingdom" className="bg-[#0a0f0d] text-white">
                          United Kingdom (Intl)
                        </option>
                        <option value="Japan" className="bg-[#0a0f0d] text-white">
                          Japan (Intl)
                        </option>
                        <option value="United Arab Emirates" className="bg-[#0a0f0d] text-white">
                          UAE (Intl)
                        </option>
                        <option value="Canada" className="bg-[#0a0f0d] text-white">
                          Canada (Intl)
                        </option>
                      </select>
                    </div>

                    {formData.country === 'Bangladesh' ? (
                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                          Select Zilla (District)
                        </label>
                        <select
                          value={formData.zilla}
                          onChange={(e) => updateField('zilla', e.target.value)}
                          className={`w-full rounded-xl glossy-obsidian-input px-3.5 py-2.5 text-sm focus:outline-none transition-colors cursor-pointer ${
                            formData.zilla ? 'text-white' : 'text-white/35'
                          }`}
                        >
                          <option value="" disabled className="bg-[#0a0f0d] text-white/50">
                            Select Zilla (64 districts)
                          </option>
                          {BANGLADESH_DIVISIONS.map((group) => (
                            <optgroup
                              key={group.division}
                              label={group.division}
                              className="bg-[#0a0f0d] text-emerald-300 font-semibold"
                            >
                              {group.zillas.map((z) => (
                                <option
                                  key={z}
                                  value={z}
                                  className="bg-[#0a0f0d] text-white font-normal"
                                >
                                  {z}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {formErrors.zilla && (
                          <p className="text-xs text-red-400 mt-1">{formErrors.zilla}</p>
                        )}
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                          City
                        </label>
                        <input
                          type="text"
                          value={formData.area}
                          onChange={(e) => updateField('area', e.target.value)}
                          placeholder="e.g. London"
                          className={inputClass}
                        />
                        {formErrors.area && (
                          <p className="text-xs text-red-400 mt-1">{formErrors.area}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                      House / Road / Flat Address
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="e.g. House 14, Road 7, Block F, Banani"
                      className={inputClass}
                    />
                    {formErrors.address && (
                      <p className="text-xs text-red-400 mt-1">{formErrors.address}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {formData.country === 'Bangladesh' && (
                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                          Area / Thana
                        </label>
                        <input
                          type="text"
                          value={formData.area}
                          onChange={(e) => updateField('area', e.target.value)}
                          placeholder="e.g. Banani / Dhanmondi / Agrabad"
                          className={inputClass}
                        />
                        {formErrors.area && (
                          <p className="text-xs text-red-400 mt-1">{formErrors.area}</p>
                        )}
                      </div>
                    )}

                    <div className={formData.country === 'Bangladesh' ? '' : 'sm:col-span-2'}>
                      <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                        Postal Code <span className="text-[#6f7f77] font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={formData.postalCode}
                        onChange={(e) => updateField('postalCode', e.target.value)}
                        placeholder="e.g. 1213"
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: Bangladesh Courier Method */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-semibold text-white">
                      Courier Selection
                    </h3>
                    <p className="text-xs text-[#8d9c94]">
                      Dispatch destination:{' '}
                      <span className="text-white font-medium">
                        {formData.country === 'Bangladesh'
                          ? `${formData.area}, ${formData.zilla} Zilla`
                          : `${formData.area}, ${formData.country}`}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-3">
                    <label
                      className={`flex items-center justify-between gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
                        formData.shippingMethod === 'bd-standard'
                          ? 'border-emerald-400/70 bg-white/[0.06]'
                          : 'border-white/12 bg-black/40 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <input
                          type="radio"
                          name="shipping"
                          checked={formData.shippingMethod === 'bd-standard'}
                          onChange={() => updateField('shippingMethod', 'bd-standard')}
                          className="accent-emerald-400 mt-1"
                        />
                        <div className="space-y-1">
                          <span className="font-medium text-white text-sm block">
                            {formData.country !== 'Bangladesh'
                              ? 'DHL International Express'
                              : formData.zilla === 'Dhaka'
                              ? 'Dhaka Metro Courier (Steadfast / Pathao)'
                              : `Nationwide Zilla Express — ${formData.zilla} (Steadfast / RedX)`}
                          </span>
                          <span className="text-xs text-[#8d9c94] block">
                            {formData.country !== 'Bangladesh'
                              ? '3–5 business days · Global tracked air cargo'
                              : formData.zilla === 'Dhaka'
                              ? '24–48 hours inside Dhaka · Cash on Delivery eligible'
                              : '2–4 days to all 64 Zillas · Cash on Delivery eligible'}
                          </span>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-semibold text-white shrink-0 tabular-nums">
                        {standardDeliveryRateUSD === 0
                          ? 'Free'
                          : formatCurrency(standardDeliveryRateUSD, currency)}
                      </span>
                    </label>

                    <label
                      className={`flex items-center justify-between gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${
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
                          onChange={() => updateField('shippingMethod', 'priority-courier')}
                          className="accent-emerald-400 mt-1"
                        />
                        <div className="space-y-1">
                          <span className="font-medium text-white text-sm block">
                            Priority Casket Express
                          </span>
                          <span className="text-xs text-[#8d9c94] block">
                            {formData.country === 'Bangladesh'
                              ? 'Same-day Dhaka · Priority 24–48h Nationwide'
                              : '1–2 business days · Insured air dispatch'}
                          </span>
                        </div>
                      </div>
                      <span className="text-sm font-mono font-semibold text-white shrink-0 tabular-nums">
                        {formatCurrency(formData.country === 'Bangladesh' ? 2.5 : 15, currency)}
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 3: Payment Options (COD, bKash, Nagad, Rocket, Upay, Optional Card) */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-semibold text-white">
                      Select Payment Method
                    </h3>
                    <p className="text-xs text-[#8d9c94]">
                      Pay with Cash on Delivery, bKash, Nagad, Rocket, Upay, or optional Card.
                    </p>
                  </div>

                  {/* Method Picker Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PAYMENT_METHODS.map((method) => {
                      const isSelected = formData.paymentMethod === method.id;
                      const Icon =
                        method.id === 'cod'
                          ? Banknote
                          : method.requiresCard
                          ? CreditCard
                          : Smartphone;

                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => handleSelectPaymentMethod(method.id)}
                          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                            isSelected
                              ? 'border-emerald-400/80 bg-white/[0.08] shadow-[0_0_20px_rgba(64,145,108,0.18)]'
                              : 'border-white/12 bg-black/40 hover:border-white/25'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                              isSelected ? method.accentClass : 'border-white/15 bg-black/50 text-[#8d9c94]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-white truncate">
                                {method.label}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#8d9c94] line-clamp-2 leading-snug block mt-0.5">
                              {method.description}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Section Based on Selected Payment Method */}
                  {formData.paymentMethod === 'cod' && (
                    <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-400/35 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                        <Banknote className="w-4 h-4" />
                        <span>Cash on Delivery Active</span>
                      </div>
                      <p className="text-xs text-[#c5d4cc] leading-relaxed">
                        No card or advance payment needed. Pay{' '}
                        <strong className="text-white font-mono">
                          {formatCurrency(finalTotalUSD, currency)}
                        </strong>{' '}
                        directly to the delivery courier when inspecting your parcel in{' '}
                        <strong className="text-white">{formData.zilla || formData.country}</strong>.
                      </p>
                    </div>
                  )}

                  {selectedPaymentMeta.requiresMfs && (
                    <div className="p-4 sm:p-5 rounded-xl glossy-obsidian-well space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white">
                          {selectedPaymentMeta.label} Transfer Verification
                        </span>
                        <span className="font-mono text-emerald-300 text-[11px]">
                          Payable: {formatCurrency(finalTotalUSD, currency)}
                        </span>
                      </div>

                      {selectedPaymentMeta.merchantHint && (
                        <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono text-[#d0ddd6]">
                          {selectedPaymentMeta.merchantHint}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                            Your {selectedPaymentMeta.shortLabel} Number
                          </label>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={formData.mfsPhone}
                            onChange={(e) => updateField('mfsPhone', e.target.value)}
                            placeholder="e.g. 01712345678"
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                          {formErrors.mfsPhone && (
                            <p className="text-xs text-red-400 mt-1">{formErrors.mfsPhone}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                            Transaction ID (TrxID)
                          </label>
                          <input
                            type="text"
                            value={formData.mfsTxId}
                            onChange={(e) => updateField('mfsTxId', e.target.value.toUpperCase())}
                            placeholder="e.g. 9G7A4K2M1P"
                            className={`${inputClass} font-mono uppercase`}
                          />
                          {formErrors.mfsTxId && (
                            <p className="text-xs text-red-400 mt-1">{formErrors.mfsTxId}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedPaymentMeta.requiresCard && (
                    <div className="p-4 sm:p-5 rounded-xl glossy-obsidian-well space-y-3.5">
                      <div className="flex items-center justify-between text-xs text-[#8d9c94]">
                        <span className="font-medium text-white">Card Information</span>
                        <span className="font-mono text-white/80">Visa · Mastercard · AMEX</span>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                          Card Number
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formData.cardNumber}
                          onChange={(e) => updateField('cardNumber', e.target.value)}
                          placeholder="e.g. 4242 4242 4242 4242"
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                        {formErrors.cardNumber && (
                          <p className="text-xs text-red-400 mt-1">{formErrors.cardNumber}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                            Expiry (MM/YY)
                          </label>
                          <input
                            type="text"
                            value={formData.cardExpiry}
                            onChange={(e) => updateField('cardExpiry', e.target.value)}
                            placeholder="e.g. 12/28"
                            maxLength={5}
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                          {formErrors.cardExpiry && (
                            <p className="text-xs text-red-400 mt-1">{formErrors.cardExpiry}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#b2c2b9] mb-1.5">
                            Security Code
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            value={formData.cardCvc}
                            onChange={(e) => updateField('cardCvc', e.target.value)}
                            placeholder="e.g. 842"
                            maxLength={4}
                            className={`${inputClass} font-mono tabular-nums`}
                          />
                          {formErrors.cardCvc && (
                            <p className="text-xs text-red-400 mt-1">{formErrors.cardCvc}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Order Summary Box */}
                  <div className="p-4 rounded-xl glossy-obsidian-well space-y-2 text-sm">
                    <div className="flex items-center justify-between text-[#8d9c94]">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums text-white">
                        {formatCurrency(totals.subtotalUSD, currency)}
                      </span>
                    </div>
                    {totals.discountUSD > 0 && (
                      <div className="flex items-center justify-between text-emerald-300">
                        <span>Archive Discount</span>
                        <span className="font-mono tabular-nums">
                          -{formatCurrency(totals.discountUSD, currency)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[#8d9c94]">
                      <span>
                        Delivery ({formData.zilla ? `${formData.zilla} Zilla` : formData.country})
                      </span>
                      <span className="font-mono tabular-nums text-white">
                        {effectiveShippingUSD === 0
                          ? 'Free'
                          : formatCurrency(effectiveShippingUSD, currency)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between font-semibold">
                      <span className="text-white">
                        {formData.paymentMethod === 'cod' ? 'Payable on Delivery' : 'Total Due'}
                      </span>
                      <span className="font-mono text-base sm:text-lg text-white tabular-nums">
                        {formatCurrency(finalTotalUSD, currency)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-lg bg-red-950/50 border border-red-400/40 text-xs text-red-200">
                      {submitError}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: Spacious, Serene Order Confirmation */}
              {step === 4 && confirmedOrder && (
                <div className="py-2 sm:py-4 space-y-6 animate-fade-in">
                  <div className="text-center space-y-2.5">
                    <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-300 block">
                        Confirmed
                      </span>
                      <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                        Order {confirmedOrder.orderId}
                      </h3>
                      <p className="text-sm text-[#9bb0a5] max-w-sm mx-auto leading-relaxed">
                        Dispatch registered for{' '}
                        <span className="text-white font-medium">
                          {confirmedOrder.customer.zilla
                            ? `${confirmedOrder.customer.zilla} Zilla`
                            : confirmedOrder.customer.country}
                        </span>
                        . Invoice &amp; status updates addressed to{' '}
                        <span className="text-white font-medium">{confirmedOrder.customer.email}</span>.
                      </p>
                    </div>
                  </div>

                  {/* Clean Dispatch & Address Summary Card */}
                  <div className="p-5 rounded-xl glossy-obsidian-well space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <span className="text-xs text-[#8d9c94] block">Tracking Waybill</span>
                        <span className="font-mono text-base font-semibold text-white tracking-wide break-all block">
                          {confirmedOrder.trackingNumber}
                        </span>
                      </div>
                      <button
                        onClick={copyTracking}
                        className="btn-frosted rounded-xl px-3 py-1.5 text-xs font-mono shrink-0 cursor-pointer"
                      >
                        {copiedTracking ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="space-y-1">
                        <span className="text-xs text-[#8d9c94] block">Shipping To</span>
                        <p className="text-white font-medium leading-snug">
                          {confirmedOrder.customer.fullName}
                        </p>
                        {confirmedOrder.customer.phone && (
                          <p className="text-xs font-mono text-emerald-300">
                            {confirmedOrder.customer.phone}
                          </p>
                        )}
                        <p className="text-xs text-[#9bb0a5] leading-relaxed">
                          {confirmedOrder.customer.address}, {confirmedOrder.customer.city},{' '}
                          {confirmedOrder.customer.zilla
                            ? `${confirmedOrder.customer.zilla} Zilla, `
                            : ''}
                          {confirmedOrder.customer.country}
                        </p>
                      </div>
                      <div className="sm:text-right space-y-1">
                        <span className="text-xs text-[#8d9c94] block">
                          {confirmedOrder.paymentMethod === 'cod'
                            ? 'Cash Due on Delivery'
                            : 'Total Amount'}
                        </span>
                        <p className="font-mono text-base font-semibold text-white tabular-nums">
                          {formatCurrency(confirmedOrder.totalUSD, currency)}
                        </p>
                        <p className="text-xs text-emerald-300 font-mono">
                          {confirmedOrder.paymentLabel || 'Cash on Delivery'}
                          {confirmedOrder.paymentTxId ? ` · ${confirmedOrder.paymentTxId}` : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Automatic Invoice Confirmation OR Manual Owner Gmail Fallback */}
                  {mailedInvoices[confirmedOrder.orderId] ? (
                    <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/45 border border-emerald-400/40 text-emerald-200 text-xs font-mono uppercase tracking-wider font-semibold flex items-center justify-center gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>Invoice automatically emailed to {confirmedOrder.customer.email}</span>
                    </div>
                  ) : hasGmailConnected && onRequestSendInvoiceEmail ? (
                    <button
                      type="button"
                      onClick={() => {
                        playTactileClick();
                        onRequestSendInvoiceEmail(confirmedOrder);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/45 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-900/50 text-xs font-mono uppercase tracking-wider font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Preview &amp; Email Invoice to {confirmedOrder.customer.email}</span>
                    </button>
                  ) : autoEmailConfigured ? (
                    <div className="w-full py-2 px-4 rounded-xl bg-white/[0.04] border border-white/10 text-[#9bb0a5] text-xs font-mono text-center">
                      Invoice dispatch queued for {confirmedOrder.customer.email}
                    </div>
                  ) : null}

                  {/* Clean Action Pair */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    {onTrackOrder && (
                      <button
                        onClick={() => {
                          playTactileClick();
                          onTrackOrder(confirmedOrder.orderId);
                          onClose();
                        }}
                        className="btn-frosted-light rounded-xl flex-1 h-11 px-5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer"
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
                      className={`h-11 px-6 rounded-xl font-mono text-xs uppercase tracking-wider cursor-pointer ${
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
              <div className="relative z-10 px-5 sm:px-7 py-4 border-t border-white/12 bg-black/72 flex items-center justify-between gap-4 shrink-0">
                {step > 1 ? (
                  <button
                    onClick={() => {
                      playTactileClick();
                      setStep((step - 1) as 1 | 2);
                    }}
                    disabled={isSubmitting}
                    className="btn-frosted rounded-xl px-4 py-2.5 text-xs font-mono uppercase tracking-wider cursor-pointer disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#7d8d84] font-mono tabular-nums">
                    Subtotal · {formatCurrency(totals.subtotalUSD - totals.discountUSD, currency)}
                  </span>
                )}

                <button
                  onClick={handleNextStep}
                  disabled={isSubmitting}
                  className="btn-frosted-light rounded-xl px-6 py-2.5 font-mono text-xs uppercase tracking-wider font-bold cursor-pointer disabled:opacity-60"
                >
                  <span>{payButtonLabel()}</span>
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
