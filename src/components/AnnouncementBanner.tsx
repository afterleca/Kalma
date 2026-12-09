import React from 'react';

export const AnnouncementBanner: React.FC = () => {
  const marqueeItems = [
    'DROP 04: ARCHIVAL DIVISION',
    'HEAVYWEIGHT 500GSM WAKAYAMA FLEECE',
    '3-LAYER SCHOELLER RIPSTOP',
    'COMPLIMENTARY WORLDWIDE COURIER OVER $250',
    'CODE [ KALMA10 ] FOR 10% OFF FIRST ACQUISITION',
    'LIFETIME REINFORCED SEAM GUARANTEE',
  ];

  return (
    <aside 
      aria-label="System Announcement" 
      className="relative bg-black text-[#888888] text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] py-2 border-b border-[#1c1c1c] overflow-hidden select-none"
    >
      <div className="animate-marquee flex items-center whitespace-nowrap">
        {/* Repeat sequence for smooth loop */}
        {[...marqueeItems, ...marqueeItems].map((item, idx) => (
          <div key={idx} className="flex items-center mx-5">
            <span className="text-[#3a4d41] font-bold mr-3">[+]</span>
            <span className="text-[#cccccc] hover:text-white transition-colors">{item}</span>
          </div>
        ))}
      </div>
    </aside>
  );
};
