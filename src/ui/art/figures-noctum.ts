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
// ---------------------------------------------------------------------------

/** Aufseher: Suchscheinwerfer als Kopf, bodenlanger Mantel, gesenkter Stab. */
function aufseher(): FigureDef {
  const k = kit('aufseher');
  const boots = k.form('b', cut('128,320 158,316 156,376 152,404 86,404 90,392 124,380|178,330 206,330 204,382 208,404 152,404 156,394 178,386'), { core: [-7, 4] });
  const skirt = k.form('s', cut('120,196 200,190 ~222,262 ~246,336 292,398 256,390 240,403 208,378 190,400 168,366 158,284 ~148,332 138,392 116,378 90,396 ~102,318 ~112,250'), {
    base: IRON, core: [-24, 8],
    inner: fill(INK, blade('196,200 ~216,290 ~238,360 240,404|182,204 ~192,300 ~206,350 206,392|158,214 ~158,280 ~164,330 172,372|128,208 ~120,300 ~112,350 112,392', 10))
      + fill(ASH, blade('140,214 ~134,290 122,384|172,226 ~180,300 192,398', 5)) + fill(BONE, blade('108,300 ~102,350 94,392', 3)),
  });
  const torso = k.form('t', cut('114,112 ~142,98 186,94 214,112 ~214,156 202,206 118,208 ~106,160'), {
    core: [-22, 6],
    inner: fill(INK, cut('108,188 210,182 208,199 112,205')) + fill(BONE, cut('128,189 147,187 147,201 129,202')) + fill(INK, blade('152,104 ~146,150 150,208', 5)),
  });
  const cape = k.form('c', cut('86,166 ~94,112 140,86 196,80 ~238,96 268,186 236,164 208,196 174,158 146,186 116,148'), {
    base: IRON, mid: ASH, core: [-30, 18],
    inner: fill(BONE, cut('192,80 ~236,92 264,178 ~236,116 200,96')) + fill(INK, blade('202,96 ~218,130 210,190|178,92 ~184,124 174,158|122,104 ~108,126 114,148', 7)) + fill(ASH, blade('150,94 ~146,126 144,178|104,118 ~96,138 92,158', 3.5)),
  });
  const collar = k.form('k', cut('140,102 132,66 156,48 198,46 212,94 178,108'), { core: [-14, 5], inner: fill(INK, blade('150,60 ~160,84 176,108', 5)) });
  const lamp = k.form('l', cut('104,24 ~130,22 168,34 184,28 196,44 196,66 182,80 168,76 128,87 104,88'), {
    mid: ASH, core: [-8, 20],
    inner: line(INK, 3.4, run('132,20 ~141,54 132,90|148,26 ~156,54 148,86|166,30 ~173,54 166,80')) + fill(BONE, blade('108,26 ~140,28 192,46', 5)),
  });
  const face = `<ellipse cx="104" cy="56" rx="15" ry="34" fill="${BONE}"/><ellipse cx="102" cy="56" rx="12.5" ry="30" fill="${INK}"/>`;
  const light = `<ellipse cx="100.5" cy="56" rx="10" ry="26" fill="${SUN}"/>` + fill(INK, cut('88,42 114,40 114,43 88,45|88,55 114,53 114,56 88,58|88,68 114,66 114,69 88,71', 0));
  const arm = k.form('a', cut('92,120 ~118,112 132,130 ~128,172 106,210 80,244 54,232 ~74,200 ~82,158'), { core: [-12, 6], inner: fill(INK, blade('116,134 ~106,178 82,222', 7)) + fill(ASH, blade('88,140 ~82,186 66,222', 3)) });
  const hand = k.form('h', cut('48,226 64,218 84,232 80,254 62,262 44,248'), { base: INK, core: [-6, 4] });
  const baton = k.form('r', cut('78,196 88,200 28,376 15,371'), { mid: BONE, core: [-5, 1], edge: 0, inner: fill(INK, cut('16,334 52,346 48,354 14,342|22,316 58,328 56,332 20,320')) });
  return k.done(320, 420, boots + group('f-cloth', 160, 200, skirt) + group('f-body', 160, 210, collar + torso + cape + lamp + face)
    + group('f-glow', 102, 56, light) + group('f-arm', 112, 130, baton + arm + hand));
}

/** Schichtläufer: gebeugte Last, schwere Gesichtsplatte, Nummerntafel im Nacken, Schleppkette. */
function schichtlaeufer(): FigureDef {
  const k = kit('schichtlaeufer');
  const legs = k.form('l', cut('182,246 236,242 ~244,300 222,346 226,380 240,404 176,404 178,388 194,376 188,330'), { base: INK, core: [-10, 6] })
    + k.form('m', cut('134,250 190,252 ~190,304 164,348 166,380 172,404 98,404 102,388 132,376 126,336 ~124,290'), {
      core: [-14, 7], inner: fill(INK, cut('98,392 176,388 176,396 98,400|122,330 176,338 174,344 122,338')) + fill(ASH, blade('140,268 ~136,300 142,328', 5)),
    });
  const tag = k.form('n', cut('190,18 284,40 268,124 174,102'), {
    base: ASH, mid: BONE, core: [-5, 5], rim: [3, -2], edgeFill: INK,
    inner: fill(INK, cut('200,38 207,40 197,94 190,92|213,41 216,42 206,97 203,96|222,43 235,46 225,101 212,98|252,50 256,51 246,106 242,105|262,52 270,54 260,109 252,107', 0.4)) + fill(k.ref('d1'), cut('174,102 184,60 268,90 268,124')),
  });
  const spot = fill(SUN, cut('240,47 247,49 237,104 230,102', 0.4));
  const strut = fill(STONE, cut('212,108 222,110 216,150 204,148')) + fill(INK, cut('238,112 248,114 238,160 226,158'));
  const back = k.form('t', cut('112,132 ~128,100 176,84 ~222,92 ~254,140 ~252,206 234,262 134,266 ~126,214'), {
    base: IRON, mid: ASH, core: [-30, 16],
    inner: fill(BONE, cut('214,88 ~252,120 254,190 ~240,140 200,102')) + fill(INK, cut('126,236 250,228 248,242 128,250')) + fill(INK, blade('206,104 ~232,150 224,226|182,98 ~196,120 194,150', 7))
      + fill(k.ref('h2'), cut('120,170 150,160 156,236 126,240')),
  });
  const apron = k.form('p', cut('128,246 204,242 ~210,290 196,342 176,326 160,344 142,328 126,338 ~122,290'), { core: [-12, 4], inner: fill(INK, blade('150,250 ~152,290 146,334|182,250 ~186,290 180,330', 6)) + fill(ASH, blade('136,256 ~134,290 132,328', 4)) });
  const head = k.form('h', cut('106,78 ~130,66 158,84 ~164,116 146,142 118,140'), { base: INK, core: [-10, 8] })
    + k.form('f', cut('70,92 104,72 124,80 128,152 100,184 76,170'), {
      base: IRON, mid: ASH, core: [-14, 4],
      inner: fill(STONE, cut('70,92 104,72 100,184 76,170')) + fill(k.ref('d1'), cut('70,120 102,110 100,184 76,170')) + fill(INK, cut('71,112 103,98 103,106 72,120|82,140 86,138 86,158 82,160|92,134 96,132 96,160 92,163')) + fill(BONE, blade('104,72 ~103,130 100,184', 3.5)),
    });
  const chain = `<path fill="none" stroke="${ASH}" stroke-width="8" stroke-dasharray="9 6" d="${run('112,286 ~104,330 ~84,366 ~62,384')}"/><path fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="5 10" stroke-dashoffset="-2" d="${run('112,286 ~104,330 ~84,366 ~62,384')}"/><path fill="none" stroke="${BONE}" stroke-width="3" stroke-dasharray="8 7" stroke-dashoffset="8" d="${run('112,286 ~104,330 ~84,366 ~62,384')}"/>`;
  const hook = k.form('k', cut('72,366 78,384 ~66,404 ~34,404 ~12,384 14,350 24,364 ~30,384 ~48,388 58,380'), { mid: BONE, core: [-4, 5] });
  const arm = k.form('a', cut('136,122 ~166,104 194,124 ~190,176 160,222 138,264 100,256 ~116,212 ~128,164'), {
    base: IRON, core: [-16, 8], inner: fill(INK, blade('172,130 ~166,180 128,246', 9)) + fill(ASH, blade('138,140 ~132,190 110,246', 4)) + fill(INK, cut('100,232 156,236 152,242 98,238')),
  }) + k.form('g', cut('94,250 134,256 142,280 122,300 96,292 88,268'), { core: [-9, 5], inner: fill(INK, cut('100,276 104,272 106,298 102,298|113,276 117,274 118,300 114,300')) });
  return k.done(320, 420, legs + group('f-cloth', 160, 246, apron) + group('f-body', 190, 260, strut + tag + group('f-glow', 238, 76, spot) + back + head)
    + group('f-arm', 162, 128, chain + hook + arm));
}

/** Stanzdrohne: gehende Presse; Kolbenarme als Portal, glühende Kante unter dem Stempel. */
function stanzdrohne(): FigureDef {
  const k = kit('stanzdrohne');
  const rear = k.form('r', cut('92,150 118,150 116,280 126,352 78,352 88,280|236,150 262,150 262,270 278,346 226,346 236,270'), { base: INK, core: [-6, 4] });
  const ram = k.form('s', cut('132,140 214,136 212,214 134,216'), { mid: ASH, core: [-22, 2], inner: fill(INK, cut('130,160 216,156 216,162 130,166|130,178 216,174 216,180 130,184|130,196 216,192 216,198 130,202')) + fill(BONE, cut('196,136 202,136 200,216 195,216')) })
    + k.form('d', cut('106,212 240,206 246,244 232,262 116,266 100,250'), { mid: ASH, core: [-16, 9], inner: fill(INK, cut('126,226 132,226 132,232 126,232|212,222 218,222 218,228 212,228')) });
  const hot = fill(SUN, cut('114,268 234,264 230,273 118,277')) + `<path fill="${SUN}" opacity=".35" d="${cut('128,281 222,277 214,283 136,286')}"/>`;
  const head = k.form('h', cut('58,44 84,22 262,14 300,44 306,128 282,156 74,164 44,138'), {
    base: IRON, mid: ASH, core: [-24, 20],
    inner: fill(BONE, cut('84,22 262,14 300,44 288,50 256,26 92,34')) + fill(INK, cut('40,132 310,118 310,126 40,141')) + fill(STONE, cut('46,64 64,44 96,38 100,136 44,138')) + fill(k.ref('d1'), cut('44,96 100,92 100,136 44,138')) + fill(INK, cut('62,66 146,60 148,102 66,108'))
      + fill(ASH, cut('72,74 138,69 138,73 72,78')) + fill(BONE, cut('112,80 134,78 135,92 113,94')) + fill(INK, cut('168,58 176,57 180,110 172,111|184,57 192,56 196,109 188,110|200,56 208,55 212,108 204,109|216,55 224,54 228,107 220,108'))
      + fill(INK, cut('254,60 260,60 260,66 254,66|282,62 288,62 288,68 282,68|256,102 262,102 262,108 256,108|284,98 290,98 290,104 284,104')),
  });
  const pipes = k.form('p', cut('206,22 210,8 228,6 230,22|238,22 240,6 260,5 264,24'), { mid: ASH, core: [-5, 2], edge: 0 });
  const rod = (x: number): string => fill(INK, cut(`${x},150 ${x + 30},150 ${x + 30},260 ${x},260`)) + fill(BONE, cut(`${x + 18},150 ${x + 26},150 ${x + 26},260 ${x + 18},260`)) + fill(ASH, cut(`${x + 5},150 ${x + 9},150 ${x + 9},260 ${x + 5},260`));
  const left = rod(36) + k.form('a', cut('22,84 70,72 88,92 86,196 72,206 30,208 16,192'), { core: [-14, 8], mid: ASH, inner: fill(INK, cut('16,120 90,114 90,121 16,127|16,176 90,170 90,177 16,183')) })
    + k.form('b', cut('24,244 78,240 92,262 96,330 106,364 6,364 10,330 14,262'), { core: [-16, 8], mid: STONE, inner: fill(INK, cut('4,336 106,330 106,337 4,343')) + fill(ASH, cut('26,262 34,261 32,322 24,323')) });
  const right = rod(268) + k.form('e', cut('250,86 300,70 326,90 326,196 312,206 264,208 250,194'), { base: IRON, core: [-18, 8], mid: ASH, inner: fill(INK, cut('246,120 330,112 330,120 246,128|246,176 330,168 330,176 246,184')) + fill(BONE, cut('300,70 326,90 326,110 318,111 316,94 296,78')) })
    + k.form('f', cut('256,244 309,238 326,260 326,328 336,364 234,364 242,330 244,262'), { base: IRON, core: [-20, 8], mid: ASH, inner: fill(INK, cut('232,336 340,328 340,336 232,344')) + fill(STONE, cut('262,262 270,261 268,322 260,323')) });
  return k.done(340, 380, rear + group('f-arm', 173, 150, ram + group('f-glow', 174, 272, hot)) + group('f-body', 170, 160, pipes + head) + left + right);
}

/** Lichtschneider: schmale Fechtfigur im Dreiecksmantel, einschneidiges Lichtlineal zum Gruss erhoben. */
function lichtschneider(): FigureDef {
  const k = kit('lichtschneider');
  const coat = k.form('c', cut('152,112 196,106 ~232,190 ~268,300 316,396 270,382 246,403 216,366 196,386 182,318 168,250 150,200'), {
    base: IRON, mid: ASH, core: [-34, 14],
    inner: fill(BONE, cut('190,104 ~232,190 ~268,300 316,396 ~252,316 ~212,214')) + fill(INK, blade('184,130 ~208,250 ~232,340 246,398|170,170 ~188,270 204,376', 9)) + fill(ASH, blade('162,200 ~178,270 194,360', 3.5)),
  });
  const legs = k.form('b', cut('174,240 200,240 ~208,310 200,350 214,390 226,404 180,404 186,390 180,348 ~180,296'), { base: INK, core: [-6, 3] })
    + k.form('l', cut('146,236 188,240 ~170,294 142,330 126,384 128,396 82,404 82,398 110,388 120,324 ~136,284'), { core: [-10, 5], inner: fill(INK, cut('116,330 150,334 148,341 114,337')) + fill(ASH, blade('154,248 ~142,294 128,322', 5)) });
  const torso = k.form('t', cut('142,108 ~168,94 192,106 ~196,150 184,196 192,262 172,246 156,284 136,238 ~146,196 ~136,150'), {
    base: IRON, core: [-18, 6],
    inner: fill(INK, blade('168,100 ~158,150 164,262', 8)) + fill(INK, cut('136,190 198,184 196,195 138,201')) + fill(ASH, blade('148,116 ~144,150 152,188|148,208 ~146,226 150,256', 4)),
  });
  const flap = k.form('f', cut('140,226 196,226 ~206,280 190,372 176,330 164,392 150,322 134,356 ~130,280'), { base: IRON, mid: ASH, core: [-10, 5], inner: fill(INK, blade('156,232 ~152,290 160,370|182,232 ~186,290 182,350', 7)) });
  const mantle = k.form('m', cut('126,130 162,86 200,84 292,214 220,176 190,186 168,134 146,146'), {
    mid: BONE, core: [-24, 24], inner: fill(INK, blade('186,92 ~222,140 272,196|172,98 ~182,136 194,178', 7)) + fill(ASH, blade('154,102 ~144,118 136,130', 4)),
  });
  const head = k.form('n', cut('156,70 184,68 190,100 156,102'), { base: INK, core: [-6, 2] })
    + k.form('h', cut('136,28 ~156,14 184,16 ~204,28 238,84 202,66 180,90 150,100 140,86'), {
      base: IRON, mid: ASH, core: [-10, 12], inner: fill(BONE, cut('136,28 150,18 158,96 150,100 140,86')) + fill(INK, cut('143,36 147,34 151,82 148,84', 0.3)) + fill(INK, blade('162,24 ~176,50 176,84|176,20 ~198,46 220,70', 5)),
    });
  const arm = k.form('a', cut('142,122 ~164,112 174,130 ~164,170 130,206 92,222 82,204 ~112,184 ~134,154'), { base: IRON, core: [-9, 7], inner: fill(INK, blade('160,126 ~148,168 98,212', 6)) })
    + k.form('g', cut('72,198 92,192 106,206 100,226 80,228 68,214'), { base: INK, core: [-5, 4], rim: [2.5, -2.5] });
  const spine = k.form('s', cut('34,10 48,8 96,214 126,350 116,354 82,222'), { base: COAL, mid: ASH, core: [-5, 1], edge: 0, inner: fill(INK, cut('74,186 96,182 97,189 75,193|84,232 108,228 109,235 85,239|96,284 120,280 121,287 97,291')) });
  const beam = fill(k.ref('y1'), cut('8,14 34,10 78,204 64,208', 0)) + fill(SUN, cut('29,11 37,9 83,206 76,210', 0.3)) + fill(BONE, cut('33,18 35,17 80,200 78,201', 0));
  return k.done(320, 420, group('f-cloth', 176, 110, coat) + legs + group('f-cloth', 168, 226, flap) + group('f-body', 166, 230, torso + mantle + head) + group('f-arm', 158, 126, spine + group('f-glow', 58, 100, beam) + arm));
}

/** Arenachampion: Fächerkamm, ein übergrosser Schildarm, breiter Stand, nachgezogene Klinge. */
function arenachampion(): FigureDef {
  const k = kit('arenachampion');
  const blade1 = k.form('w', cut('300,196 310,192 362,344 402,358 412,404 392,450 368,420 ~346,392 348,352'), { base: IRON, mid: BONE, core: [-9, 5], inner: fill(INK, cut('362,360 385,371 388,400 374,396')) });
  const rear = k.form('r', cut('258,132 ~296,122 322,148 ~340,190 350,240 330,262 308,250 ~302,214 272,184'), { mid: ASH, core: [-14, 10], inner: fill(INK, cut('300,214 350,206 352,214 304,223|306,232 352,224 352,232 308,241')) })
    + k.form('q', cut('310,244 344,240 352,264 334,282 312,274'), { base: INK, core: [-6, 4] });
  const legs = k.form('b', cut('222,270 288,264 ~322,330 312,380 340,438 362,464 280,464 284,444 268,388 ~240,336'), {
    mid: ASH, core: [-20, 10], inner: fill(INK, cut('262,376 318,368 320,378 264,388')) + fill(INK, blade('262,280 ~288,330 286,370|296,392 ~310,424 316,460', 8)),
  }) + k.form('l', cut('146,276 216,274 ~206,334 170,384 160,436 168,464 76,464 84,444 116,430 118,380 ~124,322'), {
    mid: ASH, core: [-18, 8], inner: fill(INK, cut('112,372 176,378 172,389 112,384')) + fill(BONE, cut('122,392 140,394 130,434 110,446')) + fill(INK, blade('186,284 ~176,330 146,372', 8)),
  });
  const skirt = k.form('s', cut('142,262 270,254 288,330 268,340 258,300 252,348 228,356 224,306 212,362 188,360 186,308 170,354 146,346 150,306 130,336 116,322'), {
    base: IRON, mid: ASH, core: [-10, 6], inner: fill(INK, cut('130,258 280,250 282,262 130,272')) + fill(BONE, cut('194,254 216,252 218,272 196,274')),
  });
  const torso = k.form('t', cut('138,136 ~176,112 240,108 282,130 ~290,184 262,226 264,262 148,268 150,228 ~128,184'), {
    base: IRON, mid: ASH, core: [-26, 12],
    inner: fill(INK, blade('206,120 ~200,180 208,262|150,196 ~200,214 268,186|156,226 ~204,238 262,216', 7)) + fill(INK, cut('246,108 266,116 178,262 158,262')) + fill(STONE, cut('250,112 256,114 168,262 162,262')) + fill(k.ref('h2'), cut('136,150 190,140 190,192 146,196')),
  });
  const crest = k.form('c', cut('182,56 ~182,24 ~228,9 ~292,20 ~338,74 344,146 ~314,108 ~276,82 236,72'), {
    base: ASH, mid: BONE, core: [-7, 12], inner: fill(INK, blade('214,60 ~204,34 210,8|230,60 ~232,38 248,8|246,64 ~264,46 288,10|258,70 ~290,64 322,42|268,78 ~304,86 340,92', 6)) + fill(k.ref('d1'), cut('180,58 200,40 260,60 340,150 230,80')),
  });
  const head = k.form('h', cut('170,74 ~176,46 210,38 242,54 250,92 236,122 206,132 180,118 172,98'), {
    base: COAL, mid: ASH, core: [-14, 10], inner: fill(BONE, cut('170,74 ~176,48 196,40 190,76 192,124 180,118')) + fill(INK, cut('164,80 218,76 216,96 200,98 200,130 190,126 188,98 166,98')) + fill(INK, blade('224,50 ~236,80 226,122', 5)),
  });
  const visor = fill(SUN, cut('170,85 208,82 207,90 171,92', 0.4));
  const guard = k.form('g', cut('28,214 ~34,168 76,150 134,164 ~146,230 126,318 84,396 ~48,344 ~30,280'), {
    base: IRON, mid: BONE, core: [-26, 14],
    inner: fill(INK, cut('26,232 146,218 146,228 28,244|32,296 140,278 138,288 36,307')) + fill(ASH, blade('48,176 ~40,240 78,374', 6)) + fill(INK, blade('88,160 ~84,260 86,386', 5)) + fill(k.ref('h2'), cut('52,250 82,246 82,292 56,298')) + fill(BONE, cut('54,196 58,196 58,200 54,200|56,262 60,262 60,266 56,266|108,186 112,186 112,190 108,190', 0)),
  });
  const pauldron = k.form('p', cut('54,164 ~66,120 110,96 158,104 ~186,126 178,188 142,164 100,178'), {
    base: IRON, mid: BONE, core: [-22, 18], inner: fill(INK, blade('160,106 ~144,130 144,166|118,98 ~98,128 96,176', 8)),
  });
  const spikes = fill(STONE, cut('34,196 8,178 32,220|30,250 2,244 34,276|40,312 14,316 52,336')) + fill(BONE, cut('34,196 8,178 34,206|30,250 2,244 32,260|40,312 14,316 44,320', 0));
  return k.done(420, 480, group('f-arm', 286, 140, blade1 + rear) + legs + group('f-cloth', 206, 258, skirt) + group('f-body', 206, 262, crest + torso + head + group('f-glow', 189, 87, visor) + spikes + guard + pauldron));
}

/** Klammer: Leibwächter zwischen zwei Riesenplatten, von vorn gelesen als [ ]. */
function klammer(): FigureDef {
  const k = kit('klammer');
  const legs = k.form('b', cut('226,320 304,310 312,404 336,484 228,484 236,404'), { mid: ASH, core: [-20, 8], inner: fill(INK, cut('226,396 320,388 322,400 228,408')) })
    + k.form('l', cut('136,314 218,320 214,404 226,484 112,484 130,406'), { mid: STONE, core: [-18, 8], inner: fill(INK, cut('120,398 220,404 220,416 118,410')) + fill(ASH, blade('150,330 ~144,370 146,396|142,420 ~134,450 128,480', 5)) });
  const torso = k.form('t', cut('116,168 ~140,112 200,92 268,96 ~326,124 334,190 312,316 270,344 160,346 126,316'), {
    base: IRON, mid: ASH, core: [-34, 20],
    inner: fill(ASH, cut('116,214 334,196 334,201 116,219|118,262 332,246 332,250 118,266')) + fill(INK, cut('114,219 336,201 336,213 114,231|116,266 334,250 334,262 116,278')) + fill(INK, cut('196,200 236,198 230,312 202,314')) + fill(INK, cut('120,308 330,298 326,314 124,326')) + fill(k.ref('h2'), cut('126,180 206,168 206,226 134,226')),
  });
  const head = k.form('n', cut('164,152 ~172,112 222,100 272,112 ~282,146 256,176 188,178'), { base: INK, mid: STONE, core: [-12, 10] })
    + k.form('h', cut('178,146 178,92 196,70 238,66 262,84 266,142 244,158 196,162'), {
      base: IRON, mid: ASH, core: [-15, 12], inner: fill(STONE, cut('178,146 178,92 196,70 200,162 190,160')) + fill(INK, cut('200,84 232,82 232,150 202,152')) + fill(INK, cut('240,100 262,98 262,104 240,106|240,114 262,112 262,118 240,120|240,128 262,126 262,132 240,134')),
    });
  const eye = fill(SUN, cut('210,90 220,89 221,144 211,145', 0.5)) + fill(BONE, cut('214,96 217,96 218,138 215,138', 0));
  const pistons = fill(INK, cut('80,170 150,150 156,190 80,214|76,330 146,300 150,334 80,372|300,146 372,158 372,200 304,186|300,292 370,324 370,364 298,328'))
    + fill(ASH, cut('80,176 150,157 151,166 80,186|78,338 147,308 148,316 79,347')) + fill(BONE, cut('302,150 372,163 372,172 302,159|300,297 370,330 370,339 300,306'));
  const right = k.form('r', cut('304,54 402,40 430,66 436,420 412,450 300,444 296,392 346,384 344,122 306,118'), {
    base: IRON, mid: BONE, core: [-20, 18],
    inner: fill(INK, blade('404,52 ~398,240 406,440', 5)) + fill(INK, cut('340,196 440,188 440,197 340,206|340,300 440,294 440,303 340,310')) + fill(ASH, cut('344,122 352,120 354,384 346,386')) + fill(INK, cut('318,72 326,71 326,79 318,80|318,414 326,414 326,422 318,422|376,82 384,81 384,89 376,90|378,400 386,400 386,408 378,408')) + fill(k.ref('h2'), cut('356,214 396,210 398,292 356,296')),
  });
  const left = k.form('a', cut('10,104 ~26,76 142,70 148,136 98,142 96,410 150,416 146,470 34,482 8,456'), {
    base: IRON, mid: BONE, core: [-18, 18],
    inner: fill(STONE, cut('10,104 26,78 34,482 8,456')) + fill(k.ref('d1'), cut('8,230 30,226 34,482 8,456')) + fill(BONE, blade('27,80 ~29,280 34,480', 5)) + fill(INK, cut('4,214 100,206 100,216 4,225|4,330 100,324 100,334 4,341')) + fill(INK, blade('44,150 ~66,176 88,186|50,250 ~62,284 84,304', 6)) + fill(ASH, cut('50,100 58,99 58,107 50,108|120,92 128,91 128,99 120,100|52,446 60,445 60,453 52,454|122,440 130,439 130,447 122,448')),
  });
  return k.done(440, 500, legs + group('f-body', 220, 330, torso + head + group('f-glow', 215, 117, eye)) + pistons + group('f-arm', 370, 250, right) + group('f-arm', 56, 280, left));
}

/** Direktor: monolithischer Mantel mit Thronpfeiler, Scheibe hinter dem Haupt, eine Lichtfuge. */
function direktor(): FigureDef {
  const k = kit('direktor');
  const disc = `<circle cx="212" cy="122" r="108" fill="none" stroke="${BONE}" stroke-width="5"/>` + k.form('o', cut('~212,26 ~282,56 ~308,122 ~280,190 ~212,218 ~144,190 ~116,122 ~142,56'), { base: ASH, mid: BONE, rim: 0, edge: 0, core: [-34, 26], inner: fill(k.ref('d1'), cut('110,60 200,90 240,220 110,220')) })
    + fill(INK, cut('210,14 214,14 214,34 210,34|286,46 289,49 276,63 273,60|320,120 320,124 300,124 300,120|138,46 135,49 148,63 151,60|104,120 104,124 124,124 124,120', 0));
  const throne = k.form('p', cut('244,206 330,190 344,196 350,488 256,488'), {
    base: IRON, mid: ASH, core: [-22, 10], inner: fill(INK, cut('292,226 298,225 304,470 298,470|312,222 318,221 326,470 320,470')) + fill(k.ref('h2'), cut('250,300 290,296 296,488 250,488')),
  }) + k.form('q', cut('58,352 138,344 146,488 52,488'), { base: IRON, mid: ASH, core: [-12, 12], inner: fill(INK, cut('74,384 80,383 78,476 72,476|92,382 98,381 97,476 91,476|110,380 116,379 116,476 110,476')) });
  const plinth = k.form('u', cut('40,484 362,476 368,490 372,504 26,504 30,492'), { base: COAL, mid: ASH, core: [-6, 7] });
  const cloak = k.form('c', cut('156,196 ~186,168 240,166 272,194 ~280,320 304,492 118,492 ~140,350 150,270'), {
    base: COAL, mid: ASH, core: [-34, 10],
    inner: fill(BONE, cut('262,190 272,194 ~280,320 304,492 290,492 ~272,330')) + fill(INK, blade('242,190 ~252,340 266,490|226,220 ~232,350 238,490|180,214 ~176,350 158,490', 10)) + fill(STONE, blade('168,230 ~158,360 136,490|196,240 ~194,370 184,490', 6)) + fill(ASH, blade('156,250 ~146,370 126,488', 4)),
  });
  const seam = fill(SUN, blade('209,214 ~211,250 ~211,330 210,452', 5));
  const collar = k.form('k', cut('136,206 164,118 188,150 206,206 236,146 262,104 292,204 248,230 208,262 172,234'), {
    base: IRON, mid: BONE, core: [-14, 12], inner: fill(INK, blade('262,118 ~262,170 222,234|164,134 ~172,180 196,234', 8)) + fill(ASH, blade('152,170 ~156,196 178,226', 4)),
  });
  const head = k.form('h', cut('184,84 ~186,48 212,36 238,50 ~244,92 232,138 208,166 192,138'), {
    base: INK, mid: ASH, core: [-14, 8], inner: fill(BONE, cut('184,84 ~186,50 206,38 202,96 206,164 192,138')) + fill(k.ref('d1'), cut('182,96 204,104 206,164 190,138')) + fill(INK, blade('226,52 ~232,90 218,146', 4)),
  });
  const slit = fill(SUN, blade('207,66 ~206,92 207,128', 4.5));
  const arm = k.form('a', cut('158,206 ~182,206 184,236 ~160,290 126,334 98,344 90,328 ~128,282'), { base: IRON, mid: ASH, core: [-10, 8], inner: fill(INK, blade('174,214 ~150,280 106,336', 6)) })
    + k.form('f', cut('92,320 118,326 116,342 104,352 102,384 99,392 96,383 95,353 93,396 89,406 86,395 86,353 82,394 78,403 76,392 77,350 72,378 68,386 66,376 68,342 76,328'), { base: ASH, mid: BONE, core: [-3, 2], rim: [2, -2] });
  return k.done(400, 520, group('f-float', 212, 122, disc) + throne + plinth + group('f-cloth', 210, 190, cloak) + group('f-body', 210, 300, group('f-glow', 210, 320, seam) + collar + head + group('f-glow', 207, 96, slit)) + group('f-arm', 170, 214, arm));
}

export const noctumFigures: Record<string, FigureDef> = {
  schichtlaeufer: schichtlaeufer(),
  stanzdrohne: stanzdrohne(),
  lichtschneider: lichtschneider(),
  aufseher: aufseher(),
  arenachampion: arenachampion(),
  klammer: klammer(),
  direktor: direktor(),
};
