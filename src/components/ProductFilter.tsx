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
    <div className="space-y-4 mb-9">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Category Tabs: Uniform 40px Glossy Glass Controls */}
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
                className={`h-10 px-4 rounded-xl text-xs font-mono uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'btn-frosted-light font-semibold'
                    : 'btn-frosted text-[#b8ccc2]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search & Sort Controls: Uniform 40px Glossy Obsidian Glass Alignment */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#77847d]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter archive..."
              className="w-full h-10 glossy-obsidian-input rounded-xl pl-9 pr-8 text-[13px] font-sans text-white placeholder-[#76857d] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#808e87] hover:text-white cursor-pointer"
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
            className="h-10 glossy-obsidian-input rounded-xl text-[#d6e0db] px-3.5 text-xs font-mono uppercase tracking-[0.06em] focus:outline-none cursor-pointer"
          >
            <option value="featured" className="bg-[#090b0c]">Sort: Featured</option>
            <option value="newest" className="bg-[#090b0c]">Sort: Newest</option>
            <option value="price-asc" className="bg-[#090b0c]">Price: Low to High</option>
            <option value="price-desc" className="bg-[#090b0c]">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Subtle status row */}
      <div className="flex items-center justify-between text-xs text-[#839089] font-mono border-t border-white/10 pt-3">
        <span className="tabular-nums">
          {resultCount} {resultCount === 1 ? 'piece' : 'pieces'} in archive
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
