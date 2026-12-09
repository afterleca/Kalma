import React, { useState } from 'react';
import { Mail, ArrowRight, Check, Copy, Crosshair } from 'lucide-react';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';

export const NewsletterSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    playAddedToCartTone();
    setSubmitted(true);
  };

  const copyCode = () => {
    playTactileClick();
    navigator.clipboard.writeText('OBSIDIAN15');
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <section id="manifesto" className="py-20 lg:py-28 bg-[#030303] border-b border-[#1c1c1c]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6 font-mono">
        
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#777777]">
          <Crosshair className="w-3.5 h-3.5 text-white" />
          <span>[ PRIORITY ALLOCATION DIVISION ]</span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight uppercase">
          Enter The Syndicate
        </h2>

        <p className="text-sm sm:text-base text-[#888888] max-w-xl mx-auto leading-relaxed uppercase">
          Production batches are strictly capped at 300 pieces globally. Register your contact to receive encrypted drop access 24 hours prior to public release.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2 pt-2">
            <div className="relative flex-1">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#555555]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="DISPATCH EMAIL ADDRESS..."
                required
                className="w-full bg-[#080808] border border-[#222222] pl-10 pr-4 py-3 text-xs text-white placeholder-[#555555] focus:outline-none focus:border-white transition-colors uppercase font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-white text-black hover:bg-[#d0d0d0] border border-white font-mono text-xs uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <span>[ SUBSCRIBE ]</span>
              <ArrowRight className="w-3.5 h-3.5 text-black" />
            </button>
          </form>
        ) : (
          <div className="max-w-md mx-auto p-5 bg-[#080808] border border-white text-left space-y-3 animate-fade-in shadow-xl">
            <div className="flex items-center gap-2 text-white text-xs font-bold uppercase">
              <Check className="w-4 h-4" />
              <span>Priority Access Authorized</span>
            </div>
            <p className="text-xs text-[#888888] uppercase">
              Enrolled in Drop 05 encrypted channel. Welcoming voucher initialized:
            </p>
            <div className="p-3 bg-black border border-[#262626] flex items-center justify-between">
              <span className="text-sm font-bold text-white tracking-widest font-mono">OBSIDIAN15</span>
              <button
                onClick={copyCode}
                className="px-3 py-1 bg-white text-black text-xs font-mono uppercase font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedCode ? <Check className="w-3 h-3 text-black" /> : <Copy className="w-3 h-3 text-black" />}
                <span>{copiedCode ? 'COPIED' : 'COPY'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="text-[10px] text-[#555555] uppercase">
          STRICT ZERO-SPAM DIRECTIVE · TERMINATE REGISTRATION AT ANY TIME
        </div>

      </div>
    </section>
  );
};
