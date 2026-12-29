/**
 * Symbolsatz im Schablonen- und Holzschnittstil.
 *
 * Alle Symbole: Fläche statt Linie, viewBox 0 0 64 64, Farbe über currentColor.
 * Höchstens ein kleiner Teil je Symbol nutzt die Akzentfarbe `--acc`.
 * Aussparungen sind mindestens 4 Einheiten breit, damit sie bei 24 px offen bleiben.
 */

import { p7Icons } from './p7-icons';
import { p31Icons } from './p31-icons';
import { skillById } from '../../content/heroes';
import type { Effect } from '../../core/types';

const ACC = 'var(--acc, currentColor)';

/** Fläche; Teilpfade innerhalb einer Fläche stanzen Löcher (evenodd). */
const p = (d: string, fill = ''): string => `<path fill-rule="evenodd"${fill && ` fill="${fill}"`} d="${d}"/>`;
/** Balken: breite Linie mit stumpfen Enden. */
const l = (d: string, w = 6, color = 'currentColor'): string =>
  `<path fill="none" stroke="${color}" stroke-width="${w}" stroke-miterlimit="8" d="${d}"/>`;
const c = (x: number, y: number, r: number, fill = ''): string =>
  `<circle${fill && ` fill="${fill}"`} cx="${x}" cy="${y}" r="${r}"/>`;
const ring = (x: number, y: number, r: number, w = 6, color = 'currentColor'): string =>
  `<circle fill="none" stroke="${color}" stroke-width="${w}" cx="${x}" cy="${y}" r="${r}"/>`;
const turn = (deg: number, s: string, x = 32, y = 32): string => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;
/** Kreis als Teilpfad, zum Stanzen. */
const hole = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** Zeichnung aus dem 24er-Raster von James (Paket P5), Linien kräftiger für kleine Größen. */
const line24 = (bone: string, sun: string): string =>
  `<g transform="scale(2.667)" fill="none" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"><g stroke="currentColor">${bone}</g><g stroke="${ACC}">${sun}</g></g>`;
const d = (path: string): string => `<path d="${path}"/>`;

const speaker = p('M5 23H16L32 9V55L16 41H5Z');

const drawings: Record<string, string> = {
  cloneHit: l('M12 42L30 12L37 19L19 49ZM35 45L53 15L60 22L42 52',4,ACC),
  stun: p('M32 3L38 23L59 16L45 33L60 48L39 45L32 62L25 45L4 48L19 33L5 16L26 23Z',ACC),
  sleep: l('M7 16H27L7 36H27M32 27H55L32 51H55',5,ACC),
  controlWard: l('M32 6L53 14V32Q53 49 32 59Q11 49 11 32V14Z M21 33L29 41L44 24',4,ACC),
  storedEnergy: p('M36 3L13 34H30L26 61L51 25H33Z',ACC),
  shareLife: l('M7 22Q7 7 22 7Q32 7 32 18Q32 7 42 7Q57 7 57 22Q57 36 32 56Q7 36 7 22Z M14 30H48',4,ACC),
  flight: p('M2 12L27 19L32 39L37 19L62 12L53 32L38 44L32 57L26 44L11 32Z') + p('M25 14L32 3L39 14L32 25Z', ACC),
  cloak: p('M32 4L46 14L42 25L55 55H9L22 25L18 14ZM32 15L25 22L32 29L39 22Z') + l('M5 43H16M48 43H59', 4, ACC),
  ...p7Icons,
  ...p31Icons,
  schutzfuge: p7Icons['rel_schutzfuge']!,
  tropfenfaenger: p7Icons['rel_tropfenfaenger']!,
  aetzschluessel: p7Icons['rel_aetzschluessel']!,
  eidring: p7Icons['rel_eidring']!,
  brace: p7Icons['kael_standhalten']!,
  counter: p('M4 26H34V13L60 32L34 51V38H4Z', ACC),
  omen: p7Icons['veyr_vorahnung']!,
  bag: p('M19 5L26 9L32 4L38 9L45 5L40 19H24ZM22 29H42C54 37 60 47 56 60H8C4 47 10 37 22 29Z') + p('M20 21H44V27H20Z', ACC),
  // ------------------------------------------------------------ Fähigkeiten
  kael_breach:
    p('M7 14L28 7L24 20L33 31L25 41L29 58C14 51 7 41 7 27Z') +
    p('M39 7L57 14V27C57 40 51 50 38 57L34 43L42 31L33 20Z') +
    p('M28 0L36 0L33.5 14L29.5 14Z', ACC),
  kael_cover:
    p('M32 2L57 11V30C57 46 47 56 32 62C17 56 7 46 7 30V11ZM32 10L14.5 16.3V30C14.5 41.5 21 49 32 54C43 49 49.5 41.5 49.5 30V16.3Z') +
    p('M29.5 15.5V29H19V19.3ZM34.5 15.5L45 19.3V29H34.5ZM19 34H29.5V47.5C23 44 19.5 40 19 34ZM45 34H34.5V47.5C41 44 44.5 40 45 34Z') +
    p('M32 23.5L40 31.5L32 39.5L24 31.5Z', ACC),
  kael_bastion:
    p('M4 58V33A28 28 0 0 1 60 33V58H48.5V33A16.5 16.5 0 0 0 15.5 33V58Z') +
    c(25.6, 36, 4.6, ACC) + c(38.4, 36, 4.6, ACC) +
    p('M20 58V48A5.6 5.6 0 0 1 30 45.4V58ZM34 58V45.4A5.6 5.6 0 0 1 44 48V58Z', ACC),
  nyra_cut:
    p('M5 59C28 50 45 32 54 3C62 34 41 58 5 59Z') +
    p('M8 45C22 37 33 25 39 9C39 26 27 41 8 45Z', ACC),
  nyra_trail:
    ring(45, 19, 13.5, 6) + c(45, 19, 4.3, ACC) +
    p('M37.5 26.5L29.5 45L12.5 51.5L19 34.5ZM26 34L23 41L30 38Z') + p('M7.5 51.5L12.5 56.5L7 62L2 57Z'),
  nyra_flurry:
    [0, 120, 240].map((a) => turn(a, p('M27 25C25 11 36 1 56 3C46 9 42 17 41.5 28L34 24.5Z'))).join('') + c(32, 32, 4.6, ACC),
  veyr_fragment:
    p('M59 4L55 27L33 41L23 31L37 9Z') +
    p('M4 26L17 33L15 39ZM25 47L31 49L38 60ZM5 43L14 44L15 49Z') +
    p('M21 36L28 43L6 58Z', ACC),
  veyr_disrupt:
    l('M3 38C8 12 18 12 24 32', 8) + l('M40 32C46 52 56 52 61 26', 8) +
    p('M39 5L44 9L25 59L20 55Z', ACC),
  veyr_redirect:
    l('M4 48H22C35 48 41 42 41 31V25', 9) + p('M41 3L60 27H22Z') +
    p('M53 43L61 51L53 59L45 51Z', ACC),
  sera_pulse:
    c(32, 32, 7, ACC) + ring(32, 32, 16, 6.5) +
    l('M12.9 12.9A27 27 0 0 1 51.1 12.9M51.1 51.1A27 27 0 0 1 12.9 51.1', 6),
  sera_clean:
    p('M32 2C43 17 54 27 54 39.5A22 22 0 0 1 10 39.5C10 27 21 17 32 2ZM32 21L18.5 26.5V37C18.5 45.5 24 50.5 32 54C40 50.5 45.5 45.5 45.5 37V26.5Z') +
    p('M32 27.5L40 31V37C40 42.5 37 45.5 32 48Z', ACC),
  sera_reserve:
    p('M23 3H41V12H23ZM26 16H38V22L53 31V55A5 5 0 0 1 48 60H16A5 5 0 0 1 11 55V31L26 22ZM27 32V38.5H20.5V48.5H27V55H37V48.5H43.5V38.5H37V32Z') +
    p('M29.5 35H34.5V41H41V46H34.5V52H29.5V46H23V41H29.5Z', ACC),

  // ------------------------------------------------------------ Absichten
  attack:
    p('M59 5L56 21L30 47L17 34L43 8Z') + p('M12 35L29 52L24 57L7 40Z') + p('M12 47L17 52L9 60L4 55Z', ACC),
  sweep:
    p('M2 37C6 10 40 -4 59 20L63 14V36L42 31L50 26C36 12 16 18 12 38Z') +
    p('M12 45L19 52L12 59L5 52ZM32 40L39 47L32 54L25 47ZM52 45L59 52L52 59L45 52Z', ACC),
  block: p('M32 4L56 12V30C56 45 46.5 54 32 60C17.5 54 8 45 8 30V12ZM17 25V31H47V25Z'),
  guard:
    p('M21 14L39 20V35C39 46 32 53 21 58C10 53 3 46 3 35V20Z') +
    p(hole(49, 14, 8), ACC) + p('M42 26H55A6 6 0 0 1 61 32V56H40C44 50 45 43 45 36V28Z', ACC),
  mend:
    p('M6 39H58C56 53 46 60 32 60S8 53 6 39Z') + p('M30 34C14 34 8 24 8 7C24 7 30 18 30 34Z') + p('M35 34C35 21 41 14 57 14C57 28 49 34 35 34Z', ACC),
  buff:
    p('M32 3L54 23V34L32 14L10 34V23Z', ACC) + p('M32 21L54 41V52L32 32L10 52V41Z') + p('M32 39L54 59V61H43L32 50L21 61H10V59Z'),
  charge:
    p('M32 23L41 32L32 41L23 32Z', ACC) +
    p('M22 3H42L32 18ZM61 22V42L46 32ZM42 61H22L32 46ZM3 42V22L18 32Z'),
  rest: p(hole(32, 32, 28) + 'M20 19V45H28V19ZM36 19V45H44V19Z'),

  // ------------------------------------------------------------ Zustände
  marked:
    ring(32, 32, 18.5, 6.5) + p('M29 2H35V21H29ZM29 43H35V62H29ZM2 29H21V35H2ZM43 29H62V35H43Z') + c(32, 32, 4.6, ACC),
  wound:
    p('M24 3C22 22 16 36 4 48C5 30 11 15 24 3ZM43 6C41 28 32 45 15 59C18 37 27 19 43 6ZM60 11C59 20 56 27 51.5 33C47 35 42 41 40 47L34 52C38 34 46 21 60 11Z') +
    p('M53 38C57 44 60 47 60 51.5A7.2 7.2 0 0 1 45.6 51.5C45.6 47 49 44 53 38Z', ACC),
  jam:
    p('M39 1L23.5 19.1L47 34.3L56 25L37.5 25L48 1ZM15.3 28.6L9 36L26.5 36L19 63L38.2 43.3Z') +
    p('M5.4 11.9L61.4 47.9L58.6 52.1L2.6 16.1Z', ACC),
  strength: p('M32 4L58 32H43V44H21V32H6Z') + p('M21 50H43V59H21Z', ACC),
  storm:
    p('M3 47C8 22 28 6 46 12C60 17 61 36 47 37C38 37.5 34 30 38 23C27 23 18 32 17 47Z') +
    p('M3 53H61V59H3Z') + p('M31 41H37V47H31ZM43 43H48V48H43ZM54 41H59V46H54Z', ACC),
  shift_steel:
    p(`M14 6H50L60 16V48L50 58H14L4 48V16Z${hole(16, 18, 4)}${hole(48, 18, 4)}${hole(16, 46, 4)}${hole(48, 46, 4)}M24 24V40H40V24Z`) +
    p('M28 28H36V36H28Z', ACC),
  shift_fire:
    p('M6 3H58V11H6Z') +
    p('M34 14C36 24 52 30 52 44A20 17 0 0 1 12 44C12 36 17 33 19 25C23 28 25 31 25 34C31 29 34 22 34 14ZM33 34C32 40 23 42 23 49A9.5 8 0 0 0 42 49C42 43 35 41 33 34Z') +
    c(32.5, 49.5, 4, ACC),

  summon: c(23, 17, 11) + p('M4 57C4 41 11 33 23 33S42 41 42 57Z') + p('M46 13H53V22H62V29H53V38H46V29H37V22H46Z', ACC),
  // Ein halber Schild gibt ab, ein Pfeil trägt es weiter. Beim späteren Block zählt ein Zeiger die Runde.
  transferBlock: p('M22 6L38 12V26H28V36H36C33 46 29 52 22 56C10 50 5 41 5 29V12Z') + p('M34 27H45V18L61 31L45 44V35H34Z', ACC),
  corrode: p('M32 4L51 34Q57 54 32 58Q7 54 13 34Z', ACC) + l('M22 40L42 40M25 47L39 47', 4),
  renew: p('M32 56V24Q10 10 8 24Q10 43 32 40Q54 37 56 10Q32 10 32 32Z', ACC),
  seedHeal: p('M31 55V31Q12 32 9 15Q29 11 33 27Q37 12 55 9Q56 28 36 33V55Z', ACC) + p('M42 37H49V43H55V50H49V56H42V50H36V43H42Z'),
  // Arm greift nach dem Pfeil, Schild hält ihn, Tropfen wandert zurück.
  intercept: p('M4 26H26V18L42 32L26 46V38H4Z', ACC) + p('M44 8L60 14V34C60 46 54 53 44 58V48C50 44 51 40 51 33V20L44 17Z'),
  stand: p('M32 4L54 12V30C54 44 46 54 32 60C18 54 10 44 10 30V12ZM32 14L19 19V30C19 39 24 46 32 50Z') + p('M38 22H46V42H38Z', ACC),
  recoil: p('M32 8C44 24 52 32 52 42A20 18 0 0 1 12 42C12 32 20 24 32 8Z') + p('M20 38H44V46H20Z', ACC),
  drain: p('M6 8L22 14L18 30ZM58 8L42 14L46 30Z') + p('M32 22C40 34 46 39 46 47A14 13 0 0 1 18 47C18 39 24 34 32 22Z', ACC),
  trail: c(18, 46, 9) + c(40, 28, 7) + c(55, 12, 5) + p('M6 24L12 18L18 24L12 30ZM28 54L34 48L40 54L34 60Z', ACC),
  salvage: p('M8 30H56L50 58H14ZM17 38L20 50H44L47 38Z') + p('M32 4C37 11 40 15 40 19A8 8 0 0 1 24 19C24 15 27 11 32 4Z', ACC),
  debt: p('M36 3L12 35H28L22 61L48 27H32Z') + p('M42 44H62V52H42Z', ACC),
  lost: p('M32 6C44 22 52 31 52 41A20 18 0 0 1 12 41C12 31 20 22 32 6ZM32 20C25 29 20 35 20 41A12 11 0 0 0 44 41C44 35 39 29 32 20Z') + p('M29 32H35V40H42V46H29Z', ACC),
  command: line24(d('M4 4h13v16H4zM8 9h5M8 13h3'), d('M20 7v7M20 18h.01')),
  gauge: p('M10 6H18V50H46V6H54V58H10Z') + p('M22 34H42V46H22ZM22 22H42V29H22Z', ACC),
  cracked: p('M32 4L56 12V30C56 45 46.500 54 32 60C17.500 54 8 45 8 30V12ZM35 10L26 27L36 34L27 54L45 32L35 26Z'),
  power: p('M32 3L46 26L60 32L46 38L32 61L18 38L4 32L18 26Z') + p('M35 17L24 34H31L28 47L41 29H33Z', ACC),
  shield: ring(32, 32, 25, 7) + ring(32, 32, 10, 6, ACC),
  held: p('M32 5C43 20 51 30 51 41A19 18 0 0 1 13 41C13 30 21 20 32 5Z') + p('M24 34H29V48H24ZM35 34H40V48H35Z', ACC),
  guarded: p('M4 26H26V18L42 32L26 46V38H4Z', ACC) + p('M44 8L60 14V34C60 46 54 53 44 58V48C50 44 51 40 51 33V20L44 17Z'),
  rally: p('M6 38L32 10L58 38L49 47L32 29L15 47Z', ACC),
  nextBlock: p('M28 4L51 12V24A19 19 0 0 0 27 55C12 48 5 40 5 28V12Z') + ring(43, 43, 13, 6, ACC) + l('M43 35V44H50', 5, ACC),
  multiply: c(13, 32, 10) + l('M25 27L38 19M25 37L38 45', 5) + c(49, 15, 10, ACC) + c(49, 49, 10, ACC),
  hypnosis: l('M32 32a4.5 4.5 0 0 1 9 0a9.5 9.5 0 0 1 -19 0a14.5 14.5 0 0 1 29 0a19.5 19.5 0 0 1 -39 0a24.5 24.5 0 0 1 49 0', 5) + c(32, 32, 4.5, ACC),
  phase: line24(d('M12 2.5 20 6v6c0 4.5-3 7.7-8 9.5C7 19.7 4 16.5 4 12V6z'), d('M7.5 9.5h9M7.5 14.5h9')),
  tracks: line24(d('M2.5 12s3.7-6 9.5-6 9.5 6 9.5 6-3.7 6-9.5 6-9.5-6-9.5-6z'), d('m12 9.5 2.5 2.5-2.5 2.5L9.500 12z')),
  tempo: line24(d('M2.5 19h19M4 14.500c1.700-1.600 3.400-1.600 5 0s3.400 1.600 5 0 3.400-1.600 6 0'), d('M5 8.500 7 6l2 2.500m2 0L13 5l2 3.500m2 0 2-2.500 2 2.500')),
  bounty: line24(d('M12 2.800c-2.700 4-6.500 7.700-6.500 11.600a6.500 6.500 0 0 0 13 0C18.500 10.500 14.700 6.800 12 2.800z'), d('M9 15h6')),
  order: line24(d('M3 5h18v14H3zM7 10h4M7 14h4'), d('M16 8.500v4M16 16h.01')),
  plate: p('M18 5H46L60 30L46 59H18L4 30ZM23 13L13 30L23 51H29L35 35L27 29L33 13ZM41 13L36 26L44 32L38 51H41L51 30Z'),
  flee: p('M4 26H34V13L60 32L34 51V38H4Z') + p('M4 46H20V53H4ZM4 11H20V18H4Z', ACC),
  oath: ring(22, 32, 14, 7) + ring(43, 32, 14, 7, ACC),

  // ------------------------------------------------------------ Kartenpunkte
  node_battle:
    p('M5 4L17 7.5L47 37.5L38.5 46L8.5 16ZM51.5 32.5L56 37L38 55L33.5 50.5ZM50 46L60 56L56 60L46 50Z') +
    p('M20.5 34L17 37.5L25.5 46L29 42.5ZM59 4L47 7.5L34 20.5L42.5 29L55.5 16ZM12.5 32.5L8 37L26 55L30.5 50.5Z') + p('M14 46L4 56L8 60L18 50Z', ACC),
  node_elite:
    p('M21 27C8 25 1 15 4 2C9 11 17 15 27 16ZM43 27C56 25 63 15 60 2C55 11 47 15 37 16Z') +
    p('M12 30L24 31L32 37L40 31L52 30L49 47L32 62L15 47ZM19 37L20 43L28 46L29 42ZM45 37L44 43L36 46L35 42Z') +
    p('M32 6L38 18L32 31L26 18Z', ACC),
  node_rest:
    p('M29 3H35V9L62 53V58H46L32 31L18 58H2V53L29 9Z') + p('M32 41C36 46 38 49 38 52A6 6 0 0 1 26 52C26 49 28 46 32 41Z', ACC),
  node_event: l('M16 27V9H48V31H32V42', 9) + p('M32 47L39.5 54.5L32 62L24.5 54.5Z', ACC),
  node_shop:
    p('M4 36V27A27 22 0 0 1 20 8V36ZM25 6.5A40 40 0 0 1 39 6.5V36H25ZM44 8A27 22 0 0 1 60 27V36ZM2 40.5H62V46.5H2Z') +
    p(`${hole(16, 54.5, 7)}${hole(48, 54.5, 7)}`) + p('M27 50H37V60H27Z', ACC),
  node_boss:
    p('M28.1 9.3L32 0L35.9 9.3ZM40 10.4L47 6L46.7 14.3ZM49.7 17.3L58 17L53.6 24ZM54.7 28.1L64 32L54.7 35.9ZM53.6 40L58 47L49.7 46.7ZM46.7 49.7L47 58L40 53.6ZM35.9 54.7L32 64L28.1 54.7ZM24 53.6L17 58L17.3 49.7ZM14.3 46.7L6 47L10.4 40ZM9.3 35.9L0 32L9.3 28.1ZM10.4 24L6 17L14.3 17.3ZM17.3 14.3L17 6L24 10.4Z') +
    p('M12.5 29A19.5 19.5 0 0 1 51.5 29L45.5 37L38.7 29.5L32 37L25.3 29.5L18.5 37ZM32 14.5L37.5 21L32 27.5L26.5 21Z') +
    p('M13 36.5L18.5 43L25.3 35.5L32 43L38.7 35.5L45.5 43L51 36.5A19.5 19.5 0 0 1 13 36.5Z') + p('M32 17.5L35 21L32 24.5L29 21Z', ACC),

  // ------------------------------------------------------------ Oberfläche
  energy:
    p('M29.5 2V27H9ZM9 32H29.5V62ZM34.5 32H55L34.5 62Z') + p('M34.5 2L55 27H34.5Z', ACC),
  water: p('M32 2C43 17 54 27 54 39.5A22 22 0 0 1 10 39.5C10 27 21 17 32 2ZM18 39A14 14 0 0 0 31 53V47.5A8.5 8.5 0 0 1 23.5 39Z'),
  heart:
    p('M32 60L4 32V17L15 6H25L32 13L39 6H49L60 17V32Z'),
  relic:
    p('M14 9H50L60 26H4ZM4 31H25V41H39V31H60V56H4Z') + p('M29 27H35V37H29Z', ACC),
  menu: p('M6 11H58V19H6ZM6 28H58V36H6ZM6 45H40V53H6Z'),
  sound_on: speaker + l('M39 21A15 15 0 0 1 39 43M46 11A28 28 0 0 1 46 53', 6),
  sound_off: speaker + l('M40 23L58 41M58 23L40 41', 6.5),
  speed: p('M4 9L31 32L4 55ZM33 9L60 32L33 55Z'),
  close: p('M14 6L32 24L50 6L58 14L40 32L58 50L50 58L32 40L14 58L6 50L24 32L6 14Z'),
  check: p('M52 9L60 17L26 53L4 32L12 24L26 37Z'),
  arrow: p('M34 6L61 32L34 58V41H4V23H34Z'),
  info: p(`${hole(32, 32, 28)}M27 27V49H37V27Z${hole(32, 18.5, 5)}`),
  skull_free_ko:
    c(11, 41, 7) + p('M20 34L37 31L46 41L60 44V50H43L34 43L35 50H20Z') + p('M3 55H61V60H3Z') +
    p('M22 8H28V22H22ZM36 5H42V20H36ZM8 13H14V25H8Z', ACC),
  lock:
    p('M9 28H55V60H9ZM28 40V51H36V40Z') + l('M18 28V20A14 14 0 0 1 46 20V28', 7.5),
  hourglass:
    p('M8 3H56V11H8ZM8 53H56V61H8Z') + p('M13 15H51V20L36.5 32L51 44V49H13V44L27.5 32L13 20ZM32 36L20 47H44Z') + p('M32 39.5L39 46H25Z', ACC),

  // ------------------------------------------------------------ Relikte
  windkompass:
    l('M15 21.5A21 21 0 1 1 15 46.5', 6.5) + p('M27 2H37V11H27Z') +
    p('M1 26H19V31H1ZM6 36H19V41H6Z') +
    p('M45 21L37 38L28 30Z', ACC) + p('M21 47L28 30L37 38Z'),
  schulterplatte:
    p('M5 35L10 16L23 4H41L54 16L59 35L43 29H21ZM32 6L42 17L32 28L22 17Z') + p('M8 41L21.5 34.5H42.5L56 41L52.5 50L41 44.5H23L11.5 50Z') +
    p('M14 55L24 50H40L50 55L46 62.5L38 59H26L18 62.5Z') + p('M32 10.5L38 17L32 23.5L26 17Z', ACC),
  korallfaden:
    p('M3 6H35V14H3ZM3 50H35V58H3Z') + p('M7 18H31V23L7 28ZM7 33L31 28V34L7 39ZM7 44L31 39V46H7Z') +
    l('M35 54H47V29M47 41L58 32V22M47 33L38 25V17M47 30V8', 5.5, ACC),
  messlinse:
    ring(26, 26, 20.5, 6.5) + p('M39 46L46 39L61 54L54 61Z') +
    p('M13 24H20V28H13ZM32 24H39V28H32ZM24 13H28V20H24ZM24 32H28V39H24Z') + c(26, 26, 3.6, ACC),
  tiefenflasche:
    p('M21 2H43V10H21Z') +
    p('M24 14H40V25C50 29 55 35 55 42.5A23 20 0 0 1 9 42.5C9 35 14 29 24 25ZM30 19V29.5C20 32 15 37 15 42.5A17 14 0 0 0 49 42.5C49 37 44 32 34 29.5V19Z') +
    p('M19 41C25 37 29 45 35 41.5C39 39.2 42 39.5 45 41.5C45 48.5 39 52.5 32 52.5C25 52.5 19 48.5 19 41Z', ACC),
  salzkristall:
    p('M3 18L20.5 27V48L3 39ZM43 18V26L32 32V46L25.5 48.5V27Z') + p('M23 4L41 13L23 22L5 13Z', ACC) +
    p('M47 30L61 37L47 44L33 37ZM31 42L44.5 49V61L31 54ZM63 42V54L49.5 61V49Z'),
  resonanzkern:
    p('M32 9L50 19.5V44.5L32 55L14 44.5V19.5ZM32 16.5L20.5 23V41L32 47.5L43.5 41V23Z') +
    p('M32 23L39 27.5V36.5L32 41L25 36.5V27.5Z', ACC) +
    l('M8 17C2 26 2 38 8 47M56 17C62 26 62 38 56 47', 5),
  sturmmantel:
    p('M26 2C39 2 45 11 44 22C46 33 53 41 63 44C58 48 53 49.5 48 49C51 54 55 57 60 59C46 63 36 59 30 51C30 55 28.5 59 26 62C15 60 7 52 4 41C9 36 11 30 11 22C10 10 15 2 26 2ZM19 20C19 27.5 23 32 28 32C33.5 32 37 27 37 20C37 13.5 33 10 28 10C23 10 19 13.5 19 20Z') +
    p('M28 36L33.5 41.5L28 47L22.5 41.5Z', ACC),
  klingenoel:
    p('M3 60L11 31H27L35 60ZM15 23H23V28H15ZM21 24L45 6L48 10L26 28Z') +
    p('M53 15C57 21 60 24 60 28A7 7 0 0 1 46 28C46 24 49 21 53 15Z', ACC) + p('M39 60V46L61 39V46L50 60Z'),
  doppelschluessel:
    turn(-45, ring(32, 32, 8.5, 6.5) + p('M-2 28.5H20.5V35.5H11V43H5V35.5H-2ZM43.5 28.5H66V35.5H59V43H53V35.5H43.5Z')) ,
  letzter_atem:
    p('M14 6L32 3L50 6L54 25L46 36L42 48H22L18 36L10 25ZM17 14L19 24H28L30 16ZM47 14L45 24H36L34 16Z') +
    p(`${hole(12, 49, 9.5)}${hole(12, 49, 4)}${hole(52, 49, 9.5)}${hole(52, 49, 4)}`) +
    p('M26 52H38V61H26Z', ACC),
  echoglocke:
    p('M28 3H36V9C45 11 48 18 48 27C48 37 50 41 54 45V50H10V45C14 41 16 37 16 27C16 18 19 11 28 9Z') + p('M25 53H39A7 7 0 0 1 25 53Z', ACC) +
    l('M8 14C4 20 4 28 7 34M56 14C60 20 60 28 57 34', 5),
  karawanenmarke:
    p(`${hole(32, 32, 20)}M22 22V42H42V22Z`) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => turn(a, p('M26 2H38L36.5 9H27.5Z'))).join('') +
    p('M32 25L39 32L32 39L25 32Z', ACC),
  taktgeber:
    p('M23 4H41L55 60H9ZM28.5 10L18.5 47H45.5L35.5 10Z') + l('M32 47L45 9', 5) + p('M36.5 17L46.5 20.5L43 30L33 26.5Z', ACC),
  bruchstein:
    p('M3 41L11 20L25 14L30 27L23 38L29 57L10 56Z') + p('M39 14L53 21L61 43L52 57L36 58L30 39L37 27L33 17Z') + p('M25 1H39L32 14Z', ACC),
  wasserwaage:
    p(`M2 15H62V49H2ZM16 23V41H48V23Z${hole(9, 32, 3)}${hole(55, 32, 3)}`) + p('M20.5 23H25V41H20.5ZM39 23H43.5V41H39Z') + c(32, 32, 5.5, ACC),
  grauer_stern:
    p('M32 3L39.6 23.5L61.5 24.4L44.4 38L50.2 59.1L32 47L32 47L32 3Z') + p('M26.9 16.6L28 13.7L28 16.6ZM3.2 25L2.5 24.4L24.4 23.5L25.5 20.4L28 20.4L28 25ZM13.8 33.4L8 28.8L28 28.8L28 33.4ZM18.6 41.8L19.6 38L18.6 37.2L28 37.2L28 41.8ZM28 49.7L27.2 50.2L16.2 50.2L17.5 45.6L28 45.6ZM21.4 54L14.5 58.6L13.9 58.6L15.2 54Z'),
  kursbuch:
    p('M8 4H17V60H8ZM21 4H56V60H21ZM28 47V53H34V47ZM29 38H34V32H47V14H42V27H29Z') + p('M41 6H50V15H41Z', ACC),
  funkstoerer:
    p(`M10 37H54V60H10Z${hole(21, 48.5, 4.5)}M32 45V52H47V45Z`) + p('M29 19H35V37H29Z') +
    l('M20 25A13 13 0 0 1 20 6M44 25A13 13 0 0 0 44 6', 5.5) + l('M25 5L39 19M39 5L25 19', 5.5, ACC),
  sandanker:
    p(`${hole(32, 10, 8.5)}${hole(32, 10, 3.5)}M28.5 18H35.5V24H48V31H35.5V46C43 44 48 39 49 33L43 34L53 23L62 36L56 35C54 47 45 53 32 54C19 53 10 47 8 35L2 36L11 23L21 34L15 33C16 39 21 44 28.5 46V31H16V24H28.5Z`) +
    p('M3 57C16 52 24 62 34 58C44 54 52 56 61 58V62H3Z', ACC),
};
/** Innerer SVG-Inhalt je Symbol, bezogen auf viewBox 0 0 64 64. */
export const icons: Record<string, string> = Object.fromEntries(
  Object.entries(drawings).map(([id, body]) => [id, `<g fill="currentColor">${body}</g>`]),
);

const fallback = `<g fill="currentColor">${p('M32 6L58 32L32 58L6 32ZM32 19L19 32L32 45L45 32Z')}</g>`;

/** Zeichen einer Wirkung aus dem vorhandenen Wortschatz. */
function effectGlyph(fx: Effect): string {
  switch (fx.type) {
    case 'cloneHit': case 'stun': case 'sleep': case 'shareLife': return fx.type;
    case 'recoil': case 'intercept': case 'stand': case 'drain': case 'trail': case 'salvage': case 'debt': return fx.type;
    case 'bankEnergy': return 'energy';
    case 'flight': return 'flight';
    case 'cloak': return 'cloak';
    case 'damage': return fx.direct === false ? 'aetzschluessel' : fx.to === 'all-enemies' ? 'sweep' : fx.chain ? 'nyra_sandlaeuferin' : 'attack';
    case 'removeBlock': return 'kael_breach';
    case 'block': return 'block';
    case 'transferBlock': return 'transferBlock';
    case 'nextBlock': return 'nextBlock';
    case 'heal': return 'mend';
    case 'brace': return 'brace';
    case 'foresee': return 'omen';
    case 'energy': return 'energy';
    case 'status': return 'marked';
    case 'cleanse': return 'sera_clean';
    case 'reduceIntentDamage': return 'veyr_disrupt';
    case 'redirectIntent': case 'reflectIntent': return 'veyr_redirect';
    case 'corrode': return 'corrode';
    case 'seedHeal': return 'seedHeal';
    case 'renew': return 'renew';
    case 'rally': return 'rally';
    case 'reduceCooldown': return 'hourglass';
  }
}

/** Technik ohne eigene Zeichnung: groß die erste Wirkung, klein die zweite. */
function skillGlyph(id: string): string | null {
  const [main, extra] = [...new Set((skillById[id]?.effects ?? []).map(effectGlyph))].map((x) => icons[x]!);
  if (!main) return null;
  return extra ? `<g transform="scale(.74)">${main}</g><g transform="translate(37 37) scale(.42)">${extra}</g>` : main;
}

/** Vollständiges SVG; unbekannte Kennungen ergeben eine schlichte Raute. */
export function icon(id: string, cls = ''): string {
  const body = Object.hasOwn(icons, id) ? icons[id]! : skillGlyph(id) ?? fallback;
  return `<svg class="ic${cls && ` ${cls}`}" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
}
