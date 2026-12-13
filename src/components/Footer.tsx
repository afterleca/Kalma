import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { playTactileClick } from '../utils/audio';

interface FooterProps {
  onNavigateSection: (id: string) => void;
  onOpenSizeGuide: () => void;
  onOpenPasscode: () => void;
  onOpenTracker?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSection,
  onOpenSizeGuide,
  onOpenPasscode,
  onOpenTracker,
}) => {
  return (
    <footer className="relative z-10 glossy-obsidian-header border-t border-white/14 border-b-0 bg-black/58 text-[#8f9993] py-14 lg:py-16 text-xs">
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-white/10">
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/1797133209992_7581f070.png"
                alt="Kalma KA monogram"
                referrerPolicy="no-referrer"
                className="h-9 w-9 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
              />
              <span className="font-display text-xl font-semibold tracking-[0.2em] leading-none text-white">
                KALMA
              </span>
            </div>
            <p className="text-[15px] text-[#a0aba4] leading-[1.65] max-w-[40ch] font-sans">
              Architectural garments constructed from 500 GSM loopwheel terry and 3-layer weatherproof textiles. Built for silence, movement, and permanence.
            </p>
            <div className="flex items-center gap-2.5 text-xs font-mono text-[#9ca8a1]">
              <span>Dhaka</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>Chattogram</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>Sylhet</span>
            </div>
          </div>

          {/* Archive Links */}
          <div className="md:col-span-2 space-y-4 font-mono">
            <span className="block uppercase tracking-[0.14em] text-white font-semibold text-xs">
              Archive
            </span>
            <ul className="space-y-3 text-[13px]">
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('catalog');
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left leading-snug"
                >
                  Drop 04 Catalog
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('wheel');
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left leading-snug"
                >
                  Silhouette Wheel
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('lookbook');
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left leading-snug"
                >
                  Lookbook
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('atelier');
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left leading-snug"
                >
                  Material Atelier
                </button>
              </li>
            </ul>
          </div>

          {/* Client Concierge */}
          <div className="md:col-span-2 space-y-4 font-mono">
            <span className="block uppercase tracking-[0.14em] text-white font-semibold text-xs">
              Client Care
            </span>
            <ul className="space-y-3 text-[13px]">
              {onOpenTracker && (
                <li>
                  <button
                    onClick={() => {
                      playTactileClick();
                      onOpenTracker();
                    }}
                    className="text-emerald-300 hover:text-white transition-colors cursor-pointer font-semibold text-left leading-snug"
                  >
                    Track Order
                  </button>
                </li>
              )}
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onOpenSizeGuide();
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left leading-snug"
                >
                  Size Guide
                </button>
              </li>
              <li>
                <span className="text-[#828c86]">64-Zilla BD Courier</span>
              </li>
              <li>
                <span className="text-[#828c86]">COD · bKash · Nagad</span>
              </li>
            </ul>
          </div>

          {/* Provenance */}
          <div className="md:col-span-3 space-y-4">
            <span className="block uppercase tracking-[0.14em] text-white font-semibold text-xs font-mono">
              Provenance
            </span>
            <p className="text-[#a0aba4] leading-[1.65] text-sm font-sans">
              Each piece includes a woven NFC tag inside the inner hem verifying batch origin and lifetime repair coverage.
            </p>
            <div className="pt-1 flex items-center gap-2 text-white text-[13px] font-mono">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Carbon-Neutral Dispatch</span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Operator Portal Trigger */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#7d8781]">
          <div>© 2026 Kalma Apparel Corp. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-6">
            <span>Privacy Policy</span>
            <span>Shipping Terms</span>
            <button
              onClick={() => {
                playTactileClick();
                onOpenPasscode();
              }}
              className="text-[#7d8781] hover:text-white transition-colors cursor-pointer text-xs font-mono uppercase tracking-wider"
              title="Operator Portal (Passcode Required)"
              aria-label="Open operator dashboard security gate"
            >
              Operator [ 0804 ]
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
