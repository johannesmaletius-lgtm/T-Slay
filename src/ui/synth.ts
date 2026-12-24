/** Kleine synthetische Klangpalette ohne Dateien. Sie springt ein, solange eine Aufnahme noch lädt oder fehlt. */
type Voice = { type?: OscillatorType; from: number; to?: number; dur: number; gain?: number; delay?: number };

let out: { ctx: AudioContext; bus: AudioNode } | null = null;
export const connectSynth = (ctx: AudioContext, bus: AudioNode): void => { out = { ctx, bus }; };

function tone(v: Voice): void {
  if (!out) return;
  const { ctx: c, bus } = out;
  const t = c.currentTime + (v.delay ?? 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = v.type ?? 'sine';
  o.frequency.setValueAtTime(v.from, t);
  if (v.to) o.frequency.exponentialRampToValueAtTime(v.to, t + v.dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v.gain ?? 0.2, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + v.dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + v.dur + 0.02);
}

function noise(dur: number, freq: number, gain = 0.25, q = 0.8, delay = 0): void {
  if (!out) return;
  const { ctx: c, bus } = out;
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
  src.connect(f).connect(g).connect(bus);
  src.start(t);
}

export const synth = {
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
