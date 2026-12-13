// Saltmarsh Banner — tiny WebAudio synth. No files, no network.
// One job: every sound in the game, generated from oscillators and noise.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.12, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.02);
}

function noiseBurst(dur, gain) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const amp = ac.createGain();
  amp.gain.value = gain || 0.15;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { tone(220, 0.12, 'sine', 0.07, 330); },
  swing() { noiseBurst(0.12, 0.08); },
  hit() { tone(160, 0.16, 'square', 0.1, 70); noiseBurst(0.1, 0.12); },
  miss() { tone(520, 0.14, 'sine', 0.06, 260); },
  heal() { tone(523, 0.18, 'sine', 0.09); setTimeout(() => tone(784, 0.22, 'sine', 0.09), 90); },
  shield() { tone(392, 0.2, 'triangle', 0.1, 523); },
  trap() { tone(180, 0.15, 'square', 0.09, 90); },
  slam() { tone(70, 0.4, 'sine', 0.22, 38); noiseBurst(0.35, 0.2); },
  death() { tone(300, 0.35, 'sawtooth', 0.08, 60); },
  turn() { tone(880, 0.09, 'triangle', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 130)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.1), i * 150)); },
};
