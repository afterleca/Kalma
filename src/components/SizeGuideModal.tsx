import React, { useState } from 'react';
import { X, Ruler } from 'lucide-react';
import { playTactileClick } from '../utils/audio';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName?: string;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  productName = 'Garment',
}) => {
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');

  if (!isOpen) return null;

  const measurements = [
    { size: 'XS', chestCm: 112, chestIn: 44.1, lengthCm: 68, lengthIn: 26.8, shoulderCm: 52, shoulderIn: 20.5, sleeveCm: 59, sleeveIn: 23.2 },
    { size: 'S',  chestCm: 118, chestIn: 46.5, lengthCm: 70, lengthIn: 27.6, shoulderCm: 54, shoulderIn: 21.3, sleeveCm: 61, sleeveIn: 24.0 },
    { size: 'M',  chestCm: 124, chestIn: 48.8, lengthCm: 72, lengthIn: 28.3, shoulderCm: 56, shoulderIn: 22.0, sleeveCm: 63, sleeveIn: 24.8 },
    { size: 'L',  chestCm: 130, chestIn: 51.2, lengthCm: 74, lengthIn: 29.1, shoulderCm: 58, shoulderIn: 22.8, sleeveCm: 65, sleeveIn: 25.6 },
    { size: 'XL', chestCm: 136, chestIn: 53.5, lengthCm: 76, lengthIn: 29.9, shoulderCm: 60, shoulderIn: 23.6, sleeveCm: 66, sleeveIn: 26.0 },
    { size: 'XXL', chestCm: 142, chestIn: 55.9, lengthCm: 78, lengthIn: 30.7, shoulderCm: 62, shoulderIn: 24.4, sleeveCm: 67, sleeveIn: 26.4 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/48 backdrop-blur-2xl overscroll-none touch-none animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl glossy-obsidian-panel rounded-2xl p-6 sm:p-8 overflow-hidden text-[#f2f2f2] max-h-[90dvh] overflow-y-auto overscroll-contain touch-pan-y"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
      >
        {/* Top Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-white/12 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-emerald-300" />
            <div>
              <h3 id="size-guide-title" className="font-display font-semibold text-lg text-white uppercase tracking-tight">
                Dimensional Matrix
              </h3>
              <p className="text-xs font-mono text-[#8da397] uppercase">Reference: {productName}</p>
            </div>
          </div>

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unit switch */}
        <div className="relative z-10 flex items-center justify-between mb-4">
          <span className="text-xs font-mono text-[#8da397] uppercase">Structured Oversized Geometry</span>
          <div className="flex items-center gap-1 p-1 glossy-obsidian-well rounded-xl">
            <button
              onClick={() => {
                playTactileClick();
                setUnit('cm');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                unit === 'cm' ? 'btn-frosted-light' : 'text-[#8da397] hover:text-white'
              }`}
            >
              CM
            </button>
            <button
              onClick={() => {
                playTactileClick();
                setUnit('in');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                unit === 'in' ? 'btn-frosted-light' : 'text-[#8da397] hover:text-white'
              }`}
            >
              IN
            </button>
          </div>
        </div>

        {/* Measurements Table */}
        <div className="relative z-10 overflow-x-auto glossy-obsidian-well rounded-xl">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-black/45 text-white border-b border-white/12 uppercase">
              <tr>
                <th className="py-2.5 px-4 font-bold">Size</th>
                <th className="py-2.5 px-4 font-bold">Chest Width</th>
                <th className="py-2.5 px-4 font-bold">Back Length</th>
                <th className="py-2.5 px-4 font-bold">Shoulder</th>
                <th className="py-2.5 px-4 font-bold">Sleeve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#cccccc]">
              {measurements.map(row => (
                <tr key={row.size} className="hover:bg-white/[0.04] transition-colors">
                  <td className="py-2.5 px-4 font-bold text-white bg-white/[0.03]">{row.size}</td>
                  <td className="py-2.5 px-4 tabular-nums">{unit === 'cm' ? `${row.chestCm} cm` : `${row.chestIn} in`}</td>
                  <td className="py-2.5 px-4 tabular-nums">{unit === 'cm' ? `${row.lengthCm} cm` : `${row.lengthIn} in`}</td>
                  <td className="py-2.5 px-4 tabular-nums">{unit === 'cm' ? `${row.shoulderCm} cm` : `${row.shoulderIn} in`}</td>
                  <td className="py-2.5 px-4 tabular-nums">{unit === 'cm' ? `${row.sleeveCm} cm` : `${row.sleeveIn} in`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Fit note */}
        <div className="relative z-10 mt-6 p-4 glossy-obsidian-well rounded-xl text-xs font-mono space-y-1.5">
          <div className="font-bold text-white uppercase">
            Sizing Directive
          </div>
          <p className="text-[#9bb0a5] leading-relaxed">
            Engineered for a draped boxy silhouette with drop shoulders. Model is 187cm wearing Size L. If a closer silhouette is desired, select one size below your standard measurement.
          </p>
        </div>
      </div>
    </div>
  );
};
