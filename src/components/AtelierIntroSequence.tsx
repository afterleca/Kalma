import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { playIntroApertureSound, playApertureShutterReleaseSound } from '../utils/audio';

interface AtelierIntroSequenceProps {
  onComplete: () => void;
  isOpen: boolean;
}

type SequencePhase = 'reveal' | 'crest' | 'parting';

export const AtelierIntroSequence: React.FC<AtelierIntroSequenceProps> = ({
  onComplete,
  isOpen,
}) => {
  const [phase, setPhase] = useState<SequencePhase>('reveal');
  const [isFastSkip, setIsFastSkip] = useState(false);

  // Keep latest callback ref so parent state updates (e.g. Firebase auth) never reset timers
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const timersRef = useRef<number[]>([]);
  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const triggerSkip = useCallback(() => {
    clearAllTimers();
    setIsFastSkip(true);
    setPhase('parting');
    playApertureShutterReleaseSound();

    const finishId = window.setTimeout(() => {
      onCompleteRef.current();
    }, 520);
    timersRef.current.push(finishId);
  }, [clearAllTimers]);

  useEffect(() => {
    if (!isOpen) {
      clearAllTimers();
      return;
    }

    // Respect user's reduced-motion preference immediately
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      onCompleteRef.current();
      return;
    }

    setPhase('reveal');
    setIsFastSkip(false);

    const tSound = window.setTimeout(() => {
      playIntroApertureSound();
    }, 100);

    const tCrest = window.setTimeout(() => {
      setPhase('crest');
      playApertureShutterReleaseSound();
    }, 1050);

    const tPart = window.setTimeout(() => {
      setPhase('parting');
    }, 1450);

    const tDone = window.setTimeout(() => {
      onCompleteRef.current();
    }, 2350);

    timersRef.current = [tSound, tCrest, tPart, tDone];

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerSkip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearAllTimers();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, clearAllTimers, triggerSkip]);

  const isParting = phase === 'parting';
  const curtainDuration = isFastSkip ? 0.48 : 0.86;
  const curtainEase: [number, number, number, number] = [0.76, 0, 0.24, 1];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="kalma-atelier-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className={`fixed inset-0 z-50 overflow-hidden select-none font-mono ${
            isParting ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
          }`}
          onClick={triggerSkip}
          role="dialog"
          aria-modal="true"
          aria-label="Kalma collection opening curtain"
        >
          {/* Top Obsidian Shutter Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={isParting ? { y: '-100%' } : { y: '0%' }}
            transition={{ duration: curtainDuration, ease: curtainEase }}
            className="absolute inset-x-0 top-0 h-1/2 bg-[#040505] border-b border-white/15 z-30 flex flex-col justify-between px-5 sm:px-10 pt-6 pb-8 will-change-transform shadow-[0_24px_60px_rgba(0,0,0,0.95)]"
          >
            {/* Architectural micro-grid backdrop */}
            <div className="absolute inset-0 kalma-kinetic-grid opacity-30 pointer-events-none" />

            {/* Top Editorial Metadata Row */}
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={isParting ? { opacity: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-[1200px] mx-auto flex items-center justify-between text-[11px] text-[#73847b] tracking-[0.2em]"
            >
              <span>Collection 04</span>
              <span className="hidden sm:inline text-[#74c69d]">Based in Bangladesh · Dhaka Atelier</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerSkip();
                }}
                className="text-[#a0b0a8] hover:text-white transition-colors cursor-pointer py-1 px-2 -mr-2"
              >
                Skip · Esc
              </button>
            </motion.div>

            {/* Bottom Seam Spec */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={isParting ? { opacity: 0 } : { opacity: 0.72 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative z-10 text-center text-[10px] tracking-[0.26em] uppercase text-[#7ea88f]"
            >
              Archival Outerwear · Based in Bangladesh
            </motion.div>
          </motion.div>

          {/* Bottom Obsidian Shutter Panel */}
          <motion.div
            initial={{ y: '0%' }}
            animate={isParting ? { y: '100%' } : { y: '0%' }}
            transition={{ duration: curtainDuration, ease: curtainEase }}
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#040505] border-t border-white/15 z-30 flex flex-col justify-between px-5 sm:px-10 pt-8 pb-6 will-change-transform shadow-[0_-24px_60px_rgba(0,0,0,0.95)]"
          >
            {/* Architectural micro-grid backdrop */}
            <div className="absolute inset-0 kalma-kinetic-grid opacity-30 pointer-events-none" />

            {/* Top Seam Spec */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={isParting ? { opacity: 0 } : { opacity: 0.72 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative z-10 text-center text-[10px] tracking-[0.22em] uppercase text-[#7ea88f]"
            >
              64-Zilla Dispatch · Cash on Delivery · bKash &amp; Nagad
            </motion.div>

            {/* Bottom Coordinates Row */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={isParting ? { opacity: 0 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-[1200px] mx-auto flex items-center justify-between text-[11px] text-[#6d8076] tracking-[0.18em]"
            >
              <span>23.8103° N · 90.4125° E</span>
              <span className="hidden sm:inline">Dhaka · Chattogram · Sylhet</span>
              <span>Bangladesh</span>
            </motion.div>
          </motion.div>

          {/* Center Horizon Seam Glow & Monolith Logotype */}
          <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none px-4">
            {/* Soft Ambient Obsidian/Jade Radial Aura */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={
                isParting
                  ? { opacity: 0, scale: 1.25 }
                  : phase === 'crest'
                  ? { opacity: 0.42, scale: 1.08 }
                  : { opacity: 0.28, scale: 1 }
              }
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-[340px] sm:w-[540px] h-[200px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(116,198,157,0.22)_0%,rgba(16,42,31,0.08)_45%,transparent_75%)] will-change-transform"
            />

            {/* Symmetric Luminous Horizon Seam Line */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={
                isParting
                  ? { scaleX: 1.15, opacity: 0 }
                  : phase === 'crest'
                  ? { scaleX: 1, opacity: 1 }
                  : { scaleX: 0.85, opacity: 0.5 }
              }
              transition={{
                duration: isParting ? 0.32 : 0.75,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent shadow-[0_0_18px_rgba(255,255,255,0.6)] will-change-transform"
            />

            {/* Framed Logotype Stage */}
            <motion.div
              initial={{ opacity: 1 }}
              animate={
                isParting
                  ? { opacity: 0, scale: 1.05, y: -10 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              transition={{ duration: isFastSkip ? 0.2 : 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="relative px-8 sm:px-14 py-8 sm:py-10 flex flex-col items-center text-center bg-[#040505]/95 will-change-transform"
            >
              {/* Architectural Corner Registration Marks */}
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l border-white/40"
              />
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-white/40"
              />
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-white/40"
              />
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-white/40"
              />

              {/* Brand Crest Reveal */}
              <motion.div
                initial={{ opacity: 0, scale: 0.84, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="mb-3 sm:mb-4 will-change-transform"
              >
                <img
                  src="/assets/aistudio/1797133209992_7581f070.png"
                  alt="Kalma KA crest"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-24 sm:h-24 object-contain drop-shadow-[0_0_24px_rgba(0,255,213,0.18)]"
                />
              </motion.div>

              {/* Masked Monolith Title Rise */}
              <div className="overflow-hidden py-1">
                <motion.h1
                  initial={{ y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.78, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display font-semibold text-4xl sm:text-6xl lg:text-7xl text-white tracking-[0.38em] pl-[0.38em] leading-none will-change-transform"
                >
                  KALMA
                </motion.h1>
              </div>

              {/* Hairline Divider & Serif Editorial Subtitle */}
              <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="w-16 h-[1px] bg-emerald-400/50 my-4"
              />

              <div className="overflow-hidden">
                <motion.p
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="font-serif italic text-base sm:text-lg text-[#cfd8d3] tracking-wide"
                >
                  Form Born in Shadow · Forged in Matter
                </motion.p>
              </div>
              <motion.span
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2.5 text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#74c69d] font-mono"
              >
                Dhaka Studio · Based in Bangladesh
              </motion.span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
