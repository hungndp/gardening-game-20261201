// Wrenhollow Garden — sound: tiny synthesised effects on WebAudio, no files.
// Plant (soft thock), water (noise wash), harvest (two-note chime), coins (arpeggio),
// feat (little fanfare), error (low buzz). Created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, vol, when = 0, lowpass = 1200) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t);
}

export const sfx = {
  plant() { tone(220, 0.12, 'triangle', 0.12); noise(0.08, 0.05, 0, 800); },
  water() { noise(0.35, 0.10, 0, 900); tone(520, 0.15, 'sine', 0.04, 0.05); },
  harvest() { tone(660, 0.12, 'sine', 0.12); tone(880, 0.18, 'sine', 0.12, 0.09); },
  coins() { tone(880, 0.1, 'square', 0.06); tone(1174, 0.1, 'square', 0.06, 0.08); tone(1568, 0.16, 'square', 0.06, 0.16); },
  feat() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.1); tone(784, 0.22, 'triangle', 0.12, 0.2); },
  error() { tone(140, 0.18, 'sawtooth', 0.07); },
  click() { tone(440, 0.05, 'sine', 0.06); },
  day() { tone(392, 0.15, 'sine', 0.08); tone(523, 0.2, 'sine', 0.08, 0.12); },
};
