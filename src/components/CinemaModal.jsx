import React, { useState } from 'react';
import { Heart, X, Music } from 'lucide-react';
import { CONFIG } from '../config';

export default function CinemaModal({ open, onClose, coupleLabel }) {
  const [videoMissing, setVideoMissing] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-[#070312]/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl glass-panel rounded-3xl overflow-hidden border border-pink-300/35 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-pink-200 text-sm font-semibold">
            <Heart className="w-4 h-4 fill-pink-400 text-pink-400" />
            <span>Outdoor Cinema — {coupleLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-[#1d0e3d] via-[#4a185b] to-[#831f5f] flex items-center justify-center border border-pink-400/25">
          {!videoMissing ? (
            <video
              src={CONFIG.cinemaVideoUrl}
              controls
              autoPlay
              playsInline
              onError={() => setVideoMissing(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-center px-6">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-pink-500/25 border border-pink-300/40 flex items-center justify-center">
                <Music className="w-7 h-7 text-pink-200" />
              </div>
              <h3 className="font-script-glow text-4xl sm:text-5xl text-pink-100 mb-2">
                {coupleLabel}
              </h3>
              <p className="text-xs sm:text-sm text-pink-100/80 max-w-md mx-auto">
                Add your video file at <code className="bg-black/40 px-1.5 py-0.5 rounded">public/video/memory.mp4</code> and it will play right here and on the 3D beach screen!
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="pink-pill px-6 py-2 rounded-full text-xs sm:text-sm font-bold text-white"
          >
            Back to Island
          </button>
        </div>
      </div>
    </div>
  );
}
