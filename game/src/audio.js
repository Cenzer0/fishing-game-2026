// Every sound is synthesized with WebAudio: no audio files, nothing to download.
// A soft lake ambience (filtered noise), birds at dawn, and one cue per fishing beat.
let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startLakeAmbience();
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, { gain = 0.25, freq = 900, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}
function startLakeAmbience() {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  castCharge() { noiseBurst(0.25, { gain: 0.06, freq: 1400, q: 2 }); },
  castThrow() { noiseBurst(0.4, { gain: 0.14, freq: 2200, q: 3 }); tone(620, 0.35, { gain: 0.05, slide: 500 }); },
  plop(big = false) { tone(big ? 240 : 380, 0.22, { gain: 0.22, slide: -220 }); noiseBurst(0.18, { gain: 0.12, freq: 700 }); },
  nibble() { tone(880, 0.09, { gain: 0.1 }); tone(1174, 0.09, { gain: 0.08, delay: 0.09 }); },
  bite() { tone(1318, 0.16, { type: 'triangle', gain: 0.24 }); tone(1760, 0.22, { type: 'triangle', gain: 0.2, delay: 0.1 }); noiseBurst(0.25, { gain: 0.18, freq: 1000 }); },
  hook() { noiseBurst(0.3, { gain: 0.2, freq: 1600, q: 2 }); tone(392, 0.25, { type: 'triangle', gain: 0.16, slide: 300 }); },
  reelClick() { noiseBurst(0.03, { gain: 0.07, freq: 3000, q: 6 }); },
  surge() { tone(196, 0.4, { type: 'sawtooth', gain: 0.06, slide: 160 }); noiseBurst(0.4, { gain: 0.1, freq: 600 }); },
  splash() { noiseBurst(0.5, { gain: 0.28, freq: 900, q: 0.6 }); noiseBurst(0.35, { gain: 0.16, freq: 1800, delay: 0.06 }); },
  snap() { tone(1400, 0.12, { type: 'square', gain: 0.1, slide: -1100 }); noiseBurst(0.2, { gain: 0.15, freq: 2500 }); },
  escape() { tone(523, 0.3, { gain: 0.14, slide: -260 }); tone(349, 0.4, { gain: 0.12, delay: 0.16, slide: -120 }); },
  catchJingle(rarity = 1) {
    const base = [523, 659, 784, 1046, 1318];
    base.slice(0, 3 + Math.min(2, rarity - 1)).forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.18, delay: i * 0.11 }));
    noiseBurst(0.4, { gain: 0.1, freq: 5000, q: 4, delay: 0.1 });
  },
  coin() { tone(1568, 0.12, { type: 'square', gain: 0.05 }); tone(2093, 0.24, { type: 'square', gain: 0.05, delay: 0.07 }); },
  buy() { sfx.coin(); tone(784, 0.3, { type: 'triangle', gain: 0.14, delay: 0.14 }); },
  denied() { tone(220, 0.2, { type: 'triangle', gain: 0.14 }); tone(185, 0.3, { type: 'triangle', gain: 0.14, delay: 0.13 }); },
  bird() { const f = 2200 + Math.random() * 900; tone(f, 0.12, { gain: 0.035, slide: 500 }); tone(f * 1.12, 0.1, { gain: 0.03, delay: 0.16, slide: -400 }); },
  page() { noiseBurst(0.15, { gain: 0.08, freq: 2400, q: 1.5 }); },
};
