import React, { useState } from 'react';
import { Mail, ArrowRight, Check, Copy } from 'lucide-react';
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
    <section id="manifesto" className="py-16 lg:py-20 bg-transparent border-b border-white/10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="glossy-obsidian-panel rounded-3xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Clear Copy */}
          <div className="relative z-10 lg:col-span-6 space-y-3">
            <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7ea88f]">
              05 · Priority Allocation
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.02em] leading-[1.12] text-balance">
              Enter the Syndicate
            </h2>
            <p className="text-[15px] text-[#aebbb4] leading-[1.65] font-sans max-w-[46ch]">
              Production runs are strictly capped at 300 pieces globally. Join the dispatch list for private drop access 24 hours before public release.
            </p>
          </div>

          {/* Right Column: Aligned Form / Voucher */}
          <div className="relative z-10 lg:col-span-6">
            {!submitted ? (
              <div className="space-y-3">
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7d9187]" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address..."
                      required
                      className="w-full h-11 glossy-obsidian-input rounded-xl pl-10 pr-4 text-xs sm:text-sm text-white placeholder-[#6d8277] focus:outline-none transition-colors font-sans"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-frosted-light rounded-xl h-11 px-6 font-mono text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>Join List</span>
                    <ArrowRight className="w-3.5 h-3.5 text-black" />
                  </button>
                </form>
                <p className="text-[11px] font-mono text-[#7d9187]">
                  No spam. Unsubscribe with one click anytime.
                </p>
              </div>
            ) : (
              <div className="p-5 glossy-obsidian-well rounded-xl border-emerald-400/40 space-y-3 animate-fade-in">
                <div className="flex items-center gap-2 text-white text-xs font-mono font-bold uppercase">
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Priority Access Confirmed</span>
                </div>
                <p className="text-xs sm:text-sm text-[#b2c2b9] font-sans">
                  You&apos;re enrolled for early Drop 05 access. Use your welcome voucher below:
                </p>
                <div className="p-3 bg-black/55 border border-white/15 rounded-xl flex items-center justify-between">
                  <span className="text-sm font-bold text-white tracking-widest font-mono">
                    OBSIDIAN15
                  </span>
                  <button
                    onClick={copyCode}
                    className="btn-frosted-light rounded-lg h-8 px-3 text-xs font-mono uppercase font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3 text-black" /> : <Copy className="w-3 h-3 text-black" />}
                    <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
