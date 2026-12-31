import React, { useState } from 'react';
import { Sparkles, Users, Heart, Globe, User } from 'lucide-react';

export default function Lobby({ onEnter }) {
  const [mode, setMode] = useState('local'); // 'local' | 'online'
  const [playerCount, setPlayerCount] = useState(2); // 2 or 3
  const [roomCode, setRoomCode] = useState('LOVE27');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const [players, setPlayers] = useState([
    { name: '', gender: 'male' },
    { name: '', gender: 'female' },
    { name: '', gender: 'female' },
  ]);

  function updatePlayer(idx, patch) {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  async function handleStart(e) {
    e.preventDefault();
    setError('');
    setJoining(true);

    const activePlayers = players.slice(0, playerCount).map((p, i) => ({
      name: p.name.trim() || (i === 0 ? 'Arjun' : i === 1 ? 'Ananya' : 'Riya'),
      gender: p.gender,
    }));

    try {
      const res = await onEnter({
        mode,
        playerCount,
        roomCode: roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'LOVE27',
        players: activePlayers,
      });
      if (res && res.error) {
        setError(res.error);
      }
    } catch (err) {
      setError('Could not connect to multiplayer server. Switch to Local Duo/Trio mode or start the server.');
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070312]/55 backdrop-blur-sm overflow-y-auto">
      <form
        onSubmit={handleStart}
        className="glass-panel w-full max-w-lg rounded-3xl p-6 sm:p-7 text-white my-auto"
      >
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/35 text-pink-200 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            New Year 2027 Interactive Island
          </div>
          <h1 className="font-script-glow text-5xl sm:text-6xl text-pink-200 leading-none">
            Love Island
          </h1>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-2">
            Pick your character, enter names, and explore with fireworks & sky wishes ✨
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/35 border border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setMode('local')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
              mode === 'local'
                ? 'bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white shadow-lg'
                : 'text-purple-200/75 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            Local 2–3 Players
          </button>
          <button
            type="button"
            onClick={() => setMode('online')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
              mode === 'online'
                ? 'bg-gradient-to-r from-pink-500 to-fuchsia-500 text-white shadow-lg'
                : 'text-purple-200/75 hover:text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            Online Room
          </button>
        </div>

        {/* Player Count */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="text-xs font-semibold text-pink-100/90">How many characters?</span>
          <div className="flex gap-2">
            {[2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPlayerCount(n)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
                  playerCount === n
                    ? 'bg-pink-500 border-pink-300 text-white shadow-[0_0_16px_rgba(255,95,178,0.5)]'
                    : 'bg-white/5 border-white/15 text-purple-200 hover:bg-white/10'
                }`}
              >
                {n} Players
              </button>
            ))}
          </div>
        </div>

        {/* Online Room Code */}
        {mode === 'online' && (
          <div className="mb-4">
            <label className="block text-xs font-semibold text-pink-100/90 mb-1.5">
              Room Code (share with your partner/friends)
            </label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={10}
              placeholder="LOVE27"
              className="w-full rounded-xl bg-black/40 border border-pink-300/25 px-3.5 py-2.5 text-sm font-bold tracking-widest text-white placeholder-purple-300/40 focus:outline-none focus:border-pink-400"
            />
          </div>
        )}

        {/* Character Setup Cards */}
        <div className="space-y-3 mb-5">
          {(mode === 'online' ? players.slice(0, 1) : players.slice(0, playerCount)).map((p, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white/5 border border-white/12 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex-1">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-pink-200/80 mb-1">
                  <User className="w-3 h-3" />
                  {mode === 'online' ? 'Your Character' : `Character ${idx + 1}`}
                </label>
                <input
                  type="text"
                  value={p.name}
                  onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                  maxLength={18}
                  placeholder={idx === 0 ? 'Enter name (e.g. Arjun)' : idx === 1 ? 'Enter name (e.g. Ananya)' : 'Enter name (e.g. Riya)'}
                  className="w-full rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-sm text-white placeholder-purple-200/40 focus:outline-none focus:border-pink-400"
                />
              </div>

              {/* Gender Choice: Male / Female both available */}
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => updatePlayer(idx, { gender: 'male' })}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    p.gender === 'male'
                      ? 'bg-indigo-500 border-indigo-300 text-white shadow-[0_0_14px_rgba(99,102,241,0.6)]'
                      : 'bg-black/30 border-white/15 text-purple-200 hover:bg-white/10'
                  }`}
                >
                  ♂ Male
                </button>
                <button
                  type="button"
                  onClick={() => updatePlayer(idx, { gender: 'female' })}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    p.gender === 'female'
                      ? 'bg-pink-500 border-pink-300 text-white shadow-[0_0_14px_rgba(255,95,178,0.6)]'
                      : 'bg-black/30 border-white/15 text-purple-200 hover:bg-white/10'
                  }`}
                >
                  ♀ Female
                </button>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-xs text-rose-100">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={joining}
          className="pink-pill w-full py-3.5 rounded-full text-sm sm:text-base font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Heart className="w-4 h-4 fill-current" />
          {joining ? 'Entering Island...' : 'Enter Our Island ✨'}
        </button>

        <p className="text-center text-[11px] text-purple-200/65 mt-3">
          Move with the <strong>Joystick</strong> or WASD • Walk close to <strong>Kiss, Hug & Hold Hands</strong> • Zones trigger <strong>Firecrackers</strong>!
        </p>
      </form>
    </div>
  );
}
