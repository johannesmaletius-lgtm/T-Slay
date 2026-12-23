import type { FigureDef } from './figure-types';

// ---------------------------------------------------------------------------
// Scherenschnitt-Baukasten: Punktlisten -> unregelmässig geschnittene Flächen,
// Rasterpunkte, Schraffur und Streiflicht von hinten oben (rechts).
// "x,y" = Ecke, "~x,y" = weicher Punkt, "|" trennt mehrere Formen.
// ---------------------------------------------------------------------------
const INK = '#0B0B0C', COAL = '#1B1B1D', IRON = '#2C2B2C', STONE = '#55524C', ASH = '#8A857A', BONE = '#EBE4D3', SUN = '#F6C21C';
type Pt = [number, number, boolean];
type XY = [number, number];

const r1 = (v: number): string => String(Math.round(v * 10) / 10);
const noise = (a: number, b: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
const parse = (s: string): Pt[] => s.trim().split(/\s+/).map((t) => {
  const soft = t.startsWith('~');
  const [x = 0, y = 0] = (soft ? t.slice(1) : t).split(',').map(Number);
  return [x, y, soft];
});

function trace(p: Pt[], closed: boolean, wob: number): string {
  const at = (i: number): Pt => p[(i + p.length) % p.length]!;
  let d = `M${r1(p[0]![0])} ${r1(p[0]![1])}`;
  const segs = closed ? p.length : p.length - 1;
  for (let i = 0; i < segs; i++) {
    const a = at(i), b = at(i + 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (!a[2] && !b[2]) {
      if (len > 38 && wob > 0) {
        const t = 0.5 + 0.2 * noise(a[0], b[1]), o = wob * noise(a[1], b[0]);
        d += `L${r1(a[0] + dx * t - (dy / len) * o)} ${r1(a[1] + dy * t + (dx / len) * o)}`;
      }
      if (i < p.length - 1) d += `L${r1(b[0])} ${r1(b[1])}`;
      continue;
    }
    const q = !closed && i === 0 ? a : at(i - 1), n = !closed && i === segs - 1 ? b : at(i + 2);
    const c1: XY = a[2] ? [a[0] + (b[0] - q[0]) / 6, a[1] + (b[1] - q[1]) / 6] : [a[0] + dx / 3, a[1] + dy / 3];
    const c2: XY = b[2] ? [b[0] - (n[0] - a[0]) / 6, b[1] - (n[1] - a[1]) / 6] : [b[0] - dx / 3, b[1] - dy / 3];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(b[0])} ${r1(b[1])}`;
  }
  return closed ? d + 'Z' : d;
}
/** Geschlossene, leicht verschnittene Fläche(n) als Pfad-Daten. */
const cut = (s: string, wob = 1.2): string => s.split('|').map((q) => trace(parse(q), true, wob)).join('');
/** Offener Linienzug. */
const run = (s: string): string => s.split('|').map((q) => trace(parse(q), false, 0)).join('');
/** Pinselklingen: spitz zulaufende Striche mit maximaler Breite w. */
const blade = (s: string, w: number): string => s.split('|').map((q) => {
  let p = parse(q);
  if (p.length === 2) {
    const [a, b] = p as [Pt, Pt];
    p = [a, [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42, true], b];
  }
  const L: Pt[] = [], R: Pt[] = [];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1]!, m = p[i]!, b = p[i + 1]!;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const o = (w / 2) * Math.sin((Math.PI * i) / (p.length - 1));
    L.push([m[0] - (dy / l) * o, m[1] + (dx / l) * o, true]);
    R.unshift([m[0] + (dy / l) * o, m[1] - (dx / l) * o, true]);
  }
  const s0 = p[0]!, e0 = p[p.length - 1]!;
  return trace([[s0[0], s0[1], false], ...L, [e0[0], e0[1], false], ...R], true, 0);
}).join('');

const fill = (c: string, d: string, more = ''): string => `<path fill="${c}" d="${d}"${more}/>`;
const line = (c: string, w: number, d: string, more = ''): string => `<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"${more}/>`;
const group = (cls: string, ox: number, oy: number, inner: string): string => `<g class="${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;

interface FormOptions {
  /** Schattenmasse / Lichtfläche. */
  base?: string; mid?: string;
  /** Versatz von Streiflicht, Schattenkern und Gegenkante. 0 = aus. */
  rim?: XY | 0; rimFill?: string; core?: XY | 0; edge?: XY | 0; edgeFill?: string;
  /** Innenzeichnung, auf die Form beschnitten. */
  inner?: string;
}

function kit(id: string) {
  const defs: string[] = [];
  const ref = (k: string): string => `url(#${id}-${k})`;
  const pattern = (k: string, size: number, angle: number, body: string): string =>
    `<pattern id="${id}-${k}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">${body}</pattern>`;
  const lib: Record<string, string> = {
    d1: pattern('d1', 5, 32, `<circle cx="2.5" cy="2.5" r="1.1" fill="${INK}"/>`),
    d2: pattern('d2', 5, 32, `<circle cx="2.5" cy="2.5" r="2" fill="${INK}"/>`),
    l1: pattern('l1', 5, 32, `<circle cx="2.5" cy="2.5" r=".9" fill="${BONE}"/>`),
    l2: pattern('l2', 6, 32, `<circle cx="3" cy="3" r="1.9" fill="${ASH}"/>`),
    h1: pattern('h1', 4.5, -34, `<path stroke="${INK}" stroke-width="1.7" d="M0 2h5"/>`),
    y1: pattern('y1', 6, 32, `<circle cx="3" cy="3" r="1.5" fill="${SUN}"/>`),
    h2: pattern('h2', 5, -34, `<path stroke="${ASH}" stroke-width="1" d="M0 2h5"/>`),
  };
  return {
    ref,
    raw(markup: string): void { defs.push(markup); },
    /** Plastische Papierform: Gegenkante, Streiflicht, Lichtfläche, Raster, Schattenkern. */
    form(k: string, d: string, o: FormOptions = {}): string {
      defs.push(`<path id="${id}-${k}" d="${d}"/>`, `<clipPath id="${id}-${k}c"><use href="#${id}-${k}"/></clipPath>`);
      const use = (f: string, t?: XY, more = ''): string => `<use href="#${id}-${k}" fill="${f}"${t ? ` x="${r1(t[0])}" y="${r1(t[1])}"` : ''}${more}/>`;
      const { base = COAL, mid = STONE, rim = [3, -3], rimFill = BONE, core = [-12, 8], edge = [-2, 1], edgeFill = STONE, inner = '' } = o;
      let s = '';
      if (edge) s += use(edgeFill, edge, ' opacity=".6"');
      if (rim) s += use(rimFill, rim);
      s += `<g clip-path="${ref(k + 'c')}">`;
      if (core) s += use(mid) + (Math.hypot(core[0], core[1]) > 13 ? use(ref('d1'), [core[0] * 0.45, core[1] * 0.45]) : '') + use(ref('d2'), [core[0] * 0.75, core[1] * 0.75]) + use(base, core);
      else s += use(base);
      return s + inner + '</g>';
    },
    done(w: number, h: number, svg: string): FigureDef {
      const all = defs.join('') + svg;
      const used = Object.entries(lib).filter(([k]) => all.includes(ref(k))).map(([, v]) => v).join('');
      return { w, h, svg: `<defs>${used}${defs.join('')}</defs>${svg}` };
    },
  };
}

/** Facettierte Platte: Dreiecke um (cx,cy), Ton nach Lichteinfall von rechts oben. */
function gem(s: string, cx: number, cy: number, gain = 1, bias = 0, dots = ''): string {
  const p = parse(s), tones = [INK, COAL, IRON, STONE, ASH, BONE], out: string[] = tones.map(() => '');
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy, l = Math.hypot(mx, my) || 1;
    const lit = ((mx / l) * 0.5 - (my / l) * 0.86) * gain + bias + 0.22 * noise(a[0], b[1]);
    const t = Math.max(0, Math.min(5, Math.round(1.7 + lit * 2.9)));
    out[t] += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}L${r1(cx)} ${r1(cy)}Z`;
  });
  return fill(INK, cut(s, 0)) + out.map((d, i) => (d ? fill(tones[i]!, d) : '')).join('') + (dots && out[4] ? fill(dots, out[4]) : '');
}
// ---------------------------------------------------------------------------

/** Staubreiter: Lanzenreiter auf flachem Gleitkeil, alles in einer Winddiagonale. */
function staubreiter(): FigureDef {
  const k = kit('staubreiter');
  const dust = fill(k.ref('l1'), cut('90,394 ~170,380 ~260,360 320,334 ~318,380 300,404 100,404', 0)) + fill(STONE, blade('70,403 ~170,395 318,372|150,404 ~230,398 312,390', 5));
  const sled = k.form('k', cut('136,362 214,356 190,404 156,404'), { base: INK, core: [-8, 4] })
    + k.form('d', cut('2,304 ~22,326 60,336 150,340 262,330 296,268 316,262 316,322 292,356 170,374 70,366 ~20,346'), {
      base: COAL, mid: BONE, core: [-10, 13], inner: fill(INK, cut('30,348 312,330 310,337 40,356')) + fill(ASH, cut('200,344 206,343 205,354 199,355|214,343 220,342 219,353 213,354|228,341 234,340 233,351 227,352')) + fill(ASH, blade('6,312 ~40,346 120,352', 6)),
    });
  const coat = k.form('c', cut('150,112 ~206,142 ~258,126 314,128 ~276,160 ~268,186 312,216 ~256,222 ~240,250 286,306 ~214,292 162,244'), {
    base: IRON, mid: ASH, core: [-14, 20],
    inner: fill(BONE, cut('156,112 ~206,142 ~258,126 314,128 ~264,144 ~210,166')) + fill(INK, blade('170,140 ~226,168 292,150|172,166 ~226,196 306,216|172,196 ~214,244 282,302', 11)) + fill(ASH, blade('184,170 ~222,192 258,196|184,216 ~214,250 244,274', 5)),
  });
  const legs = k.form('b', cut('176,226 212,222 ~248,270 242,298 236,334 194,338 204,314 212,290 188,262'), { base: INK, core: [-8, 5] })
    + k.form('l', cut('148,220 202,230 198,262 148,278 138,314 144,340 82,342 86,330 108,320 106,266 ~122,240'), { base: IRON, core: [-10, 10], inner: fill(INK, cut('100,300 144,302 143,310 100,308')) + fill(BONE, cut('106,268 118,262 116,292 106,298')) + fill(INK, blade('190,236 ~156,254 122,282', 7)) });
  const torso = k.form('t', cut('104,134 ~126,106 162,106 ~186,152 212,226 196,246 156,240 ~124,192'), {
    base: IRON, mid: ASH, core: [-16, 10], inner: fill(INK, blade('140,110 ~146,172 184,242', 8)) + fill(INK, cut('138,216 206,206 210,216 144,228')),
  });
  const scarf = k.form('f', cut('112,110 ~158,104 ~198,70 ~250,62 312,20 ~288,72 ~236,88 ~196,122 ~160,136 118,132'), {
    base: ASH, mid: BONE, core: [-4, 11], inner: fill(INK, blade('130,122 ~186,106 ~222,78 292,44', 6)) + fill(k.ref('d1'), cut('112,120 200,96 200,130 120,136')),
  });
  const head = k.form('h', cut('80,88 ~84,56 112,42 ~142,42 158,58 ~160,84 146,108 118,118 88,112'), {
    base: IRON, mid: BONE, core: [-14, 14], inner: fill(INK, cut('78,74 ~96,64 122,66 126,92 112,118 82,116')) + fill(BONE, cut('80,79 114,75 114,82 80,86', 0.4)) + fill(STONE, cut('82,94 108,90 106,108 86,110')) + fill(INK, cut('88,96 91,96 92,108 89,108|96,95 99,95 99,107 96,107', 0)) + fill(INK, blade('126,46 ~142,74 130,112', 6)),
  });
  const lance = fill(INK, cut('60,234 316,106 318,113 62,242')) + fill(BONE, cut('62,234 316,107 317,110 63,238')) + fill(ASH, cut('272,122 310,103 314,115 277,134'))
    + fill(INK, cut('278,118 283,116 288,129 283,131')) + fill(ASH, cut('84,212 90,226 60,250 0,270 48,234')) + fill(INK, cut('88,222 90,226 60,250 0,270', 0));
  const tip = fill(SUN, cut('50,233 54,241 0,270')) + fill(BONE, blade('48,238 8,264', 2.5));
  const arm = k.form('g', cut('80,210 ~104,190 118,212 ~116,232 98,244'), { base: IRON, mid: BONE, core: [-7, 5] })
    + k.form('a', cut('122,118 ~158,108 176,132 ~190,176 180,214 152,224 116,216 114,202 146,192 ~136,156'), { base: IRON, core: [-10, 7], inner: fill(INK, blade('156,120 ~168,166 160,216', 7)) + fill(INK, cut('128,192 136,192 134,222 126,220')) });
  return k.done(320, 420, dust + group('f-cloth', 160, 150, coat) + sled + legs + group('f-body', 176, 240, group('f-cloth', 116, 120, scarf) + torso + head) + group('f-arm', 150, 126, lance + group('f-glow', 28, 252, tip) + arm));
}

/** Glasskorpion: überlappende Glasscherben, hoher Schwanzbogen, eine glühende Spitze. */
function glasskorpion(): FigureDef {
  const k = kit('glasskorpion');
  // Panzerplatte entlang der Wirbellinie: Schattenseite, Grat, Lichtfacette, Dorn nach aussen.
  const shard = (x0: number, y0: number, x1: number, y1: number, w: number, sp: number): string => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    const at = (...q: number[]): string => {
      const o: string[] = [];
      for (let i = 0; i < q.length; i += 2) o.push(`${Math.round(x0 + dx * q[i]! + nx * q[i + 1]! * w)},${Math.round(y0 + dy * q[i]! + ny * q[i + 1]! * w)}`);
      return cut(o.join(' '), 0);
    };
    const s = 0.55 + sp, lit = nx * 0.5 - ny * 0.86;
    const all = at(-0.05, -0.5, 0, 0.42, 0.25, 0.5, 0.85, s, 1.12, 0.3, 1.12, -0.4, 0.5, -0.52);
    return fill(STONE, all, ' transform="translate(-2 2)"') + fill(BONE, all, ' transform="translate(3 -3)"') + fill(COAL, all)
      + fill(INK, at(-0.05, -0.5, 0, -0.05, 0.6, -0.12, 1.12, -0.4, 0.5, -0.52))
      + fill(lit > 0.2 ? ASH : STONE, at(0, 0.42, 0.25, 0.5, 0.85, s, 0.34, 0.12)) + fill(k.ref('d1'), at(0, 0.42, 0.25, 0.5, 0.4, 0.14, 0.2, 0.1))
      + fill(BONE, lit > 0.2 ? at(0.3, 0.46, 0.85, s, 0.46, 0.2) : at(0.5, 0.5, 0.85, s, 0.6, 0.4)) + fill(STONE, at(0.62, 0.02, 1.12, 0.3, 1.12, 0.02));
  };
  const tail = shard(284, 250, 318, 178, 80, 0.1) + shard(320, 190, 312, 104, 68, 0.2) + shard(318, 118, 256, 56, 56, 0.24) + shard(270, 62, 196, 44, 45, 0.26);
  const glass = (s: string, cx: number, cy: number, bias = 0): string => `<path fill="${BONE}" transform="translate(2.5 -2.5)" d="${cut(s, 0)}"/>` + gem(s, cx, cy, 1, bias, k.ref('d1'));
  const sting = glass('196,38 192,66 166,84 142,80 138,56 160,34', 164, 56);
  const tip = fill(SUN, cut('144,58 154,82 126,98 82,108 114,78', 0)) + fill(BONE, blade('142,68 94,102', 4));
  const far = fill(STONE, cut('176,232 206,170 222,184 208,212 240,318 196,216 184,240|232,226 262,166 280,180 264,208 304,318 254,212 240,236|284,216 314,184 330,200 316,216 364,318 302,222 288,236'))
    + fill(INK, cut('178,234 205,176 215,185 203,212 240,318 192,212|235,228 262,172 273,181 260,207 304,318 250,208|287,218 314,190 323,199 310,216 364,318 300,218', 0));
  const farClaw = glass('152,216 126,208 110,192 122,176 148,194', 132, 198, -0.5) + glass('100,154 122,164 126,188 104,204 86,194 82,170', 104, 178, -0.35) + glass('102,154 78,128 48,112 28,118 46,136 68,170 86,178', 66, 144, -0.35) + glass('88,176 68,178 48,188 28,178 34,198 58,212 86,208 100,196', 62, 196, -0.6);
  const body = k.form('b', cut('112,254 124,226 164,196 176,206 212,178 226,192 268,180 280,196 322,206 330,240 304,268 236,284 168,288 124,278'), {
    base: COAL, mid: ASH, core: [-6, 20],
    inner: fill(BONE, cut('164,196 176,206 170,232 132,238|212,178 226,192 222,214 186,212|280,196 322,206 326,226 290,216', 0)) + fill(STONE, cut('124,226 164,196 132,238 112,254|176,206 212,178 186,212 172,230|226,192 268,180 240,212 222,214', 0)) + fill(k.ref('d1'), cut('112,254 132,238 170,232 222,214 290,216 330,232 330,250 250,240 160,262', 0))
      + fill(INK, cut('174,204 180,206 166,290 158,290|224,190 230,192 232,288 222,288|278,194 284,196 296,280 286,280', 0)) + fill(INK, cut('110,262 180,250 240,254 334,244 334,290 110,290', 0)) + fill(IRON, cut('124,266 158,258 150,280|184,256 222,258 216,280 178,284|236,260 288,254 284,270 240,280', 0)) + fill(ASH, cut('196,258 204,258 190,282 182,283|256,258 262,257 250,276 244,277', 0)),
  }) + glass('142,270 128,290 114,278 122,260', 127, 275);
  const thigh = fill(STONE, cut('174,260 154,228 130,234 116,284 146,250 164,276|228,262 210,226 184,230 172,284 200,248 214,278|290,266 286,222 264,226 288,250 284,276', 0)) + fill(INK, cut('174,264 152,232 133,237 118,284 144,246 160,278|228,266 208,230 187,233 174,284 198,244 210,280|288,268 282,226 266,229 284,250 280,278', 0));
  const legs = thigh + fill(BONE, cut('131,234 154,228 146,252 112,324 122,270|185,230 210,226 200,250 170,324 178,268|264,226 286,222 296,262 306,324 278,262', 0)) + fill(COAL, cut('131,236 148,233 140,254 112,324 121,270|185,232 204,230 194,252 170,324 177,268|264,228 281,226 290,264 306,324 276,262', 0));
  const claw = glass('154,236 132,264 106,258 100,230 124,218', 124, 242) + glass('86,204 114,214 122,246 90,266 66,252 60,222', 90, 236) + glass('88,206 54,170 20,152 0,162 24,184 50,222 72,230', 46, 190) + glass('72,228 50,230 26,240 0,228 6,254 36,276 74,276 94,258', 44, 256);
  return k.done(380, 340, far + group('f-arm', 300, 220, tail + sting + group('f-glow', 116, 90, tip)) + group('f-body', 210, 250, farClaw + body + claw) + legs);
}

/** Wasserdieb: Rücken unter Kanistern begraben, Filtermaske, langer Hakenstab. */
function wasserdieb(): FigureDef {
  const k = kit('wasserdieb');
  const can = k.form('c', cut('-26,-56 -16,-62 16,-62 26,-56 26,56 16,62 -16,62 -26,56', 0.8), {
    base: IRON, mid: BONE, core: [-12, 2], inner: fill(INK, cut('-28,-42 28,-42 28,-36 -28,-36|-28,36 28,36 28,42 -28,42')) + fill(ASH, cut('-20,-34 -14,-34 -14,34 -20,34', 0.6)),
  }) + fill(INK, cut('-9,-72 9,-72 9,-62 -9,-62', 0)) + fill(BONE, cut('2,-72 9,-72 9,-62 2,-62', 0));
  const sym = `<g id="wasserdieb-can">${can}</g>`;
  const put = (x: number, y: number, a: number, sx: number, sy = sx): string => `<use href="#wasserdieb-can" transform="translate(${x} ${y})rotate(${a})scale(${sx} ${sy})"/>`;
  const hose = (d: string, w: number): string => line(INK, w + 3, d) + line(STONE, w, d) + line(INK, w, d, ' stroke-dasharray="1.6 4"') + line(BONE, 1.4, d, ` transform="translate(${r1(w * 0.3)} ${r1(-w * 0.3)})"`);
  const pile = put(262, 80, 52, 0.62) + put(214, 78, 16, 0.9, 0.95) + put(268, 156, 30, 0.84) + put(150, 92, -14, 0.72, 0.8) + put(206, 142, 32, 1.15, 1.05);
  const gauge = fill(INK, cut('193,108 211,119 181,167 163,156')) + fill(SUN, cut('191,114 206,123 181,162 167,153', 0.5));
  const straps = line(INK, 7, run('124,66 ~172,86 ~244,200|288,90 ~244,112 ~204,196')) + line(ASH, 2, run('125,63 ~174,83 ~247,198|287,87 ~242,109 ~202,192'));
  const legs = k.form('b', cut('176,270 236,262 ~244,312 226,350 236,388 256,404 198,404 202,388 196,344 ~178,312'), { base: INK, core: [-8, 5], inner: fill(STONE, blade('196,344 ~212,350 230,346|198,360 ~214,366 232,362', 4)) })
    + k.form('l', cut('124,268 188,276 ~166,318 128,340 118,386 124,404 66,404 70,390 92,378 88,326 ~100,292'), {
      base: IRON, core: [-12, 7], inner: fill(INK, blade('86,344 ~106,352 130,346|84,358 ~104,366 126,360|84,372 ~104,380 124,374', 5)) + fill(INK, blade('168,282 ~140,312 108,330', 7)),
    });
  const cloak = k.form('t', cut('88,192 ~120,154 ~180,152 ~240,186 ~268,240 262,310 238,292 220,330 196,298 172,326 154,296 132,312 ~108,262'), {
    base: IRON, mid: ASH, core: [-26, 12], inner: fill(INK, blade('150,168 ~160,230 152,296|188,170 ~206,240 196,298|222,186 ~244,240 238,292', 10)) + fill(ASH, blade('120,184 ~124,240 134,300|170,190 ~182,250 174,316', 5)) + fill(k.ref('h2'), cut('106,206 140,196 146,250 120,258')),
  });
  const head = k.form('h', cut('50,206 ~54,164 92,140 ~132,138 152,170 146,206 112,232 72,236'), {
    base: IRON, mid: BONE, core: [-14, 16], inner: fill(INK, cut('48,210 ~64,174 96,172 ~110,196 98,238 58,240')) + fill(INK, blade('112,146 ~124,176 110,226', 6)) + fill(BONE, cut('60,190 90,182 92,188 62,196', 0)),
  }) + k.form('m', cut('54,204 86,196 98,214 90,238 60,242 46,228'), { base: COAL, mid: ASH, core: [-8, 6], inner: fill(INK, cut('54,213 58,212 60,238 56,238|63,210 67,209 70,237 66,238')) });
  const staff = fill(INK, cut('24,78 32,76 46,404 36,404')) + fill(BONE, cut('29,78 34,77 48,404 42,404')) + k.form('k', cut('19,98 ~9,56 ~26,20 ~62,10 ~94,30 98,82 ~84,50 ~62,34 ~42,46 38,96|16,70 4,58 18,50'), { base: IRON, mid: BONE, core: [-5, 8] }) + fill(INK, cut('18,96 40,94 41,101 19,103|20,109 42,107 43,114 21,116'));
  const arm = k.form('a', cut('112,200 ~140,198 150,228 ~142,272 112,292 56,308 38,300 38,282 84,268 ~108,240'), { base: IRON, core: [-11, 7], inner: fill(INK, blade('136,206 ~132,258 66,296', 8)) + fill(ASH, blade('116,226 ~108,262 70,282', 3.5)) + fill(INK, cut('74,272 82,270 88,300 80,302')) })
    + k.form('g', cut('28,280 50,274 60,290 54,308 34,312 24,298'), { base: INK, core: [-5, 4], rim: [2.5, -2.5] });
  k.raw(sym);
  return k.done(320, 420, hose(run('272,196 ~308,250 ~284,316 ~300,372 ~276,400'), 9) + legs + group('f-body', 180, 290, pile + straps + group('f-glow', 187, 145, gauge) + group('f-cloth', 190, 180, cloak) + hose(run('146,36 ~120,54 ~116,112 ~148,150'), 8) + head + hose(run('74,236 ~82,272 ~124,262 ~158,214'), 9)) + group('f-arm', 128, 210, staff + arm));
}

/** Konvoidrohne: schwebender Frachtkörper, gefaltete Greifarme, vorgelagerter Schildbogen. */
function konvoidrohne(): FigureDef {
  const k = kit('konvoidrohne');
  const cargo = k.form('g', cut('168,52 176,10 240,5 250,46'), { base: IRON, mid: ASH, core: [-10, 6], inner: fill(INK, cut('190,4 196,4 194,54 188,54|216,2 222,2 224,54 218,54')) }) + k.form('j', cut('232,54 270,26 304,64 280,98'), { base: IRON, mid: BONE, core: [-10, 8], inner: fill(INK, cut('246,40 252,36 292,84 286,88')) });
  const arms = k.form('b', cut('220,204 254,190 288,252 276,270 214,262 246,244'), { base: INK, mid: ASH, core: [-6, 6] })
    + k.form('c', cut('166,212 208,206 246,286 234,312 124,294 124,270 200,276'), { base: IRON, mid: BONE, core: [-9, 8], inner: fill(INK, cut('184,240 224,236 226,246 188,250|150,270 158,271 158,302 150,301')) })
    + k.form('d', cut('132,266 104,250 70,254 54,276 82,270 104,280 80,286 62,298 92,310 118,304 134,294'), { base: IRON, mid: BONE, core: [-5, 6] })
    + `<circle cx="228" cy="292" r="10" fill="${INK}"/><circle cx="229.5" cy="290.5" r="4.5" fill="${ASH}"/>`;
  const body = k.form('h', cut('56,132 ~64,78 ~126,40 ~204,38 ~270,76 ~292,138 ~262,198 ~186,226 ~108,214 ~66,180'), {
    base: IRON, mid: BONE, core: [-26, 24],
    inner: fill(INK, blade('150,38 ~128,130 156,226|224,44 ~228,140 206,226', 6)) + fill(INK, cut('50,150 296,138 296,146 50,158')) + fill(k.ref('h2'), cut('140,160 214,156 208,206 150,212'))
      + fill(STONE, cut('150,64 206,62 208,70 150,72|152,84 188,83 188,88 152,89')) + fill(INK, cut('236,92 262,88 266,96 238,100|238,108 268,104 270,112 240,116')) + fill(INK, cut('162,172 168,172 168,178 162,178|192,170 198,170 198,176 192,176')),
  });
  const eye = k.form('e', cut('58,126 ~64,86 96,72 ~118,86 114,130 ~106,166 78,176 ~58,160'), { base: INK, mid: ASH, core: [-7, 7], inner: `<ellipse cx="82" cy="112" rx="13" ry="16" fill="${ASH}"/><ellipse cx="80" cy="113" rx="11" ry="14" fill="${INK}"/>` + fill(BONE, cut('80,102 85,104 82,112 78,110', 0)) + fill(STONE, cut('74,142 80,141 80,147 74,148|88,140 94,139 94,145 88,146|74,154 80,153 80,159 74,160|88,152 94,151 94,157 88,158', 0)) });
  const strut = fill(INK, cut('34,146 70,138 70,152 34,158')) + fill(BONE, cut('34,146 70,138 70,142 34,149'));
  const shield = k.form('s', cut('78,14 ~40,72 ~29,150 ~38,232 76,298 46,292 ~11,226 ~4,150 ~13,74 48,18'), { base: IRON, mid: BONE, core: [-9, 6], inner: fill(INK, cut('0,92 50,98 50,104 0,98|0,200 50,196 50,202 0,206')) + fill(INK, blade('56,30 ~19,150 54,286', 4)) });
  const node = fill(SUN, cut('12,134 36,132 38,168 14,170')) + fill(BONE, cut('21,142 29,141 30,160 22,161', 0));
  const rig = fill(STONE, cut('246,60 300,14 302,18 252,66', 0));
  return k.done(320, 360, group('f-float', 170, 180, rig + cargo + arms + group('f-body', 170, 130, body + eye) + group('f-arm', 70, 146, strut + shield + group('f-glow', 20, 152, node))));
}

/** Erntekoloss: wandernde Förderkuppel, die mit offenem Schaufelmaul den Boden abträgt; Fenster, Geländer und Wachen geben den Massstab. */
function erntekoloss(): FigureDef {
  const k = kit('erntekoloss');
  const smoke = fill(k.ref('l1'), cut('330,40 ~352,16 ~400,22 ~440,4 476,10 ~470,40 ~420,44 ~380,58 336,56', 0));
  const stacks = k.form('v', cut('286,96 296,34 322,30 330,96|334,100 350,22 378,18 380,108|380,116 398,58 422,56 424,136'), { base: IRON, mid: ASH, core: [-10, 4], edge: 0, inner: fill(INK, cut('290,44 330,40 329,49 289,53|340,34 384,30 383,39 338,43|386,70 428,68 427,77 384,79')) });
  const far = k.form('f', cut('196,330 232,240 262,236 260,300 244,420 262,470 194,470 212,420'), { base: INK, mid: STONE, core: [-7, 5] });
  const rearLeg = k.form('r', cut('330,300 402,186 446,170 468,206 462,300 440,412 474,484 376,484 402,412 412,276 372,342'), {
    base: IRON, mid: BONE, core: [-18, 14], inner: fill(INK, cut('396,276 470,262 468,274 396,288|384,456 476,452 478,460 380,466')) + fill(INK, blade('440,186 ~436,300 424,400', 7)) + `<circle cx="432" cy="204" r="13" fill="${INK}"/><circle cx="434" cy="202" r="6" fill="${ASH}"/>`,
  });
  const hull = k.form('h', cut('92,260 ~112,164 ~190,100 ~296,84 ~384,116 ~428,196 426,300 372,362 250,384 150,372 100,330'), {
    base: IRON, mid: BONE, core: [-36, 30],
    inner: fill(STONE, cut('92,260 ~112,166 ~176,108 ~138,200 150,372 100,330')) + fill(k.ref('d2'), cut('90,226 134,220 150,372 90,340')) + fill(INK, blade('190,98 ~136,200 152,374|300,84 ~316,220 290,384', 7))
      + fill(INK, cut('90,240 432,214 432,225 90,252|110,318 420,296 418,305 112,328')) + fill(INK, cut('330,124 392,134 398,143 330,133|330,142 402,153 408,162 330,151|330,160 412,172 416,181 330,169'))
      + fill(k.ref('h2'), cut('170,258 296,248 292,306 170,316')) + fill(BONE, cut('176,186 180,186 180,192 176,192|186,185 190,185 190,191 186,191|196,184 200,184 200,190 196,190|206,183 210,183 210,189 206,189|226,182 230,182 230,188 226,188|236,181 240,181 240,187 236,187|176,200 180,200 180,206 176,206|206,197 210,197 210,203 206,203|216,196 220,196 220,202 216,202|336,240 340,240 340,246 336,246|346,239 350,239 350,245 346,245|366,238 370,238 370,244 366,244', 0)),
  });
  const bridge = k.form('b', cut('150,128 162,82 214,62 252,70 262,98 200,112'), { base: IRON, mid: ASH, core: [-10, 9], inner: fill(INK, cut('156,112 164,86 212,68 212,92')) });
  const lamp = fill(SUN, cut('162,107 169,90 207,76 207,90', 0.4));
  const people = line(ASH, 1.3, run('90,220 90,196 ~112,150 148,118|98,196 98,180|108,176 108,160|120,158 120,142|132,142 132,128')) + fill(BONE, cut('101,164 105,164 106,181 100,181|101,159 105,159 105,163 101,163|124,132 128,132 129,147 123,147|124,127 128,127 128,131 124,131', 0));
  const leg = k.form('l', cut('226,330 262,232 304,214 330,244 326,330 308,412 344,484 238,484 266,412 276,304 262,346'), {
    base: IRON, mid: BONE, core: [-17, 13], inner: fill(INK, cut('262,300 332,290 331,302 262,313|246,456 346,452 348,460 242,466')) + fill(INK, blade('300,226 ~304,320 290,404', 7)) + `<circle cx="294" cy="246" r="13" fill="${INK}"/><circle cx="296" cy="244" r="6" fill="${ASH}"/>`,
  }) + line(ASH, 1.3, run('256,386 244,482|264,386 252,482')) + `<path fill="none" stroke="${ASH}" stroke-width="8" stroke-dasharray="1.3 6" d="M260 388L248 482"/>` + fill(BONE, cut('252,420 256,420 257,436 251,436|252,415 256,415 256,419 252,419', 0));
  const upper = k.form('u', cut('10,340 ~14,262 ~64,206 ~126,200 184,232 212,300 198,338 190,304 176,308 172,348 156,352 150,316 134,320 130,360 112,364 106,328 88,332 84,370 66,374 60,338 42,342 38,376 22,378'), {
    base: IRON, mid: BONE, core: [-22, 20], inner: fill(INK, blade('70,206 ~38,262 42,340|122,200 ~104,260 110,326|170,226 ~170,270 180,312', 7)) + fill(INK, cut('8,300 208,272 208,282 8,311')) + fill(ASH, blade('30,250 ~20,280 18,320', 5)) + fill(BONE, cut('86,232 90,232 90,237 86,237|96,231 100,231 100,236 96,236|136,228 140,228 140,233 136,233', 0)),
  });
  const lower = k.form('w', cut('4,440 6,402 20,400 28,432 44,430 46,394 62,391 70,424 86,421 88,384 104,380 112,414 128,410 130,372 146,368 156,400 172,392 184,352 212,336 236,360 ~240,432 ~184,476 104,484 34,484 ~8,462'), {
    base: IRON, mid: ASH, core: [-18, 15], inner: fill(INK, cut('4,450 238,410 238,420 4,461')) + fill(INK, blade('76,440 ~70,460 76,484|146,422 ~150,448 140,480', 6)) + fill(k.ref('h2'), cut('150,440 226,424 210,460 150,474')),
  });
  const maw = fill(INK, cut('26,350 60,320 200,300 222,346 170,420 20,430')) + fill(k.ref('l1'), cut('44,360 190,320 182,390 30,424', 0)) + fill(ASH, blade('60,360 62,420|100,350 102,414|146,340 146,404', 3));
  return k.done(480, 500, group('f-cloth', 340, 40, smoke) + far + group('f-body', 260, 380, stacks + rearLeg + bridge + group('f-glow', 184, 92, lamp) + hull + people) + maw + group('f-arm', 200, 300, upper) + lower + leg);
}

/** Wüstenschatten: gesichtsloser Falter-Rochen; Schwingen aus Panzerklingen und eine gespaltene Haube brechen aus dem Sand. */
function wuestenschatten(): FigureDef {
  const k = kit('wuestenschatten');
  // Eine Schwingenplatte (Spitze oben, Lichtkante rechts); hängt gedreht und skaliert an den Flügelarmen.
  const outline = '-18,0 ~-50,-70 -50,-214 16,-300 42,-228 ~46,-90 20,0';
  k.raw(`<g id="wuestenschatten-v">${fill(STONE, cut(outline, 0), ' transform="translate(-3 0)"') + fill(BONE, cut(outline, 0), ' transform="translate(4 -1)"') + fill(IRON, cut(outline, 0)) + fill(ASH, cut('20,0 ~46,-90 42,-228 16,-300 20,-222 ~24,-90 8,0', 0)) + fill(k.ref('d2'), cut('8,0 ~24,-90 20,-222 16,-300 34,-222 ~34,-90 14,0', 0)) + fill(INK, blade('-6,-14 ~-20,-110 -12,-232', 13)) + fill(INK, cut('-52,-150 44,-162 44,-155 -52,-142', 0))}</g>`);
  const wing = (list: [number, number, number, number, number][]): string => list.map(([x, y, a, sx, sy]) => `<use href="#wuestenschatten-v" transform="translate(${x} ${y})rotate(${a})scale(${sx} ${sy})"/>`).join('');
  const right = wing([[448, 46, 84, -0.5, 0.3], [414, 68, 97, -0.72, 0.45], [380, 100, 110, -0.92, 0.58], [350, 144, 123, -1.03, 0.74], [326, 196, 137, -1.03, 0.83], [306, 250, 152, -1, 0.8]]);
  const left = wing([[108, 56, -86, 0.42, 0.27], [136, 72, -98, 0.62, 0.42], [164, 110, -112, 0.78, 0.55], [188, 154, -126, 0.85, 0.7], [208, 206, -140, 0.85, 0.76], [224, 256, -155, 0.8, 0.72]]);
  const spars = k.form('t', cut('286,276 ~316,150 ~384,58 500,14 ~424,88 ~364,180 336,300'), { base: IRON, mid: BONE, core: [-10, 13], inner: fill(INK, blade('312,270 ~340,150 480,18', 6)) })
    + k.form('u', cut('246,284 ~212,150 ~156,78 62,24 ~116,84 ~160,150 194,300'), { base: IRON, mid: BONE, core: [-9, 12], inner: fill(INK, blade('222,276 ~186,150 84,40', 5)) });
  const body = k.form('b', cut('140,490 ~156,380 ~186,280 ~226,216 ~270,200 ~318,220 ~362,290 ~396,390 420,492'), { base: INK, mid: STONE, core: [-20, 12] });
  let scales = '';
  [[2, 372, 104, 128], [1, 306, 84, 106], [0, 244, 62, 82]].forEach(([i, y, a, b]) => {
    const c = 262 - i! * 5, R = Math.round;
    scales += k.form('p' + i, cut(`${c - 8},${y} ~${R(c - a! * 0.7)},${y! + 12} ${c - a!},${y! + 84} ${R(c - a! * 0.62)},${y! + 72} ${R(c - a! * 0.5)},${y! + 106} ${c - 16},${y! + 84}`), { base: IRON, mid: ASH, core: [-9, 9], inner: fill(INK, blade(`${c - 14},${y! + 12} ~${R(c - a! * 0.5)},${y! + 34} ${R(c - a! * 0.74)},${y! + 74}`, 7)) })
      + k.form('q' + i, cut(`${c + 8},${y} ~${R(c + b! * 0.7)},${y! + 12} ${c + b!},${y! + 86} ${R(c + b! * 0.64)},${y! + 74} ${R(c + b! * 0.5)},${y! + 110} ${c + 16},${y! + 86}`), { base: IRON, mid: BONE, core: [-17, 15], inner: fill(INK, blade(`${c + 16},${y! + 16} ~${R(c + b! * 0.5)},${y! + 40} ${R(c + b! * 0.7)},${y! + 78}`, 8)) });
  });
  const hood = k.form('h', cut('262,88 ~224,120 ~196,186 ~204,260 252,344 ~312,270 ~330,190 ~304,122'), {
    base: IRON, mid: BONE, core: [-26, 20],
    inner: fill(STONE, cut('262,88 ~224,120 ~196,186 ~204,260 252,344 ~228,250 ~232,170')) + fill(k.ref('d2'), cut('190,196 ~214,190 236,196 252,344 200,270')) + fill(INK, blade('260,104 ~238,210 252,336', 26)) + fill(INK, blade('280,112 ~296,190 264,316|300,130 ~316,190 284,284', 6)),
  });
  const horns = k.form('c', cut('246,112 ~218,84 ~208,46 222,12 ~226,50 ~242,78 262,98 ~282,72 ~300,40 304,2 ~318,46 ~304,88 278,116'), { base: IRON, mid: BONE, core: [-6, 7] });
  const slit = fill(SUN, blade('255,142 ~244,214 251,300', 9)) + fill(BONE, blade('251,176 ~247,214 250,256', 3));
  const legsL = k.form('l', cut('176,424 ~130,356 ~80,362 ~36,416 20,492 ~58,428 ~96,400 ~136,416 168,470|190,466 ~150,420 ~116,430 ~92,460 84,494 ~116,462 ~144,460 180,488'), { base: COAL, mid: ASH, core: [-6, 10] });
  const legsR = k.form('r', cut('380,424 ~428,344 ~492,354 ~536,418 550,492 ~508,422 ~468,390 ~424,408 392,470|378,466 ~424,412 ~460,424 ~488,460 494,494 ~460,462 ~424,452 388,488'), { base: COAL, mid: BONE, core: [-7, 9] });
  const sand = k.form('s', cut('0,504 ~40,488 ~110,478 ~170,456 ~226,468 ~290,448 ~350,468 ~420,454 ~480,480 ~530,488 560,504', 0), {
    base: STONE, mid: BONE, rim: 0, edge: 0, core: [-8, 9], inner: fill(k.ref('d1'), cut('0,470 560,470 560,504 0,504', 0)) + fill(INK, blade('60,500 ~150,478 230,484|260,498 ~340,478 420,484|400,501 ~470,488 530,497', 6)) + fill(BONE, blade('150,470 ~200,464 240,476|330,470 ~390,460 440,472', 3)),
  });
  const falls = fill(BONE, blade('58,300 60,474|104,350 106,470|530,250 532,440|486,380 488,480|440,420 441,480', 3)) + fill(k.ref('l1'), cut('48,300 70,294 86,484 36,484|520,250 542,246 556,470 508,470', 0));
  return k.done(560, 520, group('f-cloth', 272, 300, right + left + spars) + falls + group('f-body', 262, 470, body + scales + horns + hood + group('f-glow', 250, 220, slit)) + group('f-arm', 178, 450, legsL) + legsR + sand);
}

export const sahrFigures: Record<string, FigureDef> = {
  staubreiter: staubreiter(),
  glasskorpion: glasskorpion(),
  wasserdieb: wasserdieb(),
  konvoidrohne: konvoidrohne(),
  erntekoloss: erntekoloss(),
  wuestenschatten: wuestenschatten(),
};
