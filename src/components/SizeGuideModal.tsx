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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/62 backdrop-blur-xl overscroll-contain animate-fade-in"
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#080808] border border-[#262626] shadow-2xl p-6 sm:p-8 overflow-hidden text-[#f2f2f2]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#1c1c1c] pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 text-white" />
            <div>
              <h3 id="size-guide-title" className="font-display font-black text-lg text-white uppercase tracking-tight">
                Dimensional Matrix
              </h3>
              <p className="text-xs font-mono text-[#777777] uppercase">Reference: {productName}</p>
            </div>
          </div>

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="p-1 text-[#888888] hover:text-white border border-transparent hover:border-[#333333] transition-colors cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unit switch */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-mono text-[#888888] uppercase">Structured Oversized Geometry</span>
          <div className="flex items-center bg-black border border-[#222222]">
            <button
              onClick={() => {
                playTactileClick();
                setUnit('cm');
              }}
              className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                unit === 'cm' ? 'bg-white text-black' : 'text-[#777777] hover:text-white'
              }`}
            >
              [ CM ]
            </button>
            <button
              onClick={() => {
                playTactileClick();
                setUnit('in');
              }}
              className={`px-3 py-1 text-xs font-mono font-bold uppercase transition-colors cursor-pointer ${
                unit === 'in' ? 'bg-white text-black' : 'text-[#777777] hover:text-white'
              }`}
            >
              [ IN ]
            </button>
          </div>
        </div>

        {/* Measurements Table */}
        <div className="overflow-x-auto border border-[#1c1c1c]">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[#0f0f0f] text-white border-b border-[#1c1c1c] uppercase">
              <tr>
                <th className="py-2.5 px-4 font-bold">Size</th>
                <th className="py-2.5 px-4 font-bold">Chest Width</th>
                <th className="py-2.5 px-4 font-bold">Back Length</th>
                <th className="py-2.5 px-4 font-bold">Shoulder</th>
                <th className="py-2.5 px-4 font-bold">Sleeve</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141414] text-[#cccccc]">
              {measurements.map(row => (
                <tr key={row.size} className="hover:bg-[#121212] transition-colors">
                  <td className="py-2.5 px-4 font-bold text-white bg-[#0a0a0a]">{row.size}</td>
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
        <div className="mt-6 p-4 bg-[#0a0a0a] border border-[#1c1c1c] text-xs font-mono space-y-1.5">
          <div className="font-bold text-white uppercase">
            [ SIZING DIRECTIVE ]
          </div>
          <p className="text-[#888888] leading-relaxed">
            Engineered for a draped boxy silhouette with drop shoulders. Model is 187cm wearing Size L. If a closer silhouette is desired, select one size below your standard measurement.
          </p>
        </div>

      </div>
    </div>
  );
};
