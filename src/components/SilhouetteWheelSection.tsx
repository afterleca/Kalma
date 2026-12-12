import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCw, RotateCcw, ArrowUpRight, Plus, Disc3 } from 'lucide-react';
import { Product, Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface SilhouetteWheelSectionProps {
  products: Product[];
  currency: Currency;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const SilhouetteWheelSection: React.FC<SilhouetteWheelSectionProps> = ({
  products,
  currency,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [wheelRotation, setWheelRotation] = useState(0);
  const wheelRef = useRef<HTMLDivElement>(null);
  const dragStartAngleRef = useRef<number | null>(null);
  const dragStartRotRef = useRef<number>(0);

  if (!products.length) return null;

  const total = products.length;
  const stepAngle = 360 / total;
  const activeProduct = products[activeIndex];

  const selectIndex = (targetIdx: number) => {
    const normalizedTarget = ((targetIdx % total) + total) % total;
    if (normalizedTarget === activeIndex) return;

    playTactileClick(400 + normalizedTarget * 35);

    let diff = normalizedTarget - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;

    setActiveIndex(normalizedTarget);
    setWheelRotation((prev) => prev - diff * stepAngle);
  };

  const handleStep = (delta: number) => {
    const nextIdx = (activeIndex + delta + total) % total;
    playTactileClick(delta > 0 ? 520 : 380);
    setActiveIndex(nextIdx);
    setWheelRotation((prev) => prev - delta * stepAngle);
  };

  const getPointerAngle = (clientX: number, clientY: number) => {
    if (!wheelRef.current) return 0;
    const rect = wheelRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartAngleRef.current = getPointerAngle(e.clientX, e.clientY);
    dragStartRotRef.current = wheelRotation;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartAngleRef.current === null) return;
    const currentAngle = getPointerAngle(e.clientX, e.clientY);
    let deltaAngle = currentAngle - dragStartAngleRef.current;
    if (deltaAngle > 180) deltaAngle -= 360;
    if (deltaAngle < -180) deltaAngle += 360;

    const nextRot = dragStartRotRef.current + deltaAngle;
    setWheelRotation(nextRot);

    const snappedSteps = Math.round(-nextRot / stepAngle);
    const nextIdx = ((snappedSteps % total) + total) % total;
    if (nextIdx !== activeIndex) {
      playTactileClick(430);
      setActiveIndex(nextIdx);
    }
  };

  const handlePointerUp = () => {
    if (dragStartAngleRef.current === null) return;
    dragStartAngleRef.current = null;
    const snappedSteps = Math.round(-wheelRotation / stepAngle);
    setWheelRotation(-snappedSteps * stepAngle);
  };

  return (
    <section
      id="wheel"
      className="py-14 lg:py-16 bg-[#040605]/70 border-b border-[#1a1a1a] relative overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#7ea88f] mb-1.5">
              <Disc3 className="w-3.5 h-3.5 animate-spin-reticle" />
              <span>02 · Rotational Wardrobe Dial</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
              Silhouette Wheel
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => handleStep(-1)}
              className="btn-frosted h-9 px-3.5 text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
              aria-label="Rotate wheel counter-clockwise"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              onClick={() => handleStep(1)}
              className="btn-frosted h-9 px-3.5 text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
              aria-label="Rotate wheel clockwise"
            >
              <span>Next</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Architectural Frosted Selector List */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="frosted-emerald-dock rounded-xl p-3.5 sm:p-4 space-y-1.5 relative overflow-hidden">
              <div className="px-2.5 py-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-emerald-300/80 border-b border-white/10 mb-1.5">
                <span>Archive Index</span>
                <span className="tabular-nums text-white font-bold">
                  0{activeIndex + 1} / 0{total}
                </span>
              </div>

              {products.map((prod, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={prod.id}
                    onClick={() => selectIndex(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#050806] shadow-md font-semibold'
                        : 'text-[#b8ccc2] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-[11px] shrink-0 transition-colors tabular-nums ${
                          isActive
                            ? 'bg-[#0a2319] text-white'
                            : 'bg-white/10 text-emerald-200/80'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="font-sans text-xs sm:text-[13px] font-medium truncate">
                        {prod.name}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        isActive ? 'text-[#0a2319] font-bold' : 'text-[#849e90]'
                      }`}
                    >
                      {formatCurrency(prod.priceUSD, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Proportioned Interactive 360° Orbital Dial */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col items-center">
            <div
              ref={wheelRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative w-[320px] h-[320px] sm:w-[430px] sm:h-[430px] lg:w-[460px] lg:h-[460px] flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing"
            >
              <div className="absolute inset-0 rounded-full border border-white/10 pointer-events-none" />
              <svg
                viewBox="0 0 200 200"
                className="absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)] pointer-events-none opacity-35 transition-transform duration-700 ease-out"
                style={{ transform: `rotate(${wheelRotation * 0.5}deg)` }}
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="96"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="0.6"
                  strokeDasharray="1 5.28"
                />
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 100 100)`}>
                    <line x1="100" y1="2" x2="100" y2="8" stroke="rgba(116, 198, 157, 0.85)" strokeWidth="1" />
                  </g>
                ))}
              </svg>
              <div className="absolute inset-8 sm:inset-10 rounded-full border border-dashed border-emerald-400/25 pointer-events-none" />

              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none">
                <div className="w-2.5 h-2.5 bg-white rotate-45 shadow-[0_0_12px_rgba(255,255,255,0.85)]" />
                <div className="w-[1px] h-4 bg-gradient-to-b from-white to-transparent" />
              </div>

              <motion.div
                animate={{ rotate: wheelRotation }}
                transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                className="absolute inset-0 pointer-events-none"
              >
                {products.map((prod, idx) => {
                  const angleDeg = idx * stepAngle - 90;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const radiusPercent = 43;
                  const x = 50 + radiusPercent * Math.cos(angleRad);
                  const y = 50 + radiusPercent * Math.sin(angleRad);
                  const isActive = idx === activeIndex;

                  return (
                    <button
                      key={prod.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectIndex(idx);
                      }}
                      style={{
                        left: `${x}%`,
                        top: `${y}%`,
                        transform: `translate(-50%, -50%) rotate(${-wheelRotation}deg)`,
                      }}
                      className={`pointer-events-auto absolute w-14 h-16 sm:w-16 sm:h-20 overflow-hidden border transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'border-white scale-115 shadow-[0_0_24px_rgba(64,145,108,0.6)] z-20'
                          : 'border-white/25 opacity-60 hover:opacity-100 hover:border-emerald-300'
                      }`}
                      aria-label={`Select ${prod.name} on wheel`}
                    >
                      <SafeImage
                        src={prod.image}
                        alt={prod.name}
                        className={`w-full h-full object-cover ${isActive ? 'grayscale-0' : 'grayscale'}`}
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[9px] font-mono text-white text-center py-0.5 tabular-nums">
                        0{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </motion.div>

              {/* Center Spotlight Card */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProduct.id}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-48 sm:w-60 frosted-emerald-dock rounded-xl p-3.5 sm:p-4 text-center flex flex-col items-center space-y-2.5"
                >
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32 overflow-hidden border border-white/20 bg-black">
                    <SafeImage
                      src={activeProduct.image}
                      alt={activeProduct.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 h-1 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                      {activeProduct.category} · {activeProduct.gsm} GSM
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-semibold text-white line-clamp-1">
                      {activeProduct.name}
                    </h3>
                    <div className="font-mono text-xs font-bold text-white tabular-nums">
                      {formatCurrency(activeProduct.priceUSD, currency)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 w-full pt-0.5">
                    <button
                      onClick={() => {
                        playTactileClick();
                        onSelectProduct(activeProduct);
                      }}
                      className="btn-frosted-light flex-1 h-9 px-3 text-[11px] font-mono font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        playAddedToCartTone();
                        onQuickAdd(activeProduct);
                      }}
                      className="btn-frosted h-9 w-9 text-white cursor-pointer"
                      aria-label={`Add ${activeProduct.name} to cart`}
                      title="Quick Add to Cart"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#7a9084]">
              Drag dial or select an item from the index
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
