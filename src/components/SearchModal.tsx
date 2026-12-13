import React, { useState } from 'react';
import { X, Search, ArrowRight } from 'lucide-react';
import { Product, Currency } from '../types';
import { formatCurrency, filterProducts } from '../utils/shopLogic';
import { playTactileClick } from '../utils/audio';
import { SafeImage } from './SafeImage';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currency: Currency;
  onSelectProduct: (product: Product) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  products,
  currency,
  onSelectProduct,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const results = filterProducts(products, { searchQuery: query });
  const suggestedQueries = ['Heavyweight', 'Parka', 'Cargo', 'Ventile', 'Wakayama', 'Modular'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-black/62 backdrop-blur-md overscroll-none touch-none font-mono"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl glossy-obsidian-panel rounded-2xl p-6 overflow-hidden text-[#f2f2f2] animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-modal-title"
      >
        {/* Search Input Bar */}
        <div className="relative z-10 flex items-center border-b border-white/12 pb-4">
          <Search className="w-4 h-4 text-emerald-300 mr-3 shrink-0" />
          <input
            id="search-modal-title"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="QUERY GARMENT ARCHIVE..."
            autoFocus
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder-[#5f7268] focus:outline-none uppercase font-mono"
          />
          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer ml-2"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Suggested Queries */}
        <div className="relative z-10 py-3 flex items-center gap-1.5 overflow-x-auto text-xs border-b border-white/10">
          <span className="text-[#7d9187] shrink-0 mr-1">SUGGESTIONS:</span>
          {suggestedQueries.map((term) => (
            <button
              key={term}
              onClick={() => {
                playTactileClick();
                setQuery(term);
              }}
              className="btn-frosted rounded-xl !px-2.5 !py-1 text-xs uppercase whitespace-nowrap cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="relative z-10 mt-4 max-h-[55vh] overflow-y-auto overscroll-contain touch-pan-y divide-y divide-white/10 pr-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8da397] uppercase">
              NO MATCHES FOR "{query}". TRY "PARKA" OR "HOODIE".
            </div>
          ) : (
            results.map((product) => (
              <div
                key={product.id}
                onClick={() => {
                  playTactileClick();
                  onSelectProduct(product);
                  onClose();
                }}
                className="py-3 px-2.5 flex items-center justify-between hover:bg-white/[0.06] rounded-xl transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-14 rounded-lg border border-white/15 bg-black overflow-hidden shrink-0">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-medium text-white group-hover:text-emerald-300 transition-colors uppercase">
                      {product.name}
                    </h4>
                    <p className="text-[10px] text-[#7a8880] uppercase">
                      {product.category} · {product.gsm} GSM
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-white tabular-nums">
                    {formatCurrency(product.priceUSD, currency)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#555555] group-hover:text-white group-hover:translate-x-1 transition-[color,transform]" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
