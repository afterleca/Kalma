import React, { useState } from 'react';
import { ArrowDownRight, Compass, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { HERO_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
import { ScrambleText } from './ScrambleText';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onShopDrop: () => void;
  onViewLookbook: () => void;
  onOpenTracker?: () => void;
  onReplayIntro?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onShopDrop,
  onViewLookbook,
  onReplayIntro,
}) => {
  const [monochromeView, setMonochromeView] = useState(true);

  return (
    <section
      id="hero"
      className="relative bg-transparent overflow-hidden py-10 sm:py-12 lg:py-14 border-b border-[#1a1a1a]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Balanced Editorial Staggered Hierarchy */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            {/* Kicker with Atelier Coordinates */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.18em] font-mono text-[#888888]"
            >
              <span className="text-white font-bold">
                <ScrambleText text="Collection 04" />
              </span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span className="text-[#74c69d]">Tokyo Atelier</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Obsidian Division</span>
            </motion.div>

            {/* Masked Kinetic Headline Reveal */}
            <div className="space-y-1">
              <div className="overflow-hidden">
                <motion.h1
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
                  className="font-display font-semibold text-4xl sm:text-5xl lg:text-[3.5rem] tracking-tight text-white leading-[1.06] text-balance"
                >
                  Form Born in Shadow.
                </motion.h1>
              </div>
              <div className="overflow-hidden">
                <motion.span
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
                  className="block font-serif italic font-normal text-3xl sm:text-4xl lg:text-[3.1rem] text-[#cfd8d3]"
                >
                  Forged in Matter.
                </motion.span>
              </div>
            </div>

            {/* Sub-paragraph */}
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="text-[15px] sm:text-base text-[#a3a3a3] leading-relaxed max-w-lg font-sans font-normal"
            >
              Technical outerwear and heavyweight staples crafted from 500 GSM Wakayama loopwheel terry, 3-layer Schoeller ripstop, and articulated seam geometry.
            </motion.p>

            {/* Primary & Secondary Action Pair */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                onClick={() => {
                  playTactileClick(340);
                  onShopDrop();
                }}
                className="btn-frosted-light h-11 px-6 font-mono text-xs uppercase tracking-[0.16em] font-bold group cursor-pointer whitespace-nowrap"
              >
                <span>Shop Drop 04</span>
                <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                onClick={() => {
                  playTactileClick();
                  onViewLookbook();
                }}
                className="btn-frosted h-11 px-5 font-mono text-xs uppercase tracking-[0.16em] group cursor-pointer whitespace-nowrap"
              >
                <span>View Lookbook</span>
                <span className="text-[11px] text-emerald-300 font-mono transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </button>

              {onReplayIntro && (
                <button
                  onClick={() => {
                    playTactileClick(480);
                    onReplayIntro();
                  }}
                  className="text-[11px] font-mono uppercase text-[#77857d] hover:text-white transition-colors cursor-pointer py-1.5 px-2 flex items-center gap-1.5"
                  title="Replay opening cinematic sequence"
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-400/80" />
                  <span>Aperture Intro</span>
                </button>
              )}
            </motion.div>

            {/* Aligned 3-Column Spec Strip with Sequential Stagger */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.65 }}
              className="pt-6 border-t border-[#1f1f1f] grid grid-cols-3 gap-5 font-mono"
            >
              <div>
                <span className="block text-white font-bold text-sm sm:text-base tracking-tight tabular-nums">
                  500 GSM
                </span>
                <span className="text-[11px] text-[#7a7a7a]">Wakayama Loom</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4">
                <span className="block text-white font-bold text-sm sm:text-base tracking-tight">
                  3-Layer
                </span>
                <span className="text-[11px] text-[#7a7a7a]">Schoeller DWR</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4">
                <span className="block text-white font-bold text-sm sm:text-base tracking-tight tabular-nums">
                  300 Units
                </span>
                <span className="text-[11px] text-[#7a7a7a]">Strict Allotment</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Calibrated Pattern-Plate Hero Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="lg:col-span-6"
          >
            <div className="relative mx-auto max-w-md lg:max-w-[500px] border border-[#242424] bg-[#060707]/95 p-2 group hover:border-emerald-400/45 transition-colors">
              {/* Corner Calibration Accents */}
              <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t border-l border-white/40 pointer-events-none" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t border-r border-white/40 pointer-events-none" />
              <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b border-l border-white/40 pointer-events-none" />
              <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b border-r border-white/40 pointer-events-none" />

              {/* Top Calibrated Garment Pattern Ruler */}
              <div className="flex items-center justify-between px-2 pb-1.5 text-[9px] font-mono text-[#6a756f] tracking-widest select-none">
                <span>SCALE 1:10</span>
                <span className="hidden sm:inline tracking-[0.35em]">| · | · | · | · |</span>
                <button
                  onClick={() => {
                    playTactileClick(460);
                    setMonochromeView((prev) => !prev);
                  }}
                  className="text-[#9bb0a5] hover:text-white transition-colors cursor-pointer uppercase"
                  title="Toggle pigment inspection view"
                >
                  {monochromeView ? 'DYE: MONO' : 'DYE: TRUE'}
                </button>
              </div>

              <div className="relative overflow-hidden bg-black aspect-[4/4] max-h-[500px] laser-scanner">
                <SafeImage
                  src={HERO_IMAGE}
                  alt="Kalma Collection 04 Campaign Model wearing the Vortex Modular Storm Parka"
                  className={`w-full h-full object-cover object-center will-change-transform transition-all duration-700 ease-out group-hover:scale-[1.03] ${
                    monochromeView
                      ? 'filter grayscale-[65%] contrast-[1.08]'
                      : 'filter grayscale-0 contrast-[1.04]'
                  }`}
                />

                {/* Initializing Laser Sweep on Mount */}
                <div className="absolute inset-x-0 h-0.5 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />

                {/* Top quiet label */}
                <div className="absolute top-3.5 left-3.5 bg-black/85 border border-white/15 px-3 py-1 font-mono text-[11px] text-[#e5e5e5] tracking-wider uppercase">
                  Drop 04 · Featured Piece
                </div>

                {/* Crisp solid scrim caption bar */}
                <div className="absolute bottom-0 inset-x-0 bg-black/90 border-t border-white/10 py-3.5 px-4 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <span className="block font-display font-semibold text-white text-sm sm:text-base truncate">
                      Vortex Modular Storm Parka
                    </span>
                    <span className="text-xs text-[#a8b3ad] font-sans block truncate">
                      3-Layer Schoeller Ripstop · Osaka, Japan
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="text-white font-bold text-sm sm:text-base block tabular-nums">
                      $480.00
                    </span>
                    <span className="text-[10px] text-[#74c69d] uppercase tracking-wider">
                      In Production
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
