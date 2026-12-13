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
            placeholder="Search pieces, fabrics, or codes..."
            autoFocus
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder-[#71847a] focus:outline-none font-sans"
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
        <div className="relative z-10 py-3 flex items-center gap-2 overflow-x-auto text-xs border-b border-white/10">
          <span className="text-[#87998f] font-mono shrink-0 mr-1">Popular:</span>
          {suggestedQueries.map((term) => (
            <button
              key={term}
              onClick={() => {
                playTactileClick();
                setQuery(term);
              }}
              className="btn-frosted rounded-xl !px-3 !py-1.5 text-xs font-mono whitespace-nowrap cursor-pointer"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="relative z-10 mt-3 max-h-[55vh] overflow-y-auto overscroll-contain touch-pan-y divide-y divide-white/10 pr-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-sm font-sans text-[#95a89e]">
              No matches found for &ldquo;{query}&rdquo;. Try &ldquo;Parka&rdquo; or &ldquo;Hoodie&rdquo;.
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
                className="py-3 px-3 flex items-center justify-between gap-4 hover:bg-white/[0.06] rounded-xl transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl border border-white/15 bg-black overflow-hidden shrink-0">
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-display text-[15px] font-semibold text-white group-hover:text-emerald-300 transition-colors truncate">
                      {product.name}
                    </h4>
                    <p className="text-xs font-mono text-[#86998f] mt-0.5">
                      {product.category} · {product.gsm} GSM
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-mono font-semibold text-white tabular-nums">
                    {formatCurrency(product.priceUSD, currency)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#6c7d74] group-hover:text-white group-hover:translate-x-1 transition-[color,transform]" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
