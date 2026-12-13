import React, { useState } from 'react';
import { Plus, ArrowUpRight, Crosshair } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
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
    <section id="lookbook" className="py-14 lg:py-16 bg-transparent border-b border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-[#7ea88f] mb-1.5">
              <Crosshair className="w-3.5 h-3.5 text-white animate-spin-reticle" />
              <span>03 · Campaign Dossier</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
              Campaign 04: Silence &amp; Void
            </h2>
          </div>
          <p className="text-sm text-[#999999] max-w-md font-sans leading-relaxed">
            Select coordinate markers on the campaign frame to inspect garment specifications, textile density, and pricing.
          </p>
        </div>

        {/* Balanced 12-Column Split: Matching Height & Proportion */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Main Visual Frame: Clean 4:3 Editorial Ratio */}
          <div className="lg:col-span-7 relative glossy-obsidian-card rounded-3xl p-2.5 flex">
            <div className="relative overflow-hidden rounded-2xl w-full aspect-[4/3] lg:aspect-auto lg:min-h-[460px] bg-black border border-white/10">
              <SafeImage
                src={LOOKBOOK_IMAGE}
                alt="Kalma Campaign 04 Models in brutalist space"
                className="w-full h-full object-cover object-center filter grayscale-[25%] contrast-[1.06]"
              />

              {/* Coordinate Target Pins */}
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
                      isSelected ? 'scale-120 z-30' : 'hover:scale-110 z-20'
                    }`}
                    aria-label={`Inspect ${spot.label}`}
                  >
                    <div className="relative flex items-center justify-center">
                      <div
                        className={`w-5 h-5 rounded-md border transition-[border-color,background-color,box-shadow] flex items-center justify-center ${
                          isSelected
                            ? 'border-white bg-white text-black font-bold shadow-[0_0_12px_rgba(255,255,255,0.75)]'
                            : 'border-white/80 bg-black/75 backdrop-blur-md text-white hover:border-white'
                        }`}
                      >
                        <span className="text-[10px] font-mono leading-none">
                          {isSelected ? '■' : '+'}
                        </span>
                      </div>
                      <span
                        className={`absolute inset-0 rounded-md border border-white ${
                          isSelected ? 'animate-radar-ping' : 'opacity-0 group-hover:opacity-100 group-hover:animate-radar-ping'
                        }`}
                      />
                    </div>

                    <div className="absolute left-7 top-1/2 -translate-y-1/2 bg-black/75 backdrop-blur-md border border-white/20 rounded-lg px-2.5 py-1 text-[10px] font-mono text-white uppercase whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {spot.label}
                    </div>
                  </button>
                );
              })}

              <div className="absolute top-3 left-3 bg-black/65 backdrop-blur-md border border-white/20 rounded-lg px-3 py-1 font-mono text-[10px] text-[#e5e5e5] tracking-wider uppercase">
                Interactive Coordinate Map
              </div>
            </div>
          </div>

          {/* Right Column: Equal-Height Inspection Card */}
          <div className="lg:col-span-5 flex flex-col">
            <AnimatePresence mode="wait">
              {activeProduct ? (
                <motion.div
                  key={activeProduct.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-1 glossy-obsidian-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-mono text-[#7a7a7a]">
                      <span className="uppercase tracking-wider">Selected Target</span>
                      <span className="text-white font-semibold uppercase">{activeProduct.category}</span>
                    </div>

                    <div className="relative aspect-[4/3] w-full rounded-xl border border-white/14 bg-black overflow-hidden laser-scanner">
                      <SafeImage
                        src={activeProduct.image}
                        alt={activeProduct.name}
                        className="w-full h-full object-cover filter grayscale-[12%]"
                      />
                      <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 bg-black/70 backdrop-blur-md border border-white/20 rounded-lg text-xs font-mono font-bold text-white tabular-nums">
                        {formatCurrency(activeProduct.priceUSD, currency)}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-white tracking-tight">
                        {activeProduct.name}
                      </h3>
                      <p className="text-sm text-[#999999] mt-1.5 line-clamp-2 leading-relaxed font-sans">
                        {activeProduct.description}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="p-3 glossy-obsidian-well rounded-xl text-xs font-mono space-y-1.5">
                      <div className="flex justify-between text-[#888888]">
                        <span>Weight</span>
                        <span className="text-white font-semibold tabular-nums">{activeProduct.gsm} GSM</span>
                      </div>
                      <div className="flex justify-between text-[#888888]">
                        <span>Provenance</span>
                        <span className="text-white font-semibold">{activeProduct.origin}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          playTactileClick();
                          onSelectProduct(activeProduct);
                        }}
                        className="flex-1 btn-frosted-light rounded-xl h-10 px-4 font-mono text-xs uppercase font-bold tracking-wider cursor-pointer whitespace-nowrap"
                      >
                        <span>Examine Piece</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          playTactileClick();
                          onQuickAdd(activeProduct);
                        }}
                        className="btn-frosted rounded-xl h-10 w-10 text-white cursor-pointer shrink-0"
                        title="Quick Add to Cart"
                        aria-label={`Add ${activeProduct.name} to cart`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center text-xs text-[#777777] font-mono glossy-obsidian-well rounded-3xl border-dashed">
                  Select a coordinate marker on the lookbook to inspect garment details.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
