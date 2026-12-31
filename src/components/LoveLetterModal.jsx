import React, { useEffect, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { CONFIG } from '../config';

export default function LoveLetterModal({ open, onClose, partnerName }) {
  const [typed, setTyped] = useState('');
  const fullText = `${CONFIG.letterTitle}\n\n${CONFIG.letterBody}`;

  useEffect(() => {
    if (!open) {
      setTyped('');
      return;
    }
    let idx = 0;
    const timer = setInterval(() => {
      idx += 1;
      setTyped(fullText.slice(0, idx));
      if (idx >= fullText.length) {
        clearInterval(timer);
      }
    }, 34);
    return () => clearInterval(timer);
  }, [open, fullText]);

  if (!open) return null;

  const lines = typed.split('\n');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070312]/70 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#fbf3df] text-[#3a241f] p-7 sm:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.65)] border border-[#e6d2a2]">
        {/* Red Wax Seal Heart at top */}
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-rose-500 to-red-700 flex items-center justify-center shadow-[0_6px_18px_rgba(190,18,60,0.55)] border-2 border-[#f7e1b5]">
          <Heart className="w-5 h-5 text-white fill-white" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full hover:bg-black/10 text-[#6e4a41] transition"
          aria-label="Close letter"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mt-4 min-h-[210px] font-display text-base sm:text-lg leading-relaxed whitespace-pre-wrap">
          {lines.map((line, i) => (
            <p
              key={i}
              className={i === 0 ? 'font-bold text-xl sm:text-2xl text-[#a61c4d] mb-2' : 'mb-2'}
            >
              {line}
              {i === lines.length - 1 && (
                <span className="inline-block w-0.5 h-5 bg-[#a61c4d] ml-0.5 align-middle caret-blink" />
              )}
            </p>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#e2cf9f] pt-3">
          <span className="font-script text-2xl text-[#b8255f]">
            For {partnerName || 'You'} ♥
          </span>
          <button
            type="button"
            onClick={onClose}
            className="pink-pill px-5 py-2 rounded-full text-xs font-bold text-white"
          >
            Back to Island
          </button>
        </div>
      </div>
    </div>
  );
}
