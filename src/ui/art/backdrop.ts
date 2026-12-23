/**
 * Prozedurale Kulissen im Stil einer Druckgrafik.
 *
 * Aufbau wie in einer Siebdruckwerkstatt: Jede Kulisse besteht aus wenigen
 * Bögen (Canvas-Ebenen). Auf einen Bogen wird erst eine Papierfarbe gelegt,
 * danach eine oder mehrere Druckplatten. Eine Platte ist ein Graustufenbild,
 * das pixelgenau durch ein gedrehtes Raster (Punkte oder Linien) belichtet wird.
 * Bewegt werden nur die fertigen Bögen; neu gezeichnet werden allein die Partikel.
 */

import { setArtWorld } from './index';

export type BackdropId = 'maren' | 'sahr' | 'noctum' | 'title';

export interface Backdrop {
  setScene(id: BackdropId): void;
  setMotion(on: boolean): void;
  resize(): void;
  destroy(): void;
}

type Ctx = CanvasRenderingContext2D;
type RGB = readonly [number, number, number];
type Pt = readonly [number, number];
type Box = readonly [number, number, number, number];

const TAU = Math.PI * 2;
const STONE: RGB = [85, 82, 76];
const ASH: RGB = [138, 133, 122];
const BONE: RGB = [235, 228, 211];
const SUN: RGB = [246, 194, 28];

const FADE_MS = 600;
const FRAME_MS = 1000 / 30;
/** Obergrenze für Gerätepixel pro Bogen, damit große 4K-Fenster nicht ausufern. */
const MAX_PIXELS = 4_000_000;

// ---------------------------------------------------------------- Rechenhilfen

const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const css = (c: RGB, a = 1): string => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const grey = (t: number): string => {
  const v = Math.round(clamp(t) * 255);
  return `rgb(${v},${v},${v})`;
};

/** Kleiner deterministischer Zufallsgenerator (Mulberry32). */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let u = x - xi;
  let v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x, y) * amp;
    norm += amp;
    amp *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
  }
  return sum / norm;
}

// ---------------------------------------------------------------- Raster

interface Screen {
  /** Kantenlänge der Kachel in Gerätepixeln. */
  size: number;
  /** Abstand jedes Pixels zum nächsten Punktmittelpunkt bzw. zur Linie. */
  dist: Float32Array;
  /** Tonwert 0..255 auf Punktradius bzw. halbe Linienbreite. */
  reach: Float32Array;
}

/**
 * Kachelbares Raster mit rationalem Winkel atan(a/b).
 * Für die Kachelgröße T beträgt die Rasterweite T / sqrt(a² + b²).
 */
function makeScreen(kind: 'dot' | 'line', size: number, a: number, b: number): Screen {
  const n = a * a + b * b;
  const pitch = size / Math.sqrt(n);
  const len = Math.sqrt(n);
  const ux = b / len;
  const uy = a / len;
  const dist = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let p = (px * ux + py * uy) / pitch;
      let q = (-px * uy + py * ux) / pitch;
      p = (p - Math.round(p)) * pitch;
      q = (q - Math.round(q)) * pitch;
      dist[y * size + x] = kind === 'dot' ? Math.sqrt(p * p + q * q) : Math.abs(q);
    }
  }
  const reach = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let r: number;
    if (kind === 'line') r = (t * pitch) / 2 + (t > 0.97 ? 1 : 0);
    else if (t < 0.7) r = pitch * Math.sqrt(t / Math.PI);
    else r = lerp(pitch * Math.sqrt(0.7 / Math.PI), pitch * 0.7072 + 0.9, (t - 0.7) / 0.3);
    reach[i] = r - 0.65 * (1 - Math.min(1, t / 0.06));
  }
  return { size, dist, reach };
}

const NOISE_SIZE = 512;
let inkNoise: Int8Array | null = null;

/** Unruhe der Druckfarbe: feines Korn plus wolkige Fehlstellen, kachelbar. */
function getInkNoise(): Int8Array {
  if (inkNoise) return inkNoise;
  const rnd = seeded(7331);
  const n = NOISE_SIZE;
  const out = new Int8Array(n * n);
  const coarseN = 64;
  const coarse = new Float32Array(coarseN * coarseN);
  for (let i = 0; i < coarse.length; i++) coarse[i] = rnd() - 0.5;
  const white = new Float32Array(n * n);
  for (let i = 0; i < white.length; i++) white[i] = rnd() - 0.5;
  const step = n / coarseN;
  for (let y = 0; y < n; y++) {
    const cy = (y / step) | 0;
    const fy = y / step - cy;
    const cy1 = (cy + 1) % coarseN;
    for (let x = 0; x < n; x++) {
      const cx = (x / step) | 0;
      const fx = x / step - cx;
      const cx1 = (cx + 1) % coarseN;
      const c =
        (coarse[cy * coarseN + cx]! * (1 - fx) + coarse[cy * coarseN + cx1]! * fx) * (1 - fy) +
        (coarse[cy1 * coarseN + cx]! * (1 - fx) + coarse[cy1 * coarseN + cx1]! * fx) * fy;
      const i = y * n + x;
      const w = white[i]! + white[y * n + ((x + 1) % n)]! + white[((y + 1) % n) * n + x]!;
      out[i] = clamp(c * 26 + w * 17, -60, 60);
    }
  }
  inkNoise = out;
  return out;
}

let grainTile: HTMLCanvasElement | null = null;

function getGrainTile(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const n = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(n, n);
  const px = new Uint32Array(img.data.buffer);
  const rnd = seeded(4242);
  for (let i = 0; i < px.length; i++) {
    const v = rnd();
    const a = Math.pow(rnd(), 2.2) * 40;
    px[i] = ((v > 0.5 ? 0xd3e4eb : 0x000000) | ((v > 0.5 ? a * 0.72 : a * 1.6) << 24)) >>> 0;
  }
  g.putImageData(img, 0, 0);
  grainTile = cv;
  return cv;
}

// ---------------------------------------------------------------- Druckwerkstatt

interface Sheet {
  cv: HTMLCanvasElement;
  g: Ctx;
  mx: number;
  my: number;
}

interface PlateOptions {
  screen: Screen;
  /** Farbe bei kleinem Tonwert, optional zweite Farbe bei vollem Ton. */
  from: RGB;
  to?: RGB;
  box?: Box;
  /** Passerversatz in CSS-Pixeln. */
  dx?: number;
  dy?: number;
  alpha?: number;
  /** Stärke der Farbunruhe. */
  rough?: number;
  /** Nur auf bereits bedrucktem Papier (für Figuren und Bauten). */
  atop?: boolean;
}

class Press {
  readonly W: number;
  readonly H: number;
  readonly dpr: number;
  /** Bezugslänge für Motive: Höhe, im Hochformat durch die Breite begrenzt. */
  readonly S: number;
  readonly dots: Screen;
  readonly dotsB: Screen;
  readonly dotsFine: Screen;
  readonly linesA: Screen;
  readonly linesB: Screen;
  readonly linesV: Screen;
  private readonly scratch: HTMLCanvasElement;
  private readonly sg: Ctx;

  constructor(W: number, H: number, dpr: number) {
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.S = Math.min(H, W * 1.3);
    const t = (v: number): number => Math.max(5, Math.round(v * dpr));
    this.dots = makeScreen('dot', t(13), 1, 2);
    this.dotsB = makeScreen('dot', t(20), 2, 3);
    this.dotsFine = makeScreen('dot', t(14), 1, 3);
    this.linesA = makeScreen('line', t(17), 1, 3);
    this.linesB = makeScreen('line', t(12), -1, 2);
    this.linesV = makeScreen('line', t(5), 1, 0);
    this.scratch = document.createElement('canvas');
    // Gleich groß genug für fast alle Bögen, spart wiederholtes Neuanlegen
    this.scratch.width = Math.ceil((W + 40) * dpr);
    this.scratch.height = Math.ceil((H * 0.74 + 40) * dpr);
    this.sg = this.scratch.getContext('2d', { willReadFrequently: true })!;
  }

  x(f: number): number {
    return f * this.W;
  }

  y(f: number): number {
    return f * this.H;
  }

  /** Maß relativ zur Bezugslänge, gedacht in Pixeln bei 900 px Höhe. */
  u(px: number): number {
    return (px * this.S) / 900;
  }

  sheet(mx = 0, my = 0): Sheet {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((this.W + mx * 2) * this.dpr);
    cv.height = Math.ceil((this.H + my * 2) * this.dpr);
    const g = cv.getContext('2d')!;
    g.setTransform(this.dpr, 0, 0, this.dpr, mx * this.dpr, my * this.dpr);
    return { cv, g, mx, my };
  }

  plate(s: Sheet, paint: (g: Ctx) => void, o: PlateOptions): void {
    const { dpr, sg, scratch } = this;
    const full: Box = [-s.mx, -s.my, this.W + s.mx, this.H + s.my];
    const b = o.box ?? full;
    const x0 = clamp(Math.floor((b[0] + s.mx) * dpr), 0, s.cv.width);
    const y0 = clamp(Math.floor((b[1] + s.my) * dpr), 0, s.cv.height);
    const x1 = clamp(Math.ceil((b[2] + s.mx) * dpr), 0, s.cv.width);
    const y1 = clamp(Math.ceil((b[3] + s.my) * dpr), 0, s.cv.height);
    const w = x1 - x0;
    const h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    if (scratch.width < w || scratch.height < h) {
      scratch.width = Math.max(scratch.width, w);
      scratch.height = Math.max(scratch.height, h);
    }
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.globalAlpha = 1;
    sg.globalCompositeOperation = 'source-over';
    sg.fillStyle = '#000';
    sg.fillRect(0, 0, w, h);
    sg.save();
    sg.setTransform(dpr, 0, 0, dpr, s.mx * dpr - x0, s.my * dpr - y0);
    paint(sg);
    sg.restore();

    const img = sg.getImageData(0, 0, w, h);
    const px = new Uint32Array(img.data.buffer);
    const { size, dist, reach } = o.screen;
    const noise = getInkNoise();
    const rough = o.rough ?? 1;
    const alpha = (o.alpha ?? 1) * 255;
    const lut = new Uint32Array(256);
    const to = o.to ?? o.from;
    for (let i = 0; i < 256; i++) {
      const c = mix(o.from, to, i / 255);
      lut[i] = (Math.round(c[0]) | (Math.round(c[1]) << 8) | (Math.round(c[2]) << 16)) >>> 0;
    }
    const mask = NOISE_SIZE - 1;
    for (let y = 0; y < h; y++) {
      const ty = ((y + y0) % size) * size;
      const ny = ((y + y0) & mask) * NOISE_SIZE;
      let tx = x0 % size;
      let i = y * w;
      for (let x = 0; x < w; x++, i++) {
        const tone = px[i]! & 255;
        const d = dist[ty + tx]!;
        if (++tx === size) tx = 0;
        if (tone === 0) {
          px[i] = 0;
          continue;
        }
        let t = tone + noise[ny + ((x + x0) & mask)]! * rough * (tone < 40 ? tone / 40 : 1);
        t = t < 0 ? 0 : t > 255 ? 255 : t | 0;
        const c = reach[t]! - d + 0.5;
        px[i] = c <= 0 ? 0 : (lut[t]! | ((c >= 1 ? alpha : c * alpha) << 24)) >>> 0;
      }
    }
    sg.putImageData(img, 0, 0);
    const g = s.g;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.atop) g.globalCompositeOperation = 'source-atop';
    g.drawImage(
      scratch, 0, 0, w, h,
      x0 + Math.round((o.dx ?? 0) * dpr), y0 + Math.round((o.dy ?? 0) * dpr), w, h,
    );
    g.restore();
  }

  /** Weiches Tonwertfeld in grober Auflösung, wird beim Zeichnen geglättet. */
  field(box: Box, res: number, fn: (x: number, y: number) => number): (g: Ctx) => void {
    const w = Math.max(2, Math.ceil((box[2] - box[0]) / res) + 1);
    const h = Math.max(2, Math.ceil((box[3] - box[1]) / res) + 1);
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(w, h);
    const px = new Uint32Array(img.data.buffer);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const v = Math.round(clamp(fn(box[0] + (i + 0.5) * res, box[1] + (j + 0.5) * res)) * 255);
        px[j * w + i] = (v | (v << 8) | (v << 16) | (255 << 24)) >>> 0;
      }
    }
    g.putImageData(img, 0, 0);
    return (out) => {
      out.imageSmoothingEnabled = true;
      out.imageSmoothingQuality = 'medium';
      out.drawImage(cv, box[0], box[1], w * res, h * res);
    };
  }

  grain(s: Sheet, strength = 1): void {
    const g = s.g;
    const pat = g.createPattern(getGrainTile(), 'repeat')!;
    const k = Math.max(1, this.dpr * 0.75);
    pat.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = strength;
    g.fillStyle = pat;
    g.fillRect(0, 0, s.cv.width, s.cv.height);
    g.restore();
  }

  vfill(s: Sheet, stops: readonly (readonly [number, string])[], atop = false): void {
    const gr = s.g.createLinearGradient(0, 0, 0, this.H);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    s.g.save();
    if (atop) s.g.globalCompositeOperation = 'source-atop';
    s.g.fillStyle = gr;
    s.g.fillRect(-s.mx, -s.my, this.W + s.mx * 2, this.H + s.my * 2);
    s.g.restore();
  }
}

// ---------------------------------------------------------------- Papierschnitt

/** Polygon mit leicht unruhiger Schnittkante. */
function cut(pts: readonly Pt[], rnd: () => number, rough = 0.6, step = 22): Path2D {
  const p = new Path2D();
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!;
    if (i === 0) p.moveTo(a[0], a[1]);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.min(60, Math.round(len / step)));
    const nx = len ? -(b[1] - a[1]) / len : 0;
    const ny = len ? (b[0] - a[0]) / len : 0;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const j = k === n ? 0 : (rnd() - 0.5) * 2 * rough;
      p.lineTo(lerp(a[0], b[0], t) + nx * j, lerp(a[1], b[1], t) + ny * j);
    }
  });
  p.closePath();
  return p;
}

/** Papierteil mit weichem Schlagschatten, wie auf den Bogen geklebt. */
function paste(g: Ctx, p: Path2D, fill: string | CanvasGradient, lift = 1): void {
  g.save();
  g.fillStyle = 'rgba(0,0,0,0.16)';
  for (let i = 3; i >= 1; i--) {
    g.save();
    g.translate(i * 1.6 * lift, i * 1.9 * lift);
    g.fill(p);
    g.restore();
  }
  g.fillStyle = fill;
  g.fill(p);
  g.restore();
}

function below(W: number, m: number, H: number, f: (x: number) => number, step = 6): Path2D {
  const p = new Path2D();
  p.moveTo(-m, H + m);
  for (let x = -m; x <= W + m + step; x += step) p.lineTo(x, f(x));
  p.lineTo(W + m + step, H + m);
  p.closePath();
  return p;
}

function ridge(W: number, m: number, f: (x: number) => number, step = 6): Path2D {
  const p = new Path2D();
  for (let x = -m; x <= W + m + step; x += step) {
    if (x === -m) p.moveTo(x, f(x));
    else p.lineTo(x, f(x));
  }
  return p;
}

// ---------------------------------------------------------------- Szenenmodell

interface Moving {
  sheet: Sheet;
  /** Ausschlag der langsamen Drift in CSS-Pixeln und Periode in Sekunden. */
  ax: number;
  ay: number;
  period: number;
  phase: number;
}

interface Glow {
  x: number;
  y: number;
  r: number;
  period: number;
  color: RGB;
  /** Index der Ebene, an der das Licht hängt. */
  layer: number;
}

type Weather = 'rain' | 'sand' | 'soot' | 'dust';

interface Scene {
  layers: Moving[];
  glows: Glow[];
  weather: Weather;
}

const still = (sheet: Sheet): Moving => ({ sheet, ax: 0, ay: 0, period: 60, phase: 0 });

/** Unteres Viertel (Bedienfläche) fast schwarz auslaufen lassen, Ränder beruhigen. */
function settle(p: Press, s: Sheet, from = 0.74, to = 0.84): void {
  p.vfill(s, [
    [0, 'rgba(8,8,9,0)'],
    [from, 'rgba(8,8,9,0)'],
    [lerp(from, to, 0.5), 'rgba(8,8,9,0.62)'],
    [to, 'rgba(8,8,9,0.93)'],
    [1, 'rgba(8,8,9,1)'],
  ]);
}

function topShade(p: Press, s: Sheet, a = 0.7): void {
  p.vfill(s, [
    [0, `rgba(8,8,9,${a})`],
    [0.06, `rgba(8,8,9,${a * 0.45})`],
    [0.12, 'rgba(8,8,9,0)'],
    [1, 'rgba(8,8,9,0)'],
  ]);
}

// ---------------------------------------------------------------- Mareen

function maren(p: Press): Scene {
  const { W, H } = p;
  const rnd = seeded(11);
  // Meer, Wolken und kühles natürliches Licht statt der Noctum-Grauskala.
  const STONE: RGB = [67, 87, 91], ASH: RGB = [128, 155, 159], BONE: RGB = [213, 230, 226];
  const m = 18;
  const wide = W > H;
  const horizon = p.y(0.6);

  // Bogen 1: Himmel, Dunst und blasse Scheibe
  const sky = p.sheet(m, m);
  p.vfill(sky, [
    [0, '#17353e'],
    [0.25, '#305460'],
    [0.52, '#4b717a'],
    [0.6, '#62828a'],
    [1, '#243e45'],
  ]);
  const cx = p.x(wide ? 0.435 : 0.4);
  const cy = p.y(wide ? 0.295 : 0.27);
  const r = p.u(wide ? 212 : 220);
  const g = sky.g;
  const halo = g.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 2.4);
  halo.addColorStop(0, css(BONE, 0.17));
  halo.addColorStop(0.4, css(BONE, 0.06));
  halo.addColorStop(1, css(BONE, 0));
  g.fillStyle = halo;
  g.fillRect(-m, -m, W + 2 * m, H + 2 * m);
  p.plate(sky, p.field([-m, -m, W + m, horizon + 20], 5, (x, y) => {
    const d = Math.hypot((x - cx) / 1.5, y - cy) / r;
    const band = fbm(x / p.u(420) + 3, y / p.u(64), 4);
    return 0.2 * Math.exp(-Math.max(0, d - 1) * 0.9) * smooth(0.3, 0.75, band) + 0.16 * smooth(0.45, 0.6, y / H) * band;
  }), { screen: p.dots, from: STONE, to: ASH, box: [-m, -m, W + m, horizon + 20] });
  const body = g.createLinearGradient(0, cy - r, 0, cy + r);
  body.addColorStop(0, '#7b9fa6');
  body.addColorStop(0.55, 'rgba(96,133,141,0.8)');
  body.addColorStop(1, 'rgba(96,133,141,0)');
  g.fillStyle = body;
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fill();
  const veil = p.field([cx - r, cy - r, cx + r, cy + r], 4, (x, y) => {
    const v = (y - (cy - r)) / (2 * r);
    const band = fbm(x / p.u(520) + 1.3, y / p.u(40) + 2, 4);
    return clamp(1.2 - smooth(0.05, 0.98, v) * 1.2) * lerp(1, smooth(0.3, 0.62, band), smooth(0.12, 0.75, v) * 0.8);
  });
  p.plate(sky, (t) => {
    t.beginPath();
    t.arc(cx, cy, r, 0, TAU);
    t.clip();
    veil(t);
  }, { screen: p.dots, from: ASH, to: BONE, box: [cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], dx: 1.5, dy: -1 });
  p.grain(sky);

  // Bogen 2: Bastion, in starker Flucht und oben aus dem Bild laufend
  const wall = p.sheet(m, m);
  const w = wall.g;
  const vx = wide ? -0.02 * W : -0.12 * W;
  const xf = p.x(wide ? 0.595 : 0.56);
  const topF = p.y(0.15);
  const kTop = (horizon - topF) / (xf - vx);
  const topAt = (x: number, f = 1): number => horizon - kTop * f * (x - vx);
  const right = W + m + 2;
  const prow = p.x(wide ? 0.085 : 0.15);
  // Außenkante der Stirnfläche (Anzug der Mauer)
  const outer = (y: number): number => xf - prow * clamp((y - topF) / (horizon - topF), 0, 1.4);
  const block = cut([
    [xf, topF], [right, topAt(right)], [right, H], [outer(H), H], [outer(horizon), horizon],
  ], rnd, 0.7);
  paste(w, block, '#26383a', 0.8);

  const zNear = 1 / (right - vx);
  const zFar = 1 / (xf - vx);
  const bays = 4;
  const xz = (i: number): number => vx + 1 / lerp(zFar, zNear, i / bays);
  // Stirnfläche zum Licht hin
  p.plate(wall, (t) => {
    const gr = t.createLinearGradient(0, topF, 0, horizon + p.y(0.03));
    gr.addColorStop(0, grey(0.7));
    gr.addColorStop(0.45, grey(0.4));
    gr.addColorStop(1, grey(0.1));
    t.fillStyle = gr;
    t.fill(cut([[xf, topF], [xf, H], [outer(H), H], [outer(horizon), horizon]], rnd, 0.5));
  }, { screen: p.linesB, from: STONE, to: BONE, atop: true, box: [outer(H) - 6, topF - 4, xf + 2, H] });
  // Blanke Wandfläche mit Wasserläufern
  const wBox: Box = [xf, -m, right, horizon + p.y(0.06)];
  p.plate(wall, p.field(wBox, 4, (x, y) => {
    const v = (y - topAt(x)) / (horizon - topAt(x));
    if (v < 0.075) return 0;
    const run = fbm(x / p.u(26), y / p.u(700), 3);
    const cloud = fbm(x / p.u(240), y / p.u(240) + 7, 3);
    return (0.03 + 0.26 * smooth(0.46, 0.8, run) * smooth(0.8, 0.1, v) + 0.09 * cloud) * lerp(1, 0.5, (x - xf) / (right - xf));
  }), { screen: p.linesB, from: STONE, to: ASH, atop: true, box: wBox });
  // Strebepfeiler: schräg gekappt, eine helle Leibung, eine dunkle Front
  interface Rib { reveal: Path2D; front: Path2D; cap: Path2D; top: number; k: number }
  const ribs: Rib[] = [];
  for (let i = 0; i < bays; i++) {
    const a = xz(i + 0.3);
    const b = xz(i + 0.46);
    const c = xz(i + 0.86);
    const lo = 0.535;
    const hi = 0.585;
    const spread = p.u(16) * (1 + i * 0.5);
    const reveal = new Path2D();
    reveal.moveTo(a, topAt(a, hi));
    reveal.lineTo(b, topAt(b, lo));
    reveal.lineTo(b - spread, H);
    reveal.lineTo(a - spread * 2.1, H);
    reveal.closePath();
    const front = new Path2D();
    front.moveTo(b, topAt(b, lo));
    front.lineTo(c, topAt(c, lo));
    front.lineTo(c - spread * 0.6, H);
    front.lineTo(b - spread, H);
    front.closePath();
    const cap = new Path2D();
    cap.moveTo(a, topAt(a, hi));
    cap.lineTo(b, topAt(b, lo));
    cap.lineTo(c, topAt(c, lo));
    cap.lineTo(xz(i + 0.8), topAt(xz(i + 0.8), hi));
    cap.closePath();
    ribs.push({ reveal, front, cap, top: topAt(a, hi), k: lerp(1, 0.5, i / bays) });
  }
  w.save();
  w.clip(block);
  for (const q of ribs) {
    w.fillStyle = '#2d4344';
    w.fill(q.reveal);
    w.fillStyle = '#152b30';
    w.fill(q.front);
    w.fillStyle = '#3e5a5c';
    w.fill(q.cap);
  }
  w.restore();
  p.plate(wall, (t) => {
    for (const q of ribs) {
      const gr = t.createLinearGradient(0, q.top, 0, horizon + p.y(0.03));
      gr.addColorStop(0, grey(0.44 * q.k));
      gr.addColorStop(0.7, grey(0.18 * q.k));
      gr.addColorStop(1, grey(0.08));
      t.fillStyle = gr;
      t.fill(q.reveal);
      t.fillStyle = grey(0.5 * q.k);
      t.fill(q.cap);
    }
  }, { screen: p.linesB, from: STONE, to: BONE, atop: true, box: [xf - 20, -m, right, H] });
  // Mauerkrone
  w.save();
  w.clip(block);
  w.beginPath();
  w.moveTo(xf - p.u(10), topF - p.u(1));
  w.lineTo(right, topAt(right) - p.u(2));
  w.lineTo(right, topAt(right, 0.93));
  w.lineTo(xf - p.u(10), topAt(xf, 0.93));
  w.closePath();
  w.fillStyle = '#364e50';
  w.fill();
  w.strokeStyle = 'rgba(8,9,9,0.95)';
  w.lineWidth = p.u(5);
  w.beginPath();
  w.moveTo(xf - p.u(20), topAt(xf - p.u(20), 0.922));
  w.lineTo(right, topAt(right, 0.922));
  w.stroke();
  // Eine Lagerfuge, sonst bleibt die Fläche leer
  w.lineWidth = Math.max(1, p.u(1.5));
  w.strokeStyle = 'rgba(8,9,9,0.7)';
  w.beginPath();
  w.moveTo(outer(topAt(xf, 0.68)), topAt(xf, 0.68) + p.u(4));
  w.lineTo(xf, topAt(xf, 0.68));
  w.lineTo(right, topAt(right, 0.68));
  w.stroke();
  w.restore();
  // Lichtkanten
  w.strokeStyle = css(BONE, 0.55);
  w.lineWidth = Math.max(0.8, p.u(1.3));
  w.beginPath();
  w.moveTo(outer(horizon), horizon);
  w.lineTo(xf, topF);
  w.stroke();
  w.strokeStyle = css(BONE, 0.22);
  w.beginPath();
  w.moveTo(xf, topF);
  w.lineTo(right, topAt(right));
  w.stroke();
  // Winziges Fenster in der leeren Wand
  const wx = xz(wide ? 1.02 : 1.0);
  const wy = topAt(wx, 0.79);
  const ww = Math.max(3, p.u(6));
  const wh = Math.max(7, p.u(17));
  const wr = p.u(30);
  const wg = w.createRadialGradient(wx, wy, 0, wx, wy, wr);
  wg.addColorStop(0, css(SUN, 0.3));
  wg.addColorStop(1, css(SUN, 0));
  w.fillStyle = wg;
  w.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  w.fillStyle = '#090a0a';
  w.fillRect(wx - ww, wy - wh / 2 - p.u(3), ww * 2, wh + p.u(5));
  w.fillStyle = css(SUN);
  w.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
  // Dunst am Mauerfuß
  p.vfill(wall, [
    [0, 'rgba(69,114,124,0)'],
    [0.3, 'rgba(69,114,124,0)'],
    [0.45, 'rgba(69,114,124,0.32)'],
    [0.6, 'rgba(69,114,124,0.8)'],
    [1, 'rgba(69,114,124,0.8)'],
  ], true);
  p.grain(wall);

  // Bogen 3: See und Kaimauer
  const front = p.sheet();
  const f = front.g;
  const quay = p.y(0.69);
  const sea = f.createLinearGradient(0, horizon, 0, quay);
  sea.addColorStop(0, '#4b717a');
  sea.addColorStop(1, '#193a44');
  f.fillStyle = sea;
  f.fillRect(0, horizon, W, H - horizon);
  // Dünung: lange, verschieden kräftige Linien wie im Holzschnitt
  const rows = 15;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const y0 = lerp(horizon + 1.5, quay + 4, Math.pow(t, 1.55));
    const amp = lerp(0.4, p.u(5), t);
    const thick = lerp(0.7, p.u(4.6), t);
    const wl = lerp(p.u(160), p.u(520), t);
    const ph = rnd() * 20;
    const yAt = (x: number): number => y0 + Math.sin(x / wl * TAU + ph) * amp + Math.sin(x / wl * 2.7 + ph * 2) * amp * 0.6;
    const thAt = (x: number): number => {
      const n = valueNoise(x / wl * 3.1 + ph * 7, i * 3.7);
      const glint = Math.exp(-Math.pow((x - cx) / (r * lerp(0.55, 1.25, t)), 2));
      return thick * smooth(0.42 - glint * 0.4, 0.95, n) * (0.55 + glint * 0.8);
    };
    const path = new Path2D();
    path.moveTo(0, yAt(0));
    for (let x = 0; x <= W + 8; x += 8) path.lineTo(x, yAt(x) - thAt(x) / 2);
    for (let x = W + 8; x >= 0; x -= 8) path.lineTo(x, yAt(x) + thAt(x) / 2);
    path.closePath();
    const lg = f.createLinearGradient(0, 0, W, 0);
    const c = clamp(cx / W, 0.05, 0.95);
    lg.addColorStop(0, css(ASH, 0.3));
    lg.addColorStop(c, css(BONE, 0.62));
    lg.addColorStop(Math.min(1, c + 0.24), css(ASH, 0.22));
    lg.addColorStop(1, css(STONE, 0.2));
    f.fillStyle = lg;
    f.fill(path);
  }
  // Transportkahn als Maßstab
  const bx = p.x(wide ? 0.225 : 0.17);
  const by = horizon + p.u(9);
  const bu = p.u(1);
  f.fillStyle = '#112b30';
  f.beginPath();
  f.moveTo(bx - 34 * bu, by - 5 * bu);
  f.lineTo(bx + 38 * bu, by - 5 * bu);
  f.lineTo(bx + 30 * bu, by + 3 * bu);
  f.lineTo(bx - 28 * bu, by + 3 * bu);
  f.closePath();
  f.rect(bx - 24 * bu, by - 12 * bu, 26 * bu, 8 * bu);
  f.rect(bx + 14 * bu, by - 26 * bu, 2 * bu, 22 * bu);
  f.fill();

  // Kai: nasse Platten
  const slab = cut([[-2, quay], [W * 0.31, quay], [W * 0.315, quay + p.u(5)], [W * 0.7, quay + p.u(5)], [W * 0.705, quay], [W + 2, quay], [W + 2, H + 2], [-2, H + 2]], rnd, 0.6, 30);
  f.save();
  f.translate(0, -p.u(4));
  f.fillStyle = 'rgba(0,0,0,0.35)';
  f.fill(slab);
  f.restore();
  const qg = f.createLinearGradient(0, quay, 0, p.y(0.86));
  qg.addColorStop(0, '#405c5f');
  qg.addColorStop(0.35, '#284348');
  qg.addColorStop(1, '#101d20');
  f.fillStyle = qg;
  f.fill(slab);
  p.plate(front, (t) => {
    t.save();
    t.clip(slab);
    const gr = t.createLinearGradient(0, quay, 0, p.y(0.82));
    gr.addColorStop(0, grey(0.36));
    gr.addColorStop(0.4, grey(0.15));
    gr.addColorStop(1, grey(0));
    t.fillStyle = gr;
    t.fillRect(0, quay, W, H);
    t.globalCompositeOperation = 'multiply';
    const side = t.createRadialGradient(cx, quay, 0, cx, quay, Math.max(W * 0.72, p.u(500)));
    side.addColorStop(0, '#fff');
    side.addColorStop(1, '#506a6a');
    t.fillStyle = side;
    t.fillRect(0, quay, W, H);
    t.restore();
  }, { screen: p.linesA, from: STONE, to: ASH, box: [0, quay - 2, W, p.y(0.83)], alpha: 0.8 });
  f.strokeStyle = 'rgba(8,9,9,0.8)';
  f.lineWidth = Math.max(1, p.u(1.8));
  f.beginPath();
  for (let i = -9; i <= 9; i++) {
    f.moveTo(W / 2 + i * p.u(118), quay);
    f.lineTo(W / 2 + i * p.u(330), p.y(0.9));
  }
  f.moveTo(0, p.y(0.735));
  f.lineTo(W, p.y(0.735));
  f.moveTo(0, p.y(0.8));
  f.lineTo(W, p.y(0.8));
  f.stroke();
  f.strokeStyle = css(BONE, 0.42);
  f.lineWidth = Math.max(0.8, p.u(1.2));
  f.beginPath();
  f.moveTo(0, quay + 0.5);
  f.lineTo(W * 0.31, quay + 0.5);
  f.lineTo(W * 0.315, quay + p.u(5));
  f.lineTo(W * 0.7, quay + p.u(5));
  f.lineTo(W * 0.705, quay + 0.5);
  f.lineTo(W, quay + 0.5);
  f.stroke();
  settle(p, front, 0.75, 0.86);
  topShade(p, front, 0.6);
  p.grain(front, 0.8);

  return {
    layers: [
      { sheet: sky, ax: 4, ay: 2, period: 74, phase: 0 },
      { sheet: wall, ax: 9, ay: 1.5, period: 74, phase: 0 },
      still(front),
    ],
    glows: [{ x: wx, y: wy, r: p.u(38), period: 7, color: SUN, layer: 1 }],
    weather: 'rain',
  };
}

// ---------------------------------------------------------------- Sahr

function sahr(p: Press): Scene {
  const { W, H } = p;
  const rnd = seeded(23);
  // Goldene Wüstensonne, warme Schatten und vom Staub verschluckter Horizont.
  const STONE: RGB = [145, 98, 54], ASH: RGB = [200, 154, 79], BONE: RGB = [255, 221, 158], SUN: RGB = [255, 213, 107];
  const m = 20;
  const wide = W > H;
  const cx = p.x(wide ? 0.565 : 0.56);
  const cy = p.y(wide ? 0.365 : 0.33);
  const r = p.u(wide ? 262 : 235);

  const sky = p.sheet(m, m);
  p.vfill(sky, [
    [0, '#514027'],
    [0.3, '#967040'],
    [0.6, '#c69b58'],
    [1, '#402918'],
  ]);
  const g = sky.g;
  const halo = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 2.5);
  halo.addColorStop(0, css(SUN, 0.35));
  halo.addColorStop(0.35, css(SUN, 0.12));
  halo.addColorStop(1, css(SUN, 0));
  g.fillStyle = halo;
  g.fillRect(-m, -m, W + 2 * m, H + 2 * m);
  const skyBox: Box = [-m, p.y(0.17), W + m, p.y(0.63)];
  p.plate(sky, p.field(skyBox, 5, (x, y) => {
    const v = y / H;
    const n = fbm(x / p.u(520), y / p.u(90) + 4, 4);
    return smooth(0.18, 0.62, v) * (0.12 + 0.3 * smooth(0.35, 0.8, n));
  }), { screen: p.dotsB, from: STONE, to: ASH, box: skyBox });
  g.fillStyle = '#a97537';
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fill();
  const disc = p.field([cx - r, cy - r, cx + r, cy + r], 4, (x, y) => {
    const v = ((y - cy) * 0.94 + (x - cx) * 0.34) / r;
    const dust = fbm(x / p.u(620), y / p.u(34) + 11, 4);
    return clamp(1.08 - smooth(-0.62, 0.98, v) * 1.02 - smooth(0.1, 0.9, v) * smooth(0.42, 0.72, dust) * 0.26);
  });
  p.plate(sky, (t) => {
    t.beginPath();
    t.arc(cx, cy, r, 0, TAU);
    t.clip();
    disc(t);
  }, { screen: p.dots, from: SUN, box: [cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], dx: 2, dy: -1.5, rough: 0.8 });
  p.grain(sky);

  // Monolith und ferne Dünen
  const mid = p.sheet(m, m);
  const d = mid.g;
  const mx = cx + p.u(wide ? 19 : -14);
  const tilt = wide ? 0.12 : 0.075;
  const mw = p.u(156);
  const side = p.u(46);
  const my0 = p.y(wide ? 0.095 : 0.165);
  const my1 = p.y(0.68);
  const lean = (y: number): number => mx + (my1 - y) * tilt;
  const slab: Pt[] = [
    [lean(my0) + p.u(6), my0], [lean(my0) + mw - p.u(8), my0 + p.u(40)], [lean(my1) + mw, my1], [lean(my1), my1],
  ];
  const edge: Pt[] = [
    [lean(my0) + p.u(6), my0], [lean(my1), my1], [lean(my1) - side, my1], [lean(my0) - side + p.u(8), my0 + p.u(12)],
  ];
  paste(d, cut(edge, rnd, 0.6), '#514027');
  p.plate(mid, (t) => {
    const gr = t.createLinearGradient(0, my0, 0, my1);
    gr.addColorStop(0, grey(0.62));
    gr.addColorStop(0.7, grey(0.2));
    gr.addColorStop(1, grey(0.08));
    t.fillStyle = gr;
    t.fill(cut(edge, rnd, 0.3));
  }, { screen: p.linesB, from: STONE, to: BONE, atop: true, box: [lean(my1) - side - 4, my0 - 4, lean(my0) + mw, my1] });
  const stele = cut(slab, rnd, 0.7);
  d.fillStyle = '#392719';
  d.fill(stele);
  // Verwitterte Schichten, kaum heller als die Fläche
  const sBox: Box = [lean(my1) - 4, my0, lean(my0) + mw + 4, my1];
  p.plate(mid, p.field(sBox, 4, (x, y) => {
    const layer = fbm(x / p.u(420), y / p.u(22) + 3, 3);
    return 0.26 * smooth(0.52, 0.78, layer) * smooth(my0, my0 + p.u(120), y);
  }), { screen: p.linesA, from: STONE, to: STONE, atop: true, box: sBox, alpha: 0.6 });
  // Nadelöhr: ein Bohrloch, durch das die Sonne fällt
  const ey = cy - r * 0.5;
  d.save();
  d.globalCompositeOperation = 'destination-out';
  d.beginPath();
  d.arc(lean(ey) + mw * 0.5, ey, p.u(23), 0, TAU);
  d.fill();
  d.restore();
  d.strokeStyle = css(BONE, 0.34);
  d.lineWidth = Math.max(0.8, p.u(1.6));
  d.beginPath();
  d.arc(lean(ey) + mw * 0.5, ey, p.u(24), Math.PI * 0.05, Math.PI * 0.75);
  d.stroke();
  p.vfill(mid, [
    [0, 'rgba(160,107,55,0)'],
    [0.36, 'rgba(160,107,55,0)'],
    [0.62, 'rgba(160,107,55,0.75)'],
    [1, 'rgba(160,107,55,0.75)'],
  ], true);

  interface Dune {
    top: (x: number) => number;
    spine: (y: number) => number;
    lit: number;
    fall: number;
    fill: string;
    rim: number;
    box: Box;
  }
  // Lange S-Schwünge statt Spitzen
  const sweep = (x0: number, x1: number, y0: number, y1: number, roll: number) =>
    (x: number): number => {
      const t = clamp((x / W - x0) / (x1 - x0));
      const e = t * t * t * (t * (t * 6 - 15) + 10);
      return (lerp(y0, y1, e) + roll * Math.sin((x / W) * 5.1 + y0 * 20)) * H;
    };
  const topFar = wide ? sweep(-0.1, 1.1, 0.6, 0.575, 0.012) : sweep(-0.1, 1.1, 0.625, 0.61, 0.005);
  const topA = wide ? sweep(0.42, 1.04, 0.665, 0.475, 0.004) : sweep(0.3, 1.12, 0.675, 0.565, 0.003);
  const topB0 = wide ? sweep(-0.06, 0.74, 0.445, 0.705, 0.004) : sweep(-0.16, 0.95, 0.545, 0.7, 0.003);
  const spineA = p.x(wide ? 0.955 : 0.93);
  const spineB = p.x(0.12);
  const bend = wide ? 1 : 1.9;
  const dunes: Dune[] = [
    { top: topFar, spine: () => -W, lit: 0.2, fall: 3, fill: '#9f6b3b', rim: 0.18, box: [p.x(0.2), p.y(0.56), W + m, p.y(0.71)] },
    {
      top: topA,
      spine: (y) => {
        const v = (y - topA(spineA)) / H;
        return spineA - W * (1.25 * bend * Math.pow(Math.max(0, v), 1.12) + 0.008 * Math.sin(v * 24));
      },
      lit: 0.42, fall: 0.34, fill: '#74491f', rim: 0.3, box: [p.x(0.28), p.y(0.46), W + m, p.y(0.72)],
    },
    {
      top: topB0,
      spine: (y) => {
        const v = (y - topB0(spineB)) / H;
        return spineB + W * (1.62 * bend * Math.pow(Math.max(0, v), 1.24) + 0.016 * Math.sin(v * 22));
      },
      lit: 0.56, fall: 0.3, fill: '#50331a', rim: 0.5, box: [-m, p.y(0.43), W + m, p.y(0.72)],
    },
  ];
  dunes.forEach((dn, k) => {
    const shape = below(W, m, H, dn.top);
    d.fillStyle = dn.fill;
    d.fill(shape);
    const box: Box = dn.box;
    const shade = p.field(box, 4, (x, y) => {
      const depth = (y - dn.top(x)) / H;
      if (depth < -0.02) return 0;
      const s = (x - dn.spine(y)) * (k === 1 ? -1 : 1);
      const wind = 0.86 + 0.28 * valueNoise(x / p.u(150), y / p.u(13));
      if (s > 0) return dn.lit * Math.exp(-s / (W * dn.fall)) * Math.exp(-Math.max(0, depth) * 3.4) * wind;
      return 0.1 * smooth(0, W * 0.2, -s) * wind;
    });
    p.plate(mid, (t) => {
      t.clip(shape);
      shade(t);
    }, { screen: k === 2 ? p.dots : p.dotsB, from: STONE, to: mix(ASH, BONE, 0.35), box });
    d.strokeStyle = css(BONE, dn.rim);
    d.lineWidth = Math.max(0.8, p.u(1.4));
    d.stroke(ridge(W, m, dn.top));
  });
  // Karawane auf dem Grat, winzig
  const topB = dunes[2]!.top;
  d.fillStyle = '#25190e';
  for (let i = 0; i < 6; i++) {
    const px = p.x(wide ? 0.335 : 0.3) + i * p.u(17) + rnd() * p.u(5);
    const py = topB(px);
    const s = p.u(i === 2 ? 15 : 11);
    d.beginPath();
    d.moveTo(px - s * 0.22, py + 1);
    d.lineTo(px - s * 0.14, py - s * 0.8);
    d.arc(px, py - s * 0.95, s * 0.17, Math.PI, 0);
    d.lineTo(px + s * 0.26, py + 1);
    d.fill();
  }
  p.grain(mid);

  // Vordergrund: Standfläche
  const front = p.sheet();
  const f = front.g;
  const ground = (x: number): number =>
    H * (0.7 - 0.022 * Math.sin((x / W) * 3.4 + 0.3) + 0.006 * Math.sin((x / W) * 9));
  const shape = below(W, 2, H, ground);
  const gg = f.createLinearGradient(0, p.y(0.67), 0, p.y(0.86));
  gg.addColorStop(0, '#95612c');
  gg.addColorStop(0.4, '#624022');
  gg.addColorStop(1, '#24180e');
  f.fillStyle = gg;
  f.fill(shape);
  const gBox: Box = [0, p.y(0.665), W, p.y(0.82)];
  const gTone = p.field(gBox, 3, (x, y) => {
    const depth = (y - ground(x)) / H;
    if (depth < -0.01) return 0;
    const persp = Math.log(0.02 + Math.max(0, depth)) * 9;
    const wobble = fbm(x / p.u(230), y / p.u(40), 3) * 5;
    const rip = 0.5 + 0.5 * Math.sin(persp * 4.2 + wobble + x / p.u(180));
    const side2 = 0.45 + 0.55 * Math.exp(-Math.pow((x - cx) / (W * 0.42), 2));
    return (0.2 + 0.34 * rip) * Math.exp(-depth * 13) * side2;
  });
  p.plate(front, (t) => {
    t.clip(shape);
    gTone(t);
  }, { screen: p.dots, from: STONE, to: ASH, box: gBox });
  f.strokeStyle = css(BONE, 0.45);
  f.lineWidth = Math.max(0.8, p.u(1.3));
  f.stroke(ridge(W, 2, ground));
  settle(p, front, 0.75, 0.86);
  topShade(p, front, 0.5);
  p.grain(front, 0.8);

  return {
    layers: [
      { sheet: sky, ax: 3, ay: 2, period: 80, phase: 0 },
      { sheet: mid, ax: 10, ay: 1, period: 80, phase: 0 },
      still(front),
    ],
    glows: [],
    weather: 'sand',
  };
}

// ---------------------------------------------------------------- Noctum

function noctum(p: Press): Scene {
  const { W, H } = p;
  const rnd = seeded(37);
  const m = 18;
  const wide = W > H;
  const NB: RGB = [230, 228, 222];
  const cx = p.x(wide ? 0.44 : 0.4);
  const cy = p.y(0.25);

  const sky = p.sheet(m, m);
  p.vfill(sky, [
    [0, '#121212'],
    [0.3, '#2c2c2c'],
    [0.6, '#262626'],
    [1, '#111111'],
  ]);
  const skyBox: Box = [-m, -m, W + m, p.y(0.68)];
  const rx = Math.max(W * 0.46, p.u(300));
  p.plate(sky, p.field(skyBox, 5, (x, y) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / (y < cy ? p.y(0.25) : p.y(0.34));
    const e = Math.sqrt(dx * dx + dy * dy);
    const n = fbm(x / p.u(300) + 5, y / p.u(120), 4);
    return clamp(1.12 - smooth(0.12, 1.15, e) * 1.12) * lerp(1, 0.55 + n * 0.75, smooth(0.2, 1, e));
  }), { screen: p.dots, from: [112, 111, 109], to: NB, box: skyBox, rough: 0.8 });
  p.grain(sky);

  // Megafabrik: ein Hauptblock, der oben im Rauch verschwindet, dazu Nebenwerke
  const mid = p.sheet(m, m);
  const d = mid.g;
  const footY = p.y(0.66);
  interface Mass { pts: Pt[]; tone: string; lit: number; x0: number; x1: number; y0: number; seams: number[] }
  const k = wide ? 1 : 0.92;
  const mass = (x: number, y0: number, tone: string, lit: number, prof: readonly Pt[], seams: number[]): Mass => {
    // Profil: [Abstand von der Mitte in u, Höhenanteil 0 oben .. 1 unten], einmal außen herum
    const X = p.x(x);
    const Y = p.y(y0);
    const pts = prof.map(([a, b]): Pt => [X + p.u(a) * k, lerp(Y, footY, b)]);
    const xs = pts.map((q) => q[0]);
    return { pts, tone, lit, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...pts.map((q) => q[1])), seams };
  };
  const chimney = (hw: number, foot: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i <= 12; i++) out.push([lerp(hw, foot, Math.pow(i / 12, 2.4)), i / 12]);
    for (let i = 12; i >= 0; i--) out.push([-lerp(hw, foot, Math.pow(i / 12, 2.4)), i / 12]);
    return out;
  };
  const mainX = wide ? 0.6 : 0.58;
  const masses: Mass[] = [
    mass(wide ? 0.235 : 0.12, 0.3, '#353535', 0.3, chimney(26, 62), [0.08]),
    mass(wide ? 0.3 : 0.255, 0.225, '#313131', 0.34, chimney(30, 74), [0.06]),
    mass(wide ? 0.86 : 0.98, 0.21, '#2a2a2a', 0.26, [[-70, 0.05], [-40, 0], [74, 0], [74, 0.34], [120, 0.4], [130, 1], [-120, 1], [-112, 0.5], [-70, 0.44]], [0.34]),
    mass(mainX, -0.06, '#0e0e0f', 0.6, [
      [-86, 0], [104, 0], [104, 0.26], [150, 0.31], [156, 0.56], [204, 0.62], [214, 1],
      [-196, 1], [-178, 0.7], [-128, 0.64], [-116, 0.36], [-86, 0.31],
    ], [0.31, 0.62]),
  ];
  let lampX = 0;
  let lampY = 0;
  masses.forEach((q, idx) => {
    if (idx === 3) {
      // Rohrbrücke zum Nebenwerk, liegt hinter dem Hauptblock
      const from = p.x(mainX);
      const to = p.x(wide ? 0.86 : 0.98) - p.u(60) * k;
      d.fillStyle = '#1a1a1a';
      d.fillRect(from, p.y(0.4), to - from, p.u(17));
      d.fillRect(from, p.y(0.4) + p.u(22), to - from, p.u(5));
      for (let x = from; x < to; x += p.u(38)) d.fillRect(x, p.y(0.4), p.u(3), p.u(26));
      d.fillStyle = css(NB, 0.4);
      d.fillRect(from, p.y(0.4), to - from, Math.max(0.8, p.u(1.4)));
    }
    const body = cut(q.pts, rnd, 0.6);
    d.fillStyle = q.tone;
    d.fill(body);
    const box: Box = [q.x0 - 2, q.y0 - 2, q.x1 + 2, footY];
    const span = q.x1 - q.x0;
    p.plate(mid, (t) => {
      t.clip(body);
      const gr = t.createLinearGradient(q.x0, 0, q.x0 + span * 0.62, 0);
      gr.addColorStop(0, grey(q.lit));
      gr.addColorStop(0.45, grey(q.lit * 0.45));
      gr.addColorStop(1, grey(0));
      t.fillStyle = gr;
      t.fillRect(q.x0, q.y0, span, footY - q.y0);
    }, { screen: p.linesV, from: [84, 83, 81], to: NB, atop: true, box });
    d.save();
    d.clip(body);
    d.strokeStyle = 'rgba(5,5,6,0.92)';
    d.lineWidth = Math.max(1, p.u(3.4));
    d.beginPath();
    for (const v of q.seams) {
      const y = lerp(q.y0, footY, v);
      d.moveTo(q.x0, y);
      d.lineTo(q.x1, y);
    }
    d.stroke();
    d.restore();
    if (idx === 3) {
      // Eine einzige, winzige Fensterreihe
      const y = lerp(q.y0, footY, 0.475);
      for (let i = 0; i < 12; i++) {
        d.fillStyle = css(NB, i === 4 || i === 9 ? 0.22 : 0.9);
        d.fillRect(p.x(mainX) - p.u(18) + i * p.u(8.4), y, Math.max(1.5, p.u(3.6)), Math.max(2.5, p.u(6.4)));
      }
      lampX = p.x(mainX) + p.u(150) * k - p.u(5);
      lampY = lerp(q.y0, footY, 0.31) - p.u(13);
      d.fillStyle = q.tone;
      d.fillRect(lampX - p.u(1.2), lampY, p.u(2.4), p.u(16));
    }
  });
  d.fillStyle = css(SUN);
  d.beginPath();
  d.arc(lampX, lampY, Math.max(1.8, p.u(3.4)), 0, TAU);
  d.fill();
  p.vfill(mid, [
    [0, 'rgba(58,58,58,0)'],
    [0.34, 'rgba(58,58,58,0)'],
    [0.6, 'rgba(58,58,58,0.7)'],
    [1, 'rgba(58,58,58,0.7)'],
  ], true);

  // Arenaring: weites Band, das sich an den Rändern hebt
  const ringTop = (x: number): number => {
    const q = (x - W / 2) / Math.max(W * 0.5, p.u(420));
    return p.y(0.575) - Math.pow(Math.abs(q), 2.4) * p.y(0.12);
  };
  const ringBot = (x: number): number => {
    const q = (x - W / 2) / Math.max(W * 0.5, p.u(420));
    return p.y(0.672) + Math.pow(Math.abs(q), 2.4) * p.y(0.03);
  };
  const ring = below(W, m, H, ringTop);
  d.fillStyle = '#141414';
  d.fill(ring);
  const rBox: Box = [-m, p.y(0.42), W + m, p.y(0.74)];
  p.plate(mid, p.field(rBox, 3, (x, y) => {
    const a = ringTop(x);
    const b = ringBot(x);
    if (y < a - 2 || y > b) return 0;
    const v = (y - a) / (b - a);
    const c = 0.3 + 0.7 * Math.exp(-Math.pow((x - cx) / (W * 0.34), 2));
    return (v < 0.13 ? 0.62 : 0.34 * (1 - v) + 0.04) * c;
  }), { screen: p.linesV, from: [90, 89, 87], to: NB, box: rBox, atop: true });
  d.lineCap = 'butt';
  for (let k = 0; k < 5; k++) {
    const v = [0.13, 0.34, 0.55, 0.76, 1][k]!;
    d.strokeStyle = 'rgba(8,8,9,0.95)';
    d.lineWidth = p.u(k === 0 ? 5 : 2.6);
    d.stroke(ridge(W, m, (x) => lerp(ringTop(x), ringBot(x), v)));
  }
  d.strokeStyle = css(NB, 0.6);
  d.lineWidth = Math.max(0.8, p.u(1.6));
  d.stroke(ridge(W, m, ringTop));
  p.grain(mid);

  // Rauchbogen: breiter als das Bild, zieht langsam durch
  const drift = Math.max(120, W * 0.22);
  const smoke = p.sheet(drift, 0);
  const sBox: Box = [-drift, 0, W + drift, p.y(0.5)];
  p.plate(smoke, p.field(sBox, 6, (x, y) => {
    const v = y / H;
    const warp = fbm(x / p.u(260), y / p.u(200) + 9, 3) * 1.6;
    const n = fbm(x / p.u(340) + warp, y / p.u(130) + warp * 0.7, 5);
    const cover = lerp(0.36, 0.86, smooth(0.0, 0.42, v));
    return smooth(cover - 0.05, cover + 0.16, n) * smooth(0.5, 0.34, v) * 0.96;
  }), { screen: p.dotsB, from: [20, 20, 20], to: [10, 10, 11], box: sBox, alpha: 0.94 });

  // Boden, Flutlicht
  const front = p.sheet();
  const f = front.g;
  // Kegel und Lichtfleck sind ein einziges Stück Transparentpapier
  const poolY = p.y(0.752);
  const beam = (x0: number, y0: number, w0: number, xa: number, xb: number, tone: number): Path2D => {
    const q = new Path2D();
    const ex = (xa + xb) / 2;
    const er = (xb - xa) / 2;
    q.moveTo(x0 + w0, y0);
    q.lineTo(x0 - w0, y0);
    q.lineTo(xa, poolY);
    q.ellipse(ex, poolY, er, er * 0.14, 0, Math.PI, 0, true);
    q.closePath();
    const gr = f.createLinearGradient(0, y0, 0, poolY + er * 0.14);
    gr.addColorStop(0, css(NB, tone));
    gr.addColorStop(0.45, css(NB, tone * 0.42));
    gr.addColorStop(1, css(NB, tone * 0.3));
    f.fillStyle = gr;
    f.fill(q);
    return q;
  };
  const floorY = p.y(0.7);
  const masts: [number, number, number, number, number][] = wide
    ? [
        [0.095, 0.315, 0.16, 0.43, 0.4],
        [0.945, 0.285, 0.56, 0.86, 0.36],
      ]
    : [
        [0.07, 0.4, 0.1, 0.66, 0.36],
      ];
  const drawMasts = (): void => {
  f.fillStyle = '#0b0b0c';
  for (const [x, y] of masts) {
    const X = p.x(x);
    const Y = p.y(y);
    f.beginPath();
    f.moveTo(X - p.u(3), Y);
    f.lineTo(X + p.u(3), Y);
    f.lineTo(X + p.u(7), p.y(0.72));
    f.lineTo(X - p.u(7), p.y(0.72));
    f.fill();
    f.fillRect(X - p.u(20), Y - p.u(17), p.u(40), p.u(17));
    f.fillStyle = css(NB);
    for (let i = 0; i < 4; i++) f.fillRect(X - p.u(17) + i * p.u(9), Y - p.u(6), p.u(6.4), p.u(5));
    f.fillStyle = '#0b0b0c';
  }
  };
  const fg = f.createLinearGradient(0, floorY - 4, 0, p.y(0.86));
  fg.addColorStop(0, '#2c2c2c');
  fg.addColorStop(0.45, '#1b1b1b');
  fg.addColorStop(1, '#0b0b0c');
  f.save();
  f.globalAlpha = 0.86;
  f.fillStyle = fg;
  f.fillRect(0, floorY, W, H);
  f.restore();
  f.strokeStyle = css(NB, 0.26);
  f.lineWidth = Math.max(0.8, p.u(1.2));
  f.beginPath();
  f.moveTo(0, floorY);
  f.lineTo(W, floorY);
  f.stroke();
  const cones = masts.map(([x, y, a, b, tone]) => beam(p.x(x), p.y(y), p.u(9), p.x(a), p.x(b), tone));
  p.plate(front, (t) => {
    t.fillStyle = grey(0.34);
    for (const q of cones) t.fill(q);
  }, { screen: p.dots, from: [110, 109, 107], to: NB, box: [0, floorY, W, p.y(0.84)], alpha: 0.75 });
  drawMasts();
  settle(p, front, 0.75, 0.86);
  topShade(p, front, 0.75);
  p.grain(front, 0.8);

  return {
    layers: [
      { sheet: sky, ax: 3, ay: 1, period: 80, phase: 0 },
      { sheet: smoke, ax: drift * 0.85, ay: 0, period: 260, phase: 0.6 },
      { sheet: mid, ax: 8, ay: 1, period: 80, phase: 0 },
      still(front),
    ],
    glows: [{ x: lampX, y: lampY, r: p.u(22), period: 3.6, color: SUN, layer: 2 }],
    weather: 'soot',
  };
}

// ---------------------------------------------------------------- Titel

/** Die vier Silhouetten; y ist die Fußlinie, h die Körperhöhe. */
function walkers(g: Ctx, x: number, y: (x: number) => number, h: number): void {
  const poly = (ox: number, oy: number, pts: readonly Pt[]): void => {
    g.beginPath();
    pts.forEach(([a, b], i) => (i ? g.lineTo(ox + a * h, oy - b * h) : g.moveTo(ox + a * h, oy - b * h)));
    g.closePath();
    g.fill();
  };
  const head = (ox: number, oy: number, a: number, b: number, r: number): void => {
    g.beginPath();
    g.arc(ox + a * h, oy - b * h, r * h, 0, TAU);
    g.fill();
  };
  // Kael: breit, Schulterplatte, Rundschild
  let ox = x;
  let oy = y(ox);
  poly(ox, oy, [[-0.2, 0], [-0.27, 0.42], [-0.29, 0.74], [-0.2, 0.86], [-0.07, 0.88], [0.1, 0.87], [0.22, 0.78], [0.2, 0.42], [0.2, 0], [0.06, 0], [0.02, 0.36], [-0.03, 0.36], [-0.06, 0]]);
  head(ox, oy, 0.01, 0.93, 0.085);
  head(ox, oy, 0.25, 0.46, 0.24);
  // Nyra: Ausfallschritt, wehender Schal, Klinge
  ox = x + h * 0.98;
  oy = y(ox);
  poly(ox, oy, [[-0.26, 0], [-0.12, 0.32], [-0.1, 0.56], [-0.09, 0.8], [-0.02, 0.88], [0.07, 0.88], [0.12, 0.78], [0.1, 0.52], [0.18, 0.3], [0.2, 0], [0.1, 0], [0.06, 0.28], [0.0, 0.4], [-0.06, 0.26], [-0.16, 0]]);
  head(ox, oy, 0.04, 0.93, 0.075);
  poly(ox, oy, [[0.06, 0.8], [-0.12, 0.76], [-0.32, 0.62], [-0.5, 0.66], [-0.36, 0.78], [-0.16, 0.9], [0.02, 0.94]]);
  poly(ox, oy, [[0.04, 0.8], [0.12, 0.78], [0.26, 0.6], [0.52, 0.74], [0.29, 0.53], [0.21, 0.52], [0.06, 0.66]]);
  // Veyr: hoher Mantel, drei Splitter
  ox = x + h * 1.88;
  oy = y(ox);
  poly(ox, oy, [[-0.23, 0], [-0.15, 0.46], [-0.15, 0.82], [-0.06, 0.94], [0.08, 0.94], [0.15, 0.82], [0.13, 0.46], [0.19, 0]]);
  head(ox, oy, 0.02, 1.01, 0.075);
  poly(ox, oy, [[0.27, 0.86], [0.32, 0.96], [0.36, 0.85], [0.31, 0.74]]);
  poly(ox, oy, [[0.38, 0.64], [0.42, 0.72], [0.45, 0.62], [0.41, 0.55]]);
  poly(ox, oy, [[0.27, 1.1], [0.31, 1.17], [0.34, 1.09], [0.3, 1.03]]);
  // Sera: Kragen und runder Wasserbehälter
  ox = x + h * 2.82;
  oy = y(ox);
  poly(ox, oy, [[-0.15, 0], [-0.15, 0.44], [-0.19, 0.72], [-0.08, 0.86], [0.08, 0.88], [0.18, 0.74], [0.14, 0.44], [0.15, 0], [0.05, 0], [0.02, 0.3], [-0.02, 0.3], [-0.05, 0]]);
  head(ox, oy, 0.03, 0.91, 0.1);
  head(ox, oy, -0.24, 0.6, 0.18);
}

function title(p: Press): Scene {
  const { W, H } = p;
  const rnd = seeded(53);
  const m = 20;
  const wide = W > H;
  const cx = p.x(wide ? 0.665 : 0.52);
  const cy = p.y(wide ? 0.565 : 0.685);
  const r = p.u(wide ? 366 : 282);
  const ridgeY = p.y(wide ? 0.82 : 0.77);

  const sky = p.sheet(m, m);
  p.vfill(sky, [
    [0, '#0f0f10'],
    [0.5, '#171718'],
    [0.82, '#24221f'],
    [1, '#111112'],
  ]);
  const g = sky.g;
  const halo = g.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 2.2);
  halo.addColorStop(0, css(SUN, 0.2));
  halo.addColorStop(0.35, css(SUN, 0.06));
  halo.addColorStop(1, css(SUN, 0));
  g.fillStyle = halo;
  g.fillRect(-m, -m, W + 2 * m, H + 2 * m);
  const lowBox: Box = [-m, p.y(0.45), W + m, ridgeY + 30];
  p.plate(sky, p.field(lowBox, 5, (x, y) => {
    const v = (y - p.y(0.45)) / (ridgeY - p.y(0.45));
    const n = fbm(x / p.u(500), y / p.u(70), 4);
    return smooth(0.1, 1, v) * (0.1 + 0.34 * smooth(0.35, 0.75, n));
  }), { screen: p.dotsB, from: STONE, to: ASH, box: lowBox });
  g.fillStyle = '#1c170d';
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fill();
  const disc = p.field([cx - r, cy - r, cx + r, cy + r], 4, (x, y) => {
    const v = ((y - cy) * 0.86 + (x - cx) * 0.5) / r;
    return clamp(0.2 + smooth(-1.02, 0.12, v) * 0.95);
  });
  p.plate(sky, (t) => {
    t.beginPath();
    t.arc(cx, cy, r, 0, TAU);
    t.clip();
    disc(t);
  }, { screen: p.dots, from: SUN, box: [cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], dx: 2, dy: -1.5, rough: 0.8 });
  p.grain(sky);

  // Ein einziger Koloss mit schmalem Lichtspalt
  const mid = p.sheet(m, m);
  const d = mid.g;
  const gx = cx + p.u(wide ? 142 : 120);
  const U = (v: number): number => p.u(v * (wide ? 1 : 0.72));
  const foot = ridgeY + 30;
  const top = p.y(wide ? 0.045 : 0.335);
  const vh = foot - top;
  const mono: Pt[] = [
    [gx - U(70), top + vh * 0.06], [gx + U(74), top], [gx + U(92), top + vh * 0.3], [gx + U(146), top + vh * 0.345],
    [gx + U(186), foot], [gx - U(196), foot],
  ];
  const flank: Pt[] = [[gx - U(70), top + vh * 0.06], [gx - U(196), foot], [gx - U(250), foot], [gx - U(92), top + vh * 0.085]];
  d.fillStyle = '#151413';
  d.fill(cut(flank, rnd, 0.6));
  p.plate(mid, (t) => {
    const gr = t.createLinearGradient(0, top, 0, foot);
    gr.addColorStop(0, grey(0.5));
    gr.addColorStop(0.5, grey(0.24));
    gr.addColorStop(1, grey(0.06));
    t.fillStyle = gr;
    t.fill(cut(flank, rnd, 0.3));
  }, { screen: p.linesB, from: STONE, to: BONE, atop: true, box: [gx - U(256), top, gx, foot] });
  d.fillStyle = '#0b0b0c';
  d.fill(cut(mono, rnd, 0.8));
  d.strokeStyle = css(BONE, 0.26);
  d.lineWidth = Math.max(0.8, p.u(1.3));
  d.beginPath();
  d.moveTo(gx + U(92), top + vh * 0.3);
  d.lineTo(gx + U(146), top + vh * 0.345);
  d.moveTo(gx - U(92), top + vh * 0.085);
  d.lineTo(gx - U(70), top + vh * 0.06);
  d.lineTo(gx + U(74), top);
  d.stroke();
  p.plate(mid, (t) => {
    const gr = t.createLinearGradient(0, top + vh * 0.5, 0, foot);
    gr.addColorStop(0, grey(0));
    gr.addColorStop(1, grey(0.55));
    t.fillStyle = gr;
    t.fillRect(gx - U(270), 0, U(540), foot);
  }, { screen: p.dots, from: SUN, atop: true, box: [gx - U(270), top + vh * 0.5, gx + U(200), foot], alpha: 0.9 });
  // Der Spalt gibt die Sonne frei
  const slot = cut([[gx - U(9), top + vh * 0.46], [gx + U(10), top + vh * 0.44], [gx + U(17), foot], [gx - U(17), foot]], rnd, 0.4);
  d.save();
  d.globalCompositeOperation = 'destination-out';
  d.fill(slot);
  d.restore();
  p.grain(mid);

  const front = p.sheet();
  const f = front.g;
  const line = (x: number): number =>
    ridgeY + H * (0.012 * Math.sin((x / W) * 5.2 + 0.6) + 0.004 * Math.sin((x / W) * 17)) + (valueNoise(x / 9, 2) - 0.5) * 1.6;
  const shape = below(W, 2, H, line);
  f.fillStyle = '#0a0a0b';
  f.fill(shape);
  const fBox: Box = [0, ridgeY - 20, W, H];
  const dust = p.field(fBox, 4, (x, y) => {
    const depth = (y - line(x)) / H;
    const n = fbm(x / p.u(260), y / p.u(46), 4);
    return 0.34 * Math.exp(-Math.max(0, depth) * 22) * smooth(0.3, 0.8, n);
  });
  p.plate(front, (t) => {
    t.clip(shape);
    dust(t);
  }, { screen: p.dotsB, from: STONE, to: ASH, box: fBox });
  // Lichtbahn aus dem Spalt über den Grat
  const ray = new Path2D();
  ray.moveTo(gx - U(17), line(gx) - 1);
  ray.lineTo(gx + U(17), line(gx) - 1);
  ray.lineTo(gx - U(20), ridgeY + p.u(166));
  ray.lineTo(gx - U(190), ridgeY + p.u(166));
  ray.closePath();
  p.plate(front, (t) => {
    t.clip(shape);
    const gr = t.createLinearGradient(0, ridgeY, 0, ridgeY + p.u(150));
    gr.addColorStop(0, grey(0.8));
    gr.addColorStop(0.35, grey(0.3));
    gr.addColorStop(1, grey(0));
    t.fillStyle = gr;
    t.fill(ray);
  }, { screen: p.dots, from: SUN, box: [gx - U(200), ridgeY - 12, gx + U(30), H] });
  f.fillStyle = '#0a0a0b';
  // Figuren stehen immer vor der Sonne, knapp innerhalb der Sehne auf Grathöhe
  const chord = Math.sqrt(Math.max(0, r * r - (ridgeY - cy) ** 2));
  walkers(f, cx - chord + p.u(12), (x) => line(x) + 1.5, p.u(wide ? 53 : 42));
  topShade(p, front, 0.5);
  p.grain(front, 0.8);

  return {
    layers: [
      { sheet: sky, ax: 4, ay: 2, period: 84, phase: 0 },
      { sheet: mid, ax: 10, ay: 1, period: 84, phase: 0 },
      still(front),
    ],
    glows: [],
    weather: 'dust',
  };
}

const SCENES: Record<BackdropId, (p: Press) => Scene> = { maren, sahr, noctum, title };

// ---------------------------------------------------------------- Partikel

interface Mote {
  x: number;
  y: number;
  z: number;
  v: number;
  p: number;
}

const COUNTS: Record<Weather, number> = { rain: 150, sand: 180, soot: 105, dust: 84 };

function motes(kind: Weather): Mote[] {
  const rnd = seeded(kind.length * 977 + kind.charCodeAt(0));
  return Array.from({ length: COUNTS[kind] }, () => ({ x: rnd(), y: rnd(), z: rnd(), v: rnd(), p: rnd() }));
}

const wrap = (v: number, n: number): number => ((v % n) + n) % n;

function drawWeather(g: Ctx, kind: Weather, list: readonly Mote[], W: number, H: number, t: number, alpha: number): void {
  // COUNTS gilt ab 1920x1080, kleinere Flächen bekommen entsprechend weniger
  const n = Math.min(list.length, Math.round(list.length * clamp((W * H) / (1920 * 1080), 0.3, 1)));
  g.lineCap = 'round';
  if (kind === 'rain') {
    for (let b = 0; b < 3; b++) {
      g.beginPath();
      for (let i = b; i < n; i += 3) {
        const q = list[i]!;
        const depth = 0.4 + b * 0.3;
        const len = (16 + q.z * 26) * (0.6 + depth);
        const speed = (520 + q.v * 220) * (0.6 + depth);
        const y = wrap(q.y * (H + 120) + t * speed, H * 0.86) - 40;
        const x = wrap(q.x * (W + 160) - y * 0.16, W + 160) - 40;
        g.moveTo(x, y);
        g.lineTo(x - len * 0.16, y + len);
      }
      g.strokeStyle = css(BONE, (0.1 + b * 0.07) * alpha);
      g.lineWidth = 0.7 + b * 0.3;
      g.stroke();
    }
    return;
  }
  for (let i = 0; i < n; i++) {
    const q = list[i]!;
    if (kind === 'sand') {
      const low = q.p * q.p;
      const x = wrap(q.x * (W + 80) + t * (26 + q.v * 74) * (1 + q.z), W + 80) - 40;
      const y = H * (0.8 - low * 0.62) + Math.sin(t * 0.5 + q.p * 40) * 9;
      const a = (0.5 - low * 0.38) * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
      g.fillStyle = css(BONE, clamp(a) * alpha);
      const s = 0.7 + q.z * 1.1;
      g.fillRect(x, y, s * (1.5 + q.v * 4.5), s);
    } else if (kind === 'soot') {
      const x = wrap(q.x * (W + 60) + t * (5 + q.v * 12) + Math.sin(t * 0.4 + q.p * 30) * 14, W + 60) - 30;
      const y = wrap(q.y * H * 0.8 + t * (7 + q.z * 13), H * 0.8);
      const fade = smooth(0, 0.1, y / H) * smooth(0.8, 0.66, y / H);
      const s = 1.2 + q.z * 2.8;
      const r = t * (0.3 + q.v) + q.p * 9;
      g.fillStyle = i % 4 === 0 ? css(BONE, 0.42 * fade * alpha) : `rgba(6,6,7,${0.85 * fade * alpha})`;
      g.beginPath();
      g.moveTo(x + Math.cos(r) * s, y + Math.sin(r) * s);
      g.lineTo(x + Math.cos(r + 2) * s, y + Math.sin(r + 2) * s * 0.7);
      g.lineTo(x + Math.cos(r + 4.2) * s, y + Math.sin(r + 4.2) * s);
      g.fill();
    } else {
      const x = wrap(q.x * (W + 40) + t * (4 + q.v * 14), W + 40) - 20;
      const y = wrap(q.y * H - t * (1 + q.z * 5), H * 0.9);
      const fade = smooth(0.05, 0.35, y / H);
      g.fillStyle = css(i % 5 === 0 ? SUN : BONE, (0.14 + 0.3 * q.z) * fade * (0.6 + 0.4 * Math.sin(t * 0.6 + i)) * alpha);
      const s = 0.8 + q.z * 1.4;
      g.fillRect(x, y, s, s);
    }
  }
}

// ---------------------------------------------------------------- Bühne

interface Stage {
  id: BackdropId;
  root: HTMLDivElement;
  scene: Scene;
  motes: Mote[];
  born: number;
}

export function createBackdrop(host: HTMLElement): Backdrop {
  const air = document.createElement('canvas');
  air.setAttribute('aria-hidden', 'true');
  air.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const ag = air.getContext('2d')!;
  host.appendChild(air);

  let W = 0;
  let H = 0;
  let dpr = 1;
  let airDpr = 1;
  let press: Press | null = null;
  let wanted: BackdropId | null = null;
  let current: Stage | null = null;
  let leaving: Stage | null = null;
  let motion = true;
  let dead = false;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let timer = 0;
  const cache = new Map<BackdropId, Stage>();

  const measure = (): boolean => {
    const w = Math.round(host.clientWidth);
    const h = Math.round(host.clientHeight);
    const d = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
    if (w === W && h === H && d === dpr && press) return false;
    W = w;
    H = h;
    dpr = Math.max(0.5, d);
    press = null;
    cache.clear();
    return true;
  };

  const fitAir = (): void => {
    airDpr = Math.min(1.5, dpr);
    air.width = Math.max(1, Math.round(W * airDpr));
    air.height = Math.max(1, Math.round(H * airDpr));
  };

  const build = (id: BackdropId): Stage => {
    const hit = cache.get(id);
    if (hit) {
      cache.delete(id);
      cache.set(id, hit);
      return hit;
    }
    press ??= new Press(W, H, dpr);
    const scene = SCENES[id](press);
    const root = document.createElement('div');
    root.setAttribute('aria-hidden', 'true');
    root.dataset.backdrop = id;
    root.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
    for (const l of scene.layers) {
      const { cv, mx, my } = l.sheet;
      cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText =
        `position:absolute;left:${(-mx / W) * 100}%;top:${(-my / H) * 100}%;` +
        `width:${((W + mx * 2) / W) * 100}%;height:${((H + my * 2) / H) * 100}%;` +
        (l.ax || l.ay ? 'will-change:transform;' : '');
      root.appendChild(cv);
    }
    const stage: Stage = { id, root, scene, motes: motes(scene.weather), born: 0 };
    cache.set(id, stage);
    // Höchstens zwei fertige Kulissen im Speicher halten.
    for (const key of cache.keys()) {
      if (cache.size <= 2) break;
      if (key !== id && key !== current?.id) cache.delete(key);
    }
    return stage;
  };

  const offset = (l: Moving): Pt => {
    if (!motion || (!l.ax && !l.ay)) return [0, 0];
    const a = (clock / l.period) * TAU + l.phase;
    return [Math.sin(a) * l.ax, Math.sin(a * 2) * l.ay * 0.5];
  };

  const place = (s: Stage): void => {
    for (const l of s.scene.layers) {
      if (!l.ax && !l.ay) continue;
      const [x, y] = offset(l);
      l.sheet.cv.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    }
  };

  const paintAir = (now: number): void => {
    ag.setTransform(1, 0, 0, 1, 0, 0);
    ag.clearRect(0, 0, air.width, air.height);
    if (!current) return;
    ag.setTransform(airDpr, 0, 0, airDpr, 0, 0);
    const k = motion ? clamp((now - current.born) / FADE_MS) : 1;
    if (leaving && k < 1) drawWeather(ag, leaving.scene.weather, leaving.motes, W, H, clock + 40, 1 - k);
    drawWeather(ag, current.scene.weather, current.motes, W, H, clock + 40, k);
    for (const gl of current.scene.glows) {
      const [ox, oy] = offset(current.scene.layers[gl.layer]!);
      const beat = motion ? 0.5 + 0.5 * Math.sin((clock / gl.period) * TAU) : 0.5;
      const gr = ag.createRadialGradient(gl.x + ox, gl.y + oy, 0, gl.x + ox, gl.y + oy, gl.r);
      gr.addColorStop(0, css(gl.color, (0.16 + 0.26 * beat) * k));
      gr.addColorStop(1, css(gl.color, 0));
      ag.fillStyle = gr;
      ag.fillRect(gl.x + ox - gl.r, gl.y + oy - gl.r, gl.r * 2, gl.r * 2);
    }
  };

  const running = (): boolean => motion && !dead && !document.hidden && current !== null;

  const tick = (now: number): void => {
    raf = 0;
    if (!running()) return;
    raf = requestAnimationFrame(tick);
    const dt = now - last;
    if (dt < FRAME_MS - 2) return;
    last = now;
    clock += Math.min(dt, 100) / 1000;
    place(current!);
    if (leaving) place(leaving);
    paintAir(now);
  };

  const wake = (): void => {
    if (raf || !running()) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const sleep = (): void => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const drop = (s: Stage | null): void => {
    if (!s) return;
    s.root.getAnimations().forEach((a) => a.cancel());
    s.root.remove();
  };

  const show = (id: BackdropId, instant: boolean): void => {
    if (W < 2 || H < 2) return;
    const next = build(id);
    if (next === current) return;
    drop(leaving);
    leaving = null;
    const prev = current;
    current = next;
    next.born = performance.now();
    host.insertBefore(next.root, air);
    place(next);
    if (instant || !motion) {
      next.born -= FADE_MS;
      drop(prev);
    } else {
      leaving = prev;
      const fade = next.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-in-out' });
      fade.onfinish = () => {
        if (leaving && leaving === prev) {
          drop(leaving);
          leaving = null;
        }
      };
    }
    paintAir(performance.now());
    wake();
  };

  const refresh = (): void => {
    timer = 0;
    if (dead || !measure()) return;
    fitAir();
    if (!wanted || W < 2 || H < 2) return;
    const old = current;
    drop(leaving);
    leaving = null;
    current = null;
    show(wanted, true);
    drop(old);
  };

  const onVisibility = (): void => {
    if (document.hidden) sleep();
    else wake();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const later = (): void => {
    if (timer) window.clearTimeout(timer);
    // Bis zur Neubelichtung dehnt CSS den alten Bogen mit.
    timer = window.setTimeout(refresh, current ? 140 : 0);
  };
  const watcher = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
  watcher?.observe(host);

  measure();
  fitAir();

  return {
    setScene(id) {
      if (dead) return;
      wanted = id;
      setArtWorld(id);
      // Nur die Bildschichten, nie Schadenszahlen/LP oder Steuerelemente, werden eingefärbt.
      if (host.parentElement) host.parentElement.dataset.world = id;
      if (measure()) fitAir();
      show(id, false);
    },
    setMotion(on) {
      if (dead || on === motion) return;
      motion = on;
      if (on) wake();
      else {
        sleep();
        if (leaving) {
          drop(leaving);
          leaving = null;
        }
        if (current) {
          current.root.getAnimations().forEach((a) => a.finish());
          place(current);
        }
        paintAir(performance.now());
      }
    },
    resize() {
      if (!dead) later();
    },
    destroy() {
      dead = true;
      sleep();
      if (timer) window.clearTimeout(timer);
      watcher?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      drop(leaving);
      drop(current);
      cache.clear();
      air.remove();
    },
  };
}
