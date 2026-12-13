import React, { useState, useEffect } from 'react';
import { X, Trash2, ArrowRight, ShieldCheck, Tag, ShoppingCart, Sparkles, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, Currency } from '../types';
import { formatCurrency, calculateCartTotals, validatePromoCode, FREE_SHIPPING_THRESHOLD_USD } from '../utils/shopLogic';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  currency: Currency;
  onProceedCheckout: () => void;
  onExploreProducts: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  currency,
  onProceedCheckout,
  onExploreProducts,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [promoMessage, setPromoMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [scanId, setScanId] = useState<string | null>(null);

  useEffect(() => {
    if (focusedIndex >= items.length && items.length > 0) {
      setFocusedIndex(items.length - 1);
    }
  }, [items.length, focusedIndex]);

  const totals = calculateCartTotals(items, discountPercent);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    playTactileClick();
    const result = validatePromoCode(promoInput);
    if (result.valid) {
      setDiscountPercent(result.discountPercent);
      setPromoMessage({ text: result.message, isError: false });
    } else {
      setPromoMessage({ text: result.message, isError: true });
    }
  };

  const handleSelectHanger = (idx: number, id: string) => {
    if (focusedIndex !== idx) {
      playTactileClick(460 + idx * 45);
      setFocusedIndex(idx);
      setScanId(id);
    }
  };

  const focusedItem = items[focusedIndex] ?? items[0];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 h-dvh max-h-dvh overflow-hidden bg-black/62 backdrop-blur-md overscroll-none touch-none"
          onClick={onClose}
        >
          <div className="absolute inset-y-0 right-0 h-full max-w-full flex pl-4 sm:pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg h-full max-h-dvh glossy-obsidian-panel rounded-l-2xl border-r-0 flex flex-col overflow-hidden will-change-transform"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cart-drawer-title"
            >
              {/* Header */}
              <div className="relative z-10 px-5 py-4 sm:px-6 sm:py-5 border-b border-white/12 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/8 border border-white/15 text-emerald-300">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 id="cart-drawer-title" className="font-display font-medium text-base sm:text-lg text-white uppercase tracking-wider">
                      Archive Cart
                    </h2>
                    <p className="font-mono text-[10px] text-[#8da397] uppercase tracking-widest">
                      {totals.itemCount} {totals.itemCount === 1 ? 'PIECE' : 'PIECES'} ALLOCATED
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    playTactileClick();
                    onClose();
                  }}
                  className="btn-frosted rounded-xl !p-2 text-[#b8ccc2] hover:text-white cursor-pointer"
                  aria-label="Close cart"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Stepped Technical Shipping Progress Bar */}
              <div className="relative z-10 px-5 sm:px-6 py-2.5 bg-black/40 border-b border-white/10 text-xs font-mono shrink-0">
                <div className="flex justify-between mb-1.5 uppercase">
                  <span className="text-[#9bb0a5]">
                    {totals.subtotalUSD >= FREE_SHIPPING_THRESHOLD_USD ? (
                      <span className="text-emerald-300 font-bold">Complimentary Bangladesh Courier Unlocked</span>
                    ) : (
                      <span>
                        Add <strong className="text-white">{formatCurrency(totals.amountToFreeShippingUSD, currency)}</strong> for Free Delivery
                      </span>
                    )}
                  </span>
                  <span className="font-bold text-white tabular-nums">{totals.freeShippingProgress}%</span>
                </div>
                <div className="w-full bg-black/70 h-1.5 rounded-full border border-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${totals.freeShippingProgress}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="bg-emerald-400 h-full rounded-full"
                  />
                </div>
              </div>

              {/* Interactive Wardrobe Rail, Item List & Promo Code (Scrollable) */}
              <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-5 sm:px-6 py-4 space-y-4">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-16">
                    <div className="w-16 h-16 glossy-obsidian-well rounded-2xl flex items-center justify-center text-emerald-300/70">
                      <ShoppingCart className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-medium text-white text-base uppercase tracking-wider">Cart Empty</h3>
                      <p className="text-xs font-mono text-[#8da397] mt-1 max-w-xs">
                        Select garments from Drop 04 to populate your interactive wardrobe rack.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        playTactileClick();
                        onClose();
                        onExploreProducts();
                      }}
                      className="btn-frosted-light rounded-xl px-6 py-3 text-xs font-mono uppercase tracking-widest font-bold cursor-pointer"
                    >
                      BROWSE ARCHIVE
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Interactive Wardrobe Rail Section */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-[#9bb0a5]">
                        <span className="flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3 h-3 text-emerald-400" />
                          <span>WARDROBE RAIL · GLIDE OR TAP GARMENT</span>
                        </span>
                        <span className="text-white tabular-nums">
                          {focusedIndex + 1} / {items.length}
                        </span>
                      </div>

                      {/* Titanium Closet Rail Rod */}
                      <div className="relative pt-4 pb-2 glossy-obsidian-well rounded-2xl px-3 overflow-hidden">
                        <div className="wardrobe-rail-rod h-[2px] w-full mb-3 relative">
                          <div className="absolute -top-1 left-2 w-1.5 h-2.5 bg-white/40" />
                          <div className="absolute -top-1 right-2 w-1.5 h-2.5 bg-white/40" />
                        </div>

                        {/* Interactive Sliding Garment Hangers */}
                        <div
                          className="relative h-40 sm:h-44 flex items-center justify-center"
                          style={{ perspective: '1000px' }}
                        >
                          {items.map((item, idx) => {
                            const offset = idx - focusedIndex;
                            const isFocused = idx === focusedIndex;
                            // Like fingers parting clothes on a wardrobe hanger rail:
                            const spreadX = offset * (items.length > 3 ? 62 : 78) + (offset === 0 ? 0 : offset > 0 ? 34 : -34);
                            const rotateY = offset === 0 ? 0 : offset > 0 ? -36 : 36;
                            const scale = isFocused ? 1.06 : Math.max(0.76, 0.9 - Math.abs(offset) * 0.08);
                            const zIndex = items.length - Math.abs(offset) + (isFocused ? 10 : 0);

                            return (
                              <motion.div
                                key={item.id}
                                onPointerEnter={() => handleSelectHanger(idx, item.id)}
                                onClick={() => handleSelectHanger(idx, item.id)}
                                animate={{
                                  x: spreadX,
                                  scale,
                                  rotateY,
                                  opacity: Math.abs(offset) > 2 ? 0.3 : isFocused ? 1 : 0.72,
                                }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 290,
                                  damping: 25,
                                }}
                                style={{ zIndex, transformStyle: 'preserve-3d' }}
                                className={`absolute w-28 sm:w-32 cursor-pointer select-none group`}
                              >
                                {/* Hanger Hook */}
                                <div className="mx-auto w-5 h-3 border-t-2 border-x border-white/40 rounded-t-full -mb-0.5 transition-colors group-hover:border-white" />
                                {/* Garment Sleeve Card */}
                                <div
                                  className={`relative aspect-[3/4] rounded-xl overflow-hidden border transition-[border-color,box-shadow] duration-250 ${
                                    isFocused
                                      ? 'border-white shadow-[0_14px_30px_rgba(64,145,108,0.35)] bg-[#0b1410]'
                                      : 'border-white/20 bg-black/80 hover:border-emerald-400/50'
                                  }`}
                                >
                                  <SafeImage
                                    src={item.product.image}
                                    alt={item.product.name}
                                    className={`w-full h-full object-cover transition-[transform,filter] duration-400 ${
                                      isFocused ? 'grayscale-0 scale-105' : 'grayscale-[55%]'
                                    }`}
                                  />
                                  {/* White scan flash when focused */}
                                  {isFocused && scanId === item.id && (
                                    <div className="absolute inset-x-0 h-1 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />
                                  )}
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent p-1.5 font-mono">
                                    <div className="text-[9px] text-white font-bold truncate uppercase">
                                      {item.product.name}
                                    </div>
                                    <div className="flex items-center justify-between text-[8px] text-emerald-300 uppercase">
                                      <span>{item.selectedSize}</span>
                                      <span className="tabular-nums">×{item.quantity}</span>
                                    </div>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>

                        {/* Active Hanger Inspector Bar */}
                        {focusedItem && (
                          <motion.div
                            key={focusedItem.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mt-2 p-3 bg-white/[0.04] border border-white/14 rounded-xl flex items-center justify-between gap-3 font-mono"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white uppercase truncate">
                                {focusedItem.product.name}
                              </div>
                              <div className="text-[10px] text-[#9bb0a5] uppercase mt-0.5">
                                {focusedItem.selectedColor} · SIZE {focusedItem.selectedSize} · {focusedItem.product.gsm} GSM
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="text-xs font-bold text-white tabular-nums">
                                {formatCurrency(focusedItem.product.priceUSD * focusedItem.quantity, currency)}
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    </div>

                    {/* Full Itemized Wardrobe Controls */}
                    <div className="divide-y divide-white/10 space-y-3">
                      {items.map((item, idx) => (
                        <div
                          key={item.id}
                          onPointerEnter={() => setFocusedIndex(idx)}
                          className={`pt-3 first:pt-0 flex gap-3.5 items-center transition-opacity ${
                            focusedIndex === idx ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          <div className="w-14 aspect-[3/4] rounded-xl border border-white/15 bg-black shrink-0 overflow-hidden">
                            <SafeImage
                              src={item.product.image}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="flex-1 min-w-0 space-y-1 font-mono">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-display text-sm font-medium text-white line-clamp-1 uppercase">
                                {item.product.name}
                              </h4>
                              <button
                                onClick={() => {
                                  playTactileClick();
                                  onRemoveItem(item.id);
                                }}
                                className="text-[#7d9187] hover:text-white p-1 transition-colors cursor-pointer"
                                aria-label={`Remove ${item.product.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="text-[10px] text-[#8da397] uppercase">
                              {item.selectedColor} · SIZE {item.selectedSize}
                            </div>

                            <div className="flex items-center justify-between pt-1.5">
                              <span className="text-xs font-bold text-white tabular-nums">
                                {formatCurrency(item.product.priceUSD * item.quantity, currency)}
                              </span>

                              <div className="flex items-center glossy-obsidian-well rounded-lg text-xs overflow-hidden">
                                <button
                                  onClick={() => {
                                    playTactileClick();
                                    onUpdateQuantity(item.id, -1);
                                  }}
                                  className="px-2.5 py-1 text-[#9bb0a5] hover:text-white cursor-pointer"
                                  aria-label="Decrease quantity"
                                >
                                  -
                                </button>
                                <span className="px-2.5 py-1 text-white tabular-nums font-bold">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => {
                                    playTactileClick();
                                    onUpdateQuantity(item.id, 1);
                                  }}
                                  className="px-2.5 py-1 text-[#9bb0a5] hover:text-white cursor-pointer"
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {/* Promo Code Form (inside scrollable body so checkout CTA never overflows viewport) */}
                    <form onSubmit={handleApplyPromo} className="pt-2 border-t border-white/10 space-y-1.5">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#7d9187]" />
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value)}
                            placeholder="Promo code (e.g. KALMA10)"
                            className="w-full glossy-obsidian-input rounded-xl pl-8 pr-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn-frosted rounded-xl !px-4 !py-2 text-xs font-mono uppercase cursor-pointer"
                        >
                          Apply
                        </button>
                      </div>
                      {promoMessage && (
                        <p className={`text-[10px] font-mono uppercase ${promoMessage.isError ? 'text-red-400' : 'text-emerald-300'}`}>
                          {promoMessage.text}
                        </p>
                      )}
                    </form>
                  </>
                )}
              </div>

              {/* Compact Pinned Footer & Checkout Action */}
              {items.length > 0 && (
                <div className="relative z-10 px-5 py-4 sm:px-6 bg-black/72 border-t border-white/14 space-y-3 shrink-0">
                  {/* Pricing Summary */}
                  <div className="space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between text-[#8da397]">
                      <span>Subtotal</span>
                      <span className="text-white tabular-nums">{formatCurrency(totals.subtotalUSD, currency)}</span>
                    </div>
                    {totals.discountUSD > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Discount ({discountPercent}%)</span>
                        <span className="tabular-nums">-{formatCurrency(totals.discountUSD, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#8da397]">
                      <span>Estimated BD Courier</span>
                      <span className="text-white tabular-nums">
                        {totals.shippingUSD === 0
                          ? 'Complimentary'
                          : `${formatCurrency(0.67, currency)} – ${formatCurrency(1.25, currency)}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm sm:text-base font-bold text-white border-t border-white/10 pt-2">
                      <span>Subtotal Total</span>
                      <span className="tabular-nums">{formatCurrency(totals.subtotalUSD - totals.discountUSD, currency)}</span>
                    </div>
                  </div>

                  {/* Frosted Light Checkout Action Button */}
                  <button
                    onClick={() => {
                      playTactileClick();
                      onProceedCheckout();
                    }}
                    className="btn-frosted-light rounded-xl w-full py-3 px-5 font-mono text-xs uppercase tracking-[0.18em] font-bold flex items-center justify-center gap-2 cursor-pointer group"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                    <span>PROCEED TO CHECKOUT</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-[#7d9187]">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>Cash on Delivery · bKash · Nagad · Card</span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
