import React from 'react';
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
  const handleProductClick = () => {
    playTactileClick(540);
    onQuickView(product);
  };

  return (
    <motion.article
      whileTap={{ scale: 0.985 }}
      className="group relative flex flex-col glossy-obsidian-card rounded-3xl transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.3,1)] hover:-translate-y-0.5 overflow-hidden"
    >
      {/* Balanced 1:1 Garment Showcase Image */}
      <div
        onClick={handleProductClick}
        className="relative aspect-[4/4] w-full bg-black/75 overflow-hidden laser-scanner cursor-pointer"
      >
        <SafeImage
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover object-center will-change-transform transition-[transform,filter] duration-500 ease-[cubic-bezier(0.22,1,0.3,1)] filter grayscale-[15%] contrast-[1.06] group-hover:grayscale-0 group-hover:scale-[1.03]"
        />

        {/* Top Category & New Drop Tags */}
        <div className="absolute top-3 left-3 right-14 flex items-center gap-1.5 flex-wrap z-10 pointer-events-none">
          <div className="bg-black/62 backdrop-blur-md border border-white/18 rounded-lg px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#edf2ee] shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            {product.category}
          </div>
          {product.isNewDrop && (
            <div className="bg-emerald-950/85 backdrop-blur-md border border-emerald-400/45 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
              New Drop
            </div>
          )}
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
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.3,1)] transform translate-y-1.5 group-hover:translate-y-0 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleProductClick();
            }}
            className="flex-1 btn-frosted rounded-xl h-9 px-3 flex items-center justify-center gap-1.5 cursor-pointer font-mono whitespace-nowrap"
          >
            <Eye className="w-4 h-4 text-emerald-300" />
            <span className="text-xs uppercase tracking-wider">Quick View</span>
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
      <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4 border-t border-white/12">
        <div>
          <div className="flex items-center justify-between text-xs text-[#95a59d] font-mono mb-2">
            <span>{product.origin}</span>
            <span className="text-[#dce4e0] tabular-nums font-medium">{product.gsm} GSM</span>
          </div>

          <h3
            onClick={handleProductClick}
            className="font-display font-semibold text-white text-lg sm:text-[19px] group-hover:text-emerald-300 transition-colors cursor-pointer line-clamp-1 leading-snug tracking-tight"
          >
            {product.name}
          </h3>

          <p className="text-sm text-[#aab8b0] line-clamp-2 mt-1.5 font-sans font-normal leading-relaxed">
            {product.tagline}
          </p>
        </div>

        {/* Baseline Price & Swatches Row */}
        <div className="pt-3.5 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
              {formatCurrency(product.priceUSD, currency)}
            </span>
            {!product.inStock && (
              <span className="text-xs font-mono uppercase text-[#ff7777]">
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
