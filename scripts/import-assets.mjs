/**
 * npm run assets
 * Prüft alle Pakete unter design-assets/<paket>/manifest.json, bringt Figuren und Porträts in den gemeinsamen
 * Druck-Look (Tinte, Knochen, ein Gelb, Raster) und schreibt public/assets/ sowie src/content/asset-manifest.json.
 * Die Originale bleiben unberührt.
 */
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const ROOT = new URL('..', import.meta.url).pathname, OUT = join(ROOT, 'public/assets');

/** Anzeigehöhe in Bühneneinheiten, ein stehender Mensch misst rund 410. */
const HEIGHT = {
  kael: 405, nyra: 375, veyr: 435, sera: 400, ilyan: 415, rask: 430, talia: 400, zahir: 425,
  orven: 440, jarek: 410, miren: 280, neris: 395,
  hofgardist: 415, pikenier: 405, nebellaeufer: 420, signaltraeger: 430, klippenwaechter: 440, schildkommandant: 500, gezeitenrichter: 520,
  staubreiter: 270, glasskorpion: 340, wasserdieb: 395, konvoidrohne: 300, erntekoloss: 540, wuestenschatten: 400,
  schichtlaeufer: 410, stanzdrohne: 440, lichtschneider: 425, aufseher: 425, arenachampion: 490, klammer: 410, direktor: 520,
  hafenbastion: 435, nebelschleuser: 390, siegelwache: 435, duenenlaeufer: 395, salzsammler: 435, sandglasmotte: 310,
  druckmeister: 425, vollstreckerin: 425, relaiswaechter: 300, musterleser: 435, samenhueterin: 420,
  flutlotsin: 460, vordenker: 500, wurzelmutter: 505, bluetenmotte: 260,
  brutmeister: 560, brutling: 175, stimmweberin: 525, glasstachel: 500, eisenphoenix: 545, druckorakel: 560,
  kettenwart: 405, ebbejaeger: 390, hafensender: 430, schanzmeister: 485, kaimarschall: 465, tangsalberin: 450,
  wundschakal: 270, schleierwacht: 415, spiegelspaeher: 425, sandkamm: 430, durstvogt: 475, spiegelrichterin: 475,
  aetzwerfer: 420, nahtknacker: 430, leitungsdrohne: 300, pressenpanzer: 510, taktkommissar: 470, kernmechanikerin: 475,
};
/** Flächen, die zum Akzent werden: Farbton von/bis, Mindestsättigung, Mindesthelligkeit, optional nur ein Bildbereich. */
const YELLOW = { from: 42, to: 56, sat: 0.6, val: 0.6 };
/** Die Figuren aus P10 und P14 tragen mattes Gold, sonst gingen ihre Fraktionszeichen verloren. */
const GOLD = { from: 27, to: 58, sat: 0.35, val: 0.42 };
const ACCENT = {
  ...Object.fromEntries(['hafenbastion', 'nebelschleuser', 'siegelwache', 'duenenlaeufer', 'salzsammler', 'sandglasmotte', 'druckmeister', 'vollstreckerin', 'relaiswaechter', 'musterleser', 'samenhueterin', 'flutlotsin', 'vordenker', 'wurzelmutter', 'bluetenmotte', 'spiegelspaeher', 'spiegelrichterin'].map((id) => [id, GOLD])),
  rovan: { from: 28.4, to: 40, sat: 0.5, val: 0.58 },
  // Hüter: Strahlenkranz, Wasser, Torbogen und Kristalle leuchten, Gesichter bleiben Tinte und Knochen.
  auren: { from: 28.4, to: 44, sat: 0.6, val: 0.6 },
  nahara: { from: 165, to: 205, sat: 0.3, val: 0.4 },
  tavren: { from: 30, to: 44, sat: 0.55, val: 0.55 },
  vesha: { from: 255, to: 352, sat: 0.2, val: 0.3, y1: 0.42 },
  kael: { from: 28, to: 48, sat: 0.55, val: 0.45, x0: 0.62 },
  nyra: { from: 345, to: 12, sat: 0.5, val: 0.35 },
  veyr: { from: 160, to: 205, sat: 0.22, val: 0.3 },
  sera: { from: 165, to: 205, sat: 0.3, val: 0.3 },
  // Warmes Licht auf der Haut trifft den Goldton, deshalb bleibt das Gesicht frei.
  ilyan: { ...GOLD, not: [0.36, 0, 0.6, 0.13] },
  'hero/ilyan/portrait': { ...GOLD, not: [0.4, 0, 1, 0.46] },
  rask: { from: 55, to: 108, sat: 0.35, val: 0.35 },
  talia: { from: 45, to: 105, sat: 0.3, val: 0.37 },
  zahir: GOLD,
  // Sehschlitz, Halstuch, Leuchtadern und Wasserbehälter.
  orven: { from: 34, to: 58, sat: 0.72, val: 0.72, y1: 0.25 },
  jarek: { from: 340, to: 12, sat: 0.42, val: 0.3 },
  miren: { from: 150, to: 200, sat: 0.28, val: 0.42 },
  neris: { from: 165, to: 205, sat: 0.4, val: 0.42 },
};
/** Engerer Porträtausschnitt, wenn das Gesicht im kleinen Bild sonst untergeht. */
const PORTRAIT_BOX = { orven: { left: 60, top: 4, width: 224, height: 224 } };
const TONES = [[11, 11, 12], [44, 43, 44], [85, 82, 76], [138, 133, 122], [235, 228, 211]];
const ACC = [246, 194, 28];

const fail = [];
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function hsv(r, g, b) {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max / 255];
}

/** Tonwerte in fünf Druckfarben zerlegen, Übergänge als 45-Grad-Raster. */
function printLook(px, w, h, accent, cell, natural = false) {
  const lum = new Float32Array(w * h), solid = [];
  for (let i = 0; i < w * h; i++) {
    lum[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
    if (px[i * 4 + 3] > 128) solid.push(lum[i]);
  }
  solid.sort((a, b) => a - b);
  const lo = solid[Math.floor(solid.length * 0.04)], hi = solid[Math.floor(solid.length * 0.97)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4;
    if (px[o + 3] === 0) continue;
    const u = ((x + y) * Math.SQRT1_2 * 2 * Math.PI) / cell, v = ((y - x) * Math.SQRT1_2 * 2 * Math.PI) / cell;
    const dot = 0.18 + 0.64 * ((Math.cos(u) + Math.cos(v)) / 4 + 0.5);
    const [hue, sat, val] = hsv(px[o], px[o + 1], px[o + 2]);
    const t = clamp((lum[i] - lo) / (hi - lo));
    const hit = [YELLOW, accent].some((a) => a && (a.from <= a.to ? hue >= a.from && hue <= a.to : hue >= a.from || hue <= a.to) && sat >= a.sat && val >= a.val && x / w >= (a.x0 ?? 0) && y / h <= (a.y1 ?? 1) && !(a.not && x / w >= a.not[0] && y / h >= a.not[1] && x / w <= a.not[2] && y / h <= a.not[3]));
    let from, to, mix;
    if (hit && !natural) {
      const p = clamp(t * 1.7, 0, 1.999);
      [from, to] = p < 1 ? [TONES[0], ACC] : [ACC, ACC];
      mix = clamp((p - dot) / 0.22 + 0.5);
    } else {
      const p = clamp(t * 1.12) ** 0.92 * 4, k = Math.min(3, Math.floor(p));
      [from, to] = [TONES[k], TONES[k + 1]];
      mix = clamp((p - k - dot) / 0.22 + 0.5);
    }
    for (let c = 0; c < 3; c++) {
      const printed = from[c] * (1 - mix) + to[c] * mix;
      // Originalfarben der Kleidung erhalten, nur die Tonwerte tragen den Siebdruck.
      // Kühlere Schatten, neutrales Tageslicht; weder eine neue Pose noch eine zweite Figur.
      const tone = printed * 0.68 + lum[i] * 0.32;
      const chroma = (px[o + c] - lum[i]) * 0.95;
      px[o + c] = Math.round(natural ? clamp(tone + chroma + [-3, 1, 5][c] * (1 - t), 0, 255) : printed);
    }
  }
  return px;
}

/** Tageslicht: Originalfarben statt einer eingefärbten Siebdruck-Fassung.
 * Der kleine Brillanzgewinn erhält Material, Haut, Linien und die Farbcodierung.
 * Bei bereits schwarz-weiß illustrierten Gegnern bleiben Metall und Stoff neutral. */
function dayLook(px, w, h) {
  for (let i = 0; i < w * h; i++) {
    const o = 4 * i;
    if (px[o + 3] === 0) continue;
    const lum = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2];
    const l = Math.pow(lum / 255, 0.92) * 255;
    for (let c = 0; c < 3; c++) px[o + c] = Math.round(clamp(l + (px[o + c] - lum) * 1.18, 0, 255));
  }
  return px;
}

// Noctum: harte, schwarz-silberne Pixelrasterung. Kleine quadratische Rasterzellen
// mitteln nur deckende Pixel, bewahren aber die ursprüngliche Transparenz aller Ränder.
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const INK_TONES = [10, 32, 68, 122, 184, 240];
function inkLook(px, w, h, size) {
  // Dunkle und helle Tinte pro Figur aus den echten Bildwerten ableiten.
  // Das hält Rüstungsfugen, Gesichter und Konturen vor dunkler Bühne lesbar.
  const solid = [];
  for (let i = 0; i < w * h; i++) {
    const o = 4 * i;
    if (px[o + 3] > 128) solid.push(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]);
  }
  solid.sort((a, b) => a - b);
  const lo = solid[Math.floor(solid.length * 0.04)] ?? 0;
  const hi = solid[Math.floor(solid.length * 0.96)] ?? 255;
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    let light = 0, alpha = 0;
    for (let j = y; j < Math.min(y + size, h); j++) for (let k = x; k < Math.min(x + size, w); k++) {
      const o = (j * w + k) * 4, a = px[o + 3] / 255;
      light += (0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]) * a;
      alpha += a;
    }
    if (!alpha) continue;
    const level = Math.pow(clamp((light / alpha - lo) / Math.max(hi - lo, 1)), 1.08) * 5;
    const base = Math.floor(level), frac = level - base;
    const threshold = (BAYER4[(Math.floor(y / size) % 4) * 4 + Math.floor(x / size) % 4] + 0.5) / 16;
    const value = INK_TONES[Math.min(5, base + (frac > threshold ? 1 : 0))];
    for (let j = y; j < Math.min(y + size, h); j++) for (let k = x; k < Math.min(x + size, w); k++) {
      const o = (j * w + k) * 4;
      if (px[o + 3] === 0) continue;
      px[o] = px[o + 1] = px[o + 2] = value;
    }
  }
  return px;
}

const worldPaths = (id) => ({ dayPath: `${id}-day.webp`, inkPath: `${id}-ink.webp` });
async function saveWorldVariants(id, data, w, h, pixelSize) {
  const raw = { width: w, height: h, channels: 4 };
  await Promise.all([
    save(`${id}-day`, sharp(dayLook(Buffer.from(data), w, h), { raw }).webp({ quality: 85, alphaQuality: 90, effort: 5 })),
    save(`${id}-ink`, sharp(inkLook(Buffer.from(data), w, h, pixelSize), { raw }).webp({ quality: 84, alphaQuality: 90, effort: 5 })),
  ]);
}

/** Sichtbaren Bereich eines RGBA-Bildes bestimmen. */
function bounds(data, w, h) {
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return { left: l, top: t, width: r - l + 1, height: b - t + 1 };
}

async function save(id, img) {
  const file = join(OUT, `${id}.webp`);
  await mkdir(dirname(file), { recursive: true });
  await img.toFile(file);
}

async function figure(a, name, box, pxHeight, cell) {
  const h = Math.round(pxHeight), w = Math.round((box.width * h) / box.height);
  const { data } = await sharp(join(ROOT, a.path)).ensureAlpha().extract(box).resize(w, h, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const raw = { width: w, height: h, channels: 4 }, accent = ACCENT[a.id] ?? ACCENT[name];
  // printLook überschreibt seine Eingabe, deshalb bekommt die Farbfassung eine eigene Kopie.
  const coloured = printLook(Buffer.from(data), w, h, accent, cell, true);
  const worldImages = saveWorldVariants(a.id, data, w, h, Math.max(2, Math.round(h / 200)));
  await Promise.all([
    save(a.id, sharp(printLook(data, w, h, accent, cell), { raw }).webp({ quality: 84, alphaQuality: 90, effort: 6 })),
    save(`${a.id}-color`, sharp(coloured, { raw }).webp({ quality: 81, alphaQuality: 90, effort: 5 })),
    worldImages,
  ]);
}

// ---------- Einlesen und prüfen ----------

const all = {};
for (const pack of (await readdir(join(ROOT, 'design-assets'), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  let m;
  try { m = JSON.parse(await readFile(join(ROOT, 'design-assets', pack, 'manifest.json'), 'utf8')); } catch { continue; }
  for (const a of m.assets) {
    if (!/^[a-z0-9_/-]+$/.test(a.id) || a.path.includes('..')) { fail.push(`${pack}: unzulässige ID oder Pfad ${a.id}`); continue; }
    try {
      const buf = await readFile(join(ROOT, a.path));
      if (a.sha256 && createHash('sha256').update(buf).digest('hex') !== a.sha256) fail.push(`${a.id}: Prüfsumme passt nicht`);
      const meta = await sharp(buf).metadata();
      if (meta.width !== a.width || meta.height !== a.height) fail.push(`${a.id}: ${meta.width}×${meta.height} statt ${a.width}×${a.height}`);
      all[a.id] = a;
    } catch (e) { fail.push(`${a.id}: ${e.message}`); }
  }
}
if (fail.length) { console.error(fail.join('\n')); process.exit(1); }

// ---------- Ausgabe ----------

// Die Klänge unter audio/ kommen nicht aus design-assets und bleiben liegen.
for (const dir of await readdir(OUT).catch(() => [])) if (dir !== 'audio') await rm(join(OUT, dir), { recursive: true, force: true });
const out = {}, r1 = (n) => Math.round(n * 10) / 10;
const jobs = Object.values(all).map(async (a) => {
  const [kind, name, part] = a.id.split('/');
  const path = `${a.id}.webp`;
  if ((kind === 'hero' || kind === 'enemy') && part === 'idle-01') {
    const raw = await sharp(join(ROOT, a.path)).ensureAlpha().raw().toBuffer();
    const box = bounds(raw, a.width, a.height), H = HEIGHT[name] ?? 410, scale = H / box.height;
    await figure(a, name, box, H * 1.6, 9);
    const entry = { path, colorPath: `${a.id}-color.webp`, ...worldPaths(a.id), w: r1(box.width * scale), h: H };
    const p = all[`${kind}/${name}/attack-01`] ?? all[`${kind}/${name}/heal-01`];
    if (p) {
      const pb = bounds(await sharp(join(ROOT, p.path)).ensureAlpha().raw().toBuffer(), p.width, p.height);
      await figure(p, name, pb, pb.height * scale * 1.6, 9);
      // Lage der Pose im Ruhebild, am gemeinsamen Fußpunkt ausgerichtet, in Prozent.
      const dx = (pb.left - p.pivotX * p.width) - (box.left - a.pivotX * a.width), dy = (pb.top - p.pivotY * p.height) - (box.top - a.pivotY * a.height);
      entry.pose = { path: `${p.id}.webp`, colorPath: `${p.id}-color.webp`, ...worldPaths(p.id), x: r1((100 * dx) / box.width), y: r1((100 * dy) / box.height), w: r1((100 * pb.width) / box.width), h: r1((100 * pb.height) / box.height) };
    }
    out[a.id] = entry;
  } else if (kind === 'hero' && part === 'portrait') {
    await figure(a, name, PORTRAIT_BOX[name] ?? { left: 0, top: 0, width: a.width, height: a.height }, 240, 6);
    out[a.id] = { path, colorPath: `${a.id}-color.webp`, ...worldPaths(a.id), w: 240, h: 240 };
  } else if (kind === 'guide' && part === 'figure') {
    // Dialogfiguren kämpfen nicht, tragen aber denselben Druck-Look: ein Gelb, sonst Tinte und Knochen.
    const box = bounds(await sharp(join(ROOT, a.path)).ensureAlpha().raw().toBuffer(), a.width, a.height);
    await figure(a, name, box, 1000, 9);
    out[a.id] = { path, colorPath: `${a.id}-color.webp`, ...worldPaths(a.id), w: r1((500 * box.width) / box.height), h: 500 };
  } else if (kind === 'event' || kind === 'screen') {
    await save(a.id, sharp(join(ROOT, a.path)).resize({ width: 1280 }).webp({ quality: 70, effort: 6 }));
    out[a.id] = { path, w: 1280, h: Math.round((1280 * a.height) / a.width) };
  } else if (kind === 'boss' && part.startsWith('claw')) {
    const box = bounds(await sharp(join(ROOT, a.path)).ensureAlpha().raw().toBuffer(), a.width, a.height), w = 520, h = Math.round((w * box.height) / box.width);
    await save(a.id, sharp(join(ROOT, a.path)).extract(box).resize(w, h).webp({ quality: 80, alphaQuality: 90, effort: 6 }));
    const pixels = await sharp(join(ROOT, a.path)).ensureAlpha().extract(box).resize(w, h).raw().toBuffer();
    await saveWorldVariants(a.id, pixels, w, h, Math.max(2, Math.round(h / 200)));
    out[a.id] = { path, ...worldPaths(a.id), w: 400, h: Math.round((400 * h) / w) };
  } else if (kind === 'boss' && (part === 'body' || (part === 'arena' && !all[`${kind}/${name}/body`]))) {
    await save(a.id, sharp(join(ROOT, a.path)).resize({ width: 1760 }).webp({ quality: 74, effort: 6 }));
    out[a.id] = { path, w: 1760, h: Math.round((1760 * a.height) / a.width) };
  } else if (kind === 'biome' && part === 'map-header') {
    await save(a.id, sharp(join(ROOT, a.path)).webp({ quality: 74, effort: 6 }));
    out[a.id] = { path, w: a.width, h: a.height };
  }
});
await Promise.all(jobs);
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(join(ROOT, 'src/content/asset-manifest.json'), JSON.stringify(sorted, null, 1) + '\n');
console.log(`${Object.keys(all).length} Dateien geprüft, ${Object.keys(sorted).length} für das Spiel übernommen.`);
