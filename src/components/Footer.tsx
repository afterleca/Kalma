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
    <footer className="relative z-10 glossy-obsidian-header border-t border-white/14 border-b-0 bg-black/58 text-[#888888] py-12 lg:py-14 text-xs">
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/1797133209992_7581f070.png"
                alt="Kalma KA monogram"
                referrerPolicy="no-referrer"
                className="h-10 w-10 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
              />
              <span className="font-display text-xl font-semibold tracking-[0.22em] text-white">
                KALMA
              </span>
            </div>
            <p className="text-[15px] text-[#a0a0a0] leading-relaxed max-w-sm font-sans">
              Architectural garments constructed from 500 GSM loopwheel terry and 3-layer weatherproof textiles. Built for silence, movement, and permanence.
            </p>
            <div className="flex items-center gap-2.5 text-xs font-mono text-[#a3a3a3]">
              <span>Dhaka</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Chattogram</span>
              <span className="text-[#3a3a3a]" aria-hidden="true">·</span>
              <span>Sylhet</span>
            </div>
          </div>

          {/* Archive Links */}
          <div className="md:col-span-2 space-y-3 font-mono">
            <span className="block uppercase tracking-wider text-white font-semibold text-xs sm:text-[13px]">
              Archive
            </span>
            <ul className="space-y-2.5 text-[13px]">
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('catalog');
                  }}
                  className="hover:text-white transition-colors cursor-pointer text-left"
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
                  className="hover:text-white transition-colors cursor-pointer text-left"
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
                  className="hover:text-white transition-colors cursor-pointer text-left"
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
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Material Atelier
                </button>
              </li>
            </ul>
          </div>

          {/* Client Concierge */}
          <div className="md:col-span-2 space-y-3 font-mono">
            <span className="block uppercase tracking-wider text-white font-semibold text-xs sm:text-[13px]">
              Client Care
            </span>
            <ul className="space-y-2.5 text-[13px]">
              {onOpenTracker && (
                <li>
                  <button
                    onClick={() => {
                      playTactileClick();
                      onOpenTracker();
                    }}
                    className="text-emerald-300 hover:text-white transition-colors cursor-pointer font-semibold text-left"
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
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Size Guide
                </button>
              </li>
              <li>
                <span className="text-[#777777]">64-Zilla BD Courier</span>
              </li>
              <li>
                <span className="text-[#777777]">COD · bKash · Nagad</span>
              </li>
            </ul>
          </div>

          {/* Provenance */}
          <div className="md:col-span-3 space-y-3">
            <span className="block uppercase tracking-wider text-white font-semibold text-xs sm:text-[13px] font-mono">
              Provenance
            </span>
            <p className="text-[#a0a0a0] leading-relaxed text-[13px] sm:text-sm font-sans">
              Each piece includes a woven NFC tag inside the inner hem verifying batch origin and lifetime repair coverage.
            </p>
            <div className="pt-1 flex items-center gap-2 text-white text-[13px] font-mono">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Carbon-Neutral Dispatch</span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Operator Portal Trigger */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#7a7a7a]">
          <div>© 2026 Kalma Apparel Corp. All rights reserved.</div>
          <div className="flex flex-wrap items-center gap-5">
            <span>Privacy Policy</span>
            <span>Shipping Terms</span>
            <button
              onClick={() => {
                playTactileClick();
                onOpenPasscode();
              }}
              className="text-[#7a7a7a] hover:text-white transition-colors cursor-pointer text-xs font-mono uppercase"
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
