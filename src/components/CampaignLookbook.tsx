import React, { useState } from 'react';
import { Eye, Plus, ArrowUpRight, Crosshair, Radio } from 'lucide-react';
import { LOOKBOOK_IMAGE, LOOKBOOK_HOTSPOTS } from '../data/products';
import { Product, Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface CampaignLookbookProps {
  products: Product[];
  currency: Currency;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const CampaignLookbook: React.FC<CampaignLookbookProps> = ({
  products,
  currency,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>('spot-1');

  const activeHotspot = LOOKBOOK_HOTSPOTS.find(h => h.id === activeHotspotId);
  const activeProduct = activeHotspot ? products.find(p => p.id === activeHotspot.productId) : null;

  return (
    <section id="lookbook" className="py-20 lg:py-28 bg-[#030303] border-b border-[#1c1c1c]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#888888] mb-2">
              <Crosshair className="w-3.5 h-3.5 text-white animate-spin-reticle" />
              <span>INTERACTIVE CAMPAIGN DOSSIER</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-light sm:font-normal text-white tracking-wider uppercase">
              Campaign 04: Silence & Void
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#888888] font-mono uppercase max-w-md leading-relaxed">
            Select technical coordinate targets on models to isolate garments, verify textile densities, and inspect biometric cut specs.
          </p>
        </div>

        {/* Editorial Canvas with Boxy Framing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Main Visual Frame */}
          <div className="lg:col-span-8 relative border border-[#222222] bg-black p-2">
            
            {/* Corner crosshairs */}
            <span className="absolute -top-1.5 -left-1.5 text-white font-mono text-xs select-none">+</span>
            <span className="absolute -top-1.5 -right-1.5 text-white font-mono text-xs select-none">+</span>
            <span className="absolute -bottom-1.5 -left-1.5 text-white font-mono text-xs select-none">+</span>
            <span className="absolute -bottom-1.5 -right-1.5 text-white font-mono text-xs select-none">+</span>

            <div className="relative overflow-hidden aspect-[4/5] bg-black">
              <SafeImage
                src={LOOKBOOK_IMAGE}
                alt="Kalma Campaign 04 Models in brutalist space"
                className="w-full h-full object-cover object-center filter grayscale-[30%] contrast-[1.08]"
              />

              {/* Technical Target Pins with Sonar Radar Wave */}
              {LOOKBOOK_HOTSPOTS.map(spot => {
                const isSelected = activeHotspotId === spot.id;
                return (
                  <button
                    key={spot.id}
                    onClick={() => {
                      playTactileClick();
                      setActiveHotspotId(spot.id);
                    }}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 p-2 transition-transform cursor-pointer group ${
                      isSelected ? 'scale-125 z-30' : 'hover:scale-110 z-20'
                    }`}
                    aria-label={`Inspect ${spot.label}`}
                  >
                    {/* Sonar Radar Rings */}
                    <div className="relative flex items-center justify-center">
                      <div className={`w-5 h-5 border transition-all flex items-center justify-center ${
                        isSelected
                          ? 'border-white bg-white text-black font-bold shadow-[0_0_12px_rgba(255,255,255,0.7)]'
                          : 'border-white/80 bg-black/90 text-white hover:border-white'
                      }`}>
                        <span className="text-[10px] font-mono leading-none">{isSelected ? '■' : '+'}</span>
                      </div>

                      {/* Ping animation ring */}
                      <span className={`absolute inset-0 border border-white ${
                        isSelected ? 'animate-radar-ping' : 'opacity-0 group-hover:opacity-100 group-hover:animate-radar-ping'
                      }`} />
                    </div>

                    {/* Coordinate Hover Tag */}
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 bg-black border border-[#333333] px-2 py-0.5 text-[9px] font-mono text-white uppercase whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {spot.label}
                    </div>
                  </button>
                );
              })}

              <div className="absolute top-3 left-3 bg-black/90 border border-[#262626] px-2.5 py-1 font-mono text-[10px] text-white tracking-widest uppercase flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-white inline-block animate-hud-blink" />
                <span>TARGET COORDINATE MATRIX</span>
              </div>
            </div>
          </div>

          {/* Right Column: Sharp Inspection Card */}
          <div className="lg:col-span-4 flex flex-col justify-center">
            {activeProduct ? (
              <div className="bg-[#070707] border border-[#222222] p-6 space-y-5 animate-fade-in font-mono relative">
                
                {/* Corner registration mark */}
                <span className="absolute top-2 right-2 text-[8px] text-[#444444]">SYS.04 // ISO</span>

                <div className="flex items-center justify-between text-[11px] text-[#666666] uppercase">
                  <span>ISOLATED TARGET</span>
                  <span className="text-white font-bold">{activeProduct.category}</span>
                </div>

                <div className="relative aspect-[4/3] w-full border border-[#1f1f1f] bg-black laser-scanner">
                  <SafeImage
                    src={activeProduct.image}
                    alt={activeProduct.name}
                    className="w-full h-full object-cover filter grayscale-[15%]"
                  />
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black border border-[#2a2a2a] text-xs font-bold text-white tabular-nums">
                    {formatCurrency(activeProduct.priceUSD, currency)}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-lg font-medium text-white uppercase">
                    {activeProduct.name}
                  </h3>
                  <p className="text-xs text-[#888888] mt-1 line-clamp-2 leading-relaxed font-normal">
                    {activeProduct.description}
                  </p>
                </div>

                <div className="p-3 bg-black border border-[#1c1c1c] text-xs space-y-1">
                  <div className="flex justify-between text-[#777777]">
                    <span>TEXTILE WEIGHT:</span>
                    <span className="text-white font-bold tabular-nums">{activeProduct.gsm} GSM</span>
                  </div>
                  <div className="flex justify-between text-[#777777]">
                    <span>PROVENANCE:</span>
                    <span className="text-white font-bold">{activeProduct.origin}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      playTactileClick();
                      onSelectProduct(activeProduct);
                    }}
                    className="flex-1 btn-frosted-light py-3 px-4 font-mono text-xs uppercase font-bold tracking-wider cursor-pointer"
                  >
                    <span>EXAMINE SPECS</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      playTactileClick();
                      onQuickAdd(activeProduct);
                    }}
                    className="btn-frosted !p-3 text-white cursor-pointer"
                    title="Quick Add to Cart"
                    aria-label={`Add ${activeProduct.name} to cart`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#666666] font-mono border border-dashed border-[#222222]">
                SELECT TARGET ON MODEL TO INSPECT
              </div>
            )}
          </div>

        </div>

      </div>
    </section>
  );
};
