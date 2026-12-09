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
    <footer className="bg-black border-t border-[#1c1c1c] text-[#777777] py-16 sm:py-20 text-xs font-mono">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-[#181818]">
          
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-4">
            <div className="font-display text-2xl font-normal tracking-[0.3em] text-white">
              KALMA
            </div>
            <p className="text-xs text-[#666666] leading-relaxed max-w-sm uppercase">
              Architectural garments constructed from 500 GSM loopwheel terry and 3-layer weatherproof textiles. Built for silence, movement, and generational permanence.
            </p>
            <div className="flex items-center gap-3 text-[11px] text-[#aaaaaa]">
              <span>TOKYO</span>
              <span className="text-[#333333]">/</span>
              <span>ZÜRICH</span>
              <span className="text-[#333333]">/</span>
              <span>NEW YORK</span>
            </div>
          </div>

          {/* Quick links */}
          <div className="md:col-span-2 space-y-3">
            <span className="block uppercase tracking-wider text-white font-normal text-[11px]">
              Archive
            </span>
            <ul className="space-y-2 uppercase text-[11px]">
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('catalog');
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Drop 04 Catalog
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('lookbook');
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Lookbook Dossier
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onNavigateSection('atelier');
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Material Atelier
                </button>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="md:col-span-2 space-y-3">
            <span className="block uppercase tracking-wider text-white font-normal text-[11px]">
              Concierge
            </span>
            <ul className="space-y-2 uppercase text-[11px]">
              {onOpenTracker && (
                <li>
                  <button
                    onClick={() => {
                      playTactileClick();
                      onOpenTracker();
                    }}
                    className="text-white hover:underline transition-colors cursor-pointer flex items-center gap-1 font-bold"
                  >
                    <span className="w-1.5 h-1.5 bg-emerald-400 inline-block animate-hud-blink" />
                    <span>Track Dispatch</span>
                  </button>
                </li>
              )}
              <li>
                <button
                  onClick={() => {
                    playTactileClick();
                    onOpenSizeGuide();
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Dimensional Chart
                </button>
              </li>
              <li>
                <span className="hover:text-white cursor-pointer transition-colors">
                  DHL Global Freight
                </span>
              </li>
              <li>
                <span className="hover:text-white cursor-pointer transition-colors">
                  Lifetime Seam Repair
                </span>
              </li>
            </ul>
          </div>

          {/* Guarantee */}
          <div className="md:col-span-3 space-y-3">
            <span className="block uppercase tracking-wider text-white font-normal text-[11px]">
              Cryptographic Provenance
            </span>
            <p className="text-[#666666] leading-relaxed text-[11px] uppercase">
              Each piece incorporates an encrypted NFC weave inside the inner hem certifying batch authenticity and lifetime care dossiers.
            </p>
            <div className="pt-2 flex items-center gap-2 text-white text-[11px]">
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>Certified Carbon-Neutral Transit</span>
            </div>
          </div>

        </div>

        {/* Bottom copyright row with secret operator portal trigger */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-[#555555] uppercase">
          <div>
            © 2026 KALMA APPAREL CORP. ALL PROTOCOLS RESERVED.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span className="hover:text-white cursor-pointer">[ PRIVACY DOSSIER ]</span>
            <span className="hover:text-white cursor-pointer">[ TERMS OF DISPATCH ]</span>
            <span className="hover:text-white cursor-pointer">[ ACCESSIBILITY ]</span>

            {/* Discreet Operator Passcode Gate */}
            <button
              onClick={() => {
                playTactileClick();
                onOpenPasscode();
              }}
              className="btn-bullet text-[#444444] hover:text-white transition-colors cursor-pointer text-[10px] uppercase font-mono"
              title="Restricted Operator Clearance (Passcode Required)"
              aria-label="Open operator dashboard security gate"
            >
              <span className="bullet-icon">▪</span>
              <span>[ 0804 // OPERATOR ]</span>
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
