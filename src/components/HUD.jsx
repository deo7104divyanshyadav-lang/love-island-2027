import React, { useRef, useState } from 'react';
import {
  Heart,
  Volume2,
  VolumeX,
  Sparkles,
  Copy,
  Check,
  Users,
  MapPin,
  X,
  Moon,
  Music,
} from 'lucide-react';
import { CONFIG } from '../config';

function VirtualJoystick({ onMove }) {
  const baseRef = useRef(null);
  const draggingRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  function updateFromPointer(clientX, clientY) {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxRadius, dy / maxRadius);
  }

  function handlePointerDown(e) {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  }

  function handlePointerUp() {
    draggingRef.current = false;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-28 h-28 rounded-full bg-[#130a2b]/65 backdrop-blur-md border border-pink-300/35 shadow-[0_0_25px_rgba(255,95,178,0.28)] touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
      >
        <div className="w-20 h-20 rounded-full border border-white/10" />
        <div
          className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-pink-300 via-pink-500 to-fuchsia-600 border-2 border-white/75 shadow-[0_0_18px_rgba(255,95,178,0.7)]"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            transition: draggingRef.current ? 'none' : 'transform 0.14s ease-out',
          }}
        />
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-widest text-pink-200/75">
        Move / WASD
      </span>
    </div>
  );
}

export default function HUD({
  mode,
  roomCode,
  players,
  activePlayerId,
  activeZoneObj,
  nearbyPlayer,
  activeCoupleAction,
  muted,
  onToggleMute,
  onJoystickMove,
  onCoupleAction,
  onZoneAction,
  onSwitchPlayer,
  onJumpToZone,
  onFireCrackerNow,
  lookingAtSky,
  onToggleSkyLook,
  onToggleMusic,
  showSpecialButton,
  specialButtonLabel,
  onSpecialAction,
  coupleBanner,
}) {
  const [copied, setCopied] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  function copyRoom() {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(roomCode).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-30 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Room & Players Info */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="glass-panel rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs">
            <Users className="w-3.5 h-3.5 text-pink-300" />
            <span className="font-bold text-white">{players.length}</span>
            <span className="text-purple-200/80 hidden sm:inline">
              {mode === 'online' ? 'Online' : 'Local'}
            </span>
            {mode === 'online' && (
              <button
                type="button"
                onClick={copyRoom}
                className="ml-1 px-2 py-0.5 rounded-full bg-pink-500/25 border border-pink-300/35 text-pink-100 font-bold tracking-wider flex items-center gap-1"
              >
                {roomCode}
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </button>
            )}
          </div>

          {mode === 'local' && players.length > 1 && (
            <button
              type="button"
              onClick={onSwitchPlayer}
              className="glass-panel rounded-full px-3 py-1.5 text-xs font-semibold text-pink-100 hover:bg-pink-500/25 transition"
            >
              Switch Character
            </button>
          )}
        </div>

        {/* Right Quick Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={onToggleSkyLook}
            className={`glass-panel rounded-full px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition ${
              lookingAtSky
                ? 'bg-pink-500/45 border-pink-300 text-white shadow-[0_0_14px_rgba(255,95,178,0.5)]'
                : 'text-indigo-100 hover:bg-indigo-400/20'
            }`}
            title="Look up at Her Photo Moon & Sky Fireworks (R/F or drag screen)"
          >
            <Moon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lookingAtSky ? 'Look Ground' : 'Look Sky'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            className="glass-panel rounded-full px-3 py-1.5 text-xs font-semibold text-pink-200 flex items-center gap-1.5 hover:bg-pink-400/20 transition"
            title="Play any song via Spotify or YouTube link"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Music</span>
          </button>

          <button
            type="button"
            onClick={onFireCrackerNow}
            className="glass-panel rounded-full px-3 py-1.5 text-xs font-semibold text-amber-200 flex items-center gap-1.5 hover:bg-amber-400/20 transition"
            title="Burst Firecrackers + Love You Baccha in Sky"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Firecrackers</span>
          </button>

          <button
            type="button"
            onClick={() => setMapOpen((v) => !v)}
            className="glass-panel rounded-full px-3 py-1.5 text-xs font-semibold text-pink-100 flex items-center gap-1.5 hover:bg-white/10 transition"
          >
            {mapOpen ? <X className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Zones</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="glass-panel rounded-full p-2 text-pink-100 hover:bg-white/10 transition"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Zones Quick-Jump Drawer */}
      {mapOpen && (
        <div className="pointer-events-auto self-end glass-panel rounded-2xl p-3 mt-2 max-w-xs w-full grid grid-cols-3 gap-1.5">
          {CONFIG.zones.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                onJumpToZone(z.id);
                setMapOpen(false);
              }}
              className={`rounded-xl px-2 py-2 text-[11px] font-semibold border transition flex flex-col items-center gap-0.5 ${
                activeZoneObj?.id === z.id
                  ? 'bg-pink-500/40 border-pink-300 text-white'
                  : 'bg-white/5 border-white/10 text-purple-100 hover:bg-white/15'
              }`}
            >
              <span className="text-sm">{z.emoji}</span>
              <span className="truncate w-full text-center">{z.shortLabel}</span>
            </button>
          ))}
        </div>
      )}

      {/* Center Top Couple Action Banner (Kiss / Hug / Hold Hands / Zone Title) */}
      <div className="flex flex-col items-center gap-2 mt-auto mb-auto pointer-events-none">
        {coupleBanner && (
          <div className="glass-panel px-5 py-2 rounded-full text-sm sm:text-base font-semibold text-pink-100 animate-float border border-pink-300/45 shadow-[0_0_28px_rgba(255,95,178,0.45)]">
            {coupleBanner}
          </div>
        )}
      </div>

      {/* Bottom Controls Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Joystick Bottom-Left */}
        <div className="pointer-events-auto">
          <VirtualJoystick onMove={onJoystickMove} />
        </div>

        {/* Center Contextual Action Pills (Couple proximity + Zone action) */}
        <div className="pointer-events-auto flex flex-col items-center gap-2 pb-1">
          {/* Active special exit button (e.g., Exit Swing / Exit Ferris Wheel / Exit Gallery) */}
          {showSpecialButton && (
            <button
              type="button"
              onClick={onSpecialAction}
              className="pink-pill px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white"
            >
              {specialButtonLabel}
            </button>
          )}

          {/* Close-Range Couple Interaction Buttons: KISS, HUG, HOLD HANDS */}
          {nearbyPlayer && !showSpecialButton && (
            <div className="flex flex-col items-center gap-1.5">
              <div className="text-[11px] font-semibold text-pink-100/90 bg-[#120a29]/70 px-3 py-0.5 rounded-full border border-pink-300/30">
                Close to <span className="text-pink-300 font-bold">{nearbyPlayer.name}</span> 💕
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                <button
                  type="button"
                  onClick={() => onCoupleAction('kiss', nearbyPlayer.id)}
                  className="pink-pill px-4 py-2 rounded-full text-xs sm:text-sm font-bold text-white"
                >
                  💋 Kiss
                </button>
                <button
                  type="button"
                  onClick={() => onCoupleAction('hug', nearbyPlayer.id)}
                  className="pink-pill px-4 py-2 rounded-full text-xs sm:text-sm font-bold text-white"
                >
                  🤗 Hug
                </button>
                {activeCoupleAction === 'holdHands' ? (
                  <button
                    type="button"
                    onClick={() => onCoupleAction('release', nearbyPlayer.id)}
                    className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-white/20 border border-white/40 text-white backdrop-blur-md"
                  >
                    Let Go
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCoupleAction('holdHands', nearbyPlayer.id)}
                    className="pink-pill px-4 py-2 rounded-full text-xs sm:text-sm font-bold text-white"
                  >
                    🤝 Hold Hands
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Zone Interaction Pill */}
          {activeZoneObj?.buttonLabel && !showSpecialButton && (
            <button
              type="button"
              onClick={() => onZoneAction(activeZoneObj.id)}
              className="pink-pill px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              {activeZoneObj.buttonLabel}
            </button>
          )}
        </div>

        {/* Right spacer / active player pill */}
        <div className="hidden sm:flex flex-col items-end gap-1 pb-2">
          <div className="glass-panel rounded-full px-3 py-1 text-[11px] font-semibold text-pink-200">
            {activeZoneObj ? `${activeZoneObj.emoji} ${activeZoneObj.label}` : 'Exploring Island'}
          </div>
          <div className="text-[10px] text-purple-200/70 pr-1">
            Playing as{' '}
            <span className="text-white font-semibold">
              {players.find((p) => p.id === activePlayerId)?.name || 'You'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
