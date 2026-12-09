import React from 'react';
import { ArrowDownRight, Radio } from 'lucide-react';
import { HERO_IMAGE } from '../data/products';
import { playTactileClick } from '../utils/audio';
import { ScrambleText } from './ScrambleText';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onShopDrop: () => void;
  onViewLookbook: () => void;
  onOpenTracker?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onShopDrop, onViewLookbook, onOpenTracker }) => {
  return (
    <section id="hero" className="relative min-h-[90vh] flex items-center bg-[#030303] tech-grid-pattern overflow-hidden pt-6 pb-16 lg:py-24 border-b border-[#1c1c1c]">
      
      {/* Subtle coordinate watermark bar */}
      <div className="absolute top-3 inset-x-0 hidden sm:flex items-center justify-between px-8 text-[9px] font-mono text-[#555555] tracking-widest uppercase pointer-events-none select-none">
        <div>TOKYO ATELIER · ARCHIVAL DIVISION</div>
        <div>35°39&apos;48&quot;N 139°41&apos;32&quot;E</div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full mt-4 sm:mt-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          
          {/* Left Column: Stark Editorial Typography */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-7 animate-fade-in">
            
            {/* Tech Kicker */}
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] font-mono text-[#888888]">
              <span className="text-white font-bold">
                <ScrambleText text="COLLECTION 04" />
              </span>
              <span className="text-[#333333]">/</span>
              <span>OBSIDIAN DIVISION</span>
              <span className="text-[#333333]">/</span>
              <span className="text-[#40916c]">TECHNICAL ATELIER</span>
            </div>

            {/* Display Headline */}
            <h1 className="font-display font-light sm:font-normal text-4xl sm:text-5xl lg:text-6xl tracking-[0.04em] text-white leading-[1.06] text-balance uppercase">
              Form Born <br />
              In Shadow. <br />
              <span className="italic font-serif font-light tracking-wider text-[#cccccc]">Forged in Matter.</span>
            </h1>

            {/* Prose description */}
            <p className="text-sm sm:text-base text-[#888888] leading-relaxed max-w-xl font-normal">
              An uncompromising technical wardrobe engineered from 500 GSM loopwheel terry, 3-layer Schoeller ripstop, and biometric articulation. Designed in silence for extreme environments.
            </p>

            {/* Architectural Frosted & Shutter Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => {
                  playTactileClick(340);
                  onShopDrop();
                }}
                className="btn-frosted-light px-6 py-3.5 font-mono text-xs uppercase tracking-[0.18em] font-bold group cursor-pointer whitespace-nowrap"
              >
                <span className="w-1.5 h-1.5 bg-black inline-block transition-transform group-hover:scale-125" />
                <span>ACQUIRE DROP 04</span>
                <ArrowDownRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </button>

              <button
                onClick={() => {
                  playTactileClick();
                  onViewLookbook();
                }}
                className="btn-frosted px-5 py-3.5 font-mono text-xs uppercase tracking-[0.18em] group cursor-pointer whitespace-nowrap"
              >
                <span>EXAMINE LOOKBOOK</span>
                <span className="text-[10px] text-emerald-300 font-mono transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
              </button>

              {onOpenTracker && (
                <button
                  onClick={() => {
                    playTactileClick();
                    onOpenTracker();
                  }}
                  className="btn-frosted px-4 py-3.5 font-mono text-[11px] uppercase tracking-[0.16em] group cursor-pointer whitespace-nowrap"
                  title="Track order status"
                >
                  <Radio className="w-3 h-3 text-[#40916c]" />
                  <span>TRACK ORDER</span>
                </button>
              )}
            </div>

            {/* Technical Spec Strip */}
            <div className="pt-8 border-t border-[#1a1a1a] grid grid-cols-3 gap-6 text-xs font-mono">
              <div className="pl-1 group transition-colors">
                <span className="block text-white font-bold text-sm tracking-wider tabular-nums">500 GSM</span>
                <span className="text-[10px] uppercase text-[#666666]">Wakayama Loom</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4 group transition-colors">
                <span className="block text-white font-bold text-sm tracking-wider">3-LAYER</span>
                <span className="text-[10px] uppercase text-[#666666]">Schoeller DWR</span>
              </div>
              <div className="border-l border-[#1f1f1f] pl-4 group transition-colors">
                <span className="block text-white font-bold text-sm tracking-wider tabular-nums">300 UNITS</span>
                <span className="text-[10px] uppercase text-[#666666]">Strict Allotment</span>
              </div>
            </div>

          </div>

          {/* Right Column: Hero Image with Laser Scanner & Frosted Overlay */}
          <div className="lg:col-span-6 relative animate-fade-in" style={{ animationDelay: '100ms' }}>
            <div className="relative mx-auto max-w-lg lg:max-w-none border border-[#222222] bg-[#080808] p-2 group hover:border-emerald-500/40 transition-colors">
              
              {/* Corner crosshairs for technical framing */}
              <span className="absolute -top-1.5 -left-1.5 text-white font-mono text-xs select-none">+</span>
              <span className="absolute -top-1.5 -right-1.5 text-white font-mono text-xs select-none">+</span>
              <span className="absolute -bottom-1.5 -left-1.5 text-white font-mono text-xs select-none">+</span>
              <span className="absolute -bottom-1.5 -right-1.5 text-white font-mono text-xs select-none">+</span>

              <div className="relative overflow-hidden bg-black aspect-[4/5] laser-scanner">
                <SafeImage
                  src={HERO_IMAGE}
                  alt="Kalma Collection 04 Campaign Model wearing the Vortex Modular Storm Parka"
                  className="w-full h-full object-cover object-center filter grayscale-[25%] contrast-[1.08] group-hover:scale-[1.03] transition-transform duration-700 ease-out"
                />

                {/* Boxy Tech Overlay Tag */}
                <div className="absolute top-4 left-4 bg-black/90 border border-[#333333] px-3 py-1.5 font-mono text-[10px] text-white tracking-widest uppercase flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-white inline-block animate-hud-blink" />
                  <span>DROP.04 // ITEM.01</span>
                </div>

                {/* Subtle Reticle Marker in Corner */}
                <div className="absolute top-4 right-4 text-white/40 font-mono text-[10px] select-none">
                  [ 104.22 // ARCHV ]
                </div>

                {/* Boxy Bottom Information Strip */}
                <div className="absolute bottom-0 inset-x-0 bg-black/95 border-t border-[#222222] p-4 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="block font-bold text-white text-sm uppercase tracking-wide">
                      Vortex Modular Storm Parka
                    </span>
                    <span className="text-[10px] text-[#777777] uppercase">
                      3-Layer Schoeller Micro-Ripstop · Osaka, JP
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-white font-bold text-sm block">$480.00</span>
                    <span className="text-[9px] text-emerald-400 uppercase font-bold tracking-wider">[ IN PRODUCTION ]</span>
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
