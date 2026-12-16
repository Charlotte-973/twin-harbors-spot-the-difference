// All sound is synthesized with WebAudio: no audio files, nothing to load.
// A soft two-oscillator pad hums underneath; finds chime up a pentatonic ladder
// as the streak grows, a wrong click thuds, and a win plays a little fanfare.

let ctx = null;
let master = null;
let padNodes = null;
export let muted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}

function tone(freq, { type = 'sine', dur = 0.25, vol = 0.18, delay = 0, glide = null } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export function sfxFound(streak) {
  const base = LADDER[Math.min(streak, LADDER.length - 1)];
  tone(base, { type: 'triangle', dur: 0.32, vol: 0.22 });
  tone(base * 1.5, { type: 'sine', dur: 0.4, vol: 0.14, delay: 0.07 });
  tone(base * 2, { type: 'sine', dur: 0.5, vol: 0.08, delay: 0.14 });
}

export function sfxWrong() {
  tone(160, { type: 'square', dur: 0.18, vol: 0.07, glide: 110 });
  tone(82, { type: 'sine', dur: 0.24, vol: 0.16, glide: 60 });
}

export function sfxHint() {
  tone(1318.51, { type: 'sine', dur: 0.5, vol: 0.1 });
  tone(1760.0, { type: 'sine', dur: 0.65, vol: 0.09, delay: 0.12 });
  tone(2093.0, { type: 'sine', dur: 0.8, vol: 0.06, delay: 0.24 });
}

export function sfxClick() {
  tone(740, { type: 'triangle', dur: 0.09, vol: 0.1 });
}

export function sfxWin() {
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.42, vol: 0.2, delay: i * 0.13 }));
  tone(261.63, { type: 'sine', dur: 1.4, vol: 0.12, delay: 0.1 });
}

export function sfxLose() {
  [392, 349.23, 311.13, 261.63].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.4, vol: 0.16, delay: i * 0.18 }));
}

/** Start the quiet ambient pad (called on the first user gesture). */
export function startPad() {
  if (!ensure() || padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 720;
  const oscs = [196.0, 246.94, 293.66].map((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    osc.detune.value = i * 4 - 4;
    osc.connect(filter);
    osc.start();
    return osc;
  });
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  filter.connect(gain).connect(master);
  padNodes = { gain, oscs, lfo };
}
