/**
 * Ton: Musik und Kulisse je Ort, dazu aufgenommene Geräusche in mehreren Varianten.
 * Startet erst nach einer Eingabe. Dateien laden im Hintergrund, bis dahin springt die Klangpalette aus synth.ts ein.
 * Herkunft und Zuordnung: docs/design/P22-KLANG.md
 */
import manifest from '../content/audio-manifest.json';
import { titleScene, type Scene, type World } from './sound-scenes';
import type { Volume } from './meta';
import { connectSynth, synth } from './synth';

/** `start` und `end` rahmen die Schleife in Sekunden. Davor und dahinter läuft sie kurz weiter, so schadet kein Versatz des Decoders. */
interface Loop { start: number; end: number }
const loops = manifest.loops as Record<string, Loop>;
/** Alle Varianten eines Geräuschs liegen hintereinander in einer Datei, hier stehen ihre Längen in Byte. */
const takes = manifest.sfx as Record<string, number[]>;

type Channel = 'music' | 'ambience';
/** Die Mischung bei vollen Reglern. */
const LEVEL: Record<Channel | 'effects', number> = { music: 0.5, ambience: 0.4, effects: 0.8 };
/** Das Ohr hört Lautstärke nicht linear. Im Quadrat klingt der halbe Regler auch etwa halb so laut. */
export const loudness = (percent: number): number => (percent / 100) ** 2;
const FADE = 1.8;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let hits: GainNode | null = null;
const bus: Partial<Record<Channel, GainNode>> = {};
let enabled = true;
let volume: Volume = { master: 100, music: 100, effects: 100, ambience: 100 };
let scene: Scene = titleScene;
/** Bis dahin gehört die Bühne einem einmaligen Stück, etwa dem Sieg am Ende. */
let sting: { stop(): void } | null = null;

const playing: Partial<Record<Channel, { id: string; stop(): void }>> = {};
/** Wo eine Musik zuletzt aufgehört hat. Nach einem Bosskampf geht das Thema der Welt dort weiter. */
const resume = new Map<string, number>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();
const ready = new Map<string, AudioBuffer>();

function context(): AudioContext | null {
  if (!enabled) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.ratio.value = 8;
      master = ctx.createGain();
      master.gain.value = loudness(volume.master);
      limit.connect(master).connect(ctx.destination);
      const group = (name: Channel | 'effects') => { const g = ctx!.createGain(); g.gain.value = LEVEL[name] * loudness(volume[name]); g.connect(limit); return g; };
      hits = group('effects');
      bus.music = group('music');
      bus.ambience = group('ambience');
      connectSynth(ctx, hits);
      warm('tap', 'select', 'deny', 'gain');
      apply();
    }
    if (ctx.state !== 'running') wake();
    return ctx;
  } catch {
    return null;
  }
}

/** Auf dem iPhone unterbricht auch ein Anruf den Ton. Ohne neue Eingabe darf das Aufwecken scheitern. */
function wake(): void {
  if (ctx && enabled && !document.hidden) ctx.resume().catch(() => {});
}

const packs = new Map<string, Promise<ArrayBuffer>>();
const get = (file: string): Promise<ArrayBuffer> => fetch(`./assets/audio/${file}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));

function bytes(path: string): Promise<ArrayBuffer> {
  const part = /^sfx\/(.+)-(\d+)$/.exec(path);
  if (!part) return get(path);
  const name = part[1]!, i = Number(part[2]) - 1, sizes = takes[name]!, from = sizes.slice(0, i).reduce((a, b) => a + b, 0);
  let pack = packs.get(name);
  if (!pack) {
    pack = get(`sfx/${name}`);
    pack.catch(() => packs.delete(name));
    packs.set(name, pack);
  }
  return pack.then((data) => data.slice(from, from + sizes[i]!));
}

function load(path: string): Promise<AudioBuffer | null> {
  let job = buffers.get(path);
  if (!job) {
    job = bytes(path)
      .then((data) => ctx!.decodeAudioData(data))
      .then((b) => { if (buffers.has(path)) ready.set(path, b); return b; })
      // Ein Aussetzer im Netz soll nicht für den Rest des Runs stumm schalten.
      .catch(() => { buffers.delete(path); return null; });
    buffers.set(path, job);
  }
  return job;
}

/** Lange Aufnahmen belegen entpackt viel Speicher. Es bleiben nur die laufende und die davor. */
function forget(channel: Channel, keep: string[]): void {
  for (const path of [...buffers.keys()]) if (path.startsWith(`${channel}/`) && !keep.includes(path)) { buffers.delete(path); ready.delete(path); }
}

// ---------- Schleifen ----------

function change(channel: Channel, id: string | null): void {
  const now = playing[channel];
  if (now?.id === (id ?? undefined)) return;
  now?.stop();
  delete playing[channel];
  if (!id || !ctx) return;
  const c = ctx, path = `${channel}/${id}`;
  forget(channel, [path, ...(now ? [`${channel}/${now.id}`] : [])]);
  let stopped = false, live: { src: AudioBufferSourceNode; gain: GainNode; at: number; from: number } | null = null;
  playing[channel] = {
    id,
    stop() {
      stopped = true;
      if (!live) return;
      const { src, gain, at, from } = live, t = c.currentTime, { start, end } = loops[path]!;
      if (channel === 'music') resume.set(path, start + ((from - start + t - at) % (end - start)));
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + FADE);
      src.stop(t + FADE + 0.05);
    },
  };
  void load(path).then((buffer) => {
    if (stopped) return;
    // Der nächste Bildschirm versucht es noch einmal.
    if (!buffer) { delete playing[channel]; return; }
    const src = c.createBufferSource(), gain = c.createGain(), { start, end } = loops[path]!, t = c.currentTime;
    const from = resume.get(path) ?? start;
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = start;
    src.loopEnd = end;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + (id.startsWith('boss-') || id === 'elite' ? 0.3 : FADE));
    src.connect(gain).connect(bus[channel]!);
    src.start(t, from);
    live = { src, gain, at: t, from };
  });
}

function apply(): void {
  if (!ctx || !enabled) return;
  change('music', volume.music > 0 && !sting ? scene.music : null);
  change('ambience', volume.ambience > 0 ? scene.ambience : null);
}

export function setScene(next: Scene): void {
  scene = next;
  sting?.stop();
  sting = null;
  apply();
}

/** Ein einmaliges Stück am Ende eines Runs. Danach beginnt, was zur Szene gehört. */
function finale(id: 'won' | 'lost', fallback: () => void): void {
  if (!context()) return;
  if (volume.music === 0) return fallback();
  const c = ctx!;
  let src: AudioBufferSourceNode | null = null, over = false;
  const gain = c.createGain();
  const mine = { stop() { over = true; gain.gain.setTargetAtTime(0, c.currentTime, 0.4); src?.stop(c.currentTime + 2); } };
  sting = mine;
  apply();
  const done = () => { if (sting === mine) { sting = null; apply(); } };
  void load(`music/${id}`).then((buffer) => {
    if (over) return;
    if (!buffer) { fallback(); return done(); }
    src = c.createBufferSource();
    src.buffer = buffer;
    src.connect(gain).connect(bus.music!);
    src.onended = done;
    src.start();
  });
}

// ---------- Geräusche ----------

const last = new Map<string, { take: number; at: number }>();

function warm(...names: string[]): void {
  if (ctx) for (const n of names) for (let i = 1; i <= takes[n]!.length; i++) void load(`sfx/${n}-${i}`);
}

/** Spielt eine zufällige Variante, nie zweimal dieselbe. Ist noch keine geladen, spielt der Ersatz. */
function play(name: string, level = 1, fallback?: () => void): void {
  const c = context();
  if (!c) return;
  const before = last.get(name), all = Array.from({ length: takes[name]!.length }, (_, i) => i + 1).filter((i) => ready.has(`sfx/${name}-${i}`));
  // Trifft ein Schlag alle, klingt er einmal, nicht viermal übereinander.
  if (before && c.currentTime - before.at < 0.05) return;
  if (!all.length) { warm(name); last.set(name, { take: 0, at: c.currentTime }); return fallback?.(); }
  const others = all.filter((i) => i !== before?.take), pool = others.length ? others : all;
  const take = pool[Math.floor(Math.random() * pool.length)]!;
  last.set(name, { take, at: c.currentTime });
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = ready.get(`sfx/${name}-${take}`)!;
  src.playbackRate.value = 0.96 + Math.random() * 0.08;
  g.gain.value = level;
  src.connect(g).connect(hits!);
  src.start();
}

/** Ein Auftritt darf einen Moment auf seine Aufnahme warten, aber nicht verspätet hineinplatzen. */
function entrance(name: string, level: number): void {
  const c = context();
  if (!c) return;
  const at = c.currentTime;
  void load(`sfx/${name}-1`).then((b) => { if (b && c.currentTime - at < 1.5) play(name, level); });
}

export const sfx = {
  tap: () => play('tap', 0.5, synth.tap),
  select: () => play('select', 0.7, synth.select),
  deny: () => play('deny', 0.6, synth.deny),
  swing: () => play('swing', 0.5),
  beast: () => play('beast', 0.7),
  machine: () => play('machine', 0.6),
  cast: () => play('cast', 0.5),
  /** Treffer eines Helden, mit der Klinge. */
  hit: (power = 1) => play('blade', Math.min(1, 0.6 * power), () => synth.hit(power)),
  /** Treffer gegen einen Helden, dumpf. */
  blunt: (power = 1) => play('blunt', Math.min(1, 0.7 * power), () => synth.hit(power)),
  heavy: () => play('heavy', 1, synth.heavy),
  block: () => play('block', 0.6, synth.block),
  parry: () => play('parry', 0.6, synth.block),
  shield: () => play('shield', 0.6, synth.block),
  heal: () => play('heal', 0.6, synth.heal),
  acid: () => play('acid', 0.6, () => synth.hit(0.5)),
  mark: () => play('mark', 0.6, synth.mark),
  bend: () => play('bend', 0.6, synth.bend),
  broken: () => play('broken', 0.8, synth.heavy),
  voice: () => play('voice', 0.8, synth.mark),
  charge: () => play('charge', 0.7, synth.charge),
  summon: () => play('horn', 0.7, synth.round),
  reborn: () => play('reborn', 0.9, synth.charge),
  down: () => play('down', 0.8, synth.down),
  round: () => play('drum', 0.7, synth.round),
  storm: () => play('storm', 0.9, synth.storm),
  wave: () => play('wave', 0.7, () => synth.hit(0.5)),
  gain: () => play('gain', 0.6, synth.gain),
  step: (world: World) => play(`step-${world}`, 0.7),
  win: () => play('win', 0.8, synth.win),
  /** Alles für den Kampf vorab laden. */
  arm: () => warm('swing', 'beast', 'machine', 'cast', 'blade', 'blunt', 'heavy', 'block', 'parry', 'shield', 'heal', 'acid', 'mark', 'bend', 'broken', 'voice', 'charge', 'horn', 'reborn', 'down', 'drum', 'storm', 'wave', 'win'),
  /** Ein Kampf beginnt. Bosse kündigen sich mit dem Klang ihrer Welt an. */
  battle(world: World, boss: boolean) {
    if (boss) entrance(`boss-${world}`, 0.9); else entrance('start', 0.7);
  },
  /** Landung auf einer Welt. Lädt dabei, was dort zuerst gebraucht wird. */
  land(world: World) { entrance('arrive', 0.7); warm(`step-${world}`, `boss-${world}`, 'start'); },
  won: () => finale('won', () => play('win', 0.8, synth.win)),
  lost: () => finale('lost', synth.lose),
};

// ---------- Schalter und Regler ----------

export function setSound(on: boolean, next: Volume): void {
  const back = on && !enabled;
  enabled = on;
  volume = next;
  if (!ctx) return;
  const set = (g: GainNode, level: number) => g.gain.setTargetAtTime(level, ctx!.currentTime, 0.05);
  set(master!, loudness(volume.master));
  set(hits!, LEVEL.effects * loudness(volume.effects));
  for (const c of ['music', 'ambience'] as const) set(bus[c]!, LEVEL[c] * loudness(volume[c]));
  if (!on) void ctx.suspend();
  else { if (back) wake(); apply(); }
}

/** Beim ersten Tippen aufrufen, Browser erlauben Ton erst dann. */
export const unlockSound = (): void => void context();

document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend();
  else wake();
});
