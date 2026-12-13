import React, { useState, useEffect } from 'react';
import { X, Search, Package, Truck, CheckCircle2, Clock, AlertTriangle, Copy, Check, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, Currency, Product } from '../types';
import { findOrderByReference, getOrderProgressStage, formatCurrency } from '../utils/shopLogic';
import { lookupCloudOrderTracking, subscribeToOrderTrackingDoc } from '../services/firestoreStore';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  products: Product[];
  initialOrderRef?: string;
  currency: Currency;
  onOpenProductDetail?: (product: Product) => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  onClose,
  orders,
  products,
  initialOrderRef = '',
  currency,
}) => {
  const [query, setQuery] = useState(initialOrderRef);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearchingCloud, setIsSearchingCloud] = useState(false);

  const runLookup = async (refText: string) => {
    const trimmed = refText.trim();
    if (!trimmed) {
      setActiveOrder(null);
      setHasSearched(true);
      return;
    }

    const localMatch = findOrderByReference(orders, trimmed);
    if (localMatch) {
      setActiveOrder(localMatch);
      setHasSearched(true);
    }

    setIsSearchingCloud(true);
    try {
      const cloudMatch = await lookupCloudOrderTracking(trimmed, products);
      if (cloudMatch) {
        setActiveOrder(localMatch ? { ...cloudMatch, customer: localMatch.customer } : cloudMatch);
      } else if (!localMatch) {
        setActiveOrder(null);
      }
    } catch {
      if (!localMatch) setActiveOrder(null);
    } finally {
      setHasSearched(true);
      setIsSearchingCloud(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (initialOrderRef) {
        setQuery(initialOrderRef);
        void runLookup(initialOrderRef);
      } else if (orders.length > 0 && !activeOrder) {
        setQuery(orders[0].orderId);
        setActiveOrder(orders[0]);
        setHasSearched(true);
      }
    }
  }, [isOpen, initialOrderRef]);

  useEffect(() => {
    if (!isOpen || !activeOrder) return;
    const liveLocal = orders.find((o) => o.orderId === activeOrder.orderId);
    if (liveLocal && liveLocal.status !== activeOrder.status) {
      setActiveOrder(liveLocal);
    }

    const unsubscribe = subscribeToOrderTrackingDoc(activeOrder.orderId, products, (cloudDoc) => {
      if (cloudDoc) {
        setActiveOrder((prev) =>
          prev && prev.orderId === cloudDoc.orderId
            ? { ...cloudDoc, customer: prev.customer }
            : cloudDoc
        );
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isOpen, activeOrder?.orderId, orders]);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    playTactileClick();
    void runLookup(query);
  };

  const handleSelectSample = (sampleId: string) => {
    playTactileClick();
    setQuery(sampleId);
    void runLookup(sampleId);
  };

  const handleCopyWaybill = (tracking: string) => {
    playTactileClick();
    navigator.clipboard.writeText(tracking);
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 2000);
  };

  const progress = activeOrder ? getOrderProgressStage(activeOrder.status) : null;

  const MILESTONES = [
    { title: 'Confirmed', icon: Package },
    { title: 'Production', icon: Clock },
    { title: 'Dispatched', icon: Truck },
    { title: 'Delivered', icon: CheckCircle2 },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/62 backdrop-blur-md overflow-y-auto overscroll-contain w-full max-w-full"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.965, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto overflow-x-hidden overscroll-contain glossy-obsidian-panel rounded-2xl p-4 sm:p-7 text-[#ededed] my-auto will-change-[transform,opacity]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tracker-title"
          >
            {/* Clean Glossy Glass Header */}
            <div className="relative z-10 flex items-start justify-between gap-4 pb-4 sm:pb-5 border-b border-white/14">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/1797133209992_7581f070.png"
                  alt="Kalma KA monogram"
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]"
                />
                <div>
                  <h2 id="tracker-title" className="font-display text-lg sm:text-2xl font-semibold text-white tracking-tight">
                    Order Tracking
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9ca8a1] font-sans mt-0.5">
                    Enter an order number or courier waybill to view status.
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  playTactileClick();
                  onClose();
                }}
                className="btn-frosted rounded-xl !p-2 text-[#b7c4bd] hover:text-white cursor-pointer shrink-0"
                aria-label="Close tracker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input & Quick Reference Links */}
            <div className="relative z-10 pt-4 sm:pt-5 space-y-3">
              <form onSubmit={handleSearch} className="flex gap-2 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Order ID (e.g. KLM-4091)..."
                    className="w-full h-10 glossy-obsidian-input rounded-xl px-3.5 pr-8 text-xs sm:text-sm font-mono text-white placeholder-[#68736d] focus:outline-none transition-colors"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#7d8b83] hover:text-white cursor-pointer"
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSearchingCloud}
                  className="btn-frosted-light h-10 px-4 sm:px-5 rounded-xl text-xs font-mono uppercase tracking-wider font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isSearchingCloud ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{isSearchingCloud ? 'Checking' : 'Track'}</span>
                </button>
              </form>

              {orders.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#86948c]">
                  <span>Recent:</span>
                  {orders.slice(0, 3).map((o, idx) => {
                    const isSelected = activeOrder?.orderId === o.orderId;
                    return (
                      <React.Fragment key={o.orderId}>
                        {idx > 0 && <span className="text-white/20" aria-hidden="true">·</span>}
                        <button
                          type="button"
                          onClick={() => handleSelectSample(o.orderId)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'text-white underline underline-offset-4 font-bold' : 'hover:text-white'
                          }`}
                        >
                          {o.orderId}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clean Obsidian Glass Order Summary */}
            {activeOrder && progress ? (
              <div className="relative z-10 mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-white/14 space-y-5 sm:space-y-6">
                {/* Status & Progress */}
                <div className="space-y-3.5 sm:space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-4">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#95baa5] block mb-0.5">
                        {activeOrder.orderId} · {activeOrder.date}
                      </span>
                      <h3 className="font-display text-base sm:text-xl font-semibold text-white">
                        {activeOrder.status}
                      </h3>
                    </div>
                    <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                      {formatCurrency(activeOrder.totalUSD, currency)}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#aebbb4] font-sans leading-relaxed">
                    {progress.detail}
                  </p>

                  {!progress.isCancelled && (
                    <div className="pt-2">
                      <div className="relative h-1.5 bg-white/10 rounded-full overflow-hidden mb-3 sm:mb-4 border border-white/10">
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-white via-[#c7eed8] to-emerald-400 rounded-full shadow-[0_0_12px_rgba(255,255,255,0.45)] transition-[width] duration-500 ease-out"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-4 gap-1 sm:gap-2">
                        {MILESTONES.map((m, idx) => {
                          const isDone = progress.stage >= idx;
                          const isCurrent = progress.stage === idx;
                          const Icon = m.icon;

                          return (
                            <div key={m.title} className="flex flex-col items-center text-center gap-1 min-w-0">
                              <div
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center border transition-colors ${
                                  isCurrent
                                    ? 'bg-white text-black border-white shadow-[0_0_18px_rgba(255,255,255,0.35)]'
                                    : isDone
                                    ? 'bg-black/55 text-[#9ef0c2] border-emerald-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                                    : 'bg-black/35 text-[#626d67] border-white/10'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <span
                                className={`text-[9px] sm:text-[11px] font-mono truncate w-full ${
                                  isDone ? 'text-white' : 'text-[#6c7872]'
                                }`}
                              >
                                {m.title}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Hairline-Separated Shipping & Waybill Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-4 sm:pt-5 border-t border-white/14 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between text-[#86948c] font-mono uppercase text-[10px] sm:text-[11px]">
                      <span>DHL Waybill</span>
                      <button
                        type="button"
                        onClick={() => handleCopyWaybill(activeOrder.trackingNumber)}
                        className="flex items-center gap-1 text-[#c2d4ca] hover:text-white cursor-pointer"
                      >
                        {copiedTracking ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="font-mono text-xs sm:text-sm font-semibold text-white tracking-wide break-all">
                      {activeOrder.trackingNumber}
                    </div>
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="text-[#86948c] font-mono uppercase text-[10px] sm:text-[11px]">
                      Destination &amp; Payment
                    </div>
                    <div className="font-sans text-xs sm:text-sm font-medium text-white truncate">
                      {activeOrder.customer.zilla
                        ? `${activeOrder.customer.city}, ${activeOrder.customer.zilla} Zilla`
                        : `${activeOrder.customer.city}, ${activeOrder.customer.country}`}
                    </div>
                    <div className="font-mono text-xs text-emerald-300 truncate">
                      {activeOrder.paymentLabel || 'Confirmed Payment'}
                      {activeOrder.paymentTxId ? ` · TrxID ${activeOrder.paymentTxId}` : ''}
                    </div>
                  </div>
                </div>

                {/* Clean Items Summary */}
                <div className="pt-4 sm:pt-5 border-t border-white/14 space-y-2.5 sm:space-y-3">
                  <div className="text-[10px] sm:text-[11px] font-mono uppercase text-[#86948c]">
                    Items ({activeOrder.items.length})
                  </div>

                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {activeOrder.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 py-1.5 min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-white/15 shrink-0 overflow-hidden bg-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                            <SafeImage
                              src={item.product.image}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-white font-sans truncate">
                              {item.product.name}
                            </div>
                            <div className="text-[10px] sm:text-[11px] text-[#8d9c94] font-mono truncate">
                              {item.selectedColor} · {item.selectedSize} · Qty {item.quantity}
                            </div>
                          </div>
                        </div>

                        <div className="text-xs sm:text-sm font-mono font-semibold text-white shrink-0 tabular-nums">
                          {formatCurrency(item.product.priceUSD * item.quantity, currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : hasSearched ? (
              <div className="relative z-10 mt-6 py-10 text-center border-t border-white/14 space-y-2">
                <AlertTriangle className="w-6 h-6 text-[#7ea88f] mx-auto" />
                <h4 className="font-display text-base font-semibold text-white">
                  Order Not Found
                </h4>
                <p className="text-xs sm:text-sm text-[#9ca8a1] max-w-xs mx-auto font-sans">
                  No match for &ldquo;{query}&rdquo;. Double-check your order code or try one of your recent orders above.
                </p>
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
