import React from 'react';

export const AnnouncementBanner: React.FC = () => {
  return (
    <aside
      aria-label="Store Announcement"
      className="relative h-8 flex items-center justify-between px-4 sm:px-8 bg-black text-[#88978f] text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.16em] border-b border-[#1c1c1c] overflow-hidden select-none"
    >
      {/* Left: Atelier Status */}
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        <span className="text-[#c2cec7] font-medium">DROP 04 LIVE</span>
        <span className="text-[#404b46] hidden sm:inline">·</span>
        <span className="hidden sm:inline text-[#7a8c83]">DHAKA ATELIER · BANGLADESH</span>
      </div>

      {/* Center: Payment & Dispatch */}
      <div className="hidden md:flex items-center gap-2 text-[#9daea4]">
        <span>64-ZILLA CASH ON DELIVERY</span>
        <span className="text-[#404b46]">·</span>
        <span>BKASH · NAGAD · ROCKET</span>
      </div>

      {/* Right: Promotion & Courier */}
      <div className="flex items-center gap-2">
        <span className="text-[#c2cec7]">FREE DELIVERY OVER ৳30,000</span>
        <span className="text-[#404b46] hidden sm:inline">·</span>
        <span className="text-emerald-400 font-bold hidden sm:inline">CODE: KALMA10</span>
      </div>
    </aside>
  );
};
