// Lantern Vale sound: tiny WebAudio chimes, no audio files. The context
// is created on the first user gesture, as browsers require.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, start, length, type, volume) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume || 0.5, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

// A soft two-note greeting when a villager speaks.
export function playGreet() {
  tone(660, 0, 0.18, "triangle", 0.4);
  tone(880, 0.09, 0.22, "triangle", 0.35);
}

// Rising sparkle for picking up a lantern or firefly.
export function playPickup() {
  tone(1046, 0, 0.16, "sine", 0.45);
  tone(1318, 0.07, 0.2, "sine", 0.4);
  tone(1568, 0.14, 0.26, "sine", 0.35);
}

// Warm bell chord when a festival lantern is lit at a landmark.
export function playLantern() {
  tone(523, 0, 0.7, "triangle", 0.5);
  tone(659, 0.05, 0.7, "triangle", 0.4);
  tone(784, 0.1, 0.9, "triangle", 0.4);
  tone(1046, 0.18, 1.1, "sine", 0.35);
}

// Coin clink when a villager tips you.
export function playCoin() {
  tone(1568, 0, 0.1, "square", 0.12);
  tone(2093, 0.06, 0.22, "square", 0.1);
}

// Little wooden creaks while the cart rolls.
export function playCartRoll() {
  tone(140 + Math.random() * 40, 0, 0.09, "sawtooth", 0.05);
}

// The beacon fanfare: a small major arpeggio.
export function playBeacon() {
  [392, 523, 659, 784, 1046, 1318].forEach((freq, i) => {
    tone(freq, i * 0.13, 0.9, "triangle", 0.42);
  });
}

// Gentle night crickets, called sparsely by the main loop after dusk.
export function playCricket() {
  tone(4200, 0, 0.05, "sine", 0.05);
  tone(4200, 0.09, 0.05, "sine", 0.05);
  tone(4200, 0.18, 0.07, "sine", 0.04);
}
