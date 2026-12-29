// audio.js — every sound synthesized: granite rumble on pebbled ice,
// the clack of a take-out, brush swish while sweeping, and the skip's
// short call when a stone is delivered. No audio files, no network.

let ctx = null;
let rumbleGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise: stone on pebble
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
  src.connect(filter).connect(rumbleGain).connect(ctx.destination);
  src.start();
}

export function setRumble(speed, sweeping) {
  if (!ctx || !rumbleGain) return;
  const target = muted ? 0 : Math.min(0.24, speed / 2400) * (sweeping ? 1.5 : 1);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

export function clack(strength) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 4, t);
  osc.frequency.exponentialRampToValueAtTime(640, t + 0.07);
  gain.gain.setValueAtTime(Math.min(0.5, 0.08 + strength / 320), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.12);
}

export function chime(good) {
  if (!ctx || muted) return;
  const notes = good ? [659, 880, 1318] : [392, 330];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}

export function toggleMute() { muted = !muted; if (muted) setRumble(0, false); return muted; }
export function isMuted() { return muted; }
