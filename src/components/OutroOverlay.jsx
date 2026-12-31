import React from 'react';
import { Sparkles } from 'lucide-react';
import { CONFIG } from '../config';

export default function OutroOverlay({ stage, partnerName, onLaunchFinale, onReturn }) {
  if (!stage) return null;

  if (stage === 'prompt') {
    return (
      <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto glass-panel rounded-3xl px-7 py-5 text-center max-w-md border border-pink-300/40">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-pink-200/80 mb-1">
            Midnight Moment
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white mb-4">
            READY TO LIGHT UP OUR {CONFIG.year}?
          </h2>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onLaunchFinale}
              className="pink-pill px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Light Up {CONFIG.year}!
            </button>
            <button
              type="button"
              onClick={onReturn}
              className="px-4 py-2.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white"
            >
              Stay
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center text-center pointer-events-none px-4">
      <div className="animate-float">
        <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.35em] text-pink-200/90 mb-2">
          A little spark. A sky full of love.
        </p>
        <h1 className="font-sans font-extrabold text-4xl sm:text-6xl tracking-[0.12em] text-white text-glow-white leading-tight">
          HAPPY
          <br />
          NEW YEAR
        </h1>
        <p className="font-script-glow text-5xl sm:text-7xl text-pink-200 mt-1">
          {partnerName || 'My Love'} ♥
        </p>
        <p className="mt-3 text-sm sm:text-base font-bold tracking-[0.25em] text-amber-200/95">
          {CONFIG.skyMessage}
        </p>
      </div>

      <button
        type="button"
        onClick={onReturn}
        className="pointer-events-auto mt-8 pink-pill px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white"
      >
        Keep Exploring ✨
      </button>
    </div>
  );
}
