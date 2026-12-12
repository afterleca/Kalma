import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { playIntroApertureSound } from '../utils/audio';

interface AtelierIntroSequenceProps {
  onComplete: () => void;
  isOpen: boolean;
}

export const AtelierIntroSequence: React.FC<AtelierIntroSequenceProps> = ({
  onComplete,
  isOpen,
}) => {
  const [stage, setStage] = useState<'calibrating' | 'ready' | 'opening'>('calibrating');

  useEffect(() => {
    if (!isOpen) return;

    // Respect reduced motion
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }

    setStage('calibrating');

    const soundTimer = setTimeout(() => {
      playIntroApertureSound();
    }, 150);

    const readyTimer = setTimeout(() => {
      setStage('ready');
    }, 900);

    const openTimer = setTimeout(() => {
      setStage('opening');
    }, 1600);

    const doneTimer = setTimeout(() => {
      onComplete();
    }, 2450);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(soundTimer);
      clearTimeout(readyTimer);
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onComplete]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 overflow-hidden pointer-events-auto select-none font-mono"
        onClick={() => onComplete()}
        role="dialog"
        aria-label="Atelier opening sequence"
      >
        {/* Top Shutter Curtain */}
        <motion.div
          initial={{ y: '0%' }}
          animate={stage === 'opening' ? { y: '-102%' } : { y: '0%' }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 top-0 h-1/2 bg-[#050606] border-b border-[#282828] z-30 flex flex-col justify-end items-center pb-8 will-change-transform"
        >
          {/* Subtle background grid on shutter */}
          <div className="absolute inset-0 kalma-kinetic-grid opacity-30 pointer-events-none" />

          {/* Top telemetry bar */}
          <div className="absolute top-6 inset-x-6 sm:inset-x-10 flex items-center justify-between text-[11px] text-[#6f7e76] tracking-widest uppercase">
            <span>KALMA · APERTURE 04</span>
            <span className="hidden sm:inline">35.6762° N · 139.6503° E</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onComplete();
              }}
              className="text-[#999999] hover:text-white transition-colors cursor-pointer"
            >
              [ SKIP / ESC ]
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="text-center relative z-10"
          >
            <div className="text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#7ea88f] mb-2 font-medium">
              Architectural Division
            </div>
          </motion.div>
        </motion.div>

        {/* Center Focal Stage: The Brand Reveal */}
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={
              stage === 'opening'
                ? { opacity: 0, scale: 1.15, filter: 'blur(8px)' }
                : { opacity: 1, scale: 1, filter: 'blur(0px)' }
            }
            transition={{
              duration: stage === 'opening' ? 0.45 : 0.8,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="flex flex-col items-center text-center px-4"
          >
            {/* Precision Optical Crosshair */}
            <div className="relative mb-6">
              <div className="w-12 h-12 border border-white/20 rounded-full flex items-center justify-center">
                <div className="w-2 h-2 bg-[#74c69d] rotate-45 shadow-[0_0_12px_#74c69d]" />
              </div>
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] text-[#6b7b72] tracking-widest">
                04
              </span>
            </div>

            {/* Expanding Brand Monolith Title */}
            <motion.h1
              initial={{ letterSpacing: '0.12em', opacity: 0.4 }}
              animate={{ letterSpacing: '0.36em', opacity: 1 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="font-display font-bold text-5xl sm:text-7xl lg:text-8xl text-white tracking-[0.36em] leading-none mb-4 pl-4"
            >
              KALMA
            </motion.h1>

            {/* Calibrated Optical Scanline Beam */}
            <div className="relative w-64 sm:w-96 h-0.5 bg-white/15 overflow-hidden my-3">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                className="w-1/2 h-full bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_12px_#fff]"
              />
            </div>

            {/* Dynamic Status Readout */}
            <div className="text-[11px] sm:text-xs text-[#b0beba] tracking-widest uppercase mt-2">
              {stage === 'calibrating' && '[ CALIBRATING TEXTILE GEOMETRY ]'}
              {stage === 'ready' && '[ ATELIER APERTURE UNLOCKED ]'}
              {stage === 'opening' && '[ ENTERING SHOWROOM ]'}
            </div>
          </motion.div>
        </div>

        {/* Bottom Shutter Curtain */}
        <motion.div
          initial={{ y: '0%' }}
          animate={stage === 'opening' ? { y: '102%' } : { y: '0%' }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-x-0 bottom-0 h-1/2 bg-[#050606] border-t border-[#282828] z-30 flex flex-col justify-start items-center pt-8 will-change-transform"
        >
          {/* Subtle background grid on shutter */}
          <div className="absolute inset-0 kalma-kinetic-grid opacity-30 pointer-events-none" />

          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="text-center relative z-10"
          >
            <div className="text-[10px] sm:text-xs tracking-[0.25em] uppercase text-[#6f7e76]">
              500 GSM Wakayama Fleece · 3-Layer Schoeller
            </div>
          </motion.div>

          <div className="absolute bottom-6 inset-x-6 sm:inset-x-10 flex items-center justify-between text-[11px] text-[#55635c] tracking-widest uppercase">
            <span>DROP 04 · STRICT ALLOTMENT</span>
            <span>TOKYO // OSAKA // ZÜRICH</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
