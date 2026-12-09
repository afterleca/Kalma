import React from 'react';
import { Layers, Droplets, Compass, Sparkles } from 'lucide-react';

export const AtelierSection: React.FC = () => {
  const pillars = [
    {
      number: '01',
      title: 'Wakayama Gravity Loopwheel',
      spec: '500 GSM Heavyweight Terry',
      icon: Layers,
      description:
        'Knitted on vintage hanging circular looms in Wakayama, Japan at an uncompromising pace of one meter per hour. The yarn remains completely tension-free, preventing shrinkage, torque, or seam twisting through decades of wear.',
    },
    {
      number: '02',
      title: 'Schoeller 3-Layer Ripstop',
      spec: '20,000mm Waterproof / 25,000g Breathability',
      icon: Droplets,
      description:
        'Swiss technical textile technology featuring NanoSphere biomimetic surface treatment inspired by the self-cleaning property of lotus leaves. Repels torrential rain, industrial oils, and dirt without stiffening.',
    },
    {
      number: '03',
      title: 'AustriAlpin & Magnetic Fidlock',
      spec: 'CNC Milled Aerospace Alloy',
      icon: Compass,
      description:
        'All fasteners, zip-pulls, and storm closures are forged from matte anodized 7075 aluminum alloy and neodymium magnets. Tactile precision engineered to operate with one hand even in sub-zero alpine conditions.',
    },
    {
      number: '04',
      title: 'Mineral Pigment Infusion',
      spec: 'Low-Impact Closed-Loop Chemistry',
      icon: Sparkles,
      description:
        'Our signature Deep Obsidian and Basalt pigments are derived from pulverized volcanic stone and oxidized iron minerals. Each piece exhibits subtle organic patination that deepens with each chapter of wear.',
    },
  ];

  return (
    <section id="atelier" className="py-24 bg-[#050505] border-b border-[#1c1c1c]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mb-16 space-y-4">
          <div className="text-xs font-mono uppercase tracking-[0.25em] text-[#777777]">
            [ 02. MATERIAL ATELIER ]
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
            Engineered For Extremes. <br />
            Constructed For Permanence.
          </h2>
          <p className="text-sm sm:text-base text-[#888888] leading-relaxed font-mono uppercase">
            Kalma rejects synthetic planned obsolescence. Every garment is an architectural artifact constructed with technical fabrics sourced from heritage mills across Japan, Switzerland, and Italy.
          </p>
        </div>

        {/* 4 Boxy Feature Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.number}
                className="group relative p-6 bg-[#080808] border border-[#1f1f1f] hover:border-white transition-all duration-150 flex flex-col justify-between font-mono"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#666666] mb-6">
                    <span className="text-sm font-bold text-white">[ {pillar.number} ]</span>
                    <Icon className="w-4 h-4 text-[#888888] group-hover:text-white transition-colors" />
                  </div>

                  <h3 className="font-display text-base font-bold text-white group-hover:text-[#cccccc] transition-colors leading-snug uppercase">
                    {pillar.title}
                  </h3>

                  <div className="text-[10px] text-[#aaaaaa] mt-1 mb-4 uppercase">
                    {pillar.spec}
                  </div>

                  <p className="text-xs text-[#888888] leading-relaxed font-sans font-normal">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-[#181818] text-[9px] uppercase tracking-widest text-[#555555]">
                  PROVENANCE // VERIFIED
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
