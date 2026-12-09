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

    // Shortest angular path around the wheel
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
    // Snap wheel smoothly to exact detent angle
    const snappedSteps = Math.round(-wheelRotation / stepAngle);
    setWheelRotation(-snappedSteps * stepAngle);
  };

  return (
    <section
      id="wheel"
      className="py-20 lg:py-28 bg-[#040605] border-b border-[#1c1c1c] relative overflow-hidden"
    >
      {/* Subtle ambient emerald core behind the wheel */}
      <div
        className="absolute left-1/4 top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full pointer-events-none opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(22, 68, 49, 0.55) 0%, transparent 70%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#7ea88f] mb-2">
              <Disc3 className="w-3.5 h-3.5 animate-spin-reticle" />
              <span>02. ROTATIONAL WARDROBE DIAL</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-normal text-white tracking-wider uppercase">
              Silhouette Wheel
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStep(-1)}
              className="btn-frosted !px-3.5 !py-2.5 text-xs font-mono uppercase cursor-pointer"
              aria-label="Rotate wheel counter-clockwise"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>PREV</span>
            </button>
            <button
              onClick={() => handleStep(1)}
              className="btn-frosted !px-3.5 !py-2.5 text-xs font-mono uppercase cursor-pointer"
              aria-label="Rotate wheel clockwise"
            >
              <span>NEXT</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left: Frosted Emerald-Obsidian Dock Selector (Inspired by user's reference mockup) */}
          <div className="lg:col-span-4 order-2 lg:order-1">
            <div className="frosted-emerald-dock rounded-[26px] p-3 sm:p-4 space-y-1.5 relative overflow-hidden">
              <div className="px-3 py-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-emerald-300/80 border-b border-white/10 mb-2">
                <span>ARCHIVE INDEX</span>
                <span className="tabular-nums text-white">0{activeIndex + 1} / 0{total}</span>
              </div>

              {products.map((prod, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={prod.id}
                    onClick={() => selectIndex(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-full transition-all duration-300 flex items-center justify-between gap-3 cursor-pointer relative ${
                      isActive
                        ? 'bg-white text-[#050806] shadow-[0_6px_20px_rgba(255,255,255,0.22)] font-semibold translate-x-1'
                        : 'text-[#b8ccc2] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[10px] shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#0a2319] text-white'
                            : 'bg-white/10 text-emerald-200/80'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="font-mono text-xs uppercase tracking-wider truncate">
                        {prod.name}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] tabular-nums shrink-0 ${
                        isActive ? 'text-[#0a2319] font-bold' : 'text-[#6c8578]'
                      }`}
                    >
                      {formatCurrency(prod.priceUSD, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center/Right: Interactive 360° Orbital Wardrobe Wheel + Center Spotlight Card */}
          <div className="lg:col-span-8 order-1 lg:order-2 flex flex-col items-center">
            <div
              ref={wheelRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative w-[320px] h-[320px] sm:w-[460px] sm:h-[460px] lg:w-[500px] lg:h-[500px] flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing"
            >
              {/* Static outer calibration ring & top target needle */}
              <div className="absolute inset-0 rounded-full border border-white/10 pointer-events-none" />
              <div className="absolute inset-7 sm:inset-10 rounded-full border border-dashed border-emerald-400/25 pointer-events-none" />

              {/* Top active needle */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none">
                <div className="w-2.5 h-2.5 bg-white rotate-45 shadow-[0_0_14px_rgba(255,255,255,0.9)]" />
                <div className="w-[1px] h-5 bg-gradient-to-b from-white to-transparent" />
              </div>

              {/* Rotating Orbiting Nodes */}
              <motion.div
                animate={{ rotate: wheelRotation }}
                transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                className="absolute inset-0 pointer-events-none"
              >
                {products.map((prod, idx) => {
                  const angleDeg = idx * stepAngle - 90; // index 0 starts at 12 o'clock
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
                      className={`pointer-events-auto absolute w-14 h-16 sm:w-18 sm:h-22 overflow-hidden border transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'border-white scale-115 shadow-[0_0_24px_rgba(64,145,108,0.65)] z-20'
                          : 'border-white/25 opacity-60 hover:opacity-100 hover:border-emerald-300'
                      }`}
                      aria-label={`Select ${prod.name} on wheel`}
                    >
                      <SafeImage
                        src={prod.image}
                        alt={prod.name}
                        className={`w-full h-full object-cover ${isActive ? 'grayscale-0' : 'grayscale'}`}
                      />
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] font-mono text-white text-center py-0.5 tabular-nums">
                        0{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </motion.div>

              {/* Center Frosted Spotlight Lens */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProduct.id}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-20 w-48 sm:w-64 frosted-emerald-dock p-3 sm:p-4 text-center flex flex-col items-center space-y-2.5"
                >
                  <div className="relative w-24 h-28 sm:w-32 sm:h-36 overflow-hidden border border-white/20 bg-black">
                    <SafeImage
                      src={activeProduct.image}
                      alt={activeProduct.name}
                      className="w-full h-full object-cover"
                    />
                    {/* Single optical vertical scan */}
                    <div className="absolute inset-x-0 h-1 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-emerald-300">
                      {activeProduct.category} · {activeProduct.gsm} GSM
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-medium text-white uppercase line-clamp-1">
                      {activeProduct.name}
                    </h3>
                    <div className="font-mono text-xs font-bold text-white tabular-nums">
                      {formatCurrency(activeProduct.priceUSD, currency)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 w-full pt-1">
                    <button
                      onClick={() => {
                        playTactileClick();
                        onSelectProduct(activeProduct);
                      }}
                      className="btn-frosted-light flex-1 py-2 px-2.5 text-[10px] font-mono font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <span>INSPECT</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => {
                        playAddedToCartTone();
                        onQuickAdd(activeProduct);
                      }}
                      className="btn-frosted !p-2 text-white cursor-pointer"
                      aria-label={`Add ${activeProduct.name} to cart`}
                      title="Quick Add to Cart"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-[#6d8277]">
              DRAG DIAL OR CLICK ANY ARCHIVE TAB TO ROTATE
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
