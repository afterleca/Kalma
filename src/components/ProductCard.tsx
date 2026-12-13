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
    }, 200);
  };

  return (
    <motion.article
      whileTap={{ scale: 0.985 }}
      className={`group relative flex flex-col glossy-obsidian-card rounded-2xl transition-all duration-200 overflow-hidden ${
        isTargeting
          ? '!border-white shadow-[0_0_28px_rgba(255,255,255,0.22)]'
          : 'hover:-translate-y-0.5'
      }`}
    >
      {/* Balanced 1:1 Garment Showcase Image */}
      <div
        onClick={handleProductClick}
        className="relative aspect-[4/4] w-full bg-black/75 overflow-hidden laser-scanner cursor-pointer"
      >
        <SafeImage
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover object-center transition-all duration-700 ease-out ${
            isTargeting
              ? 'grayscale-0 scale-105 brightness-110'
              : 'filter grayscale-[15%] contrast-[1.06] group-hover:grayscale-0 group-hover:scale-[1.03]'
          }`}
        />

        {isTargeting && (
          <div className="absolute inset-0 z-20 pointer-events-none border border-white/90 flex items-center justify-center bg-black/35 backdrop-blur-sm">
            <div className="px-3.5 py-1.5 rounded-lg bg-black/80 backdrop-blur-md border border-white/80 font-mono text-[11px] uppercase tracking-[0.2em] text-white">
              Opening
            </div>
          </div>
        )}

        {/* Quiet Single Top Category Tag */}
        <div className="absolute top-3 left-3 bg-black/58 backdrop-blur-md border border-white/18 rounded-lg px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#edf2ee] z-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
          {product.category}
        </div>

        {/* Frosted Wishlist Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            playTactileClick();
            onToggleWishlist(product);
          }}
          className={`absolute top-3 right-3 h-9 w-9 rounded-xl transition-colors cursor-pointer z-10 ${
            isWishlisted
              ? 'btn-frosted-light'
              : 'btn-frosted text-[#c2d4ca] hover:text-white'
          }`}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Frosted Hover Action Bar */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-1.5 group-hover:translate-y-0 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleProductClick();
            }}
            className="flex-1 btn-frosted rounded-xl h-9 px-3 flex items-center justify-center gap-1.5 cursor-pointer font-mono whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-300" />
            <span className="text-[11px] uppercase tracking-wider">Quick View</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!product.inStock) return;
              playAddedToCartTone();
              onQuickAdd(product);
            }}
            disabled={!product.inStock}
            className="btn-frosted-light rounded-xl h-9 w-9 cursor-pointer disabled:opacity-40"
            aria-label={`Quick add ${product.name} to cart`}
            title={product.inStock ? 'Quick add to cart' : 'Out of stock'}
          >
            <Plus className="w-4 h-4 text-black" />
          </button>
        </div>
      </div>

      {/* Uniform Card Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-3 border-t border-white/12">
        <div>
          <div className="flex items-center justify-between text-[11px] text-[#84928b] font-mono mb-1.5">
            <span>{product.origin}</span>
            <span className="text-[#dce4e0] tabular-nums">{product.gsm} GSM</span>
          </div>

          <h3
            onClick={handleProductClick}
            className="font-display font-semibold text-white text-base group-hover:text-emerald-300 transition-colors cursor-pointer line-clamp-1 tracking-tight"
          >
            {product.name}
          </h3>

          <p className="text-xs text-[#9ca8a1] line-clamp-1 mt-1 font-sans font-normal">
            {product.tagline}
          </p>
        </div>

        {/* Baseline Price & Swatches Row */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
              {formatCurrency(product.priceUSD, currency)}
            </span>
            {!product.inStock && (
              <span className="text-[10px] font-mono uppercase text-[#ff7777]">
                Sold Out
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {product.colors.map(color => (
              <span
                key={color.name}
                title={color.name}
                className="w-2.5 h-2.5 rounded-xs border border-white/30"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
