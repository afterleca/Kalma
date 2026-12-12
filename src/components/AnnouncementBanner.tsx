import React from 'react';

export const AnnouncementBanner: React.FC = () => {
  const marqueeItems = [
    'Drop 04: Archival Division',
    'Heavyweight 500 GSM Wakayama Fleece',
    '3-Layer Schoeller Ripstop',
    'Complimentary Worldwide Courier Over $250',
    'Code KALMA10 for 10% Off First Order',
    'Lifetime Reinforced Seam Guarantee',
  ];

  return (
    <aside
      aria-label="Store Announcement"
      className="relative h-8 flex items-center bg-black text-[#9a9a9a] text-[11px] font-mono uppercase tracking-[0.16em] border-b border-[#1c1c1c] overflow-hidden select-none"
    >
      <div className="animate-marquee flex items-center whitespace-nowrap">
        {[...marqueeItems, ...marqueeItems].map((item, idx) => (
          <div key={idx} className="flex items-center">
            <span className="text-[#c8d1cc] hover:text-white transition-colors px-4">
              {item}
            </span>
            <span className="text-[#40916c]/70" aria-hidden="true">·</span>
          </div>
        ))}
      </div>
    </aside>
  );
};
