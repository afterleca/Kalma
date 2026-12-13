import React from 'react';
import { X, Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { Product, Currency } from '../types';
import { formatCurrency } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wishlist: Product[];
  onRemoveWishlist: (product: Product) => void;
  onMoveToBag: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  currency: Currency;
  onExploreProducts: () => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  wishlist,
  onRemoveWishlist,
  onMoveToBag,
  onOpenProduct,
  currency,
  onExploreProducts,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 h-dvh max-h-dvh overflow-hidden bg-black/48 backdrop-blur-2xl overscroll-none touch-none animate-fade-in font-mono"
      onClick={onClose}
    >
      <div className="absolute inset-y-0 right-0 h-full max-w-full flex pl-6 sm:pl-10">
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md h-full max-h-dvh glossy-obsidian-panel rounded-l-2xl border-r-0 flex flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wishlist-title"
        >
          {/* Header */}
          <div className="relative z-10 p-5 sm:p-6 border-b border-white/12 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-emerald-300 fill-current" />
              <h2 id="wishlist-title" className="font-display font-medium text-lg text-white uppercase tracking-wider">
                Saved Archive [ {wishlist.length} ]
              </h2>
            </div>
            <button
              onClick={() => {
                playTactileClick();
                onClose();
              }}
              className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer"
              aria-label="Close wishlist"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List */}
          <div className="relative z-10 p-5 sm:p-6 overflow-y-auto overscroll-contain touch-pan-y flex-1 min-h-0 divide-y divide-white/10 space-y-4">
            {wishlist.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-16">
                <div className="w-14 h-14 glossy-obsidian-well rounded-2xl flex items-center justify-center text-emerald-300/70">
                  <Heart className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-medium text-white text-base uppercase">Archive Empty</h3>
                  <p className="text-xs text-[#8da397] mt-1 max-w-xs">
                    Bookmark your coveted garments to track batch inventory.
                  </p>
                </div>
                <button
                  onClick={() => {
                    playTactileClick();
                    onClose();
                    onExploreProducts();
                  }}
                  className="btn-frosted-light rounded-xl px-6 py-2.5 text-xs font-mono uppercase tracking-wider font-bold cursor-pointer"
                >
                  EXPLORE DROP 04
                </button>
              </div>
            ) : (
              wishlist.map((prod) => (
                <div key={prod.id} className="pt-4 first:pt-0 flex gap-4 items-start">
                  <div
                    onClick={() => {
                      playTactileClick();
                      onOpenProduct(prod);
                      onClose();
                    }}
                    className="w-18 aspect-[3/4] rounded-xl border border-white/15 bg-black shrink-0 cursor-pointer overflow-hidden"
                  >
                    <SafeImage
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        onClick={() => {
                          playTactileClick();
                          onOpenProduct(prod);
                          onClose();
                        }}
                        className="font-display text-sm font-medium text-white line-clamp-1 hover:underline cursor-pointer uppercase"
                      >
                        {prod.name}
                      </h4>
                      <button
                        onClick={() => {
                          playTactileClick();
                          onRemoveWishlist(prod);
                        }}
                        className="text-[#8da397] hover:text-white p-1 transition-colors cursor-pointer"
                        aria-label={`Remove ${prod.name} from wishlist`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-[10px] text-[#8da397] uppercase">
                      {prod.category} · {prod.gsm} GSM
                    </div>

                    <div className="text-xs font-bold text-white pt-1 tabular-nums">
                      {formatCurrency(prod.priceUSD, currency)}
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={() => {
                          playAddedToCartTone();
                          onMoveToBag(prod);
                        }}
                        className="btn-frosted-light rounded-xl w-full py-2 px-3 text-xs uppercase font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3 text-black" />
                        <span>MOVE TO CART</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {wishlist.length > 0 && (
            <div className="relative z-10 p-4 bg-black/50 backdrop-blur-xl border-t border-white/12 text-[10px] text-[#7d9187] text-center uppercase">
              LOCAL ARCHIVE SESSION SYNCHRONIZED
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

