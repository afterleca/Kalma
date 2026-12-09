import React from 'react';
import { Search, X } from 'lucide-react';
import { playTactileClick } from '../utils/audio';

interface ProductFilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'newest';
  onSortChange: (sort: 'featured' | 'price-asc' | 'price-desc' | 'newest') => void;
  resultCount: number;
}

export const ProductFilter: React.FC<ProductFilterProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  resultCount,
}) => {
  return (
    <div className="space-y-4 mb-8">
      {/* Category segmented bar & Search/Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        
        {/* Category Tabs: Frosted Glass Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-none">
          {categories.map(cat => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  playTactileClick();
                  onSelectCategory(cat);
                }}
                className={`px-3.5 py-2 text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'btn-frosted-light font-bold'
                    : 'btn-frosted text-[#b8ccc2]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex items-center gap-2.5">
          
          {/* Boxy Search Bar */}
          <div className="relative flex-1 sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#555555]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="FILTER ARCHIVE..."
              className="w-full bg-[#080808] border border-[#1f1f1f] pl-8 pr-8 py-2 text-xs font-mono uppercase text-white placeholder-[#555555] focus:outline-none focus:border-white transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-white"
                aria-label="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Boxy Sort Selector */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => {
                playTactileClick();
                onSortChange(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'newest');
              }}
              className="bg-[#080808] border border-[#1f1f1f] hover:border-[#444444] text-[#aaaaaa] px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-white cursor-pointer"
            >
              <option value="featured">SORT: FEATURED</option>
              <option value="newest">SORT: NEWEST</option>
              <option value="price-asc">PRICE: LOW-HIGH</option>
              <option value="price-desc">PRICE: HIGH-LOW</option>
            </select>
          </div>

        </div>

      </div>

      {/* Results status indicator */}
      <div className="flex items-center justify-between text-[11px] text-[#666666] font-mono border-t border-[#181818] pt-2.5 uppercase">
        <span>ARCHIVE INVENTORY: {resultCount} UNITS AVAILABLE</span>
        {searchQuery && (
          <span className="text-white">
            QUERY: "{searchQuery}"
          </span>
        )}
      </div>
    </div>
  );
};
