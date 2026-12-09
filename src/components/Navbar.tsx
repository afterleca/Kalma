import React, { useState } from 'react';
import { ShoppingCart, Heart, Search, Volume2, VolumeX, Menu, X } from 'lucide-react';
import { Currency } from '../types';
import { playTactileClick, toggleAmbientSound } from '../utils/audio';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenSearch: () => void;
  onOpenTracker: () => void;
  currency: Currency;
  onSelectCurrency: (c: Currency) => void;
  onNavigateSection: (id: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenSearch,
  onOpenTracker,
  currency,
  onSelectCurrency,
  onNavigateSection,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);

  const handleAudioToggle = () => {
    playTactileClick(320);
    const active = toggleAmbientSound(setIsAudioActive);
    setIsAudioActive(active);
  };

  const navLinks = [
    { label: 'Archive', id: 'catalog' },
    { label: 'Wheel', id: 'wheel' },
    { label: 'Lookbook', id: 'lookbook' },
    { label: 'Atelier', id: 'atelier' },
  ];

  const handleNavClick = (id: string) => {
    playTactileClick();
    onNavigateSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-black/85 backdrop-blur-xl border-b border-[#1c1c1c] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Zone 1: Brand Wordmark */}
        <button
          onClick={() => handleNavClick('hero')}
          className="group flex items-center gap-2.5 text-left focus:outline-none cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span className="font-display text-2xl font-normal tracking-[0.3em] text-white group-hover:text-[#a0a0a0] transition-colors whitespace-nowrap">
            KALMA
          </span>
        </button>

        {/* Zone 2: Nav Links with Bracket Hover Animations */}
        <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-[0.2em] font-mono text-[#888888]">
          {navLinks.map(link => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className="group relative hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              <span className="text-[#333333] group-hover:text-white transition-colors mr-1">[</span>
              {link.label}
              <span className="text-[#333333] group-hover:text-white transition-colors ml-1">]</span>
            </button>
          ))}
          <button
            onClick={() => {
              playTactileClick();
              onOpenTracker();
            }}
            className="group relative hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 text-[#aaaaaa]"
            title="Track active shipment status"
          >
            <span className="text-[#333333] group-hover:text-white transition-colors mr-1">[</span>
            <span>Track Order</span>
            <span className="text-[#333333] group-hover:text-white transition-colors ml-1">]</span>
          </button>
        </nav>

        {/* Zone 3: Frosted Tech Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          
          {/* Currency Switcher */}
          <div className="relative">
            <button
              onClick={() => {
                playTactileClick();
                setCurrencyDropdownOpen(!currencyDropdownOpen);
              }}
              className="btn-frosted !px-2.5 !py-1.5 text-[11px] font-mono uppercase cursor-pointer"
              title="Select Currency"
              aria-label={`Currency ${currency}`}
            >
              <span className="text-white font-bold">{currency}</span>
              <span className="text-[9px] text-emerald-300/70">▼</span>
            </button>

            {currencyDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-28 frosted-emerald-dock py-1 z-50 font-mono text-xs">
                {(['USD', 'EUR', 'GBP', 'JPY'] as Currency[]).map(curr => (
                  <button
                    key={curr}
                    onClick={() => {
                      playTactileClick();
                      onSelectCurrency(curr);
                      setCurrencyDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 transition-colors flex items-center justify-between cursor-pointer ${
                      currency === curr
                        ? 'text-black bg-white font-bold'
                        : 'text-[#b5c4bc] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{curr}</span>
                    {currency === curr && <span>■</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Audio Synthesizer Toggle */}
          <button
            onClick={handleAudioToggle}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 border text-[11px] font-mono uppercase transition-colors cursor-pointer ${
              isAudioActive
                ? 'btn-frosted-light font-bold'
                : 'btn-frosted text-[#b5c4bc]'
            }`}
            title="Toggle Ambient Audio"
            aria-label="Toggle atmospheric soundscape"
          >
            {isAudioActive ? <Volume2 className="w-3.5 h-3.5 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{isAudioActive ? 'AUD:ON' : 'AUD:OFF'}</span>
          </button>

          {/* Search Trigger */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenSearch();
            }}
            className="btn-frosted !p-2 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label="Search garments"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Wishlist Trigger */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenWishlist();
            }}
            className="btn-frosted relative !p-2 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label={`Wishlist with ${wishlistCount} items`}
          >
            <Heart className="w-3.5 h-3.5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-white text-black text-[9px] font-mono font-bold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Frosted Glass Cart Button */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenCart();
            }}
            className="btn-frosted relative flex items-center gap-2 !px-3.5 sm:!px-4 !py-1.5 font-mono text-xs font-bold tracking-wider cursor-pointer group whitespace-nowrap shrink-0"
            aria-label={`Shopping cart with ${cartCount} items`}
          >
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-300 group-hover:text-white transition-colors" />
            <span className="tracking-widest text-white">CART</span>
            <span className="bg-white text-black px-1.5 py-0.5 text-[10px] font-mono tabular-nums leading-none">
              {cartCount}
            </span>
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden btn-frosted !p-2 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden frosted-emerald-dock border-b border-white/10 px-6 py-6 space-y-4 font-mono text-xs">
          {navLinks.map(link => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className="block w-full text-left text-sm uppercase tracking-[0.2em] text-[#cccccc] hover:text-white py-2 border-b border-white/10 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            onClick={() => {
              playTactileClick();
              onOpenTracker();
              setMobileMenuOpen(false);
            }}
            className="block w-full text-left text-sm uppercase tracking-[0.2em] text-emerald-300 hover:text-white py-2 border-b border-white/10 flex items-center justify-between cursor-pointer"
          >
            <span>Track Order</span>
          </button>
          <div className="pt-3 flex items-center justify-between text-xs text-[#8da397]">
            <button
              onClick={handleAudioToggle}
              className="flex items-center gap-2 text-white font-mono cursor-pointer"
            >
              {isAudioActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{isAudioActive ? 'SOUND: ACTIVE' : 'SOUND: MUTED'}</span>
            </button>
            <span className="font-mono text-[#8da397]">KALMA // 2026</span>
          </div>
        </div>
      )}
    </header>
  );
};
