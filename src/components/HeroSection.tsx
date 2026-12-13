import React, { useState, useRef } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { LATINA_BADDIE_TOP_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';
import { Currency, Product } from '../types';
import { formatCurrency } from '../utils/shopLogic';

interface HeroSectionProps {
  currency?: Currency;
  featuredProduct?: Product;
  onOpenFeaturedProduct?: () => void;
  onShopDrop: () => void;
  onViewLookbook: () => void;
  onOpenTracker?: () => void;
  onReplayIntro?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  currency = 'BDT',
  featuredProduct,
  onOpenFeaturedProduct,
  onShopDrop,
  onViewLookbook,
  onReplayIntro,
}) => {
  const [monochromeView, setMonochromeView] = useState(false);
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
      className="relative bg-transparent overflow-hidden py-12 sm:py-16 lg:py-20 border-b border-[#1a1a1a]"
    >
      {/* Subtle Horizontal Parallax Spec Line (Non-intrusive, strictly pinned at top edge) */}
      <motion.div
        style={{ y: fly1Y, opacity: fly1Opacity }}
        className="hidden lg:flex items-center justify-between max-w-[1200px] mx-auto px-8 pb-6 text-[11px] font-mono tracking-[0.14em] text-[#7a8b82] pointer-events-none select-none will-change-transform"
      >
        <span>23.8103° N · 90.4125° E · DHAKA ATELIER</span>
        <span>PATTERN 04 · 500 GSM ARCHIVE · COD ACROSS 64 ZILLAS</span>
      </motion.div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Clean Geometric Typographic Hierarchy */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {/* Kicker */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-[13px] uppercase tracking-[0.14em] font-mono text-[#8d9d94] mb-5">
              <span className="text-white font-semibold">Drop 04</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-[#74c69d]">Based in Bangladesh</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>Dhaka Atelier</span>
            </div>

            {/* Unified Architectural Headline */}
            <h1 className="font-display font-semibold text-[clamp(2.35rem,4.5vw,3.75rem)] tracking-[-0.025em] leading-[1.06] text-balance select-none">
              <span className="block text-white">Form Born in Shadow.</span>
              <span className="block text-[#9db0a6] font-medium mt-1">Forged in Matter.</span>
            </h1>

            {/* Body Copy */}
            <p className="mt-6 text-base sm:text-[17px] text-[#aeb8b2] leading-[1.68] max-w-[48ch] font-sans font-normal">
              Bangladesh-based technical streetwear crafted from 500 GSM loopwheel terry, Italian tactel rib, and 3-layer Schoeller ripstop — engineered in Dhaka with 64-Zilla Cash on Delivery, bKash, and Nagad.
            </p>

            {/* Action Pair */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => {
                  playTactileClick(340);
                  onShopDrop();
                }}
                className="btn-frosted-light rounded-xl h-12 px-6 font-mono text-xs sm:text-[13px] uppercase tracking-[0.12em] font-bold group cursor-pointer whitespace-nowrap"
              >
                <span>Shop Drop 04</span>
                <ArrowDownRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                onClick={() => {
                  playTactileClick();
                  onViewLookbook();
                }}
                className="btn-frosted rounded-xl h-12 px-5 font-mono text-xs sm:text-[13px] uppercase tracking-[0.12em] group cursor-pointer whitespace-nowrap"
              >
                <span>View Lookbook</span>
                <span className="text-xs text-emerald-300 font-mono transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </button>

              {onReplayIntro && (
                <button
                  onClick={() => {
                    playTactileClick(480);
                    onReplayIntro();
                  }}
                  className="text-xs font-mono uppercase tracking-[0.08em] text-[#88988f] hover:text-white transition-colors cursor-pointer py-2 px-2 flex items-center gap-1.5 whitespace-nowrap"
                  title="Replay opening cinematic sequence"
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-400/80" />
                  <span>Aperture Intro</span>
                </button>
              )}
            </div>

            {/* Symmetrical 3-Column Spec Row (No asymmetric vertical left lines) */}
            <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 sm:gap-8 font-mono">
              <div className="space-y-1">
                <span className="block text-white font-semibold text-base sm:text-lg tracking-tight tabular-nums leading-none">
                  500 GSM
                </span>
                <span className="block text-xs text-[#85938c]">Archival Loom</span>
              </div>
              <div className="space-y-1">
                <span className="block text-white font-semibold text-base sm:text-lg tracking-tight leading-none">
                  64 Zillas
                </span>
                <span className="block text-xs text-[#85938c]">Bangladesh COD</span>
              </div>
              <div className="space-y-1">
                <span className="block text-white font-semibold text-base sm:text-lg tracking-tight tabular-nums leading-none">
                  KALMA10
                </span>
                <span className="block text-xs text-[#85938c]">10% Off · Free &gt;৳30k</span>
              </div>
            </div>
          </div>

          {/* Right Column: Featured Drop Card */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto lg:ml-auto lg:mr-0 max-w-md lg:max-w-[480px] glossy-obsidian-card rounded-3xl p-3 group">
              {/* Top Calibrated Header */}
              <div className="flex items-center justify-between px-2 pb-2.5 text-[11px] font-mono text-[#8fa197] tracking-[0.14em] select-none">
                <span>NEW DROP · 09</span>
                <button
                  onClick={() => {
                    playTactileClick(460);
                    setMonochromeView((prev) => !prev);
                  }}
                  className="text-[#b8ccc2] hover:text-white transition-colors cursor-pointer uppercase"
                  title="Toggle pigment inspection view"
                >
                  {monochromeView ? 'DYE: MONO' : 'DYE: TRUE'}
                </button>
              </div>

              <div
                onClick={() => {
                  if (!onOpenFeaturedProduct) return;
                  playTactileClick(540);
                  onOpenFeaturedProduct();
                }}
                className={`relative overflow-hidden rounded-2xl bg-black aspect-square laser-scanner border border-white/10 ${
                  onOpenFeaturedProduct ? 'cursor-pointer' : ''
                }`}
              >
                <SafeImage
                  src={featuredProduct?.image || LATINA_BADDIE_TOP_IMAGE}
                  alt={featuredProduct?.name || 'Baddie Bhabhi Ka Top — New Drop Featured Piece'}
                  className={`w-full h-full object-cover object-center will-change-transform transition-[transform,filter] duration-700 ease-[cubic-bezier(0.22,1,0.3,1)] group-hover:scale-[1.03] ${
                    monochromeView
                      ? 'filter grayscale-[65%] contrast-[1.08]'
                      : 'filter grayscale-0 contrast-[1.04]'
                  }`}
                />

                {/* Initializing Laser Sweep on Mount */}
                <div className="absolute inset-x-0 h-0.5 bg-white/90 shadow-[0_0_12px_#fff] animate-modal-scan pointer-events-none" />

                {/* Single quiet Featured label */}
                <div className="absolute top-3.5 left-3.5 bg-black/72 backdrop-blur-md border border-emerald-400/40 rounded-lg px-2.5 py-1 font-mono text-[11px] text-emerald-200 tracking-wider uppercase">
                  New Drop
                </div>

                {/* Smoked obsidian glass caption bar */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/80 to-black/40 backdrop-blur-md border-t border-white/15 py-4 px-4.5 flex items-end justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <span className="block font-display font-semibold text-white text-lg tracking-tight truncate leading-snug">
                      {featuredProduct?.name || 'Baddie Bhabhi Ka Top'}
                    </span>
                    <span className="text-xs sm:text-[13px] text-[#bfd0c7] font-sans block truncate">
                      {featuredProduct?.tagline || 'Italian Tactel Rib · Emerald Contour Piping'}
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-mono space-y-0.5">
                    <span className="text-white font-semibold text-base sm:text-lg block tabular-nums leading-snug">
                      {formatCurrency(featuredProduct?.priceUSD ?? 140, currency)}
                    </span>
                    <span className="text-[11px] text-[#74c69d] uppercase tracking-wider block">
                      Tap to View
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
