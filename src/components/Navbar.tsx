import React, { useState, useEffect } from 'react';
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
  const [isScrolled, setIsScrolled] = useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 40 : false
  );

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 40;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
    <>
      {/* Layout spacer matching resting header height */}
      <div className="h-16 w-full shrink-0" aria-hidden="true" />

      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          isScrolled ? 'px-3 sm:px-6 pt-2.5 pointer-events-none' : ''
        }`}
      >
        <div
          className={`relative glossy-obsidian-header pointer-events-auto transition-all duration-300 ${
            isScrolled
              ? 'animate-header-drop max-w-[1200px] mx-auto rounded-2xl border border-white/18 shadow-[0_18px_50px_rgba(0,0,0,0.85)]'
              : 'w-full'
          }`}
        >
          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Brand Emblem & Wordmark */}
        <button
          onClick={() => handleNavClick('hero')}
          className="text-left focus:outline-none cursor-pointer shrink-0 whitespace-nowrap flex items-center gap-2.5 group"
        >
          <img
            src="/assets/aistudio/1797133209992_7581f070.png"
            alt="Kalma KA monogram"
            referrerPolicy="no-referrer"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-[0.22em] text-white group-hover:text-[#cfe0d7] transition-colors whitespace-nowrap drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            KALMA
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-7 text-xs font-mono uppercase tracking-[0.14em] text-[#999999]">
          {navLinks.map(link => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.id)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-white/70"
            >
              {link.label}
            </button>
          ))}
          <button
            onClick={() => {
              playTactileClick();
              onOpenTracker();
            }}
            className="text-[#c8d8cf] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-emerald-400/70"
            title="Track active shipment status"
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: Aligned Frosted Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Currency Switcher */}
          <div className="relative">
            <button
              onClick={() => {
                playTactileClick();
                setCurrencyDropdownOpen(!currencyDropdownOpen);
              }}
              className="btn-frosted rounded-xl h-9 px-2 sm:px-3 text-[11px] font-mono uppercase cursor-pointer whitespace-nowrap"
              title="Select Currency"
              aria-label={`Currency ${currency}`}
            >
              <span className="text-white font-bold">{currency}</span>
              <span className="text-[9px] text-emerald-300/80">▾</span>
            </button>

            {currencyDropdownOpen && (
              <div className="absolute right-0 mt-1.5 w-28 glossy-obsidian-panel rounded-xl overflow-hidden py-1 z-50 font-mono text-xs">
                {(['BDT', 'USD', 'EUR', 'GBP', 'JPY'] as Currency[]).map(curr => (
                  <button
                    key={curr}
                    onClick={() => {
                      playTactileClick();
                      onSelectCurrency(curr);
                      setCurrencyDropdownOpen(false);
                    }}
                    className={`relative z-10 w-full text-left px-3 py-1.5 transition-colors flex items-center justify-between cursor-pointer ${
                      currency === curr
                        ? 'text-black bg-white font-bold'
                        : 'text-[#b5c4bc] hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span>{curr}</span>
                    {currency === curr && <span>·</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Audio Synthesizer Toggle */}
          <button
            onClick={handleAudioToggle}
            className={`hidden sm:inline-flex items-center justify-center rounded-xl h-9 w-9 border transition-colors cursor-pointer ${
              isAudioActive
                ? 'btn-frosted-light'
                : 'btn-frosted text-[#b5c4bc]'
            }`}
            title={isAudioActive ? 'Mute Ambient Sound' : 'Enable Ambient Sound'}
            aria-label="Toggle atmospheric soundscape"
          >
            {isAudioActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {/* Search Trigger */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenSearch();
            }}
            className="btn-frosted rounded-xl h-9 w-9 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label="Search garments"
            title="Search archive"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Wishlist Trigger */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenWishlist();
            }}
            className="btn-frosted rounded-xl relative h-9 w-9 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label={`Wishlist with ${wishlistCount} items`}
            title="Saved wishlist"
          >
            <Heart className="w-3.5 h-3.5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-md bg-white text-black text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Primary Frosted Glass Cart Button */}
          <button
            onClick={() => {
              playTactileClick();
              onOpenCart();
            }}
            className="btn-frosted rounded-xl h-9 px-2.5 sm:px-3.5 font-mono text-xs font-bold tracking-wider cursor-pointer group whitespace-nowrap shrink-0"
            aria-label={`Shopping cart with ${cartCount} items`}
          >
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-300 group-hover:text-white transition-colors" />
            <span className="hidden sm:inline tracking-wider text-white">CART</span>
            <span className="bg-white text-black rounded-md px-1.5 py-0.5 text-[10px] font-mono tabular-nums leading-none">
              {cartCount}
            </span>
          </button>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden btn-frosted rounded-xl h-9 w-9 text-[#cccccc] hover:text-white cursor-pointer"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden glossy-obsidian-panel rounded-b-2xl border-t border-white/10 px-6 py-5 space-y-3 font-mono text-xs">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="block w-full text-left text-sm uppercase tracking-[0.16em] text-[#cccccc] hover:text-white py-2 border-b border-white/10 cursor-pointer"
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
                className="block w-full text-left text-sm uppercase tracking-[0.16em] text-emerald-300 hover:text-white py-2 border-b border-white/10 cursor-pointer"
              >
                Track Order
              </button>
              <div className="pt-2 flex items-center justify-between text-xs text-[#8da397]">
                <button
                  onClick={handleAudioToggle}
                  className="flex items-center gap-2 text-white font-mono cursor-pointer"
                >
                  {isAudioActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>{isAudioActive ? 'Sound Active' : 'Sound Muted'}</span>
                </button>
                <span className="font-mono text-[#8da397]">Kalma 2026</span>
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
};
