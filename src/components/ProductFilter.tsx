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
    <div className="space-y-3 mb-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Category Tabs: Uniform 40px Frosted Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {categories.map(cat => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  playTactileClick();
                  onSelectCategory(cat);
                }}
                className={`h-10 px-4 text-xs font-mono uppercase tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* Search & Sort Controls: Uniform 40px Alignment */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#666666]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter archive..."
              className="w-full h-10 bg-[#080808] border border-[#222222] pl-9 pr-8 text-xs font-mono text-white placeholder-[#666666] focus:outline-none focus:border-white transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-white cursor-pointer"
                aria-label="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => {
              playTactileClick();
              onSortChange(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'newest');
            }}
            className="h-10 bg-[#080808] border border-[#222222] hover:border-[#444444] text-[#cccccc] px-3 text-xs font-mono uppercase focus:outline-none focus:border-white cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Subtle status row */}
      <div className="flex items-center justify-between text-xs text-[#7a7a7a] font-mono border-t border-[#181818] pt-2.5">
        <span className="tabular-nums">
          {resultCount} {resultCount === 1 ? 'garment' : 'garments'} available
        </span>
        {searchQuery && (
          <span className="text-white">
            Filter: &ldquo;{searchQuery}&rdquo;
          </span>
        )}
      </div>
    </div>
  );
};
