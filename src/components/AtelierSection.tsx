import React from 'react';

const LoopwheelDiagram = () => (
  <svg viewBox="0 0 120 36" className="w-full h-9 text-[#7ea88f]" fill="none" aria-hidden="true">
    <path
      d="M4 26 C14 8, 26 8, 36 26 C46 8, 58 8, 68 26 C78 8, 90 8, 100 26 C106 14, 112 14, 116 22"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <path
      d="M4 16 C14 30, 26 30, 36 16 C46 30, 58 30, 68 16 C78 30, 90 30, 100 16"
      stroke="rgba(255,255,255,0.28)"
      strokeWidth="0.9"
      strokeDasharray="2 2"
    />
    <line x1="0" y1="33" x2="120" y2="33" stroke="rgba(255,255,255,0.1)" strokeWidth="0.75" />
  </svg>
);

const RipstopMembraneDiagram = () => (
  <svg viewBox="0 0 120 36" className="w-full h-9 text-[#7ea88f]" fill="none" aria-hidden="true">
    <rect x="4" y="6" width="112" height="5" stroke="rgba(255,255,255,0.35)" strokeWidth="0.9" />
    <line x1="4" y1="18" x2="116" y2="18" stroke="currentColor" strokeWidth="1.4" strokeDasharray="4 3" />
    <rect x="4" y="25" width="112" height="6" stroke="rgba(255,255,255,0.2)" strokeWidth="0.9" />
    <path d="M24 3 L24 34 M60 3 L60 34 M96 3 L96 34" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
  </svg>
);

const CncHardwareDiagram = () => (
  <svg viewBox="0 0 120 36" className="w-full h-9 text-[#7ea88f]" fill="none" aria-hidden="true">
    <polygon
      points="12,10 38,10 44,6 76,6 82,10 108,10 108,26 82,26 76,30 44,30 38,26 12,26"
      stroke="rgba(255,255,255,0.35)"
      strokeWidth="1"
    />
    <rect x="48" y="13" width="24" height="10" stroke="currentColor" strokeWidth="1.2" />
    <line x1="60" y1="3" x2="60" y2="33" stroke="rgba(255,255,255,0.2)" strokeWidth="0.75" strokeDasharray="2 2" />
  </svg>
);

const MineralPigmentDiagram = () => (
  <svg viewBox="0 0 120 36" className="w-full h-9 text-[#7ea88f]" fill="none" aria-hidden="true">
    <polygon points="18,28 30,8 42,28" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
    <polygon points="48,26 60,6 72,26" stroke="currentColor" strokeWidth="1.2" />
    <polygon points="78,28 90,11 102,28" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
    <circle cx="60" cy="19" r="2" fill="currentColor" />
    <line x1="8" y1="32" x2="112" y2="32" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
  </svg>
);

export const AtelierSection: React.FC = () => {
  const pillars = [
    {
      number: '01',
      title: 'Wakayama Gravity Loopwheel',
      spec: '500 GSM Heavyweight Terry',
      provenance: '1m / hr · Wakayama, JP',
      Diagram: LoopwheelDiagram,
      description:
        'Knitted on vintage hanging circular looms in Wakayama, Japan at a deliberate pace of one meter per hour. Yarn stays tension-free, preventing shrinkage or seam twist.',
    },
    {
      number: '02',
      title: 'Schoeller 3-Layer Ripstop',
      spec: '20,000mm Waterproof · 25,000g Breathable',
      provenance: '3-Ply ePTFE · Sevelen, CH',
      Diagram: RipstopMembraneDiagram,
      description:
        'Swiss technical textile featuring NanoSphere surface treatment inspired by lotus leaves. Repels heavy rain, oils, and abrasion without stiffening.',
    },
    {
      number: '03',
      title: 'AustriAlpin & Magnetic Fidlock',
      spec: 'CNC Milled Aerospace Alloy',
      provenance: '7075-T6 Billet · Tyrol, AT',
      Diagram: CncHardwareDiagram,
      description:
        'Fasteners, pulls, and storm closures forged from matte anodized 7075 aluminum alloy and neodymium magnets for effortless one-handed operation.',
    },
    {
      number: '04',
      title: 'Mineral Pigment Infusion',
      spec: 'Closed-Loop Volcanic Dye',
      provenance: 'pH-Neutral Bath · Kyoto, JP',
      Diagram: MineralPigmentDiagram,
      description:
        'Deep Obsidian and Forest pigments derived from pulverized volcanic stone and oxidized iron minerals that develop subtle patination over years of wear.',
    },
  ];

  return (
    <section id="atelier" className="py-14 lg:py-16 bg-[#050505]/75 border-b border-[#1a1a1a]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#7ea88f] mb-1.5">
              04 · Material Atelier
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-white tracking-tight text-balance">
              Engineered for Extremes. Constructed for Permanence.
            </h2>
          </div>
          <p className="text-sm text-[#999999] max-w-md font-sans leading-relaxed">
            Every garment is built as an architectural piece using technical fabrics milled across Japan, Switzerland, and Italy.
          </p>
        </div>

        {/* 4 Textile Engineering Plates with Bespoke Technical Diagrams */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pillar) => {
            const Diagram = pillar.Diagram;
            return (
              <div
                key={pillar.number}
                className="group relative p-5 sm:p-6 bg-[#080909]/90 border border-[#1f1f1f] hover:border-emerald-400/45 transition-colors flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#777777] mb-3">
                    <span className="text-sm font-bold text-white tabular-nums">{pillar.number}</span>
                    <span className="text-[10px] uppercase tracking-wider text-[#6f7d75]">Spec Sheet</span>
                  </div>

                  {/* Bespoke Technical Diagram */}
                  <div className="mb-4 p-2.5 bg-black/70 border border-[#171918]">
                    <Diagram />
                  </div>

                  <h3 className="font-display text-base font-semibold text-white group-hover:text-[#e5e5e5] transition-colors leading-snug tracking-tight">
                    {pillar.title}
                  </h3>

                  <div className="text-[11px] font-mono text-[#7ea88f] mt-1 mb-3">
                    {pillar.spec}
                  </div>

                  <p className="text-sm text-[#999999] leading-relaxed font-sans font-normal">
                    {pillar.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#161616] text-[11px] font-mono text-[#828c87] flex items-center justify-between">
                  <span>{pillar.provenance}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
