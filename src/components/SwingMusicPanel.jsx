import React, { useState } from 'react';
import { Music, X, ExternalLink, Sparkles } from 'lucide-react';

// Convert any pasted Spotify or YouTube link into an instant zero-file embed URL!
function toEmbedUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return null;

  // Spotify: https://open.spotify.com/track/ID or /playlist/ID or /album/ID
  const spotifyMatch = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|playlist|album)\/([a-zA-Z0-9]+)/i);
  if (spotifyMatch) {
    return {
      type: 'spotify',
      src: `https://open.spotify.com/embed/${spotifyMatch[1]}/${spotifyMatch[2]}?utm_source=generator&theme=0`,
      original: url,
    };
  }

  // YouTube: watch?v=ID or youtu.be/ID or shorts/ID
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/i);
  if (ytMatch) {
    return {
      type: 'youtube',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
      original: url,
    };
  }

  return null;
}

const PRESET_SONGS = [
  {
    label: 'Perfect — Ed Sheeran',
    url: 'https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v',
  },
];

export default function SwingMusicPanel({
  open,
  onClose,
  sharedUrl,
  sharedBy,
  onShareUrl,
}) {
  const [input, setInput] = useState(sharedUrl || '');
  const [error, setError] = useState('');

  if (!open) return null;

  const activeEmbed = toEmbedUrl(sharedUrl || PRESET_SONGS[0].url);

  function handleLoad(e) {
    e.preventDefault();
    setError('');
    const parsed = toEmbedUrl(input);
    if (!parsed) {
      setError('Paste a valid Spotify song/playlist link or YouTube link!');
      return;
    }
    onShareUrl(input.trim());
  }

  return (
    <div className="fixed top-16 right-3 sm:right-5 z-40 w-[300px] sm:w-[340px] glass-panel rounded-2xl p-3.5 border border-pink-300/35 text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-pink-200">
          <Music className="w-4 h-4 text-pink-400" />
          <span>Swing Music Player (Spotify / YT)</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full hover:bg-white/15 text-purple-200"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {sharedBy && (
        <p className="text-[10px] text-pink-200/80 mb-2 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-300" />
          Synced live — chosen by <strong>{sharedBy}</strong>
        </p>
      )}

      {/* Paste ANY Spotify or YouTube link */}
      <form onSubmit={handleLoad} className="flex gap-1.5 mb-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste Spotify or YouTube link..."
          className="flex-1 rounded-xl bg-black/45 border border-white/15 px-2.5 py-1.5 text-[11px] text-white placeholder-purple-300/50 focus:outline-none focus:border-pink-400"
        />
        <button
          type="submit"
          className="pink-pill px-3 py-1.5 rounded-xl text-[11px] font-bold text-white shrink-0"
        >
          Play
        </button>
      </form>

      {error && <p className="text-[10px] text-rose-300 mb-2">{error}</p>}

      {/* Instant Embed Player */}
      {activeEmbed && (
        <div className="rounded-xl overflow-hidden bg-black/50 border border-white/10">
          {activeEmbed.type === 'spotify' ? (
            <iframe
              title="Spotify Swing Player"
              src={activeEmbed.src}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="border-0"
            />
          ) : (
            <iframe
              title="YouTube Swing Player"
              src={activeEmbed.src}
              width="100%"
              height="170"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="border-0"
            />
          )}
        </div>
      )}

      <div className="mt-2.5 rounded-xl bg-white/5 border border-white/10 px-2.5 py-2 text-[10px] leading-relaxed text-purple-100/80">
        <strong>Tip for full song together:</strong> Paste a <strong>YouTube link</strong> for instant full-length playback, or use <strong>Spotify Jam</strong> (sign in to Spotify in browser for full track instead of 30s preview).
        {activeEmbed?.original && (
          <a
            href={activeEmbed.original}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-pink-300 font-semibold hover:underline"
          >
            Open in {activeEmbed.type === 'spotify' ? 'Spotify' : 'YouTube'} <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
}
