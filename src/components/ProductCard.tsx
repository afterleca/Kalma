import React, { useState } from 'react';
import { Heart, Eye, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Product, Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  currency: Currency;
  isWishlisted: boolean;
  onToggleWishlist: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  currency,
  isWishlisted,
  onToggleWishlist,
  onQuickView,
  onQuickAdd,
}) => {
  const [isTargeting, setIsTargeting] = useState(false);

  const handleProductClick = () => {
    playTactileClick(540);
    setIsTargeting(true);
    setTimeout(() => {
      setIsTargeting(false);
      onQuickView(product);
    }, 220);
  };

  return (
    <motion.article
      whileTap={{ scale: 0.985 }}
      className={`group relative flex flex-col bg-[#070707] border transition-all duration-300 overflow-hidden ${
        isTargeting
          ? 'border-white shadow-[0_0_28px_rgba(255,255,255,0.22)]'
          : 'border-[#1c1c1c] hover:border-emerald-400/55'
      }`}
    >
      {/* Corner crosshairs */}
      <span className="absolute top-1 left-1 text-[8px] font-mono text-[#333333] group-hover:text-white transition-colors select-none z-20">┌</span>
      <span className="absolute top-1 right-1 text-[8px] font-mono text-[#333333] group-hover:text-white transition-colors select-none z-20">┐</span>
      <span className="absolute bottom-1 left-1 text-[8px] font-mono text-[#333333] group-hover:text-white transition-colors select-none z-20">└</span>
      <span className="absolute bottom-1 right-1 text-[8px] font-mono text-[#333333] group-hover:text-white transition-colors select-none z-20">┘</span>

      {/* Top Image Container with Laser Scanline & Click Targeting */}
      <div
        onClick={handleProductClick}
        className="relative aspect-[3/4] w-full bg-[#050505] overflow-hidden laser-scanner cursor-pointer"
      >
        <SafeImage
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover object-center transition-all duration-700 ease-out ${
            isTargeting
              ? 'grayscale-0 scale-105 brightness-110'
              : 'filter grayscale-[20%] contrast-[1.08] group-hover:grayscale-0 group-hover:scale-[1.04]'
          }`}
        />

        {/* Optical Click Lock Flash */}
        {isTargeting && (
          <div className="absolute inset-0 z-20 pointer-events-none border-2 border-white/80 animate-pulse flex items-center justify-center bg-white/10">
            <div className="px-3 py-1 bg-black/90 border border-white font-mono text-[10px] uppercase tracking-[0.25em] text-white">
              LOCKING SPEC...
            </div>
          </div>
        )}

        {/* Top Clean Metadata Label */}
        <div className="absolute top-3 left-3 bg-black/85 backdrop-blur-md border border-white/15 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#cccccc] z-10">
          <span>{product.category}</span>
        </div>

        {/* Frosted Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            playTactileClick();
            onToggleWishlist(product);
          }}
          className={`absolute top-3 right-3 p-2 transition-colors cursor-pointer z-10 ${
            isWishlisted
              ? 'btn-frosted-light'
              : 'btn-frosted text-[#b8ccc2] hover:text-white'
          }`}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Frosted Hover Quick Action Bar */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-2 group-hover:translate-y-0 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleProductClick();
            }}
            className="flex-1 btn-frosted !py-2 !px-3 flex items-center justify-center gap-1.5 cursor-pointer font-mono"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-300" />
            <span className="text-[11px] uppercase tracking-wider">EXAMINE SPEC</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              playAddedToCartTone();
              onQuickAdd(product);
            }}
            className="btn-frosted-light !p-2.5 cursor-pointer"
            aria-label={`Quick add ${product.name} to cart`}
            title="Quick add to cart"
          >
            <Plus className="w-4 h-4 text-black" />
          </button>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3 border-t border-[#181818] bg-[#070707]">
        <div>
          <div className="flex items-center justify-between text-[10px] text-[#666666] font-mono uppercase tracking-wider mb-1.5">
            <span>{product.origin}</span>
            <span className="text-white/80 font-bold tabular-nums">{product.gsm} GSM</span>
          </div>

          <h3
            onClick={handleProductClick}
            className="font-display font-medium text-white text-base group-hover:text-emerald-300 transition-colors cursor-pointer line-clamp-1 uppercase tracking-tight"
          >
            {product.name}
          </h3>

          <p className="text-xs text-[#888888] line-clamp-1 mt-1 font-normal">
            {product.tagline}
          </p>
        </div>

        {/* Price & Color Swatches */}
        <div className="pt-3 border-t border-[#141414] flex items-center justify-between">
          <span className="font-mono text-sm sm:text-base font-bold text-white tracking-tight tabular-nums">
            {formatCurrency(product.priceUSD, currency)}
          </span>

          <div className="flex items-center gap-1.5">
            {product.colors.map(color => (
              <span
                key={color.name}
                title={color.name}
                className="w-2.5 h-2.5 border border-[#333333]"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
