import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react';
import { RotateCw, RotateCcw, ArrowUpRight, Plus, Compass } from 'lucide-react';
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

interface WheelCapsuleProps {
  product: Product;
  index: number;
  stepAngle: number;
  isActive: boolean;
  smoothRotation: MotionValue<number>;
  counterRotation: MotionValue<number>;
  onTapSelect: (index: number) => void;
}

const WheelCapsule: React.FC<WheelCapsuleProps> = React.memo(
  ({ product, index, stepAngle, isActive, smoothRotation, counterRotation, onTapSelect }) => {
    const baseAngleDeg = index * stepAngle;
    const radialAngleDeg = baseAngleDeg - 90;
    const radialAngleRad = (radialAngleDeg * Math.PI) / 180;
    const radiusPercent = 43.2;
    const x = 50 + radiusPercent * Math.cos(radialAngleRad);
    const y = 50 + radiusPercent * Math.sin(radialAngleRad);

    // Compute live angular distance from 12 o'clock apex directly on GPU
    const apexProximity = useTransform(smoothRotation, (rot) => {
      const currentDeg = ((baseAngleDeg + rot) % 360 + 360) % 360;
      const distFromTop = Math.min(currentDeg, 360 - currentDeg);
      // 1 at 12 o'clock (0 deg), 0 at 6 o'clock (180 deg)
      return Math.max(0, 1 - distFromTop / 180);
    });

    const capsuleScale = useTransform(apexProximity, [0, 0.55, 1], [0.84, 0.96, 1.2]);
    const capsuleOpacity = useTransform(apexProximity, [0, 0.45, 1], [0.46, 0.72, 1]);

    return (
      <motion.button
        type="button"
        data-capsule-index={index}
        onClick={(e) => {
          e.stopPropagation();
          if (e.detail === 0) {
            onTapSelect(index);
          }
        }}
        style={{
          left: `${x}%`,
          top: `${y}%`,
          x: '-50%',
          y: '-50%',
          rotate: counterRotation,
          scale: capsuleScale,
          opacity: capsuleOpacity,
          zIndex: isActive ? 30 : 10,
        }}
        className={`pointer-events-auto absolute w-14 h-16 sm:w-[68px] sm:h-[84px] rounded-2xl overflow-hidden border will-change-transform cursor-pointer transition-[border-color,box-shadow] duration-200 ${
          isActive
            ? 'border-white shadow-[0_0_28px_rgba(116,198,157,0.55)] ring-1 ring-emerald-300/70'
            : 'border-white/22 hover:border-emerald-300/80 shadow-[0_10px_24px_rgba(0,0,0,0.65)]'
        }`}
        aria-label={`Select ${product.name} on wheel`}
      >
        <SafeImage
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover transition-[filter] duration-200 pointer-events-none ${
            isActive ? 'grayscale-0' : 'grayscale-[70%]'
          }`}
        />
        <span
          className={`absolute bottom-0 inset-x-0 text-[9px] font-mono text-center py-0.5 tabular-nums transition-colors pointer-events-none ${
            isActive
              ? 'bg-emerald-950/92 text-emerald-200 font-bold'
              : 'bg-black/82 text-white/85'
          }`}
        >
          0{index + 1}
        </span>
      </motion.button>
    );
  }
);

WheelCapsule.displayName = 'WheelCapsule';

export const SilhouetteWheelSection: React.FC<SilhouetteWheelSectionProps> = ({
  products,
  currency,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const wheelRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const inertiaRafRef = useRef<number>(0);

  // Pointer & touch gesture refs
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastAngle: number;
    lastTime: number;
    angularVelocity: number; // deg per ~16ms frame
    hasMovedPastThreshold: boolean;
    tappedCapsuleIndex: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastAngle: 0,
    lastTime: 0,
    angularVelocity: 0,
    hasMovedPastThreshold: false,
    tappedCapsuleIndex: null,
  });

  // Silky spring-damped MotionValues — zero React re-renders during smooth orbit
  const rawRotation = useMotionValue(0);
  const smoothRotation = useSpring(rawRotation, {
    stiffness: 240,
    damping: 28,
    mass: 0.65,
  });
  const counterRotation = useTransform(smoothRotation, (r) => -r);
  const outerBezelRotation = useTransform(smoothRotation, (r) => r * 0.45);
  const innerVernierRotation = useTransform(smoothRotation, (r) => -r * 0.72);
  const gyroRingRotation = useTransform(smoothRotation, (r) => r * 1.25);

  const total = products.length;
  const stepAngle = total > 0 ? 360 / total : 45;

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = 0;
    }
  }, []);

  useEffect(() => {
    return () => stopInertia();
  }, [stopInertia]);

  const syncIndexFromRotation = useCallback(
    (rot: number, soundFreq = 430) => {
      if (total === 0) return;
      const snappedSteps = Math.round(-rot / stepAngle);
      const nextIdx = ((snappedSteps % total) + total) % total;
      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
        playTactileClick(soundFreq);
      }
    },
    [stepAngle, total]
  );

  if (!products.length) return null;

  const activeProduct = products[activeIndex] || products[0];
  const activeAzimuth = Math.round(((activeIndex * stepAngle) % 360 + 360) % 360);

  const selectIndex = (targetIdx: number) => {
    stopInertia();
    const normalizedTarget = ((targetIdx % total) + total) % total;
    if (normalizedTarget === activeIndexRef.current) return;

    playTactileClick(400 + normalizedTarget * 32);

    let diff = normalizedTarget - activeIndexRef.current;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;

    activeIndexRef.current = normalizedTarget;
    setActiveIndex(normalizedTarget);
    rawRotation.set(rawRotation.get() - diff * stepAngle);
  };

  const handleStep = (delta: number) => {
    stopInertia();
    const nextIdx = (activeIndexRef.current + delta + total) % total;
    playTactileClick(delta > 0 ? 520 : 380);
    activeIndexRef.current = nextIdx;
    setActiveIndex(nextIdx);
    rawRotation.set(rawRotation.get() - delta * stepAngle);
  };

  const getGeometryMetrics = (clientX: number, clientY: number) => {
    if (!wheelRef.current) return { angle: 0, radius: 0 };
    const rect = wheelRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    return {
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      radius: Math.hypot(dx, dy),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Allow Inspect / Quick Add buttons inside center turret to act normally
    if (target.closest('[data-wheel-interactive="true"]')) return;

    stopInertia();

    const capsuleEl = target.closest<HTMLElement>('[data-capsule-index]');
    const capsuleIdx = capsuleEl ? Number(capsuleEl.dataset.capsuleIndex) : null;

    const { angle } = getGeometryMetrics(e.clientX, e.clientY);
    const now = performance.now();

    pointerStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastAngle: angle,
      lastTime: now,
      angularVelocity: 0,
      hasMovedPastThreshold: false,
      tappedCapsuleIndex: Number.isFinite(capsuleIdx) ? capsuleIdx : null,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture edge cases
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    const totalTravel = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    if (!st.hasMovedPastThreshold) {
      if (totalTravel < 6) return;
      st.hasMovedPastThreshold = true;
      setIsDragging(true);
    }

    const { angle, radius } = getGeometryMetrics(e.clientX, e.clientY);
    const now = performance.now();
    const dt = Math.max(8, now - st.lastTime);

    let deltaDeg = 0;
    if (radius > 54) {
      // Smooth orbital circular tracking
      deltaDeg = angle - st.lastAngle;
      if (deltaDeg > 180) deltaDeg -= 360;
      if (deltaDeg < -180) deltaDeg += 360;
    } else {
      // Smooth linear horizontal/tangent swipe fallback near the wheel center
      const dx = e.clientX - st.lastX;
      deltaDeg = dx * 0.65;
    }

    const nextRot = rawRotation.get() + deltaDeg;
    rawRotation.set(nextRot);

    // Normalized angular velocity (degrees per 16.67ms frame) with gentle exponential smoothing
    const instVel = (deltaDeg / dt) * 16.67;
    st.angularVelocity = st.angularVelocity * 0.45 + instVel * 0.55;

    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.lastAngle = angle;
    st.lastTime = now;

    syncIndexFromRotation(nextRot, 430);
  };

  const finishPointerGesture = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release edge cases
    }

    const wasDrag = st.hasMovedPastThreshold;
    const tappedIdx = st.tappedCapsuleIndex;
    const initialVel = st.angularVelocity;

    st.active = false;
    st.pointerId = null;
    setIsDragging(false);

    // Clean tap directly on a garment capsule
    if (!wasDrag) {
      if (tappedIdx !== null) {
        selectIndex(tappedIdx);
      }
      return;
    }

    // Launch smooth rAF rotational inertia coasting when released with velocity
    let vel = Math.max(-22, Math.min(22, initialVel));
    if (Math.abs(vel) < 0.75) {
      const snappedSteps = Math.round(-rawRotation.get() / stepAngle);
      syncIndexFromRotation(-snappedSteps * stepAngle, 450);
      rawRotation.set(-snappedSteps * stepAngle);
      return;
    }

    let lastTickTime = performance.now();
    const coastFrame = (now: number) => {
      const dtScale = Math.min(2, (now - lastTickTime) / 16.67);
      lastTickTime = now;

      const nextRot = rawRotation.get() + vel * dtScale;
      rawRotation.set(nextRot);
      syncIndexFromRotation(nextRot, 445);

      vel *= Math.pow(0.91, dtScale);

      if (Math.abs(vel) > 0.28) {
        inertiaRafRef.current = window.requestAnimationFrame(coastFrame);
      } else {
        inertiaRafRef.current = 0;
        const snappedSteps = Math.round(-nextRot / stepAngle);
        syncIndexFromRotation(-snappedSteps * stepAngle, 470);
        rawRotation.set(-snappedSteps * stepAngle);
      }
    };

    inertiaRafRef.current = window.requestAnimationFrame(coastFrame);
  };

  return (
    <section
      id="wheel"
      className="py-14 lg:py-20 bg-transparent border-b border-white/10 relative overflow-hidden"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#7ea88f] mb-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-300" />
              <span>02 · Kinetic Wardrobe Chronometer</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
              Silhouette Wheel
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block font-mono text-xs text-[#7a9084] tabular-nums mr-1">
              {String(activeAzimuth).padStart(3, '0')}°
            </span>
            <button
              onClick={() => handleStep(-1)}
              className="btn-frosted rounded-xl h-9 px-3.5 text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
              aria-label="Rotate wheel counter-clockwise"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              onClick={() => handleStep(1)}
              className="btn-frosted rounded-xl h-9 px-3.5 text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
              aria-label="Rotate wheel clockwise"
            >
              <span>Next</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Glossy Obsidian Archive Index */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="glossy-obsidian-panel rounded-3xl p-3.5 sm:p-4 space-y-1.5 relative overflow-hidden">
              <div className="relative z-10 px-3 py-2 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.16em] text-emerald-300/85 border-b border-white/10 mb-2">
                <span>Archive Index</span>
                <span className="tabular-nums text-white font-bold">
                  0{activeIndex + 1} / 0{total} · {String(activeAzimuth).padStart(3, '0')}°
                </span>
              </div>

              <div className="relative z-10 space-y-1.5">
                {products.map((prod, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={prod.id}
                      onClick={() => selectIndex(idx)}
                      className={`relative w-full text-left px-2.5 py-2 rounded-2xl transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'text-[#050806]'
                          : 'text-[#b8ccc2] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="wheel-index-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 rounded-2xl bg-white shadow-[0_6px_22px_rgba(255,255,255,0.18)]"
                          aria-hidden="true"
                        />
                      )}

                      <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl overflow-hidden border shrink-0 transition-colors ${
                            isActive ? 'border-[#0a2319]/25' : 'border-white/15 bg-black/60'
                          }`}
                        >
                          <SafeImage
                            src={prod.image}
                            alt={prod.name}
                            className={`w-full h-full object-cover ${isActive ? '' : 'grayscale opacity-80'}`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-sans text-xs sm:text-[13px] font-semibold truncate">
                            {prod.name}
                          </div>
                          <div
                            className={`text-[10px] font-mono truncate ${
                              isActive ? 'text-[#284737]' : 'text-[#6f8579]'
                            }`}
                          >
                            0{idx + 1} · {prod.category} · {prod.gsm} GSM
                          </div>
                        </div>
                      </div>

                      <span
                        className={`relative z-10 font-mono text-xs tabular-nums shrink-0 ${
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
          </div>

          {/* Right: Multi-Ring Counter-Rotating Chronometer Dial */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col items-center w-full max-w-full overflow-hidden py-3">
            <div
              ref={wheelRef}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  handleStep(1);
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  handleStep(-1);
                }
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishPointerGesture}
              onPointerCancel={finishPointerGesture}
              className={`relative w-[308px] h-[308px] sm:w-[445px] sm:h-[445px] lg:w-[496px] lg:h-[496px] flex items-center justify-center select-none touch-none focus:outline-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              aria-label="Interactive garment silhouette chronometer wheel"
            >
              {/* 12 O'Clock Apex Spotlight Cone + Radial Ambient Glow */}
              <div
                className="absolute inset-4 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(64,145,108,0.12) 0%, rgba(255,255,255,0.025) 48%, transparent 72%)',
                }}
              />
              <div
                className="absolute inset-2 rounded-full pointer-events-none opacity-85"
                style={{
                  background:
                    'conic-gradient(from -24deg at 50% 50%, rgba(116,198,157,0.16) 0deg, rgba(255,255,255,0.08) 24deg, rgba(116,198,157,0.14) 48deg, transparent 74deg, transparent 360deg)',
                  maskImage: 'radial-gradient(circle, transparent 34%, black 52%, black 92%, transparent 100%)',
                  WebkitMaskImage:
                    'radial-gradient(circle, transparent 34%, black 52%, black 92%, transparent 100%)',
                }}
              />

              {/* Outer Precision Ring */}
              <div className="absolute inset-0 rounded-full border border-white/12 shadow-[inset_0_0_44px_rgba(0,0,0,0.72)] pointer-events-none" />

              {/* Layer 1: Outer Chronometer Degree Bezel */}
              <motion.svg
                viewBox="0 0 200 200"
                className="absolute inset-1.5 w-[calc(100%-0.75rem)] h-[calc(100%-0.75rem)] pointer-events-none opacity-60 will-change-transform"
                style={{ rotate: outerBezelRotation }}
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="97"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth="0.45"
                  strokeDasharray="1 4.08"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="91"
                  fill="none"
                  stroke="rgba(116,198,157,0.22)"
                  strokeWidth="0.45"
                  strokeDasharray="12 7 2 7"
                />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 100 100)`}>
                    <line
                      x1="100"
                      y1="2"
                      x2="100"
                      y2={deg % 90 === 0 ? '9' : '6'}
                      stroke={deg % 90 === 0 ? 'rgba(116, 198, 157, 0.95)' : 'rgba(255,255,255,0.45)'}
                      strokeWidth={deg % 90 === 0 ? '1.15' : '0.6'}
                    />
                  </g>
                ))}
              </motion.svg>

              {/* Layer 2: Counter-Rotating Inner Vernier Ring */}
              <motion.svg
                viewBox="0 0 200 200"
                className="absolute inset-9 sm:inset-11 w-[calc(100%-4.5rem)] sm:w-[calc(100%-5.5rem)] h-[calc(100%-4.5rem)] sm:h-[calc(100%-5.5rem)] pointer-events-none opacity-50 will-change-transform"
                style={{ rotate: innerVernierRotation }}
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="96"
                  fill="none"
                  stroke="rgba(116,198,157,0.38)"
                  strokeWidth="0.65"
                  strokeDasharray="24 10 3 10"
                />
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 100 100)`}>
                    <line
                      x1="100"
                      y1="4"
                      x2="100"
                      y2="18"
                      stroke="rgba(255,255,255,0.32)"
                      strokeWidth="0.7"
                    />
                  </g>
                ))}
              </motion.svg>

              {/* Layer 2.5: Fast Inner Gyro Arc Ring */}
              <motion.svg
                viewBox="0 0 200 200"
                className="absolute inset-16 sm:inset-20 w-[calc(100%-8rem)] sm:w-[calc(100%-10rem)] h-[calc(100%-8rem)] sm:h-[calc(100%-10rem)] pointer-events-none opacity-45 will-change-transform"
                style={{ rotate: gyroRingRotation }}
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="94"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="0.5"
                  strokeDasharray="42 28 8 28"
                />
              </motion.svg>

              {/* 12 O'Clock Locked Sector Alignment Sight */}
              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center pointer-events-none">
                <div className="w-3.5 h-3.5 rounded-xs bg-white rotate-45 shadow-[0_0_18px_rgba(116,198,157,0.9)] border border-emerald-300" />
                <div className="w-[1.5px] h-5 bg-gradient-to-b from-emerald-300 via-white/70 to-transparent" />
              </div>

              {/* Layer 3: Orbiting Garment Rotor & Radial Spoke Links */}
              <motion.div
                style={{ rotate: smoothRotation }}
                className="absolute inset-0 pointer-events-none will-change-transform"
              >
                {/* Radial Spoke Lines to Every Capsule */}
                <svg
                  viewBox="0 0 200 200"
                  className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
                  aria-hidden="true"
                >
                  {products.map((prod, idx) => {
                    const angleDeg = idx * stepAngle - 90;
                    const angleRad = (angleDeg * Math.PI) / 180;
                    const x2 = 100 + 82 * Math.cos(angleRad);
                    const y2 = 100 + 82 * Math.sin(angleRad);
                    const isActive = idx === activeIndex;
                    return (
                      <line
                        key={prod.id}
                        x1="100"
                        y1="100"
                        x2={x2}
                        y2={y2}
                        stroke={isActive ? 'rgba(116, 198, 157, 0.95)' : 'rgba(255, 255, 255, 0.16)'}
                        strokeWidth={isActive ? '1.05' : '0.45'}
                        strokeDasharray={isActive ? undefined : '2 3'}
                      />
                    );
                  })}
                </svg>

                {products.map((prod, idx) => (
                  <WheelCapsule
                    key={prod.id}
                    product={prod}
                    index={idx}
                    stepAngle={stepAngle}
                    isActive={idx === activeIndex}
                    smoothRotation={smoothRotation}
                    counterRotation={counterRotation}
                    onTapSelect={selectIndex}
                  />
                ))}
              </motion.div>

              {/* Center Inspection Turret (Zero-stall live viewfinder hub) */}
              <div className="relative z-20 w-44 sm:w-64 bg-[#07090b]/94 bg-[linear-gradient(168deg,rgba(255,255,255,0.13)_0%,rgba(255,255,255,0.03)_28%,rgba(0,0,0,0.42)_100%)] border border-white/18 rounded-3xl p-3 sm:p-4 text-center flex flex-col items-center space-y-2 sm:space-y-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_22px_56px_rgba(0,0,0,0.9)]">
                {/* Circular Aperture Garment Lens */}
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-full p-1 border border-emerald-300/40 bg-black/85 shadow-[0_0_26px_rgba(64,145,108,0.24)]">
                  <motion.div
                    key={activeProduct.id}
                    initial={{ opacity: 0.45, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full h-full rounded-full overflow-hidden border border-white/25 bg-black will-change-[transform,opacity]"
                  >
                    <SafeImage
                      src={activeProduct.image}
                      alt={activeProduct.name}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </motion.div>
                </div>

                <div className="space-y-0.5 w-full">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 tabular-nums">
                    0{activeIndex + 1} · {activeProduct.gsm} GSM · {String(activeAzimuth).padStart(3, '0')}°
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-semibold text-white line-clamp-1">
                    {activeProduct.name}
                  </h3>
                  <div className="flex items-center justify-center gap-2 pt-0.5">
                    <span className="font-mono text-xs sm:text-sm font-bold text-white tabular-nums">
                      {formatCurrency(activeProduct.priceUSD, currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      {activeProduct.colors.slice(0, 3).map((c) => (
                        <span
                          key={c.name}
                          className="w-2 h-2 rounded-xs border border-white/35"
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  data-wheel-interactive="true"
                  className="flex items-center gap-1.5 w-full pt-0.5"
                >
                  <button
                    type="button"
                    data-wheel-interactive="true"
                    onClick={() => {
                      playTactileClick();
                      onSelectProduct(activeProduct);
                    }}
                    className="btn-frosted-light rounded-2xl flex-1 h-9 px-3 text-[11px] font-mono font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    data-wheel-interactive="true"
                    onClick={() => {
                      playAddedToCartTone();
                      onQuickAdd(activeProduct);
                    }}
                    className="btn-frosted rounded-2xl h-9 w-9 text-white cursor-pointer shrink-0"
                    aria-label={`Add ${activeProduct.name} to cart`}
                    title="Quick Add to Cart"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#7a9084]">
              Swipe or flick dial anywhere · Tap piece to lock
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
