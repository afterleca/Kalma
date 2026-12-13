import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { playIntroApertureSound, playApertureShutterReleaseSound } from '../utils/audio';

interface AtelierIntroSequenceProps {
  onComplete: () => void;
  isOpen: boolean;
}

type IntroStage = 'calibrating' | 'aligning' | 'unlocked' | 'opening' | 'complete';

export const AtelierIntroSequence: React.FC<AtelierIntroSequenceProps> = ({
  onComplete,
  isOpen,
}) => {
  const [stage, setStage] = useState<IntroStage>('calibrating');
  const [progress, setProgress] = useState(0);
  const [isDismissing, setIsDismissing] = useState(false);
  const animationFrameRef = useRef<number | null>(null);

  // Smooth numeric telemetry counter
  useEffect(() => {
    if (!isOpen) return;

    const startTime = performance.now();
    const duration = 1600; // 1.6s to reach 100%

    const updateCounter = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progressFraction = Math.min(elapsed / duration, 1);
      // Ease out quartic for rapid ramp then precision lock
      const eased = 1 - Math.pow(1 - progressFraction, 4);
      const val = Math.floor(eased * 100);
      setProgress(val);

      if (progressFraction < 1) {
        animationFrameRef.current = requestAnimationFrame(updateCounter);
      }
    };

    animationFrameRef.current = requestAnimationFrame(updateCounter);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    // Respect user's reduced-motion preference
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }

    setStage('calibrating');
    setIsDismissing(false);

    // Initial sub-drone chime
    const soundTimer = setTimeout(() => {
      playIntroApertureSound();
    }, 120);

    // Stage 2: Optical alignment
    const alignTimer = setTimeout(() => {
      setStage('aligning');
    }, 750);

    // Stage 3: Aperture 100% Unlocked + Mechanical latch sound
    const unlockTimer = setTimeout(() => {
      setStage('unlocked');
      playApertureShutterReleaseSound();
    }, 1550);

    // Stage 4: Shutter Curtain Separation
    const openTimer = setTimeout(() => {
      setStage('opening');
    }, 1850);

    // Stage 5: Smooth exit fade
    const fadeTimer = setTimeout(() => {
      setIsDismissing(true);
    }, 2650);

    // Final completion trigger
    const completeTimer = setTimeout(() => {
      setStage('complete');
      onComplete();
    }, 2950);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(soundTimer);
      clearTimeout(alignTimer);
      clearTimeout(unlockTimer);
      clearTimeout(openTimer);
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onComplete]);

  const handleSkip = () => {
    if (isDismissing) return;
    playApertureShutterReleaseSound();
    setStage('opening');
    setIsDismissing(true);
    setTimeout(() => {
      onComplete();
    }, 380);
  };

  if (!isOpen && stage === 'complete') return null;

  const isSeparating = stage === 'opening' || stage === 'complete' || isDismissing;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: isDismissing ? 0 : 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="fixed inset-0 z-50 overflow-hidden pointer-events-auto select-none font-mono"
        onClick={handleSkip}
        role="dialog"
        aria-label="Atelier opening sequence"
      >
        {/* Top Shutter Curtain */}
        <motion.div
          initial={{ y: '0%' }}
          animate={isSeparating ? { y: '-102%' } : { y: '0%' }}
          transition={{ duration: 0.88, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 top-0 h-1/2 bg-[#040505] border-b border-[#222222] z-30 flex flex-col justify-between items-center pb-8 pt-6 px-6 sm:px-10 will-change-transform"
        >
          {/* Subtle architectural textile grid */}
          <div className="absolute inset-0 kalma-kinetic-grid opacity-35 pointer-events-none" />

          {/* Top Telemetry Header Bar */}
          <div className="relative z-10 w-full flex items-center justify-between text-[11px] text-[#6b7c74] tracking-widest uppercase">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 animate-pulse" />
              <span>KALMA · APERTURE 04</span>
            </div>
            <span className="hidden sm:inline font-mono tracking-[0.25em] text-[#55635c]">
              LAT 35.6762° N · LON 139.6503° E
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSkip();
              }}
              className="text-[#999999] hover:text-white transition-colors cursor-pointer border border-[#2b2b2b] px-2 py-0.5 rounded-sm text-[10px] bg-black/60"
            >
              [ SKIP / ESC ]
            </button>
          </div>

          {/* Top Division Label */}
          <div className="text-center relative z-10 mb-2">
            <span className="text-[10px] sm:text-xs tracking-[0.32em] uppercase text-[#7ea88f] font-medium">
              ARCHITECTURAL DIVISION · TOKYO ATELIER
            </span>
          </div>
        </motion.div>

        {/* Central Luminous Shutter Seam Beam */}
        <div className="absolute top-1/2 inset-x-0 -translate-y-1/2 z-40 pointer-events-none flex items-center justify-center">
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={
              isSeparating
                ? { scaleX: 1.2, opacity: 0, scaleY: 2 }
                : stage === 'unlocked'
                ? { scaleX: 1, opacity: 1, filter: 'drop-shadow(0 0 16px #ffffff)' }
                : { scaleX: 0.85, opacity: 0.6 }
            }
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full h-[1px] bg-gradient-to-r from-transparent via-white to-transparent"
          />
          {/* Center Seam Diamond */}
          <motion.div
            animate={
              isSeparating
                ? { scale: 2.5, opacity: 0 }
                : stage === 'unlocked'
                ? { scale: 1.4, opacity: 1 }
                : { scale: 1, opacity: 0.7 }
            }
            className="absolute w-2 h-2 bg-white rotate-45 shadow-[0_0_12px_#fff]"
          />
        </div>

        {/* Center Focal Stage: The Brand Reveal & Optical Crosshair */}
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={
              isSeparating
                ? { opacity: 0, scale: 1.18, filter: 'blur(10px)' }
                : { opacity: 1, scale: 1, filter: 'blur(0px)' }
            }
            transition={{
              duration: isSeparating ? 0.45 : 0.75,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="flex flex-col items-center text-center px-4 max-w-lg"
          >
            {/* Precision Optical Reticle with 4 Corner Framing Brackets */}
            <div className="relative mb-5 p-4">
              {/* Corner Framing Brackets */}
              <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-emerald-400/60" />
              <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400/60" />
              <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-emerald-400/60" />
              <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-emerald-400/60" />

              <div className="w-14 h-14 border border-white/20 rounded-full flex items-center justify-center relative">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0 rounded-full border-t border-emerald-400/60 border-dashed"
                />
                <div className="w-2.5 h-2.5 bg-[#74c69d] rotate-45 shadow-[0_0_14px_#74c69d]" />
              </div>
            </div>

            {/* Expanding Brand Monolith Title */}
            <motion.h1
              initial={{ letterSpacing: '0.14em', opacity: 0.4 }}
              animate={{ letterSpacing: '0.36em', opacity: 1 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-bold text-5xl sm:text-7xl lg:text-8xl text-white tracking-[0.36em] leading-none mb-3 pl-3 select-none"
            >
              KALMA
            </motion.h1>

            {/* Numeric Telemetry Progress & Scan Bar */}
            <div className="w-64 sm:w-80 flex flex-col items-center gap-2 my-2">
              <div className="w-full flex items-center justify-between text-[10px] text-[#86968f] tracking-widest">
                <span>TEXTILE GEOMETRY</span>
                <span className="font-bold text-white tabular-nums">
                  {progress < 10 ? `00${progress}` : progress < 100 ? `0${progress}` : '100'}%
                </span>
              </div>
              <div className="relative w-full h-1 bg-[#1a221f] rounded-full overflow-hidden border border-white/10">
                <motion.div
                  className="h-full bg-gradient-to-r from-emerald-500 via-white to-emerald-300 shadow-[0_0_10px_#fff]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Dynamic Status Readout */}
            <div className="text-[11px] sm:text-xs text-[#a9b8b2] tracking-widest uppercase mt-2 h-5 flex items-center justify-center">
              {stage === 'calibrating' && '[ INITIALIZING ATELIER OPTICS ]'}
              {stage === 'aligning' && '[ CONVERGING 500 GSM FIBER MESH ]'}
              {stage === 'unlocked' && (
                <span className="text-white font-semibold text-emerald-300">
                  [ APERTURE UNLOCKED · ALLOTMENT CONFIRMED ]
                </span>
              )}
              {isSeparating && '[ ENTERING SHOWROOM ]'}
            </div>
          </motion.div>
        </div>

        {/* Bottom Shutter Curtain */}
        <motion.div
          initial={{ y: '0%' }}
          animate={isSeparating ? { y: '102%' } : { y: '0%' }}
          transition={{ duration: 0.88, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 bottom-0 h-1/2 bg-[#040505] border-t border-[#222222] z-30 flex flex-col justify-between items-center pt-8 pb-6 px-6 sm:px-10 will-change-transform"
        >
          {/* Subtle architectural textile grid */}
          <div className="absolute inset-0 kalma-kinetic-grid opacity-35 pointer-events-none" />

          {/* Bottom Fabric Specifications */}
          <div className="text-center relative z-10 mt-2">
            <span className="text-[10px] sm:text-xs tracking-[0.26em] uppercase text-[#6f7e76]">
              500 GSM WAKAYAMA LOOPWHEEL · 3-LAYER SCHOELLER RIPSTOP
            </span>
          </div>

          {/* Bottom Telemetry Footer Bar */}
          <div className="relative z-10 w-full flex items-center justify-between text-[11px] text-[#55635c] tracking-widest uppercase">
            <span>DROP 04 · STRICT 300 UNIT RUN</span>
            <span className="hidden sm:inline">OSAKA // TOKYO // ZÜRICH</span>
            <span>STATUS: {stage === 'unlocked' || isSeparating ? 'CLEARED' : 'LOCKED'}</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
