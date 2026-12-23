/** Kleine synthetische Klangpalette. Keine Dateien, startet erst nach einer Eingabe. */
type Voice = { type?: OscillatorType; from: number; to?: number; dur: number; gain?: number; delay?: number };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let drone: { stop(): void } | null = null;
let enabled = true;
let mood: 'maren' | 'sahr' | 'noctum' | 'title' = 'title';

function ready(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(v: Voice): void {
  const c = ready();
  if (!c || !master) return;
  const t = c.currentTime + (v.delay ?? 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = v.type ?? 'sine';
  o.frequency.setValueAtTime(v.from, t);
  if (v.to) o.frequency.exponentialRampToValueAtTime(v.to, t + v.dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v.gain ?? 0.2, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + v.dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + v.dur + 0.02);
}

function noise(dur: number, freq: number, gain = 0.25, q = 0.8, delay = 0): void {
  const c = ready();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  tap: () => tone({ type: 'triangle', from: 520, to: 400, dur: 0.06, gain: 0.08 }),
  select: () => tone({ type: 'triangle', from: 330, to: 495, dur: 0.09, gain: 0.1 }),
  deny: () => tone({ type: 'square', from: 140, to: 110, dur: 0.12, gain: 0.05 }),
  hit: (power = 1) => { noise(0.16, 900, 0.35 * power); tone({ type: 'triangle', from: 190, to: 60, dur: 0.18, gain: 0.3 * power }); },
  heavy: () => { noise(0.5, 260, 0.7, 0.5); tone({ type: 'sine', from: 110, to: 32, dur: 0.6, gain: 0.55 }); },
  block: () => { noise(0.1, 2600, 0.14, 3); tone({ type: 'triangle', from: 240, to: 300, dur: 0.16, gain: 0.14 }); },
  heal: () => [392, 523, 659].forEach((f, i) => tone({ from: f, dur: 0.35, gain: 0.09, delay: i * 0.07 })),
  mark: () => tone({ type: 'sine', from: 1200, to: 1500, dur: 0.12, gain: 0.07 }),
  bend: () => tone({ type: 'sawtooth', from: 300, to: 620, dur: 0.22, gain: 0.05 }),
  charge: () => tone({ type: 'sawtooth', from: 60, to: 130, dur: 0.6, gain: 0.09 }),
  down: () => { tone({ type: 'triangle', from: 220, to: 50, dur: 0.5, gain: 0.22 }); noise(0.4, 400, 0.2); },
  round: () => tone({ type: 'sine', from: 98, dur: 0.7, gain: 0.22 }),
  storm: () => noise(1.1, 500, 0.6, 0.3),
  win: () => [262, 392, 523, 784].forEach((f, i) => tone({ from: f, dur: 0.7, gain: 0.12, delay: i * 0.12 })),
  lose: () => [196, 185, 147, 98].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.8, gain: 0.14, delay: i * 0.2 })),
  gain: () => [659, 880].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.25, gain: 0.09, delay: i * 0.08 })),
};

/** Leiser Grundton je Welt. */
function startDrone(): void {
  drone?.stop();
  drone = null;
  const c = ready();
  if (!c || !master) return;
  const freqs = { title: [55, 82.5], maren: [49, 73.4], sahr: [58.3, 87.3], noctum: [41.2, 61.7] }[mood];
  const g = c.createGain(), f = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain();
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 3);
  f.type = 'lowpass';
  f.frequency.value = 220;
  lfo.frequency.value = 0.06;
  lg.gain.value = 90;
  lfo.connect(lg).connect(f.frequency);
  const os = freqs.flatMap((x) => [x, x * 1.004]).map((x) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = x;
    o.connect(f);
    o.start();
    return o;
  });
  f.connect(g).connect(master);
  lfo.start();
  drone = {
    stop() {
      const t = c.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      [...os, lfo].forEach((o) => o.stop(t + 1.3));
    },
  };
}

export function setSound(on: boolean): void {
  enabled = on;
  if (!on) {
    drone?.stop();
    drone = null;
    if (ctx) void ctx.suspend();
  } else if (ctx) startDrone();
}

export function setMood(m: typeof mood): void {
  if (m === mood && drone) return;
  mood = m;
  if (ctx && enabled) startDrone();
}

/** Beim ersten Tippen aufrufen, Browser erlauben Ton erst dann. */
export function unlockSound(): void {
  if (enabled && !drone) startDrone();
}

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend();
  else if (enabled) void ctx.resume();
});
