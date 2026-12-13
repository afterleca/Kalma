import React, { useState } from 'react';
import { X, Lock, KeyRound, ArrowRight } from 'lucide-react';
import { validateOperatorPasscode } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';

interface PasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const PasscodeModal: React.FC<PasscodeModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleKeyPress = (num: string) => {
    playTactileClick(360);
    setError(false);
    if (pin.length < 4) {
      const nextPin = pin + num;
      setPin(nextPin);
      if (nextPin.length === 4) {
        verifyPin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    playTactileClick();
    setError(false);
    setPin(prev => prev.slice(0, -1));
  };

  const verifyPin = (candidate: string) => {
    if (validateOperatorPasscode(candidate)) {
      playAddedToCartTone();
      onSuccess();
      onClose();
      setPin('');
    } else {
      setError(true);
      setTimeout(() => {
        setPin('');
      }, 700);
    }
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyPin(pin);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/62 backdrop-blur-md overscroll-none touch-none font-mono animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-sm glossy-obsidian-panel rounded-2xl ${
          error ? '!border-[#ff5555] animate-shake' : ''
        } p-6 overflow-hidden text-[#f2f2f2]`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="passcode-title"
      >
        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between border-b border-white/12 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-300" />
            <span id="passcode-title" className="text-xs font-bold uppercase tracking-widest text-white">
              SECURITY GATE
            </span>
          </div>

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer"
            aria-label="Close gate"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative z-10 text-center space-y-4">
          <div className="w-10 h-10 glossy-obsidian-well rounded-xl flex items-center justify-center mx-auto text-emerald-300">
            <KeyRound className="w-5 h-5" />
          </div>

          <div>
            <h3 className="font-display text-base font-normal uppercase text-white tracking-wider">
              Operator Terminal Access
            </h3>
            <p className="text-[11px] text-[#8da397] uppercase mt-1">
              Enter 4-Digit Master Code
            </p>
          </div>

          {/* 4 Pin slots */}
          <div className="flex justify-center gap-3 my-4">
            {[0, 1, 2, 3].map((idx) => {
              const char = pin[idx];
              return (
                <div
                  key={idx}
                  className={`w-11 h-12 rounded-xl flex items-center justify-center border font-mono text-base font-bold transition-colors ${
                    error
                      ? 'border-[#ff5555] text-[#ff5555] bg-[#1a0a0a]/80'
                      : char
                      ? 'border-white/70 bg-white/12 text-white'
                      : 'glossy-obsidian-well text-[#6c7b73]'
                  }`}
                >
                  {char ? '■' : '·'}
                </div>
              );
            })}
          </div>

          {error && (
            <p className="text-[11px] text-[#ff6666] uppercase font-bold tracking-wider">
              Access Rejected: Invalid Code
            </p>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleKeyPress(digit)}
                className="btn-frosted rounded-xl py-3 text-sm font-mono font-bold cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                playTactileClick();
                setPin('');
              }}
              className="btn-frosted rounded-xl py-3 text-[#8da397] hover:text-white text-xs font-mono uppercase cursor-pointer"
            >
              CLR
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              className="btn-frosted rounded-xl py-3 text-sm font-mono font-bold cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="btn-frosted rounded-xl py-3 text-[#8da397] hover:text-white text-xs font-mono uppercase cursor-pointer"
            >
              DEL
            </button>
          </div>

          {/* Keyboard input support for accessibility */}
          <form onSubmit={handleDirectSubmit} className="pt-2">
            <input
              type="password"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                setPin(val);
                if (val.length === 4) verifyPin(val);
              }}
              placeholder="Or type passcode..."
              className="w-full glossy-obsidian-input rounded-xl p-2.5 text-center text-xs uppercase text-white placeholder-[#55635c] focus:outline-none"
            />
          </form>

          <div className="text-[9px] text-[#6d7c74] uppercase pt-1">
            AUTHORIZED ATELIER PERSONNEL ONLY
          </div>
        </div>
      </div>
    </div>
  );
};
