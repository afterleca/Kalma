import React, { useState, useRef } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { HERO_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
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
  const heroRef = useRef<HTMLElement>(null);

  // Kinetic scroll-linked parallax dispersal
  const { scrollY } = useScroll();

  // Floating elements that fly away in opposing directions when scrolling down
  const fly1Y = useTransform(scrollY, [0, 360], [0, -190]);
  const fly1X = useTransform(scrollY, [0, 360], [0, -95]);
  const fly1Opacity = useTransform(scrollY, [0, 260], [1, 0]);
  const fly1Rotate = useTransform(scrollY, [0, 360], [0, -18]);

  const fly2Y = useTransform(scrollY, [0, 360], [0, -230]);
  const fly2X = useTransform(scrollY, [0, 360], [0, 115]);
  const fly2Opacity = useTransform(scrollY, [0, 280], [1, 0]);
  const fly2Rotate = useTransform(scrollY, [0, 360], [0, 24]);

  const fly3Y = useTransform(scrollY, [0, 360], [0, -140]);
  const fly3X = useTransform(scrollY, [0, 360], [0, -70]);
  const fly3Opacity = useTransform(scrollY, [0, 240], [1, 0]);
  const fly3Scale = useTransform(scrollY, [0, 360], [1, 0.6]);

  const fly4Y = useTransform(scrollY, [0, 360], [0, -270]);
  const fly4X = useTransform(scrollY, [0, 360], [0, 100]);
  const fly4Opacity = useTransform(scrollY, [0, 300], [1, 0]);
  const fly4Rotate = useTransform(scrollY, [0, 360], [0, -30]);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative bg-transparent overflow-hidden py-10 sm:py-12 lg:py-14 border-b border-[#1a1a1a]"
    >
      {/* Floating Kinetic Technical Drafting Badges (Disperse & fly away on scroll down) */}
      <div className="absolute inset-0 pointer-events-none max-w-[1200px] mx-auto px-4 sm:px-8 z-20">
        {/* Floating Element 1: Coordinates Chip (Flies Top-Left) */}
        <motion.div
          style={{ y: fly1Y, x: fly1X, opacity: fly1Opacity, rotate: fly1Rotate }}
          className="hidden sm:inline-flex items-center gap-2 py-1 px-3 rounded-sm border border-[#23332a] bg-[#060a08]/90 backdrop-blur-md text-[10px] font-mono text-[#7ea88f] shadow-[0_4px_24px_rgba(0,0,0,0.6)] absolute top-4 left-6"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>35.6762° N · 139.6503° E</span>
          <span className="text-[#3b4b42]">|</span>
          <span className="text-white font-medium">TOKYO ATELIER</span>
        </motion.div>

        {/* Floating Element 2: Pattern Spec Token (Flies Top-Right) */}
        <motion.div
          style={{ y: fly2Y, x: fly2X, opacity: fly2Opacity, rotate: fly2Rotate }}
          className="hidden lg:inline-flex items-center gap-2 py-1.5 px-3.5 border border-white/20 bg-black/90 backdrop-blur-md text-[10px] font-mono text-[#d6dfda] shadow-[0_8px_32px_rgba(0,0,0,0.7)] absolute top-6 right-1/3"
        >
          <span className="text-emerald-400 font-bold">◇</span>
          <span>PATTERN // 04</span>
          <span className="text-white/30">·</span>
          <span className="text-white font-semibold">500 GSM WAKAYAMA</span>
        </motion.div>

        {/* Floating Element 3: Seam Caliper Spec (Flies Down-Left) */}
        <motion.div
          style={{ y: fly3Y, x: fly3X, opacity: fly3Opacity, scale: fly3Scale }}
          className="hidden md:inline-flex items-center gap-2 text-[10px] font-mono text-[#74877e] border-l-2 border-emerald-500/60 pl-3 py-1 absolute bottom-6 left-8"
        >
          <span>∠ 45° ARTICULATED SLEEVE SEAM</span>
          <span className="text-[#36423c]">//</span>
          <span className="text-[#c1ccc6]">SCHOELLER 3-LAYER</span>
        </motion.div>

        {/* Floating Element 4: DWR Level Reticle (Flies Up-Right) */}
        <motion.div
          style={{ y: fly4Y, x: fly4X, opacity: fly4Opacity, rotate: fly4Rotate }}
          className="hidden lg:inline-flex items-center gap-2 py-1 px-3 bg-[#070b09]/95 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 shadow-[0_6px_28px_rgba(116,198,157,0.15)] absolute top-2 right-12"
        >
          <span className="w-1.5 h-1.5 bg-emerald-400 rotate-45" />
          <span>OPTICAL SPECIMEN: DWR LEVEL 5</span>
        </motion.div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Rock-Solid Editorial Typography (No moving AI headlines) */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            {/* Kicker with Atelier Coordinates */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.18em] font-mono text-[#888888]">
              <span className="text-white font-bold">
                Collection 04
              </span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span className="text-[#74c69d]">Tokyo Atelier</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Obsidian Division</span>
            </div>

            {/* Solid Brutalist Headline (Completely Stable, Authoritative & Non-Moving) */}
            <div className="space-y-1 select-none">
              <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-[3.5rem] tracking-tight text-white leading-[1.06] text-balance">
                Form Born in Shadow.
              </h1>
              <span className="block font-serif italic font-normal text-3xl sm:text-4xl lg:text-[3.1rem] text-[#cfd8d3]">
                Forged in Matter.
              </span>
            </div>

            {/* Sub-paragraph */}
            <p className="text-[15px] sm:text-base text-[#a3a3a3] leading-relaxed max-w-lg font-sans font-normal">
              Technical outerwear and heavyweight staples crafted from 500 GSM Wakayama loopwheel terry, 3-layer Schoeller ripstop, and articulated seam geometry.
            </p>

            {/* Primary & Secondary Action Pair */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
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
            </div>

            {/* Aligned 3-Column Spec Strip */}
            <div className="pt-6 border-t border-[#1f1f1f] grid grid-cols-3 gap-5 font-mono">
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
            </div>
          </div>

          {/* Right Column: Calibrated Pattern-Plate Hero Showcase */}
          <div className="lg:col-span-6">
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
          </div>
        </div>
      </div>
    </section>
  );
};
