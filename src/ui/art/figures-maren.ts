import type { FigureDef } from './figure-types';

/* ---------- Werkzeugkasten: Papier, Tinte, Raster ---------- */

const INK = '#0B0B0C';
const COAL = '#1B1B1D';
const SOOT = '#2C2B2C';
const STONE = '#55524C';
const ASH = '#8A857A';
const BONE = '#EBE4D3';
const SUN = '#F6C21C';

type Tone = 'dot' | 'lit' | 'grain';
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
  lit: (id) => ramp(id, 6, dotRamp(ASH, 11, 1.5)),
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

/** Wappen des Hofes: versetzte Wellenbalken. */
const waves = (x: number, y: number, w: number) =>
  `M${x} ${y}h${w * 0.62}M${x + w * 0.3} ${y + 9}h${w * 0.7}M${x + w * 0.08} ${y + 18}h${w * 0.6}`;

/* ---------- Hofgardist: Orgelpfeifen-Kamm und Turmschild ---------- */
function hofgardist(): FigureDef {
  const p = pen('hofgardist');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const coat =
    '136 140 128 250 118 356 136 348 150 368 172 352 190 372 214 356 236 376 256 360 282 372 268 300 250 210 236 136';
  const board = '40 150 52 140 136 132 148 142 152 380 142 392 46 398 34 386';
  // Kamm: Pfeifen, links nach rechts
  const crest = [
    [145, 44, 70],
    [158, 26, 66],
    [171, 11, 64],
    [184, 7, 64],
    [197, 17, 68],
    [210, 36, 76],
  ]
    .map(([x, y, b], i) =>
      shape(`${x} ${y + 3} ${x + 10} ${y - 1} ${x + 10} ${b} ${x} ${b}`, i < 2 ? ASH : BONE, [
        'dot',
        x,
        i < 2 ? 34 : 44 - i * 2,
        20,
      ]),
    )
    .join('');
  return {
    w: 320,
    h: 420,
    svg: done(
      group(
        'cloth',
        '196px 140px',
        plate(coat, STONE, 4, -1) +
          shape(coat, COAL) +
          shape('236 136 250 210 268 300 282 372 256 360 236 376 226 366 222 280 212 160', BONE, [
            'dot',
            250,
            270,
            64,
            1.5,
          ]) +
          folds('244 370 232 220 7 266 362 246 230 5 206 358 206 230 -6 180 360 190 250 5') +
          folds('162 356 172 250 5', STONE) +
          grain(coat),
      ) +
        // Beine
        shape('146 330 192 330 188 372 194 404 132 404 142 376', SOOT) +
        shape('206 330 252 326 254 368 268 392 268 404 204 404 210 376', SOOT) +
        shape('236 328 252 326 254 368 268 392 268 398 250 398 244 372', BONE, ['dot', 250, 356, 60]) +
        shape('178 330 192 330 188 372 194 398 182 398 176 372', ASH, ['dot', 188, 356, 60]) +
        line('M140 372L190 368M208 372L256 366', INK, 3.4) +
        line('M130 402H195M202 402H269', INK, 4) +
        // Klingenarm
        group(
          'arm',
          '236px 160px',
          shape('240 246 264 233 311 329 307 358 286 347', INK) +
            shape('246 244 262 238 306 330 304 352 290 344', BONE, ['dot', 286, 300, 66, 0.9]) +
            line('M256 250L296 336', INK, 1.8) +
            shape('216 140 246 144 268 190 270 236 240 246 234 200', COAL) +
            shape('232 142 246 144 268 190 270 236 256 240 252 196', BONE, ['dot', 258, 180, 60]) +
            shape('236 228 270 222 274 250 244 262 234 250', SOOT) +
            shape('252 226 270 222 274 250 258 257', ASH, ['dot', 268, 236, 60]) +
            line('M234 262L282 240', INK, 6) +
            line('M240 212L268 208', INK, 3),
        ) +
        group(
          'body',
          '190px 390px',
          shape('132 140 232 134 244 190 232 290 138 296 126 200', INK) +
            shape('196 150 226 146 236 190 226 284 206 286 210 210', STONE, ['dot', 226, 190, 50]) +
            line('M150 268L238 260M150 278L237 270', ASH, 2.4) +
            grain('132 140 232 134 244 190 232 290 138 296 126 200') +
            // Schultern
            shape('192 138 214 118 250 126 262 162 236 178 200 168', SOOT) +
            shape('200 130 214 118 250 126 262 162 240 156 222 134', BONE, ['dot', 244, 136, 50, 1.2]) +
            line('M196 142L222 134 240 156 238 176', INK, 2) +
            shape('128 146 146 122 172 128 170 164 136 172', COAL) +
            shape('146 122 172 128 170 142 142 134', ASH) +
            // Halsschutz
            shape('152 118 206 114 214 142 182 158 148 144', COAL) +
            shape('190 116 206 114 214 142 194 152', BONE, ['dot', 206, 124, 40]) +
            // Helm
            '<g transform="translate(21 16)scale(.88)">' +
            shape('141 78 141 42 152 24 166 7 184 1 202 9 216 28 223 40 223 78', INK) +
            crest +
            line('M145 56L217 52', INK, 5) +
            line('M145 53L217 49', ASH, 2) +
            plate('144 68 214 64 220 104 206 128 170 150 150 124 142 96', STONE, 3, -2) +
            shape('144 68 214 64 220 104 206 128 170 150 150 124 142 96', INK) +
            shape('180 66 214 64 220 104 206 128 186 140 190 100', BONE, ['dot', 208, 82, 56, 1.2]) +
            shape('144 74 176 72 182 104 170 146 152 122 144 96', STONE, ['dot', 172, 86, 40]) +
            shape('138 66 216 61 218 70 138 76', ASH) +
            shape('176 64 216 61 218 70 178 73', BONE) +
            line('M138 77L219 71', INK, 2) +
            line('M200 92V112M207 91V108', INK, 2.4) +
            raw('M157 84L166 83 167 124 162 132 158 122Z', INK) +
            '</g>' +
            group('glow', '162px 104px', raw('M161.6 94L165.6 93.6 166 123 163.6 127 162 122Z', SUN)),
        ) +
        // Turmschild
        group(
          'body',
          '94px 390px',
          plate(board, STONE, 4, -2) +
            shape(board, INK) +
            shape('46 154 54 146 134 138 142 146 146 376 138 386 50 391 41 382', BONE, ['dot', 104, 236, 40, 1.7]) +
            line('M56 164L130 157 134 372 54 378Z', INK, 2.4) +
            line('M94 160V376', INK, 5) +
            line('M96 162V374', ASH, 1.4) +
            raw('M94 188L122 214 94 240 66 214Z', INK) +
            raw('M94 198L112 214 94 230 76 214Z', BONE) +
            line(waves(64, 296, 60), INK, 9) +
            line(waves(64, 296, 60), BONE, 4) +
            line(waves(64, 334, 60), ASH, 4) +
            folds('142 180 122 186 3 146 262 128 256 3 60 146 66 166 3') +
            shape('134 138 142 146 146 376 138 386 136 372', BONE) +
            grain(board),
        ),
    ),
  };
}

/* ---------- Pikenier: ein Kegel, eine Linie ---------- */
function pikenier(): FigureDef {
  const p = pen('pikenier');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const coat =
    '134 124 122 220 104 330 98 372 116 362 126 380 146 362 160 384 184 364 206 388 228 368 262 390 284 372 300 380 262 300 226 212 204 122';
  const helm = '153 10 168 48 182 92 178 120 156 148 138 132 126 98 138 50';
  return {
    w: 320,
    h: 420,
    svg: done(
      group(
        'cloth',
        '176px 130px',
        plate(coat, STONE, 4, -2) +
          shape(coat, COAL) +
          shape('204 122 226 212 262 300 300 380 284 372 262 390 240 374 222 290 200 200 186 130', BONE, [
            'dot',
            234,
            260,
            58,
            1.6,
          ]) +
          shape('122 220 104 330 98 372 108 366 116 320 130 232', STONE) +
          folds('256 386 214 230 8 286 372 240 270 6 222 372 196 230 -6 188 368 180 240 6 136 370 152 230 -5') +
          folds('162 382 166 250 4 112 364 136 240 4', STONE) +
          grain(coat),
      ) +
        shape('132 352 164 352 160 384 164 404 108 404 112 394 130 384', SOOT) +
        shape('152 352 164 352 160 384 164 398 150 398', ASH, ['dot', 160, 376, 60]) +
        shape('196 356 228 352 232 380 244 394 244 404 192 404 198 384', SOOT) +
        shape('216 354 228 352 232 380 244 394 244 398 228 398 222 382', BONE, ['dot', 232, 376, 60]) +
        line('M106 402H165M190 402H245', INK, 4) +
        group(
          'body',
          '176px 390px',
          // Rumpf mit Lederpanzer
          shape('134 122 206 120 216 190 206 262 142 266 128 190', INK) +
            shape('176 128 206 122 216 190 206 262 190 264 196 196', STONE, ['dot', 208, 180, 50]) +
            line('M136 196L214 190M138 212L213 206M140 228L211 222M141 244L209 238', INK, 3) +
            line('M136 250L210 244', ASH, 4) +
            // Schulterklappen: drei schmale Lamellen
            shape('176 118 226 128 250 172 226 178 190 150', COAL) +
            shape('176 118 226 128 250 172 240 175 214 142', BONE, ['dot', 228, 140, 46]) +
            line('M196 144L216 124M210 158L234 142M222 172L246 160', INK, 2.6) +
            shape('142 122 120 136 108 166 128 166 148 146', SOOT) +
            shape('142 122 120 136 118 144 146 134', ASH) +
            // Nackentuch
            shape('134 100 180 98 208 140 196 158 160 142 128 152 124 124', SOOT) +
            shape('168 98 180 98 208 140 196 158 178 126', BONE, ['dot', 192, 120, 46]) +
            folds('134 150 142 112 4 196 154 172 106 4') +
            // Spindelhelm: Kegel und Kinn aus einem Stück
            plate(helm, STONE, 3, -1) +
            shape(helm, INK) +
            shape('153 14 166 48 179 92 175 119 156 143 160 96', BONE, ['dot', 172, 74, 58, 1.2]) +
            shape('152 18 157 96 154 143 140 130 129 98 140 51', STONE, ['dot', 150, 74, 34, 1.1]) +
            line('M142 38L154 43 163 38M135 60L156 67 172 59', INK, 4) +
            line('M129 82L158 91 180 81', INK, 6) +
            line('M129 79L158 87 179 78', ASH, 2) +
            raw('M127 98L155 106 155 113 129 105Z', INK) +
            line('M139 118L141 131M147 121L148 137', INK, 2.6) +
            line('M168 100L168 122', INK, 2.4) +
            raw(disc(170, 72, 2) + disc(174, 95, 2), INK) +
            grain('134 122 206 120 216 190 206 262 142 266 128 190'),
        ) +
        // Pike samt Armen
        group(
          'arm',
          '183px 268px',
          line('M264 396L52 62', INK, 9) +
            line('M265.5 394L54 61', BONE, 2.6) +
            line('M261 396L50 64', STONE, 2.6) +
            group(
              'cloth',
              '58px 70px',
              shape('54 64 64 80 84 74 98 84 94 68 112 60 86 54 70 60', ASH, ['dot', 82, 64, -20]) +
                folds('62 74 94 64 3'),
            ) +
            line('M46 72L70 57M52 82L76 67', INK, 5) +
            shape('8 4 58 48 66 62 52 72 40 60 30 62 34 50', INK) +
            shape('12 8 57 48 63 61 56 65', BONE) +
            shape('12 8 56 65 52 68 41 56 36 57 38 48', ASH, ['dot', 44, 44, 60]) +
            // hinterer Arm
            shape('216 142 246 162 252 212 214 264 182 278 172 258 206 226 212 190', SOOT) +
            shape('232 152 246 162 252 212 214 264 200 270 234 212', BONE, ['dot', 244, 190, 56]) +
            line('M220 208L250 200M226 218L250 212', INK, 3) +
            shape('170 254 196 250 202 274 186 288 168 280', INK) +
            shape('182 252 196 250 202 274 192 282', ASH) +
            // vorderer Arm
            shape('112 150 134 150 138 176 126 190 100 180 98 160', SOOT) +
            shape('104 156 128 150 138 168 124 182 102 178', ASH, ['dot', 126, 162, 40]) +
            line('M108 178L112 158M117 182L121 158', INK, 2) +
            group('glow', '36px 36px', raw('M22 20L50 48 46 51Z', SUN)),
        ),
    ),
  };
}

/* ---------- Nebelläufer: geduckter Fetzenmantel, zwei Haken ---------- */
function nebellaeufer(): FigureDef {
  const p = pen('nebellaeufer');
  const { shape, line, folds, grain, group, plate, raw, tone, done } = p;
  const cape =
    '112 204 142 168 186 146 226 158 262 204 288 268 314 344 298 338 306 384 284 360 282 404 262 372 250 400 236 366 218 402 206 370 186 394 176 362 156 388 150 350 124 366 128 320 100 292';
  return {
    w: 320,
    h: 420,
    svg: done(
      // erhobener Haken hinter dem Rücken
      group(
        'arm',
        '216px 190px',
        shape('196 176 232 110 252 120 226 190', SOOT) +
          shape('216 140 232 110 252 120 226 190 216 188', ASH, ['dot', 236, 136, 50]) +
          line('M208 158L234 170M216 142L242 154', INK, 3.4) +
          line('M228 128L250 88', INK, 10) +
          line('M230 126L251 88', STONE, 3) +
          shape('M236 98C262 66 236 30 184 32C152 34 128 48 108 72C136 58 158 54 180 58C212 62 226 76 220 94Z', INK) +
          shape('M238 94C258 66 234 34 184 35C156 37 136 48 118 64C144 48 166 45 188 48C222 52 236 70 230 94Z', BONE, [
            'dot',
            172,
            44,
            90,
            1.1,
          ]),
      ) +
        // hinteres Bein
        shape('206 300 262 306 272 350 254 374 288 392 290 404 222 404 226 372 200 340', COAL) +
        group(
          'cloth',
          '190px 160px',
          plate(cape, STONE, 5, -3) +
            shape(cape, INK) +
            shape(
              '186 146 226 158 262 204 288 268 314 344 298 338 306 384 284 360 282 404 262 372 254 390 246 300 222 220',
              BONE,
              ['dot', 256, 250, 56, 1.7],
            ) +
            shape('142 168 186 146 208 184 226 250 236 366 218 402 206 370 196 280 172 214', STONE, [
              'dot',
              198,
              230,
              40,
              1.4,
            ]) +
            folds(
              '300 376 258 230 7 280 398 240 240 -7 262 372 222 190 6 220 398 206 220 6 184 390 176 230 6 154 384 156 240 5',
            ) +
            folds('246 392 224 270 4 130 360 138 260 5', ASH) +
            grain(cape),
        ) +
        // vorderes Bein
        shape('118 296 170 290 166 330 128 344 122 380 134 404 62 404 66 392 92 384 96 330', SOOT) +
        shape('140 294 170 290 166 330 128 344 122 380 112 380 114 330', ASH, ['dot', 146, 316, 50]) +
        line('M94 366L124 368M95 352L125 354', INK, 3.4) +
        line('M60 402H136', INK, 4) +
        group(
          'body',
          '140px 380px',
          // Kapuze: flach nach vorn gezogen
          shape('60 238 78 196 124 172 176 178 196 224 172 274 116 292 76 280', INK) +
            plate('70 216 90 188 130 170 178 182 196 224 170 206 122 204 84 232', STONE, 3, -3) +
            shape('70 216 90 188 130 170 178 182 196 224 170 206 122 204 84 232', BONE, ['dot', 136, 180, 40, 1.3]) +
            folds('192 220 134 178 5 104 214 128 180 5') +
            // Maske: Keil mit schrägen Schlitzen
            shape('58 234 82 214 118 210 134 238 112 276 82 280 62 262', STONE, ['dot', 112, 236, 40]) +
            shape('82 214 118 210 134 238 122 244 104 224 72 230 62 232', BONE, ['dot', 120, 218, 60]) +
            line('M72 268L84 246M84 274L97 248M97 275L109 250', INK, 3.6) +
            raw('M62 236L104 228 108 238 64 247Z', INK) +
            // Tuchkragen
            shape('78 276 114 270 140 240 190 226 200 256 164 292 110 306', COAL) +
            shape('140 240 190 226 200 256 180 276 158 262', ASH, ['dot', 184, 240, 40]) +
            folds('90 290 158 258 5 118 302 182 262 5') +
            group('glow', '78px 239px', raw('M70 237.5L88 234 89 240 71 243.5Z', SUN)),
        ) +
        // vorderer Haken, tief geführt
        group(
          'arm',
          '118px 290px',
          shape('M52 330C14 330 2 356 14 388C22 402 40 404 58 396C42 392 34 384 34 372C34 358 44 350 62 350Z', INK) +
            shape('M54 332C20 332 8 356 18 384C24 396 38 400 48 397C32 388 26 374 30 362C34 350 46 346 60 347Z', BONE, [
              'dot',
              32,
              352,
              0,
              1.1,
            ]) +
            shape('112 280 142 292 130 328 96 346 66 350 60 330 90 320', SOOT) +
            shape('124 284 142 292 130 328 96 346 88 336 116 316', BONE, ['dot', 128, 304, 50]) +
            line('M86 322L98 344M74 326L84 348', INK, 3.4) +
            line('M48 324L62 356', INK, 8),
        ) +
        // Bodennebel aus Rasterpunkten
        raw('M4 402Q50 372 120 384T236 376T316 402Q160 408 4 402Z', tone(['lit', 0, 378, 0])),
    ),
  };
}

/* ---------- Signalträger: ein Mensch unter einem Maschinenmast ---------- */
function signaltraeger(): FigureDef {
  const p = pen('signaltraeger');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const coat = '106 206 92 280 82 352 98 344 108 362 126 346 144 366 164 348 186 370 206 350 226 360 214 286 200 200';
  /** Laternenscheibe mit Fassung und Lamellen. */
  const lamp = (x: number, y: number, r: number, base: string) =>
    plate(disc(x, y, r), STONE, 3, -2) +
    raw(disc(x, y, r), INK) +
    shape(disc(x, y, r - 4), base, ['dot', x + 1, y - 3, 52, 1.1]) +
    line(
      `M${x - r + 3} ${y - 6}H${x + r - 3}M${x - r + 2} ${y + 3}H${x + r - 2}M${x - r + 5} ${y + 12}H${x + r - 5}`,
      INK,
      2.4,
    );
  return {
    w: 320,
    h: 420,
    svg: done(
      // Wimpel
      group(
        'cloth',
        '204px 60px',
        shape('M206 74C232 66 246 90 274 82L262 94 280 102C250 110 236 90 206 98Z', STONE, ['dot', 240, 84, 0]) +
          shape('M206 104C240 96 258 122 304 108L288 124 306 134C262 142 240 122 206 130Z', BONE, [
            'dot',
            250,
            116,
            10,
            1.2,
          ]) +
          folds('208 124 262 122 4 208 92 250 92 3 210 110 240 110 2'),
      ) +
        // Mast mit Querbalken
        group(
          'body',
          '190px 390px',
          shape('192 26 208 24 214 262 188 264', INK) +
            shape('201 26 207 25 212 262 203 262', BONE, ['dot', 208, 150, 20]) +
            line('M190 150H214M190 172H214M190 194H214', INK, 4) +
            line('M202 112L132 70', INK, 7) +
            line('M203 110L134 69', STONE, 2.4) +
            // schräger Zeigerbalken
            shape('70 92 74 80 270 22 276 34', INK) +
            shape('76 84 270 26 272 30 74 88', BONE) +
            line('M100 82L106 74M124 75L130 67M148 68L154 60M172 61L178 53M226 45L232 37M250 38L256 30', INK, 2.4) +
            line('M74 88V104M270 28V44', INK, 4) +
            lamp(272, 58, 21, ASH) +
            shape('186 52 216 44 220 66 190 74', COAL) +
            shape('200 48 216 44 220 66 204 70', ASH) +
            shape('192 14 210 12 212 28 190 30', ASH) +
            raw(disc(74, 126, 29), INK) +
            plate(disc(74, 126, 29), STONE, 3, -2) +
            raw(disc(74, 126, 29), INK) +
            line(seg(74, 126, 26, 26, -110, 60).split('L')[0], BONE, 3) +
            group('glow', '74px 126px', raw(disc(74, 126, 20), SUN) + line('M52 120H96M50 129H98M54 138H94', INK, 3)),
        ) +
        // Beine
        shape('110 336 156 336 144 372 146 404 76 404 84 392 104 380', SOOT) +
        shape('138 336 156 336 144 372 146 398 130 398 128 370', ASH, ['dot', 142, 356, 60]) +
        shape('176 338 220 330 236 372 262 392 262 404 200 404 202 380', SOOT) +
        shape('204 334 220 330 236 372 262 392 262 398 240 396 222 372', BONE, ['dot', 230, 356, 60]) +
        line('M100 372L146 370M200 374L238 368', INK, 3.4) +
        line('M74 402H147M198 402H263', INK, 4) +
        group(
          'body',
          '160px 390px',
          plate(coat, STONE, 4, -1) +
            shape(coat, COAL) +
            shape('200 200 214 286 226 360 206 350 188 368 184 290 176 214', BONE, ['dot', 208, 270, 62, 1.5]) +
            folds('200 354 194 240 6 150 362 156 240 5 178 360 172 240 5') +
            folds('112 356 124 250 5', STONE) +
            grain(coat) +
            // Traggestell
            shape('176 196 224 190 230 288 184 294', INK) +
            shape('206 192 224 190 230 288 214 290', BONE, ['dot', 222, 220, 50]) +
            line('M182 214H228M184 240H230M186 266H231', INK, 4) +
            // Rumpf und Gurte
            shape('112 194 188 186 194 250 184 292 114 296 102 246', INK) +
            shape('160 188 188 186 194 250 184 292 166 292 174 240', STONE, ['dot', 184, 230, 50]) +
            line('M120 200L172 286M176 192L112 270', ASH, 5) +
            raw('M134 224L154 224 154 246 134 246Z', INK) +
            shape('137 227 151 227 151 243 137 243', BONE) +
            line('M108 286L188 280', ASH, 3) +
            // Schulter
            shape('160 184 196 182 212 212 196 228 168 214', SOOT) +
            shape('176 183 196 182 212 212 204 220 190 200', BONE, ['dot', 200, 196, 50]) +
            // Kopf: breiter Sturmhelm mit Nackenschutz
            shape('112 170 178 168 186 204 150 214 112 204', COAL) +
            shape('156 170 178 168 190 206 166 212', ASH, ['dot', 180, 184, 50]) +
            shape('108 160 160 160 156 194 134 206 114 192', INK) +
            shape('112 166 150 166 146 190 134 200 118 188', STONE, ['dot', 138, 172, 40]) +
            raw('M108 171L146 173 146 179 110 177Z', INK) +
            line('M122 184V194M129 185V197', INK, 2.4) +
            plate('M94 164C98 134 124 120 148 122C176 124 192 146 198 170L146 162Z', STONE, 3, -3) +
            shape('M94 164C98 134 124 120 148 122C176 124 192 146 198 170L146 162Z', INK) +
            shape('M136 124C166 118 190 142 197 168L150 160C156 144 150 132 136 124Z', BONE, [
              'dot',
              174,
              138,
              52,
              1.2,
            ]) +
            shape('M97 162C101 138 120 126 134 125C146 134 150 146 146 159Z', STONE, ['dot', 128, 134, 30]) +
            line('M148 122C156 132 156 148 150 161', INK, 3),
        ) +
        // Arm mit Klappenhebel
        group(
          'arm',
          '118px 206px',
          line('M54 178L84 262', INK, 7) +
            line('M56 178L86 262', BONE, 2) +
            line('M40 186L70 175', INK, 8) +
            line('M42 184L69 174', ASH, 3) +
            shape('106 196 134 198 130 236 98 262 70 252 64 236 92 230', SOOT) +
            shape('118 197 134 198 130 236 98 262 92 254 116 230', BONE, ['dot', 122, 222, 50]) +
            shape('60 224 82 220 90 240 78 254 62 248', INK) +
            shape('70 224 82 221 89 240 79 251', ASH) +
            line('M100 234L112 252', INK, 3),
        ),
    ),
  };
}

/* ---------- Klippenwächter (Elite): Steilküste auf zwei Beinen ---------- */
function klippenwaechter(): FigureDef {
  const p = pen('klippenwaechter');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const rear = '196 52 330 38 392 86 404 196 352 232 226 214 192 140';
  const front = '100 144 178 122 230 152 234 236 178 266 96 246 84 194';
  // Gesteinsschichten: gebrochene waagerechte Fugen
  const strata =
    'M214 84L262 78 268 84 352 74M206 118L240 116 246 110 388 104M222 156L300 146 306 152 398 142M236 190L330 180 336 186 400 178';
  return {
    w: 420,
    h: 480,
    svg: done(
      // Beine: Pfeiler mit Flutlinie
      shape('118 312 206 304 210 368 204 420 218 464 96 464 104 420 110 366', SOOT) +
        shape('172 306 206 304 210 368 204 420 218 462 178 462 176 400', ASH, ['dot', 204, 360, 58, 1.4]) +
        shape('232 308 330 296 336 366 326 418 346 464 226 464 234 416', SOOT) +
        shape('288 300 330 296 336 366 326 418 346 462 300 462 298 390', BONE, ['dot', 322, 360, 58, 1.7]) +
        line('M106 400L150 396 156 402 208 396M234 398L286 392 292 398 332 390', INK, 4) +
        line('M112 350L160 346M236 346L300 338 306 344 334 340', INK, 2.6) +
        shape('96 446 218 446 220 464 92 464', INK) +
        shape('226 446 344 446 348 464 222 464', INK) +
        raw(
          disc(312, 432, 4) + disc(302, 440, 3) + disc(322, 442, 3.5) + disc(196, 436, 3.5) + disc(186, 442, 3),
          INK,
        ) +
        group(
          'body',
          '220px 440px',
          // Rumpf
          shape('120 180 340 168 352 250 326 328 220 346 116 332 104 246', INK) +
            shape('280 172 340 168 352 250 326 328 276 336 292 250', STONE, ['dot', 330, 240, 54, 1.4]) +
            line('M136 276L230 270 236 276 332 262M132 304L226 300 330 290', STONE, 3) +
            line('M196 214V330M206 214V330', STONE, 2) +
            shape('112 316 222 330 336 306 338 330 222 356 112 342', COAL) +
            shape('222 332 336 308 338 330 222 354', ASH, ['dot', 310, 318, 60]) +
            raw('M206 322H240V364H206Z', INK) +
            shape('211 327 235 326 235 359 211 359', BONE, ['dot', 230, 338, 40]) +
            line('M217 336h10M220 343h11M216 350h10', INK, 2.4) +
            grain('120 180 340 168 352 250 326 328 220 346 116 332 104 246') +
            // hinterer Arm
            shape('330 214 396 196 404 268 388 300 344 304 328 262', SOOT) +
            shape('364 204 396 196 404 268 388 300 370 302 376 250', BONE, ['dot', 392, 238, 56, 1.3]) +
            shape('336 296 398 286 408 336 390 364 350 366 332 338', COAL) +
            shape('366 292 398 286 408 336 390 364 372 366 380 330', ASH, ['dot', 396, 316, 50]) +
            line('M340 300L400 290M350 340V364M364 340V366M378 338V366', INK, 3.4),
        ) +
        group(
          'body',
          '220px 440px',
          // hintere Schulterplatte
          plate(rear, STONE, 5, -4) +
            shape(rear, INK) +
            shape('200 56 330 42 388 88 400 194 352 226 330 160 300 96', BONE, ['dot', 356, 118, 50, 2]) +
            shape('200 58 298 98 328 162 348 226 228 210 197 140', STONE, ['dot', 288, 120, 40, 1.7]) +
            line(strata, INK, 3) +
            folds('330 42 304 96 7 388 90 352 104 5 398 170 350 176 6 300 98 262 92 6 330 162 296 172 6') +
            // Seepocken
            raw(disc(368, 196, 5) + disc(380, 188, 3.5) + disc(358, 206, 3.5) + disc(384, 200, 3), INK) +
            // Kopf: Leuchtfeuer in einer Steinfassung
            shape('122 92 196 84 208 160 128 168', INK) +
            shape('176 88 196 86 206 158 184 162', ASH, ['dot', 194, 108, 50]) +
            plate('112 80 154 52 208 66 206 92 114 100', STONE, 4, -3) +
            shape('112 80 154 52 208 66 206 92 114 100', INK) +
            shape('156 55 205 68 203 90 166 93', BONE, ['dot', 194, 74, 50]) +
            shape('116 82 154 56 164 93 117 97', STONE, ['dot', 146, 74, 40]) +
            raw('M118 104L176 98 180 134 124 140Z', INK) +
            '<g class="f-glow" style="transform-origin:150px 119px">' +
            raw('M123 109L172 104 174.5 129 127 134Z', SUN) +
            line('M138 104L141 136M156 102L159 134', INK, 4.5) +
            '</g>' +
            line('M126 146L182 141M128 153L184 148', STONE, 2.4) +
            // vordere Schulterplatte
            plate(front, STONE, 5, -3) +
            shape(front, INK) +
            shape('104 146 178 126 226 154 230 234 180 261 190 188 170 152', BONE, ['dot', 204, 184, 48, 1.7]) +
            shape('104 148 168 154 188 190 178 260 100 242 89 194', STONE, ['dot', 160, 176, 40, 1.6]) +
            line(
              'M94 174L138 168 144 174 226 162M90 204L150 200 156 194 230 190M96 230L172 228 178 234 230 220',
              INK,
              3,
            ) +
            folds('178 126 170 152 6 226 156 194 170 5') +
            grain(rear),
        ) +
        // Ankerarm
        group(
          'arm',
          '140px 240px',
          // Anker
          line(disc(52, 138, 15), INK, 12) +
            line(disc(52, 138, 15), ASH, 5) +
            line('M58 124A15 15 0 0 1 66 142', BONE, 5) +
            shape('40 156 64 156 68 442 36 442', INK) +
            shape('54 158 62 158 64 432 55 432', BONE, ['dot', 62, 330, 20, 1.2]) +
            shape('42 158 54 158 55 432 40 432', STONE) +
            shape('4 184 8 170 98 178 98 194', INK) +
            shape('9 174 95 182 95 187 8 180', BONE) +
            shape(
              'M0 346L30 366 22 382C28 404 38 414 52 418C68 414 80 404 88 382L78 366 112 344 112 402 100 394C92 432 74 456 52 463C30 456 14 432 6 394L0 402Z',
              INK,
            ) +
            shape('M52 424C72 421 88 408 95 382L87 368 107 353 107 392 97 385C90 426 72 448 52 456Z', BONE, [
              'dot',
              90,
              406,
              50,
              1.3,
            ]) +
            shape('M52 424C34 421 22 408 15 382L22 369 4 356 4 392 10 385C16 426 34 448 52 456Z', STONE, [
              'dot',
              34,
              408,
              30,
            ]) +
            line('M36 434L40 446M68 436L64 448', INK, 3) +
            // Arm und Faust
            shape('106 236 176 252 168 304 112 330 80 314 84 282 110 278', SOOT) +
            shape('146 246 176 252 168 304 112 330 104 318 142 292', ASH, ['dot', 166, 276, 50, 1.2]) +
            line('M112 276L128 322M100 280L112 328', INK, 4) +
            shape('30 272 84 264 96 306 82 332 38 334 24 308', INK) +
            shape('62 270 82 267 92 306 80 328 64 329 72 302', BONE, ['dot', 86, 292, 50]) +
            shape('33 275 60 271 68 302 60 329 40 330 28 308', STONE) +
            line('M28 288H72M27 303H74M34 317H70', INK, 3.4),
        ),
    ),
  };
}

/* ---------- Schildkommandant (Boss): Symmetrie als Drohung ---------- */
function schildkommandant(): FigureDef {
  const p = pen('schildkommandant');
  const { shape, line, folds, grain, group, plate, raw, done } = p;
  const cx = 240;
  const cy = 212;
  /** Spiegelt eine Zeichnung an der Mittelachse. */
  const mirror = (body: string) => `<g transform="matrix(-1 0 0 1 480 0)">${body}</g>`;
  // Schildring: zwölf Segmente, abwechselnd hoch und flach; das oberste bleibt dunkel für den Kamm
  const ring = Array.from({ length: 11 }, (_, i) => {
    const a = i * 30 - 75;
    return seg(cx, cy, i % 2 ? 140 : 148, i % 2 ? 198 : 187, a + 1.5, a + 28.5);
  }).join('');
  const notches = Array.from({ length: 12 }, (_, i) => {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const at = (r: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    return i % 2 ? `M${at(156)}L${at(176)}` : `M${at(150)}L${at(166)}M${at(174)}L${at(188)}`;
  }).join('');
  const cape =
    '150 188 122 290 92 420 70 496 98 486 116 504 146 484 170 504 200 486 240 500 280 486 310 504 334 484 364 504 382 486 410 496 388 420 358 290 330 188';
  const sleeve =
    shape('320 238 366 236 372 264 330 304 270 294 264 272 312 256', INK) +
    shape('324 240 362 240 368 261 330 262', SOOT) +
    shape('312 260 330 266 362 266 328 300 272 291 268 275', STONE, ['dot', 316, 274, 20]) +
    line('M330 262L366 258M296 266L300 298M280 270L284 294', INK, 3);
  return {
    w: 480,
    h: 520,
    svg: done(
      group(
        'float',
        `${cx}px ${cy}px`,
        line(disc(cx + 3, cy - 3, 197), STONE, 5) +
          line(disc(cx, cy, 167), INK, 66) +
          line('M240 80V130M126 98L166 138M354 98L314 138', INK, 9) +
          line('M242 80V130M128 98L168 138M356 98L316 138', ASH, 2) +
          shape(ring, BONE, ['dot', cx - 34, cy - 8, 40, 2.6]) +
          raw(seg(cx, cy, 140, 198, -103.5, -76.5), SOOT) +
          line(notches, INK, 5) +
          line(disc(cx, cy, 121), INK, 6) +
          line(disc(cx, cy, 121), ASH, 2, 'stroke-dasharray="26 7"'),
      ) +
        group(
          'cloth',
          '240px 190px',
          plate(cape, STONE, 4, -2) +
            shape(cape, INK) +
            shape('330 188 358 290 388 420 410 496 382 486 364 504 340 488 330 400 306 260', BONE, [
              'dot',
              366,
              360,
              62,
              1.9,
            ]) +
            shape('150 188 122 290 92 420 70 496 98 486 116 504 134 492 146 400 172 260', STONE, [
              'dot',
              136,
              330,
              40,
              1.8,
            ]) +
            folds('402 490 352 270 9 372 496 336 260 8 340 486 322 290 7 88 486 134 300 7 118 498 154 280 7') +
            folds('150 482 172 320 5 206 484 212 340 4 274 484 268 340 4 318 496 304 330 4', STONE) +
            grain(cape),
        ) +
        // Beinpanzer
        shape('186 372 232 372 230 440 236 504 168 504 180 470 182 430', SOOT) +
        shape('186 372 198 372 194 440 184 498 170 502 180 470 182 430', STONE) +
        shape('248 372 294 372 298 430 300 470 312 504 244 504 250 440', SOOT) +
        shape('280 374 294 372 298 430 300 470 312 498 292 498 286 440', ASH, ['dot', 296, 420, 56]) +
        line('M182 432H231M249 432H298M180 462H232M249 462H300', INK, 4) +
        line('M166 502H237M243 502H313', INK, 4) +
        group(
          'body',
          '240px 490px',
          // Rumpf
          shape('172 178 308 178 316 260 300 388 240 404 180 388 164 260', INK) +
            shape('272 182 308 178 316 260 300 388 262 398 284 280', STONE, ['dot', 304, 260, 50, 1.3]) +
            shape('196 300 240 310 284 300 280 462 240 484 200 462', INK) +
            line('M200 306L204 458M280 306L276 458', ASH, 2.6) +
            line('M262 420h12M262 430h9M264 440h12M206 420h12M209 430h9M204 440h12', ASH, 3) +
            line('M178 300L240 312 302 300M176 312L240 324 304 312', ASH, 3) +
            line('M190 226L240 240 290 226M186 250L240 264 294 250', STONE, 3) +
            grain('172 178 308 178 316 260 300 388 240 404 180 388 164 260') +
            // Schulterplatten: gestufte Bögen
            mirror(
              shape('M296 214C294 176 318 156 350 162C384 170 396 200 392 236L352 244Z', INK) +
                shape('M300 210C298 180 320 162 348 166C378 174 390 200 388 230L352 238Z', STONE, [
                  'dot',
                  344,
                  190,
                  -40,
                  1.4,
                ]) +
                line('M312 210C314 192 330 178 348 180C366 184 376 204 374 232', INK, 3),
            ) +
            plate('M296 214C294 176 318 156 350 162C384 170 396 200 392 236L352 244Z', STONE, 4, -3) +
            shape('M296 214C294 176 318 156 350 162C384 170 396 200 392 236L352 244Z', INK) +
            shape('M300 210C298 180 320 162 348 166C378 174 390 200 388 230L352 238Z', BONE, [
              'dot',
              350,
              184,
              50,
              1.6,
            ]) +
            line('M312 210C314 192 330 178 348 180C366 184 376 204 374 232', INK, 3) +
            // Kragen
            shape('190 178 206 140 274 140 290 178 262 206 240 214 218 206', COAL) +
            shape('240 170 274 140 290 178 262 206 240 214', ASH, ['dot', 272, 166, 46]) +
            // Kamm: symmetrische Orgelpfeifen
            shape('236 14 244 14 262 20 276 34 290 54 292 100 188 100 190 54 204 34 218 20', INK) +
            shape('M241 18L251 20V96H241ZM254 24L264 28V96H254ZM267 34L276 40V96H267ZM279 50L287 58V96H279Z', BONE, [
              'dot',
              262,
              54,
              24,
              1.3,
            ]) +
            mirror(
              raw('M241 18L251 20V96H241ZM254 24L264 28V96H254ZM267 34L276 40V96H267ZM279 50L287 58V96H279Z', ASH),
            ) +
            // Maske
            shape('200 96 280 96 278 142 262 176 240 192 218 176 202 142', INK) +
            shape('240 100 276 100 274 142 259 173 240 187', BONE, ['dot', 266, 126, 50, 1.2]) +
            shape('204 100 240 100 240 187 221 173 206 142', STONE, ['dot', 232, 112, 34, 1.1]) +
            shape('194 88 286 88 288 102 240 108 192 102', INK) +
            shape('240 91 284 91 285 100 240 105', BONE) +
            shape('196 91 240 91 240 105 195 100', ASH) +
            raw('M226 112L231 113 230 158 226 150ZM254 112L249 113 250 158 254 150Z', INK) +
            line('M240 106V186M214 116V138M266 116V138', INK, 2.6),
        ) +
        // Richtschwert vor der Mittelachse
        group(
          'arm',
          '240px 280px',
          shape('218 296 262 296 266 478 240 508 214 478', INK) +
            shape('240 300 258 300 261 476 240 501', BONE, ['dot', 256, 410, 34, 1.3]) +
            shape('222 300 240 300 240 501 219 476', ASH, ['dot', 236, 380, 34, 1.3]) +
            raw('M236 330H244V440L240 448 236 440Z', INK) +
            shape('176 286 304 286 312 302 240 312 168 302', INK) +
            shape('240 290 302 290 306 299 240 307', BONE) +
            shape('178 290 240 290 240 307 174 299', STONE) +
            mirror(sleeve) +
            sleeve +
            shape('344 240 362 240 368 261 348 262', BONE, ['dot', 358, 246, 54]) +
            shape('330 266 362 266 340 290 318 296 304 296', BONE, ['dot', 346, 274, 50]) +
            shape('202 258 240 254 278 258 288 278 272 298 240 300 208 298 192 278', INK) +
            shape('206 260 237 258 237 294 212 294 198 278', ASH, ['dot', 230, 262, 40]) +
            shape('243 258 274 260 282 278 268 294 243 294', BONE, ['dot', 268, 270, 40]) +
            line('M204 270H237M201 282H237M243 270H277M243 282H278', INK, 3) +
            raw(disc(240, 246, 21), INK) +
            line(disc(240, 246, 17.5), BONE, 2.6) +
            group('glow', '240px 246px', raw(disc(240, 246, 12), SUN)),
        ),
    ),
  };
}

export const marenFigures: Record<string, FigureDef> = {
  hofgardist: hofgardist(),
  pikenier: pikenier(),
  nebellaeufer: nebellaeufer(),
  signaltraeger: signaltraeger(),
  klippenwaechter: klippenwaechter(),
  schildkommandant: schildkommandant(),
};
