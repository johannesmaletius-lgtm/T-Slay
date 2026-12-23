import type { FigureDef } from './figure-types';

/* ---------- Werkzeugkasten: Papier, Tinte, Raster ---------- */

const INK = '#0B0B0C';
const COAL = '#1B1B1D';
const SOOT = '#2C2B2C';
const STONE = '#55524C';
const ASH = '#8A857A';
const BONE = '#EBE4D3';
const SUN = '#F6C21C';

type Tone = 'dot' | 'grain';
/** Schattenverlauf: Art, Startpunkt x/y, Richtung in Grad (0 = nach unten, -90 = nach rechts), Skalierung. */
type Shade = [kind: Tone, x: number, y: number, angle: number, scale?: number];

/** Leerraum vor jedem Verlauf in der Musterkachel und Gesamthöhe der Kachel. */
const LEAD = 170;
const TILE = 480;

/** Rasterpunkte, die reihenweise wachsen und in Volltonfläche übergehen. */
function dotRamp(color: string, rows: number, to: number): string {
  let s = '';
  for (let i = 0; i < rows; i++) {
    const r = +(0.45 + (to - 0.45) * (i / (rows - 1))).toFixed(2);
    const x = i % 2 ? 4.5 : 1.5;
    s += `<circle cx="${x}" cy="${LEAD + i * 3}" r="${r}"/>`;
    if (r > 1.5) s += `<circle cx="${x < 3 ? x + 6 : x - 6}" cy="${LEAD + i * 3}" r="${r}"/>`;
  }
  return `<g fill="${color}">${s}</g>`;
}

/** Kachel für Verläufe: erst leer, ab LEAD das Muster, danach Vollton. */
const ramp = (id: string, w: number, body: string) =>
  `<pattern id="${id}" width="${w}" height="${TILE}" patternUnits="userSpaceOnUse">${body}</pattern>`;

const TILES: Record<Tone, (id: string) => string> = {
  dot: (id) => ramp(id, 6, dotRamp(INK, 15, 2.5) + `<path d="M0 ${LEAD + 42}h6V${TILE}H0z" fill="${INK}"/>`),
  grain: (id) =>
    `<pattern id="${id}" width="97" height="83" patternUnits="userSpaceOnUse"><path d="M8 11l1.4-.6.2 1zM31 5l.8 2-1 .3zM71 9l3 .3-3 .6zM17 37l1-.8.4 1.6zM64 35l1.2.4-1 .8zM83 49l.5-2.6.6 2.4zM36 67l1.6-.4-.6 1.2zM57 59l.8.2-.4 1zM90 72l2-.8-.9 1.6zM12 74l.6.8-1 .2z" fill="${ASH}"/><path d="M22 15l1.6.2-1 1zM60 7l.4 2.4-.8-.6zM41 28l1 .4-1 .6zM6 47l1-.6.2 1.4zM76 27l2.4.5-2.4.4zM28 54l.5-1.2.6 1.4zM50 71l2-.4-1 1.2zM68 53l.9.4-.6.8zM88 20l.6 1.8-1-.4z" fill="${INK}"/></pattern>`,
};

/** Zeichenstift je Figur: sammelt Muster-Defs mit Figur-Präfix und liefert Papierflächen. */
function pen(id: string) {
  const used = new Set<Tone>();
  const defs: string[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

  /** Polygon mit leicht unregelmäßig geschnittenen Kanten. */
  const cut = (pts: string, amp = 1): string => {
    const n = pts
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    let d = '';
    for (let i = 0; i < n.length; i += 2) {
      const [x, y] = [n[i], n[i + 1]];
      const [u, v] = [n[(i + 2) % n.length], n[(i + 3) % n.length]];
      d += `${i ? 'L' : 'M'}${x} ${y}`;
      const len = Math.hypot(u - x, v - y);
      if (len > 56 && amp) {
        const t = 0.5 + rnd() * 0.2;
        const o = (rnd() * amp * 1.3) / len;
        d += `L${+(x + (u - x) * t - (v - y) * o).toFixed(1)} ${+(y + (v - y) * t + (u - x) * o).toFixed(1)}`;
      }
    }
    return d + 'Z';
  };
  const tone = ([kind, x, y, angle, scale = 1]: Shade): string => {
    used.add(kind);
    const pid = `${id}-${defs.length + 1}`;
    const a = (angle * Math.PI) / 180;
    const tx = Math.round(x + LEAD * scale * Math.sin(a));
    const ty = Math.round(y - LEAD * scale * Math.cos(a));
    const k = scale === 1 ? '' : `scale(${scale})`;
    defs.push(
      `<pattern id="${pid}" href="#${id}-${kind}" patternTransform="translate(${tx} ${ty})rotate(${angle})${k}"/>`,
    );
    return `url(#${pid})`;
  };
  const raw = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra && ' ' + extra}/>`;
  /** Fläche in einer Farbe, optional mit einem oder mehreren Schattenverläufen darüber. */
  const shape = (pts: string, fill: string, ...shades: Shade[]) => {
    const d = /[a-zA-Z]/.test(pts) ? pts : cut(pts);
    return raw(d, fill) + shades.map((s) => raw(d, tone(s))).join('');
  };
  const line = (d: string, color: string, w: number, extra = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${extra && ' ' + extra}/>`;
  /** Lange Faltenkeile: je fünf Zahlen x1 y1 (breit) x2 y2 (Spitze) Breite. */
  const folds = (list: string, fill = INK) => {
    const n = list
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    let d = '';
    for (let i = 0; i < n.length; i += 5) {
      const [x, y, u, v, w] = n.slice(i, i + 5);
      const l = Math.hypot(u - x, v - y);
      const [px, py] = [(-(v - y) / l) * w, ((u - x) / l) * w];
      const [mx, my] = [(x + u) / 2 + px * 0.9, (y + v) / 2 + py * 0.9];
      d += `M${x} ${y}L${+(x + px).toFixed(1)} ${+(y + py).toFixed(1)}Q${+mx.toFixed(1)} ${+my.toFixed(1)} ${u} ${v}Z`;
    }
    return raw(d, fill);
  };
  /** Druckkorn: kleine Fehlstellen über einer Form. */
  const grain = (pts: string) => {
    used.add('grain');
    return raw(/[a-zA-Z]/.test(pts) ? pts : cut(pts, 0), `url(#${id}-grain)`);
  };
  const group = (cls: string, origin: string, body: string) =>
    `<g class="f-${cls}" style="transform-origin:${origin}">${body}</g>`;
  /** Versetzte Druckplatte hinter einer Form: Lichtkante und Passerfehler zugleich. */
  const plate = (pts: string, color: string, dx: number, dy: number) =>
    raw(/[a-zA-Z]/.test(pts) ? pts : cut(pts, 1.6), color, `transform="translate(${dx} ${dy})"`);
  const done = (body: string) =>
    `<defs>${[...used].map((k) => TILES[k](`${id}-${k}`)).join('')}${defs.join('')}</defs>${body}`;
  return { cut, raw, shape, line, folds, grain, group, plate, tone, done };
}

type Pen = ReturnType<typeof pen>;

/** Kreisringsegment zwischen zwei Winkeln (Grad, 0 = rechts, im Uhrzeigersinn). */
function seg(cx: number, cy: number, r1: number, r2: number, a0: number, a1: number): string {
  const p = (r: number, a: number) =>
    `${+(cx + r * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${+(cy + r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  const big = a1 - a0 > 180 ? 1 : 0;
  return `M${p(r2, a0)}A${r2} ${r2} 0 ${big} 1 ${p(r2, a1)}L${p(r1, a1)}A${r1} ${r1} 0 ${big} 0 ${p(r1, a0)}Z`;
}

/** Kreisfläche als Pfad. */
const disc = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

/* ---------- Kael, der Schildbrecher: Quadrat und Bogen ---------- */
const kaelSlit = (p: Pen) => p.raw('M181 65.5L219 63 219.5 68.5 181 71Z', SUN);

function kaelBust({ shape, line, folds, plate, raw }: Pen): string {
  return (
    // Mantelkragen
    shape('122 84 146 74 168 104 206 100 226 78 240 98 196 142 118 116', SOOT) +
    shape('122 84 146 74 168 104 176 128 118 116', BONE, ['dot', 142, 96, -48, 1.2]) +
    shape('206 100 226 78 240 98 214 124', STONE) +
    // hintere Schulter: drei gestapelte Platten
    shape('36 158 120 150 122 192 46 202', COAL) +
    shape('36 158 78 154 72 199 46 202', ASH, ['dot', 50, 172, -58, 1.1]) +
    shape('28 118 126 108 128 162 34 170', SOOT) +
    shape('28 118 106 110 98 164 34 170', BONE, ['dot', 62, 128, -56, 1.4]) +
    shape('40 74 128 58 134 116 36 128', COAL) +
    shape('40 74 124 59 112 118 36 128', BONE, ['dot', 84, 82, -50, 1.5]) +
    shape('40 74 128 58 130 68 39 85', BONE) +
    line('M38 86L131 69', INK, 1.8) +
    folds('34 130 112 121 2.5 32 172 96 166 2.5') +
    line('M52 98H64V108M46 140L58 139', INK, 2.4) +
    // vordere Schulter: Bogen
    shape('M208 154Q206 96 242 96Q280 98 278 154L262 162 210 164Z', SOOT) +
    shape('M212 152Q210 101 242 100Q256 100 264 110L236 156Z', ASH, ['dot', 230, 118, -42, 1.2]) +
    line('M218 154Q218 112 246 108', INK, 2) +
    // Helm: Bogenmonolith
    plate('M150 98L148 58Q152 26 180 24Q210 26 214 56L217 96 198 110 166 110Z', STONE, -3, -2) +
    shape('M150 98L148 58Q152 26 180 24Q210 26 214 56L217 96 198 110 166 110Z', INK) +
    shape('M150 98L148 58Q152 26 180 24Q190 24 197 29L178 46 175 104 166 110Z', BONE, ['dot', 160, 52, -62, 1.2]) +
    shape('M178 104V54Q180 36 198 34Q213 38 215 58L217 94 200 106Z', STONE, ['dot', 188, 52, -30, 1.2]) +
    raw('M175 60L218 58 218 72 175 75Z', INK) +
    shape('156 72 167 71 167 84 157 85', INK) +
    line('M198 78V104', INK, 1.8)
  );
}

function kael(): FigureDef {
  const p = pen('kael');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const coat = '96 120 66 190 44 280 22 362 38 358 44 376 62 366 74 384 96 372 110 388 136 374 160 384 180 290 172 140';
  const cx = 212;
  const cy = 252;
  // Schildring: acht Segmente, eines herausgebrochen
  const ring = [-198, -153, -108, -63, 27, 72, 117]
    .map((a, i) => seg(cx, cy, 68, 95 + (i % 2) * 3, a + 2, a + (i === 3 ? 31 : 43)))
    .join('');
  return {
    w: 320,
    h: 420,
    svg: done(
      group(
        'cloth',
        '110px 130px',
        plate(coat, STONE, -5, -1) +
          shape(coat, COAL) +
          shape('96 120 66 190 44 280 22 362 38 358 44 376 62 366 74 384 88 376 92 290 112 190', BONE, [
            'dot',
            62,
            290,
            -62,
            1.5,
          ]) +
          folds('60 372 78 226 7 42 366 62 262 4 86 380 92 250 12 78 384 74 330 5') +
          folds('112 388 116 290 -7 138 376 132 280 -5', STONE) +
          grain(coat),
      ) +
        // Beine und Stiefel
        shape('74 316 126 310 124 356 134 392 134 404 52 404 58 388 72 360', SOOT) +
        shape('74 316 96 314 90 362 78 392 56 396 58 388 72 360', ASH, ['dot', 74, 346, -58, 1.2]) +
        shape('190 320 240 318 244 366 268 390 268 404 182 404 186 366', SOOT) +
        shape('190 336 206 336 206 368 196 396 183 398 186 366', STONE, ['dot', 188, 366, -60]) +
        line('M72 360L122 354M186 366L243 364', INK, 3) +
        line('M50 402H135M180 402H269', INK, 5) +
        group(
          'body',
          '160px 380px',
          shape('104 100 240 96 266 150 252 318 112 326 90 190', INK) +
            line('M112 178L186 146M116 188L190 156', STONE, 2.2) +
            // hinterer Arm, Stulpe und Faust
            shape('60 176 114 176 104 240 48 236', SOOT) +
            shape('60 176 82 180 74 238 48 236', ASH, ['dot', 62, 196, -40, 1.2]) +
            shape('44 226 92 218 108 282 66 296', COAL) +
            shape('44 226 74 221 86 262 60 276', BONE, ['dot', 60, 232, -52, 1.3]) +
            shape('60 280 88 268 92 288 66 296', ASH) +
            shape('66 298 108 284 118 308 106 326 80 328 64 314', SOOT) +
            shape('66 298 96 288 92 306 68 312', ASH, ['dot', 76, 298, -50]) +
            line('M80 327L82 308M93 327L95 305', INK, 2.2) +
            kaelBust(p) +
            grain('104 100 240 96 266 150 252 318 112 326 90 190') +
            group('glow', '197px 67px', kaelSlit(p)),
        ) +
        group(
          'arm',
          '214px 160px',
          plate(disc(cx, cy, 98), STONE, 3, 3) +
            raw(disc(cx, cy, 98), INK) +
            shape(ring, BONE, ['dot', cx + 8, cy - 26, -42, 1.5]) +
            raw(disc(cx, cy, 64), SOOT) +
            shape(disc(cx, cy, 62), BONE, ['dot', cx - 6, cy - 22, -42, 1.5]) +
            // Gravur: Bogen im Quadrat, vom Rand versetzt
            line(
              `M${cx - 42} ${cy + 44}V${cy - 44}H${cx + 42}V${cy + 44}M${cx - 42} ${cy + 12}A42 42 0 0 1 ${cx + 42} ${cy + 12}M${cx - 28} ${cy + 12}A28 28 0 0 1 ${cx + 28} ${cy + 12}M${cx - 62} ${cy + 12}H${cx + 62}M${cx} ${cy - 62}V${cy - 30}`,
              INK,
              2.6,
            ) +
            raw(`M${cx - 14} ${cy + 12}A14 14 0 0 1 ${cx + 14} ${cy + 12}Z`, INK) +
            line(`M${cx - 62} ${cy + 22}H${cx + 58}M${cx - 58} ${cy + 30}H${cx + 54}`, INK, 1.4) +
            // Bruchkante und Kratzer
            line(`M${cx + 60} ${cy - 30}L${cx + 40} ${cy - 24} ${cx + 34} ${cy - 10} ${cx + 18} ${cy - 6}`, INK, 2.2) +
            folds(
              `${cx - 86} ${cy - 20} ${cx - 62} ${cy - 40} 2 ${cx - 40} ${cy - 82} ${cx - 22} ${cy - 74} 2 ${cx - 70} ${cy + 44} ${cx - 50} ${cy + 50} 2`,
            ) +
            line(seg(cx, cy, 97, 97, 22, 100).split('L')[0], ASH, 1.6) +
            grain(disc(cx, cy, 96)),
        ),
    ),
  };
}

/* ---------- Nyra, die Dünenläuferin: eine einzige Diagonale ---------- */
function nyraHead({ shape, line, folds, plate, raw }: Pen): string {
  const head = '246 60 226 44 200 42 152 56 174 72 182 96 198 118 248 118 264 98 252 78';
  return (
    // Kopf: nach hinten gezogene Haube, Atemmaske mit Filterdose
    plate(head, STONE, -3, -2) +
    shape(head, INK) +
    shape('244 60 226 45 200 43 158 56 176 70 184 92 196 116 210 112 210 78 222 64', BONE, ['dot', 206, 62, -28, 1.2]) +
    folds('166 58 226 50 3 178 72 218 60 3 188 96 208 74 -3') +
    // Atemmaske: Keil mit Lamellen und Schlauch
    shape('206 86 251 79 268 95 262 110 236 120 212 112', ASH, ['dot', 238, 90, -14, 1.1]) +
    shape('206 86 251 79 268 95 238 94 210 97', BONE) +
    raw('M207 69L248 62 253 79 208 87Z', INK) +
    folds('216 79 249 70 2', STONE) +
    line('M243 98L241 115M250 97L249 113M257 97L256 110', INK, 2.4) +
    line('M214 104C200 108 192 100 190 88', INK, 6) +
    line('M213 103C201 106 193 99 191 88', ASH, 2, 'stroke-dasharray="3 2"') +
    // Schalkragen
    shape('M170 112Q184 92 206 108Q232 124 256 110Q258 128 240 138Q204 154 172 136Z', BONE, [
      'dot',
      212,
      116,
      -14,
      1.2,
    ]) +
    folds('172 118 236 134 4 184 108 224 122 3')
  );
}

function nyra(): FigureDef {
  const p = pen('nyra');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const scarf = 'M208 102C176 92 160 62 118 60C84 60 58 44 12 22L24 42 4 46C44 66 70 94 112 92C148 92 164 118 192 136Z';
  const under =
    'M196 128C166 122 142 102 110 112C82 122 62 110 26 122L38 131 22 142C62 134 86 146 114 139C144 131 166 142 188 148Z';
  const torso = '188 110 218 120 226 146 202 194 182 246 130 232 138 188 158 140';
  return {
    w: 320,
    h: 420,
    svg: done(
      group(
        'cloth',
        '196px 122px',
        shape(under, STONE, ['dot', 130, 116, 20, 1.1]) +
          folds('186 140 116 124 4 112 132 44 128 -3') +
          plate(scarf, STONE, -2, 5) +
          shape(scarf, BONE, ['dot', 118, 72, 22, 1.4]) +
          folds('196 122 112 74 6 150 78 76 58 -4 108 88 30 48 4') +
          grain(scarf),
      ) +
        // hinterer Arm mit langer Klinge
        shape('96 200 76 208 70 220 20 254 4 300 50 268 62 262 66 250 106 226', BONE, ['dot', 52, 250, -36, 0.9]) +
        shape('70 230 34 256 30 264 68 240', INK) +
        shape('150 130 180 150 142 196 104 232 82 210 106 172', SOOT) +
        shape('150 130 164 138 124 182 94 220 82 210 106 172', ASH, ['dot', 130, 164, 30]) +
        line('M107 176L134 200M100 186L125 209M92 197L115 219', INK, 3.4) +
        line('M76 200L110 238', INK, 6) +
        // hinteres Bein
        group(
          'body',
          '150px 390px',
          plate('124 220 166 244 126 316 66 380 44 396 26 404 4 404 8 396 32 382 82 300', STONE, -4, -2) +
            shape('124 220 166 244 126 316 66 380 44 396 26 404 4 404 8 396 32 382 82 300', INK) +
            shape('124 220 142 230 104 304 48 378 22 396 8 396 32 382 82 300', BONE, ['dot', 100, 280, -52, 1.2]) +
            line('M70 318L112 330M56 338L98 350M42 358L80 368', INK, 4) +
            // vorderes Bein
            shape('142 226 178 222 240 262 246 282 228 298 206 298 148 258', SOOT) +
            shape('142 226 178 222 240 262 230 266 176 244 146 246', ASH, ['dot', 190, 240, 10]) +
            shape('208 284 250 276 248 318 232 368 242 384 270 397 272 404 204 404 210 372 200 326', SOOT) +
            shape('208 284 226 288 216 330 220 370 212 398 204 404 210 372 200 326', BONE, ['dot', 210, 326, -60]) +
            shape('216 266 250 262 256 288 232 306 212 292', ASH, ['dot', 230, 276, -30]) +
            shape('216 266 250 262 252 270 218 276', BONE) +
            line('M202 322L247 318M203 336L243 333M206 350L238 348', INK, 3.4) +
            line('M200 402H273M2 402H46', INK, 4) +
            // Rockteil im Wind
            shape('134 222 180 240 168 270 132 262 104 286 96 274 66 292 84 256', COAL) +
            shape('134 222 150 230 118 256 98 272 66 292 84 256', STONE, ['dot', 108, 250, 10]) +
            // Rumpf
            plate(torso, STONE, -4, -1) +
            shape(torso, INK) +
            shape('188 110 158 140 138 188 130 232 146 237 158 192 178 150 204 118', BONE, [
              'dot',
              152,
              170,
              -58,
              1.3,
            ]) +
            folds('150 226 170 160 4 196 196 210 140 -5', STONE) +
            line('M136 206L190 222M134 217L186 233', ASH, 3) +
            shape('152 208 166 212 163 226 149 222', ASH) +
            line('M166 142L218 160', INK, 4) +
            nyraHead(p) +
            grain(torso),
        ) +
        // vorderer Arm mit kurzer Klinge
        group(
          'arm',
          '208px 136px',
          shape('272 122 268 104 292 58 318 34 318 84 300 134', BONE, ['dot', 292, 84, -62, 0.8]) +
            shape('284 98 300 72 302 82 290 106', INK) +
            shape('190 128 226 122 250 154 274 122 300 138 270 182 246 190 206 162', SOOT) +
            shape('206 146 226 138 252 172 246 190 206 162', STONE, ['dot', 224, 156, 0]) +
            shape('250 156 274 122 285 129 256 172', BONE, ['dot', 262, 152, 0]) +
            line('M254 152L274 175M261 142L282 163M268 132L290 151', INK, 3.4) +
            line('M262 112L306 140', INK, 6) +
            // Schulterkappe
            shape('M178 138Q186 114 214 116Q236 122 238 146L222 164 188 158Z', COAL) +
            shape('M178 138Q186 114 214 116Q226 119 232 128L200 156 188 158Z', BONE, ['dot', 200, 132, -40, 1.1]) +
            line('M190 156Q194 134 226 126', INK, 2) +
            group('glow', '308px 90px', raw('M318 34L318 84 300 134 293 130 310 82Z', SUN)),
        ),
    ),
  };
}

/* ---------- Veyr, der Seher: eine Senkrechte ---------- */
function veyrHead({ shape, line }: Pen): string {
  return (
    // hoher Kragen
    shape('124 100 128 48 146 66 156 96 178 70 188 62 192 100 160 122', COAL) +
    shape('124 100 128 48 146 66 156 96 152 114', ASH, ['dot', 136, 76, -50]) +
    shape('128 48 146 66 156 96 142 78', BONE) +
    // Kopf
    shape('M142 78L138 40Q144 18 164 18Q182 22 184 46L184 64 174 86 158 92Z', INK) +
    shape('M140 52L138 40Q144 18 164 18Q174 20 178 28L164 48Z', BONE, ['dot', 152, 32, -40, 1.1]) +
    shape('146 64 186 60 184 68 174 86 158 92 148 80', STONE, ['dot', 158, 70, -30]) +
    // Augenbinde aus Metall
    shape('130 44 164 38 192 42 192 58 178 72 164 60 132 64', INK) +
    shape('128 43 162 37 164 58 130 63', BONE, ['dot', 150, 46, -60]) +
    shape('162 37 193 41 193 57 178 71 164 58', ASH, ['dot', 180, 48, -30]) +
    line('M168 47L186 49V56L178 63 169 55ZM134 50L158 46M134 56L158 52', INK, 1.8) +
    shape('122 44 130 42 131 64 123 65', INK) +
    // Messstab hinter der Schläfe
    shape('124 62 124 4 131 9 131 62', INK) +
    shape('125 62 125 6 128.5 9 128.5 62', BONE) +
    line('M125 16H120M125 22H122M125 28H122M125 34H120', ASH, 1.6)
  );
}

function veyr(): FigureDef {
  const p = pen('veyr');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const under = '112 210 100 300 90 396 112 388 118 402 146 392 158 404 180 392 200 400 216 386 208 290 200 210';
  const mid =
    '110 140 100 240 94 330 116 316 124 338 146 322 150 200 164 200 172 300 190 318 196 296 212 306 206 220 200 140';
  const cape = '136 82 112 100 104 170 98 226 118 210 128 232 152 206 166 226 184 200 204 212 206 160 196 98 178 84';
  return {
    w: 320,
    h: 420,
    svg: done(
      // Umlaufbahn hinten
      line('M44 236A124 44 -14 0 1 276 176', STONE, 1.4, 'stroke-dasharray="7 5"') +
        group(
          'cloth',
          '156px 110px',
          plate(under, STONE, -4, -1) +
            shape(under, INK) +
            shape('112 210 100 300 90 396 112 388 118 402 132 396 134 300 138 210', BONE, ['dot', 104, 330, -72, 1.4]) +
            shape('184 210 200 210 208 290 216 386 200 400 188 396 190 300', SOOT) +
            folds('104 392 116 250 6 128 396 128 290 5 206 394 198 270 4') +
            folds('166 398 160 260 5 180 392 174 270 4', STONE) +
            grain(under),
        ) +
        shape('128 396 158 394 160 404 122 404', INK) +
        shape('166 394 190 396 206 404 162 404', SOOT) +
        group(
          'body',
          '156px 396px',
          plate(mid, STONE, -4, -1) +
            shape(mid, COAL) +
            shape('110 140 100 240 94 330 116 316 124 338 138 328 136 230 142 140', BONE, ['dot', 108, 230, -68, 1.5]) +
            shape('190 140 200 140 206 220 212 306 196 296 190 316 184 310', STONE, ['dot', 196, 230, 60]) +
            folds('100 326 114 190 7 124 334 130 220 6') +
            line('M148 210L144 322M168 206L173 300', ASH, 1.8) +
            plate(cape, STONE, -4, -2) +
            shape(cape, INK) +
            shape('136 82 112 100 104 170 98 226 118 210 128 232 136 222 134 160 152 104', BONE, [
              'dot',
              116,
              150,
              -58,
              1.5,
            ]) +
            shape('178 84 196 98 206 160 204 212 194 206 186 150', STONE, ['dot', 196, 140, 40]) +
            folds('102 222 118 130 6 128 230 134 140 5') +
            folds('164 224 160 130 4 184 202 172 130 4', STONE) +
            line('M150 110L156 206', ASH, 1.8) +
            grain(cape) +
            veyrHead(p),
        ) +
        // erhobene Hand
        group(
          'arm',
          '192px 122px',
          shape('184 104 200 108 224 162 250 158 262 172 236 214 226 250 208 222 188 176', COAL) +
            shape('184 104 200 108 224 162 250 158 254 163 222 178 196 140', ASH, ['dot', 206, 134, -10]) +
            folds('226 248 226 186 4 212 226 212 180 4') +
            shape(
              '246 160 260 150 282 146 296 136 298 140 288 152 298 150 298 155 282 162 292 164 290 169 270 172 254 174',
              BONE,
              ['dot', 270, 160, 0, 0.8],
            ),
        ) +
        group(
          'float',
          '160px 200px',
          // Winkelmesser, Lot, Dreieck
          raw(seg(58, 132, 24, 42, -200, -20), INK) +
            shape(seg(56, 130, 25, 41, -198, -24), BONE, ['dot', 62, 108, -60]) +
            line('M22 116L28 119M30 101L36 106M44 92L47 98M60 89L60 96M76 94L73 100', INK, 1.8) +
            shape('54 124 60 124 57 138', ASH) +
            shape('60 250 74 284 60 330 46 284', INK) +
            shape('58 250 58 328 44 284', BONE, ['dot', 50, 290, -30, 0.8]) +
            shape('60 250 73 284 60 328', STONE) +
            line('M45 284L58 290 73 284', INK, 1.6) +
            group(
              'glow',
              '266px 100px',
              `<path fill-rule="evenodd" fill="${SUN}" d="M246 124L262 66 292 118ZM256 114L264 88 279 112Z"/>` +
                line('M252 104L257 105M255 94L260 95M257 84L262 86', INK, 1.6),
            ),
        ) +
        line('M44 236C70 262 190 254 276 176', ASH, 1.2, 'stroke-dasharray="7 5"'),
    ),
  };
}

/* ---------- Sera, die Wassernomadin: Kreis im Kreis ---------- */
function seraHead({ shape, line, folds, plate }: Pen): string {
  const hood = 'M146 112C134 76 150 32 190 30C224 32 240 58 239 86C245 108 234 126 212 132C184 138 156 136 146 112Z';
  const collar = 'M112 150C106 122 144 102 190 107C234 104 270 124 264 152C246 182 138 186 112 150Z';
  return (
    // Kapuzenkragen
    plate(collar, STONE, -4, -2) +
    shape(collar, INK) +
    shape(
      'M112 150C106 122 146 102 190 107C216 106 238 112 252 124C222 142 166 146 128 166C120 162 116 156 112 150Z',
      BONE,
      ['dot', 172, 122, -34, 1.3],
    ) +
    folds('118 158 196 124 6 146 171 216 138 5') +
    folds('184 174 258 146 4', STONE) +
    // Kapuze
    `<g transform="translate(27 26)scale(.86)">` +
    plate(hood, STONE, -4, -2) +
    shape(hood, INK) +
    shape(
      'M146 112C134 76 150 32 190 30C208 31 222 38 230 50C208 52 196 66 195 88C195 108 200 122 208 132C182 137 156 134 146 112Z',
      BONE,
      ['dot', 166, 78, -50, 1.5],
    ) +
    folds('150 116 178 50 5 176 134 188 82 -5') +
    // Atemmaske im Kapuzenschatten
    line('M233 56C240 68 241 84 240 96', ASH, 2.4) +
    shape('M206 92Q224 84 240 90L248 108Q246 122 230 126Q212 126 206 112Z', ASH, ['dot', 222, 102, -30]) +
    shape('M206 92Q224 84 240 90L242 97Q224 92 206 100Z', BONE) +
    line('M226 104V119M233 104V118M240 104V115', INK, 2.4) +
    line('M209 116C204 124 206 134 214 140', INK, 5) +
    '</g>'
  );
}

function sera(): FigureDef {
  const p = pen('sera');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const cx = 88;
  const cy = 178;
  const cloak =
    'M146 132C116 160 108 240 100 306C120 320 134 330 156 322C182 338 212 330 226 320C246 324 262 312 272 300C268 230 256 166 228 134Z';
  const boot = (x: number) =>
    `M${x} 312C${x - 5} 340 ${x - 1} 358 ${x} 370C${x - 6} 382 ${x - 9} 390 ${x - 9} 404H${x + 54}C${x + 54} 389 ${x + 42} 382 ${x + 38} 370C${x + 43} 350 ${x + 42} 330 ${x + 40} 308Z`;
  const bootLit = (x: number) =>
    `M${x} 316C${x - 6} 340 ${x - 2} 358 ${x} 370C${x - 8} 382 ${x - 12} 390 ${x - 12} 400L${x + 6} 398C${x + 10} 370 ${x + 6} 340 ${x + 14} 316Z`;
  return {
    w: 320,
    h: 420,
    svg: done(
      // Wasserbehälter
      group(
        'body',
        '88px 240px',
        plate(disc(cx, cy, 70), STONE, -4, -2) +
          raw(disc(cx, cy, 70), INK) +
          shape(seg(cx, cy, 59, 69, 128, 208), BONE) +
          shape(seg(cx, cy, 59, 69, 212, 318), BONE, ['dot', cx + 10, cy - 58, -80]) +
          shape(seg(cx, cy, 59, 69, 44, 124), STONE) +
          raw(disc(cx, cy, 55), COAL) +
          shape(seg(cx, cy, 42, 50, 190, 250), ASH) +
          shape(seg(cx, cy, 42, 50, 256, 266), ASH) +
          group(
            'glow',
            `${cx}px ${cy}px`,
            shape(
              `M${cx - 54} ${cy - 10}Q${cx - 28} ${cy - 20} ${cx - 2} ${cy - 10}T${cx + 54} ${cy - 10}A55 55 0 1 1 ${cx - 54} ${cy - 10}Z`,
              SUN,
              ['dot', cx + 2, cy + 16, -34, 1.3],
            ),
          ) +
          line(
            `M${cx - 48} ${cy + 6}H${cx - 36}M${cx - 48} ${cy + 16}H${cx - 40}M${cx - 45} ${cy + 26}H${cx - 33}`,
            INK,
            2.2,
          ) +
          shape(`${cx - 13} ${cy - 90} ${cx + 13} ${cy - 92} ${cx + 18} ${cy - 66} ${cx - 18} ${cy - 64}`, ASH, [
            'dot',
            cx - 4,
            cy - 82,
            -60,
          ]) +
          line(`M${cx - 20} ${cy - 91}L${cx + 20} ${cy - 94}`, INK, 6) +
          line(`M${cx - 19} ${cy - 95}L${cx + 18} ${cy - 98}`, BONE, 3),
      ) +
        // Beine
        shape(boot(136), SOOT) +
        shape(bootLit(136), ASH, ['dot', 134, 346, -58]) +
        shape(boot(208), SOOT) +
        shape(bootLit(208), STONE) +
        line('M135 368Q155 377 176 368M207 368Q227 377 248 368', INK, 4) +
        line('M126 402H191M198 402H263', INK, 4) +
        group(
          'body',
          '180px 390px',
          group(
            'cloth',
            '184px 140px',
            plate(cloak, STONE, -3, 0) +
              shape(cloak, COAL) +
              shape('M146 132C116 160 108 240 100 306C120 320 134 330 156 322C150 262 158 200 178 150Z', BONE, [
                'dot',
                124,
                230,
                -64,
                1.5,
              ]) +
              shape('M240 146C258 180 268 230 272 300C262 310 250 320 243 318C250 260 242 200 228 164Z', STONE, [
                'dot',
                256,
                236,
                60,
              ]) +
              folds('122 314 140 190 7 156 322 160 210 7') +
              folds('190 326 190 226 6 226 318 218 232 5', STONE) +
              grain(cloak),
          ) +
            // Gurt mit Druckmesser und Ampullen
            line('M120 224Q184 262 260 236', INK, 11) +
            line('M121 221Q184 258 259 233', ASH, 1.6) +
            shape('M176 246h11v26q-5.5 6-11 0zM192 247h11v30q-5.5 6-11 0zM208 246h11v22q-5.5 6-11 0z', INK) +
            shape('M177 254h5v16q-3 3-5 0zM193 255h5v19q-3 3-5 0zM209 254h5v12q-3 3-5 0z', BONE) +
            raw(disc(150, 240, 17), INK) +
            raw(disc(149, 239, 13), BONE) +
            line('M149 240L156 232M138 239H141M149 228V231M157 247L155 245', INK, 2.2) +
            seraHead(p),
        ) +
        // Arm mit Injektor
        group(
          'arm',
          '240px 170px',
          line('M250 278C276 282 288 262 288 234', INK, 8) +
            line('M250 276C274 280 286 262 286 234', ASH, 3) +
            shape('M228 160C254 158 266 180 274 200L290 202 292 226 264 234C240 228 226 202 228 160Z', SOOT) +
            shape('M228 160C254 158 266 180 274 200L264 212C246 204 234 184 228 160Z', BONE, ['dot', 250, 176, -30]) +
            shape('274 198 298 196 302 220 280 230 268 216', COAL) +
            shape('274 198 298 196 299 205 272 211', BONE) +
            shape('280 144 298 142 302 238 284 240', INK) +
            shape('281 146 290 145 293 236 285 237', BONE, ['dot', 284, 210, 0]) +
            shape('286 144 285 122 288 106 292 122 294 143', ASH) +
            line('M275 166H302M276 175H303', INK, 3),
        ),
    ),
  };
}

/* ---------- Porträts: dieselben Köpfe, enger Ausschnitt ---------- */
function portrait(id: string, x: number, y: number, k: number, draw: (p: Pen) => string): string {
  const p = pen(`${id}-p`);
  return p.done(`<g transform="scale(${k})translate(${-x} ${-y})">${draw(p)}</g>`);
}

export const heroPortraits: Record<string, string> = {
  kael: portrait('kael', 106, 14, 1.24, (p) => p.shape('90 96 240 92 250 170 90 170', INK) + kaelBust(p) + kaelSlit(p)),
  nyra: portrait(
    'nyra',
    148,
    24,
    1.1,
    (p) =>
      p.shape('M208 102C176 92 160 62 118 60L112 92C148 92 164 118 192 136Z', BONE, ['dot', 150, 84, 22, 1.2]) +
      p.shape('150 146 180 118 236 124 262 170 140 176', INK) +
      nyraHead(p) +
      // Klinge am Bildrand
      p.shape('262 172 254 128 268 70 294 28 296 172', INK) +
      p.shape('266 172 258 130 271 73 292 40 284 100 282 172', BONE, ['dot', 270, 116, -62]) +
      p.raw('M293 38V172H281L284 100Z', SUN),
  ),
  veyr: portrait(
    'veyr',
    98,
    0,
    1.36,
    (p) =>
      p.shape('136 82 112 100 96 134 230 134 202 98 178 84', INK) +
      p.shape('136 82 112 100 96 134 142 134 152 104', BONE, ['dot', 116, 112, -58, 1.2]) +
      veyrHead(p) +
      p.raw('M186 104L197 74 212 102ZM193.5 99L198 85 205 98Z', SUN, 'fill-rule="evenodd"'),
  ),
  sera: portrait(
    'sera',
    107,
    42,
    1.12,
    (p) =>
      p.raw(disc(108, 134, 52), INK) +
      p.shape(seg(108, 134, 43, 51, 180, 318), BONE, ['dot', 116, 90, -80]) +
      p.raw('M72 112Q90 104 108 112T144 112A42 42 0 1 1 72 112Z', SUN) +
      p.shape('140 170 236 160 262 210 110 210', COAL) +
      seraHead(p),
  ),
};

export const heroFigures: Record<string, FigureDef> = { kael: kael(), nyra: nyra(), veyr: veyr(), sera: sera() };
