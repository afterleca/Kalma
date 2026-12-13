import React, { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Heart, Search, Volume2, VolumeX, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
    typeof window !== 'undefined' ? window.scrollY > 56 : false
  );
  const currencyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > 56) return true;
        if (prev && y < 18) return false;
        return prev;
      });
    };

    const handleScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateScrollState();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!currencyDropdownOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyDropdownOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCurrencyDropdownOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currencyDropdownOpen]);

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
        className={`fixed top-0 inset-x-0 z-40 pointer-events-none ${
          isScrolled ? 'px-2 sm:px-6 pt-2.5' : ''
        }`}
      >
        <div
          className={`relative glossy-obsidian-header pointer-events-auto box-border ${
            isScrolled
              ? 'animate-header-drop w-full max-w-[1200px] mx-auto rounded-2xl border border-white/18 shadow-[0_18px_50px_rgba(0,0,0,0.85)]'
              : 'w-full'
          }`}
        >
          <div className="relative z-10 w-full max-w-[1200px] mx-auto px-2.5 sm:px-4 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1 sm:gap-2 lg:gap-6 min-w-0">
            {/* Zone 1: Brand Emblem & Wordmark */}
            <button
              onClick={() => handleNavClick('hero')}
              className="text-left focus:outline-none cursor-pointer shrink-0 whitespace-nowrap flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 group"
            >
              <img
                src="/assets/aistudio/1797133209992_7581f070.png"
                alt="Kalma KA monogram"
                referrerPolicy="no-referrer"
                className="h-7 w-7 sm:h-8 sm:w-8 lg:h-10 lg:w-10 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.3,1)] group-hover:scale-105"
              />
              <span className="font-display text-base sm:text-lg lg:text-2xl font-semibold tracking-[0.08em] sm:tracking-[0.14em] lg:tracking-[0.22em] text-white group-hover:text-[#cfe0d7] transition-colors duration-200 whitespace-nowrap drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
                KALMA
              </span>
            </button>

            {/* Zone 2: Clean Single-Line Nav Links */}
            <nav className="hidden md:flex items-center gap-3 lg:gap-7 text-[11px] lg:text-xs font-mono uppercase tracking-[0.06em] lg:tracking-[0.14em] text-[#999999] min-w-0">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className="hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-white/70"
                >
                  {link.label}
                </button>
              ))}
              <button
                onClick={() => {
                  playTactileClick();
                  onOpenTracker();
                }}
                className="text-[#c8d8cf] hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-emerald-400/70"
                title="Track active shipment status"
              >
                Track Order
              </button>
            </nav>

            {/* Zone 3: Aligned Frosted Controls */}
            <div className="flex items-center gap-1 lg:gap-2 shrink-0">
              {/* Currency Switcher */}
              <div ref={currencyRef} className="relative">
                <button
                  onClick={() => {
                    playTactileClick();
                    setCurrencyDropdownOpen((prev) => !prev);
                  }}
                  className="btn-frosted rounded-xl h-8 lg:h-9 px-1.5 sm:px-2.5 lg:px-3 text-[10px] lg:text-[11px] font-mono uppercase cursor-pointer whitespace-nowrap"
                  title="Select Currency"
                  aria-label={`Currency ${currency}`}
                  aria-expanded={currencyDropdownOpen}
                >
                  <span className="text-white font-bold">{currency}</span>
                  <span
                    className={`text-[9px] text-emerald-300/80 transition-transform duration-200 inline-block ${
                      currencyDropdownOpen ? 'rotate-180' : ''
                    }`}
                  >
                    ▾
                  </span>
                </button>

                <AnimatePresence>
                  {currencyDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 mt-1.5 w-28 glossy-obsidian-panel rounded-xl overflow-hidden py-1 z-50 font-mono text-xs origin-top-right will-change-transform"
                    >
                      {(['BDT', 'USD', 'EUR', 'GBP', 'JPY'] as Currency[]).map(curr => (
                        <button
                          key={curr}
                          onClick={() => {
                            playTactileClick();
                            onSelectCurrency(curr);
                            setCurrencyDropdownOpen(false);
                          }}
                          className={`relative z-10 w-full text-left px-3 py-1.5 transition-colors duration-150 flex items-center justify-between cursor-pointer ${
                            currency === curr
                              ? 'text-black bg-white font-bold'
                              : 'text-[#b5c4bc] hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <span>{curr}</span>
                          {currency === curr && <span>·</span>}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Audio Synthesizer Toggle */}
              <button
                onClick={handleAudioToggle}
                className={`hidden sm:inline-flex items-center justify-center rounded-xl h-8 w-8 lg:h-9 lg:w-9 border transition-colors cursor-pointer ${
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
                className="btn-frosted rounded-xl h-8 w-8 lg:h-9 lg:w-9 text-[#cccccc] hover:text-white cursor-pointer"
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
                className="btn-frosted rounded-xl relative h-8 w-8 lg:h-9 lg:w-9 text-[#cccccc] hover:text-white cursor-pointer"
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
                className="btn-frosted rounded-xl h-8 lg:h-9 px-2 sm:px-2.5 lg:px-3.5 font-mono text-[11px] lg:text-xs font-bold tracking-wider cursor-pointer group whitespace-nowrap shrink-0"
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
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="md:hidden btn-frosted rounded-xl h-8 w-8 text-[#cccccc] hover:text-white cursor-pointer"
                aria-label="Toggle mobile menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="md:hidden glossy-obsidian-panel rounded-b-2xl border-t border-white/10 px-6 py-5 space-y-3 font-mono text-xs will-change-transform"
              >
                {navLinks.map(link => (
                  <button
                    key={link.id}
                    onClick={() => handleNavClick(link.id)}
                    className="block w-full text-left text-sm uppercase tracking-[0.16em] text-[#cccccc] hover:text-white py-2 border-b border-white/10 cursor-pointer transition-colors"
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
                  className="block w-full text-left text-sm uppercase tracking-[0.16em] text-emerald-300 hover:text-white py-2 border-b border-white/10 cursor-pointer transition-colors"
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    </>
  );
};
