import React, { useState, useEffect } from 'react';
import { X, Search, Package, Truck, CheckCircle2, Clock, AlertTriangle, Copy, Check, Radio, RefreshCw } from 'lucide-react';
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

  // Keep activeOrder synced with local orders state and live Firestore orderTracking doc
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

  if (!isOpen) return null;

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
    { title: 'CONFIRMED', sub: 'Allocation Verified', icon: Package },
    { title: 'IN PRODUCTION', sub: 'Wakayama Atelier', icon: Clock },
    { title: 'DISPATCHED', sub: 'Air Express Freight', icon: Truck },
    { title: 'DELIVERED', sub: 'Drop Confirmed', icon: CheckCircle2 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/92 backdrop-blur-md overflow-y-auto py-6 sm:py-10 animate-fade-in font-mono">
      <div
        className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#070707] border border-[#262626] shadow-2xl p-6 sm:p-8 text-[#ededed]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tracker-title"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#1c1c1c] pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-black border border-[#2a2a2a] flex items-center justify-center text-white">
              <Radio className="w-4 h-4 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span id="tracker-title" className="text-sm font-bold text-white tracking-widest uppercase">
                  DISPATCH TELEMETRY
                </span>
                <span className="text-[10px] bg-[#141414] border border-[#222222] px-2 py-0.5 text-white flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-400 animate-hud-blink inline-block" />
                  LIVE SYNC
                </span>
              </div>
              <p className="text-[11px] text-[#777777] uppercase mt-0.5">
                Real-Time Atelier Allocation & Courier Tracking
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="p-1.5 text-[#888888] hover:text-white border border-transparent hover:border-[#333333] transition-colors cursor-pointer"
            aria-label="Close tracker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSearch} className="mb-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ENTER ORDER REF (E.G. KLM-4091) OR WAYBILL..."
                className="w-full bg-black border border-[#2a2a2a] px-3.5 py-2.5 text-xs text-white uppercase placeholder-[#555555] focus:outline-none focus:border-white transition-colors tracking-wider"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#666666] hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isSearchingCloud}
              className="btn-tech-primary sm:w-auto w-full px-5 py-2.5 text-xs uppercase cursor-pointer disabled:opacity-60"
            >
              {isSearchingCloud ? (
                <RefreshCw className="w-3.5 h-3.5 inline-block mr-1.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5 inline-block mr-1.5" />
              )}
              <span>{isSearchingCloud ? '[ SCANNING... ]' : '[ SCAN TELEMETRY ]'}</span>
            </button>
          </div>
        </form>

        {/* Quick Sample Chips */}
        <div className="flex flex-wrap items-center gap-2 mb-6 text-[10px] text-[#777777]">
          <span>QUICK ACCESS:</span>
          {orders.slice(0, 3).map((o) => (
            <button
              key={o.orderId}
              type="button"
              onClick={() => handleSelectSample(o.orderId)}
              className={`px-2 py-1 border transition-colors cursor-pointer uppercase ${
                activeOrder?.orderId === o.orderId
                  ? 'bg-white text-black border-white font-bold'
                  : 'bg-black text-[#999999] border-[#222222] hover:border-[#555555] hover:text-white'
              }`}
            >
              {o.orderId} · {o.status}
            </button>
          ))}
        </div>

        {/* Dossier Content */}
        {activeOrder && progress ? (
          <div className="space-y-6">
            
            {/* Condition Banner */}
            <div className="p-4 bg-black border border-[#222222] relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#181818] pb-3 mb-3">
                <div>
                  <span className="text-[10px] text-[#777777] uppercase tracking-wider block">
                    ACTIVE CONDITION STATUS
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-base font-bold text-white tracking-wider">
                      {progress.label}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 uppercase border font-bold ${
                        activeOrder.status === 'Delivered'
                          ? 'border-emerald-600 text-emerald-400 bg-emerald-950/20'
                          : activeOrder.status === 'Dispatched'
                          ? 'border-emerald-500 text-emerald-400 bg-emerald-950/20'
                          : activeOrder.status === 'In Production'
                          ? 'border-amber-500 text-amber-300 bg-amber-950/20'
                          : activeOrder.status === 'Confirmed'
                          ? 'border-white text-white bg-[#141414]'
                          : 'border-red-600 text-red-400 bg-red-950/20'
                      }`}
                    >
                      {activeOrder.status}
                    </span>
                  </div>
                </div>

                <div className="text-left sm:text-right text-[11px]">
                  <span className="text-[#666666] block uppercase">ORDER DOSSIER</span>
                  <span className="font-bold text-white tracking-widest">{activeOrder.orderId}</span>
                </div>
              </div>

              <p className="text-xs text-[#aaaaaa] leading-relaxed mb-4">
                {progress.detail}
              </p>

              {/* 4-Step Animated Telemetry Progress Line */}
              {!progress.isCancelled && (
                <div className="pt-2 pb-2">
                  <div className="relative mb-6">
                    {/* Background line */}
                    <div className="h-0.5 bg-[#1f1f1f] w-full" />
                    {/* Active completed line */}
                    <div
                      className="absolute top-0 left-0 h-0.5 bg-white transition-all duration-700 ease-out"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {MILESTONES.map((m, idx) => {
                      const isComplete = progress.stage > idx;
                      const isCurrent = progress.stage === idx;
                      const Icon = m.icon;

                      return (
                        <div key={m.title} className="text-center space-y-1.5">
                          <div className="relative inline-flex items-center justify-center">
                            <div
                              className={`w-7 h-7 flex items-center justify-center border text-xs transition-all ${
                                isCurrent
                                  ? 'bg-white text-black border-white shadow-[0_0_12px_rgba(255,255,255,0.6)] font-bold'
                                  : isComplete
                                  ? 'bg-[#181818] text-white border-white'
                                  : 'bg-black text-[#444444] border-[#222222]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            {isCurrent && (
                              <div className="absolute inset-0 border border-white animate-radar-ping pointer-events-none" />
                            )}
                          </div>

                          <div className="text-[10px] font-bold text-white uppercase tracking-wider">
                            {m.title}
                          </div>
                          <div className="text-[9px] text-[#666666] uppercase hidden sm:block">
                            {m.sub}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Logistics & Coordinates Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              
              {/* Box 1: Courier Waybill */}
              <div className="p-3.5 bg-black border border-[#222222] space-y-2">
                <div className="flex items-center justify-between text-[10px] text-[#777777] uppercase">
                  <span>FREIGHT WAYBILL</span>
                  <button
                    type="button"
                    onClick={() => handleCopyWaybill(activeOrder.trackingNumber)}
                    className="flex items-center gap-1 text-white hover:underline cursor-pointer uppercase font-bold"
                  >
                    {copiedTracking ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedTracking ? 'COPIED' : 'COPY'}</span>
                  </button>
                </div>
                <div className="text-sm font-bold text-white tracking-widest">
                  {activeOrder.trackingNumber}
                </div>
                <div className="text-[10px] text-[#666666] uppercase">
                  CARRIER: DHL EXPRESS WORLDWIDE · AIR CARGO
                </div>
              </div>

              {/* Box 2: Drop Coordinates */}
              <div className="p-3.5 bg-black border border-[#222222] space-y-2">
                <div className="text-[10px] text-[#777777] uppercase">
                  DESTINATION DROP COORDINATES
                </div>
                <div className="text-white font-bold uppercase truncate">
                  {activeOrder.customer.fullName}
                </div>
                <div className="text-[10px] text-[#888888] uppercase truncate">
                  {activeOrder.customer.address}, {activeOrder.customer.city}, {activeOrder.customer.country}
                </div>
              </div>

            </div>

            {/* Allocated Pieces in this Order */}
            <div className="p-4 bg-black border border-[#222222] space-y-3">
              <div className="flex items-center justify-between text-[11px] border-b border-[#181818] pb-2 text-[#777777] uppercase">
                <span>ALLOCATED SILHOUETTES ({activeOrder.items.length})</span>
                <span className="text-white font-bold">TOTAL: {formatCurrency(activeOrder.totalUSD, currency)}</span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {activeOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-2 bg-[#0a0a0a] border border-[#1a1a1a]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-12 border border-[#222222] shrink-0 overflow-hidden bg-black">
                        <SafeImage
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 text-left">
                        <div className="text-xs font-bold text-white uppercase truncate">
                          {item.product.name}
                        </div>
                        <div className="text-[10px] text-[#777777] uppercase">
                          {item.selectedColor} · SIZE {item.selectedSize} · QTY {item.quantity}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-white text-right shrink-0">
                      {formatCurrency(item.product.priceUSD * item.quantity, currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Real-time Operator Sync Note */}
            <div className="text-[10px] text-[#666666] border-t border-[#181818] pt-3 flex items-center justify-between uppercase">
              <span>SYNCED WITH OPERATOR ATELIER TERMINAL [ 0804 ]</span>
              <span className="text-white">STATUS: NOMINAL</span>
            </div>

          </div>
        ) : hasSearched ? (
          <div className="py-12 text-center border border-dashed border-[#222222] p-6 space-y-3">
            <AlertTriangle className="w-8 h-8 text-[#888888] mx-auto" />
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              No Dispatch Dossier Found
            </h4>
            <p className="text-xs text-[#777777] max-w-sm mx-auto leading-relaxed uppercase">
              Could not locate reference "{query}". Please check for typographical errors or test with one of the active sample allocations above.
            </p>
          </div>
        ) : null}

      </div>
    </div>
  );
};
