// Pure Web Audio procedural SFX (no external audio files needed!)
let audioCtx = null;
let muted = false;

function getCtx() {
  if (muted) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxMuted(value) {
  muted = Boolean(value);
}

export function playFirecrackerLaunch() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.exponentialRampToValueAtTime(1450, now + 0.55);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.6);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.62);
}

export function playFirecrackerBoom(intensity = 1) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Low thump
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'triangle';
  sub.frequency.setValueAtTime(125, now);
  sub.frequency.exponentialRampToValueAtTime(34, now + 0.35);
  subGain.gain.setValueAtTime(0.18 * intensity, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  sub.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.45);

  // Filtered noise burst (crackle pop)
  const bufferSize = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.pow(1 - i / bufferSize, 2.2);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100 + Math.random() * 900, now);
  filter.Q.setValueAtTime(0.7, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.16 * intensity, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);

  // Little crackling sparks after the main pop
  for (let i = 0; i < 4; i++) {
    const delay = 0.09 + Math.random() * 0.28;
    const crackOsc = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crackOsc.type = 'square';
    crackOsc.frequency.setValueAtTime(1600 + Math.random() * 2400, now + delay);
    crackGain.gain.setValueAtTime(0.018 * intensity, now + delay);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.04);
    crackOsc.connect(crackGain);
    crackGain.connect(ctx.destination);
    crackOsc.start(now + delay);
    crackOsc.stop(now + delay + 0.05);
  }
}

export function playLoveChime() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.075);
    gain.gain.setValueAtTime(0.001, now + i * 0.075);
    gain.gain.linearRampToValueAtTime(0.06, now + i * 0.075 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.075 + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.075);
    osc.stop(now + i * 0.075 + 0.45);
  });
}
