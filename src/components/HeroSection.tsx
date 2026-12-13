import React, { useState, useRef } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { HERO_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';
import { Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';

interface HeroSectionProps {
  currency?: Currency;
  onShopDrop: () => void;
  onViewLookbook: () => void;
  onOpenTracker?: () => void;
  onReplayIntro?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  currency = 'BDT',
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
          className="hidden sm:inline-flex items-center gap-2 py-1.5 px-3.5 rounded-xl glossy-obsidian-card text-[10px] font-mono text-[#9bb8a7] absolute top-4 left-6 will-change-transform"
        >
          <span>23.8103° N · 90.4125° E</span>
          <span className="text-white/25">·</span>
          <span className="text-white font-medium">Dhaka, Bangladesh</span>
        </motion.div>

        {/* Floating Element 2: Pattern Spec Token (Flies Top-Right) */}
        <motion.div
          style={{ y: fly2Y, x: fly2X, opacity: fly2Opacity, rotate: fly2Rotate }}
          className="hidden lg:inline-flex items-center gap-2 py-1.5 px-3.5 rounded-xl glossy-obsidian-card text-[10px] font-mono text-[#d6dfda] absolute top-6 right-1/3 will-change-transform"
        >
          <span>Pattern 04</span>
          <span className="text-white/30">·</span>
          <span className="text-white font-semibold">500 GSM Loopwheel</span>
        </motion.div>

        {/* Floating Element 3: Seam Caliper Spec (Flies Down-Left) */}
        <motion.div
          style={{ y: fly3Y, x: fly3X, opacity: fly3Opacity, scale: fly3Scale }}
          className="hidden md:inline-flex items-center gap-2 text-[10px] font-mono text-[#8da397] py-1.5 px-3.5 rounded-xl glossy-obsidian-card absolute bottom-6 left-8 will-change-transform"
        >
          <span>64-Zilla Cash on Delivery</span>
          <span className="text-white/25">·</span>
          <span className="text-[#dce5e0]">bKash · Nagad · Rocket</span>
        </motion.div>

        {/* Floating Element 4: Bangladesh Origin Tag (Flies Up-Right) */}
        <motion.div
          style={{ y: fly4Y, x: fly4X, opacity: fly4Opacity, rotate: fly4Rotate }}
          className="hidden lg:inline-flex items-center gap-2 py-1.5 px-3.5 rounded-xl glossy-obsidian-card border-emerald-400/35 text-[10px] font-mono text-emerald-300 absolute top-2 right-12 will-change-transform"
        >
          <span>Based in Bangladesh · Free &gt; ৳30k</span>
        </motion.div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Rock-Solid Editorial Typography (No moving AI headlines) */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            {/* Kicker with Bangladesh Origin */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.18em] font-mono text-[#888888]">
              <span className="text-white font-bold">
                Collection 04
              </span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span className="text-[#74c69d]">Based in Bangladesh</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Dhaka Atelier</span>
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
              Bangladesh-based technical streetwear crafted from 500 GSM loopwheel terry and 3-layer Schoeller ripstop — engineered in Dhaka with 64-Zilla Cash on Delivery, bKash, and Nagad.
            </p>

            {/* Primary & Secondary Action Pair */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => {
                  playTactileClick(340);
                  onShopDrop();
                }}
                className="btn-frosted-light rounded-xl h-11 px-6 font-mono text-xs uppercase tracking-[0.16em] font-bold group cursor-pointer whitespace-nowrap"
              >
                <span>Shop Drop 04</span>
                <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                onClick={() => {
                  playTactileClick();
                  onViewLookbook();
                }}
                className="btn-frosted rounded-xl h-11 px-5 font-mono text-xs uppercase tracking-[0.16em] group cursor-pointer whitespace-nowrap"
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
                <span className="text-[11px] text-[#7a7a7a]">Archival Loom</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4">
                <span className="block text-white font-bold text-sm sm:text-base tracking-tight">
                  64 Zillas
                </span>
                <span className="text-[11px] text-[#7a7a7a]">Bangladesh COD</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4">
                <span className="block text-white font-bold text-sm sm:text-base tracking-tight tabular-nums">
                  KALMA10
                </span>
                <span className="text-[11px] text-[#7a7a7a]">10% Off · Free &gt;৳30k</span>
              </div>
            </div>
          </div>

          {/* Right Column: Glossy Obsidian Pattern-Plate Hero Showcase */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-md lg:max-w-[500px] glossy-obsidian-card rounded-3xl p-2.5 group">
              {/* Top Calibrated Garment Pattern Ruler */}
              <div className="flex items-center justify-between px-2.5 pb-2 text-[9px] font-mono text-[#7c8c84] tracking-widest select-none">
                <span>SCALE 1:10</span>
                <span className="hidden sm:inline tracking-[0.35em]">| · | · | · | · |</span>
                <button
                  onClick={() => {
                    playTactileClick(460);
                    setMonochromeView((prev) => !prev);
                  }}
                  className="text-[#a5bab0] hover:text-white transition-colors cursor-pointer uppercase"
                  title="Toggle pigment inspection view"
                >
                  {monochromeView ? 'DYE: MONO' : 'DYE: TRUE'}
                </button>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-black aspect-[4/4] max-h-[500px] laser-scanner border border-white/10">
                <SafeImage
                  src={HERO_IMAGE}
                  alt="Kalma Collection 04 Campaign Model wearing the Vortex Modular Storm Parka"
                  className={`w-full h-full object-cover object-center will-change-transform transition-[transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.3,1)] group-hover:scale-[1.03] ${
                    monochromeView
                      ? 'filter grayscale-[65%] contrast-[1.08]'
                      : 'filter grayscale-0 contrast-[1.04]'
                  }`}
                />

                {/* Initializing Laser Sweep on Mount */}
                <div className="absolute inset-x-0 h-0.5 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />

                {/* Top quiet glossy label */}
                <div className="absolute top-3.5 left-3.5 bg-black/60 backdrop-blur-md border border-white/20 rounded-lg px-3 py-1 font-mono text-[11px] text-[#eef2ef] tracking-wider uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                  Drop 04 · Featured Piece
                </div>

                {/* Smoked obsidian glass caption bar */}
                <div className="absolute bottom-0 inset-x-0 bg-black/68 backdrop-blur-xl border-t border-white/15 py-3.5 px-4 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <span className="block font-display font-semibold text-white text-sm sm:text-base truncate">
                      Vortex Modular Storm Parka
                    </span>
                    <span className="text-xs text-[#b5c2bb] font-sans block truncate">
                      Dhaka Studio · 3-Layer Schoeller Ripstop
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-mono">
                    <span className="text-white font-bold text-sm sm:text-base block tabular-nums">
                      {formatCurrency(480, currency)}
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
