import React, { useState } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { HERO_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
import { ScrambleText } from './ScrambleText';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onShopDrop: () => void;
  onViewLookbook: () => void;
  onOpenTracker?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onShopDrop, onViewLookbook }) => {
  const [monochromeView, setMonochromeView] = useState(true);

  return (
    <section
      id="hero"
      className="relative bg-transparent overflow-hidden py-10 sm:py-12 lg:py-14 border-b border-[#1a1a1a]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Balanced Editorial Hierarchy */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 animate-fade-in">
            <div className="flex flex-wrap items-center gap-2.5 text-xs uppercase tracking-[0.18em] font-mono text-[#888888]">
              <span className="text-white font-bold">
                <ScrambleText text="Collection 04" />
              </span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span className="text-[#74c69d]">Tokyo Atelier</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Obsidian Division</span>
            </div>

            <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-[3.5rem] tracking-tight text-white leading-[1.06] text-balance">
              Form Born in Shadow.{' '}
              <span className="block font-serif italic font-normal text-[#cfd8d3] mt-1">
                Forged in Matter.
              </span>
            </h1>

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
          <div className="lg:col-span-6 animate-fade-in" style={{ animationDelay: '80ms' }}>
            <div className="relative mx-auto max-w-md lg:max-w-[500px] border border-[#242424] bg-[#060707]/90 backdrop-blur-sm p-2 group hover:border-emerald-400/45 transition-colors">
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
                  className={`w-full h-full object-cover object-center transition-all duration-700 ease-out group-hover:scale-[1.03] ${
                    monochromeView
                      ? 'filter grayscale-[65%] contrast-[1.08]'
                      : 'filter grayscale-0 contrast-[1.04]'
                  }`}
                />

                {/* Top quiet label */}
                <div className="absolute top-3.5 left-3.5 bg-black/80 backdrop-blur-md border border-white/15 px-3 py-1 font-mono text-[11px] text-[#e5e5e5] tracking-wider uppercase">
                  Drop 04 · Featured Piece
                </div>

                {/* Crisp solid scrim caption bar */}
                <div className="absolute bottom-0 inset-x-0 bg-black/85 backdrop-blur-md border-t border-white/10 py-3.5 px-4 flex items-end justify-between gap-4">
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
