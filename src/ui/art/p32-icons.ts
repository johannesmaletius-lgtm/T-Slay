/** Zeichen der Funde aus P32. Platzhalter von Claude im Stil der übrigen, James darf jedes ersetzen. */
const A = 'var(--acc, currentColor)';
const p = (d: string, fill = 'currentColor') => `<path fill="${fill}" fill-rule="evenodd" d="${d}"/>`;
const l = (d: string, w: number, stroke = 'currentColor') => `<path fill="none" stroke="${stroke}" stroke-width="${w}" d="${d}"/>`;
const o = (x: number, y: number, r: number, fill = 'currentColor') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const drop = (x: number, y: number, k: number, fill = 'currentColor') => p(`M${x} ${y}c${4 * k} ${6 * k} ${8 * k} ${10 * k} ${8 * k} ${15 * k}a${8 * k} ${8 * k} 0 0 1 ${-16 * k} 0c0 ${-5 * k} ${4 * k} ${-9 * k} ${8 * k} ${-15 * k}Z`, fill);
const shield = (x: number, y: number, k: number, fill = 'currentColor') => p(`M${x} ${y}l${11 * k} ${4 * k}v${9 * k}c0 ${7 * k} ${-5 * k} ${12 * k} ${-11 * k} ${15 * k}c${-6 * k} ${-3 * k} ${-11 * k} ${-8 * k} ${-11 * k} ${-15 * k}v${-9 * k}Z`, fill);

export const p32Icons: Record<string, string> = {
  // Fundstücke
  zielfaden: l('M22 22m-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0', 6) + o(22, 22, 5, A) + l('M27 27C40 32 28 46 42 48', 4, A) + shield(49, 34, 1),
  blendglas: p('M4 32C12 17 22 10 32 10S52 17 60 32C52 47 42 54 32 54S12 47 4 32ZM32 18A14 14 0 1 0 32 46A14 14 0 1 0 32 18Z') + p('M32 22L36 28L42 32L36 36L32 42L28 36L22 32L28 28Z', A),
  prellstein: p('M30 8L54 14L60 36L48 56L24 58L18 40L22 34L16 26Z') + p('M2 24H12V16L24 29L12 42V34H2Z', A),
  mauerkrone: p('M4 60V32H14V40H24V32H40V40H50V32H60V60Z') + p('M12 26L10 6L22 15L32 3L42 15L54 6L52 26Z', A),
  saeurephiole: p('M22 3H42V11H39V24L56 54L51 61H13L8 54L25 24V11H22ZM31 11V26L17 52H47L33 26V11Z') + p('M25 40H39L45 51H19Z', A) + o(49, 20, 4, A) + o(54, 9, 3, A),
  gruenspan: p('M32 4A28 28 0 1 0 32 60A28 28 0 1 0 32 4ZM32 13A19 19 0 1 1 32 51A19 19 0 1 1 32 13Z') + o(26, 28, 7, A) + o(38, 36, 5, A) + o(28, 41, 4, A) + o(53, 14, 8, A),
  quellstein: p('M4 60C4 46 14 36 32 36S60 46 60 60Z') + drop(32, 4, 1.3, A) + l('M12 30C8 24 9 18 13 13M52 30C56 24 55 18 51 13', 5),
  feldverband: p('M4 20H60V52H4ZM12 28V44H52V28Z') + p('M28 24H36V32H44V40H36V48H28V40H20V32H28Z', A) + p('M22 10H42V17H22Z'),
  staffelstab: p('M8 46L46 8L56 18L18 56ZM21 45L27 51L35 43L29 37Z') + p('M36 24L46 34L40 40L30 30Z', A) + p('M4 6H16V12H4ZM4 18H10V24H4ZM52 40H60V46H52ZM46 52H60V58H46Z', A),
  zweitfeder: l('M10 8H54M10 56H54', 7) + l('M14 14L50 24L14 34L50 44L14 52', 6) + p('M40 29L56 34L40 40Z', A),
  hammerkopf: p('M6 8H46L58 18L46 30H6Z') + p('M24 34H36V61H24Z') + p('M12 14H20V24H12Z', A),
  wetzstein: p('M4 44H60V58H4Z') + p('M8 38L46 6L56 12L30 38Z') + p('M48 22L51 29L58 32L51 35L48 42L45 35L38 32L45 29Z', A),
  jagdhorn: p('M4 14C24 12 28 38 46 36C52 35 54 28 50 24L58 16C66 30 58 52 40 52C18 52 18 28 4 28Z') + p('M46 8L60 2L62 14L52 20Z', A) + l('M22 26L30 18M30 38L36 30', 4, A),
  wellenbrecher: p('M4 34C12 12 30 6 46 16C38 16 34 22 38 28C42 34 52 32 60 26V38H4Z') + p('M4 44H18V60H4ZM25 44H39V60H25ZM46 44H60V60H46Z', A),
  haendlerring: p('M32 20A21 21 0 1 0 32 62A21 21 0 1 0 32 20ZM32 29A12 12 0 1 1 32 53A12 12 0 1 1 32 29Z') + p('M20 3H44L50 11L32 25L14 11Z', A),
  schlaufe: p('M14 24H50C58 34 62 46 58 60H6C2 46 6 34 14 24Z') + l('M20 24C20 2 44 2 44 24', 6) + p('M28 34H36V42H44V50H36V58H28V50H20V42H28Z', A),
  // Gravuren
  mod_tropfen: drop(24, 4, 2, 'currentColor') + p('M46 30H54V38H62V46H54V54H46V46H38V38H46Z', A),
  mod_zuender: p('M10 30H42V60H10ZM18 38V52H34V38Z') + l('M26 30C26 14 40 22 46 14', 5) + p('M50 2L53 9L61 11L54 16L55 24L49 19L42 22L45 14L40 8L48 9Z', A),
  mod_kennung: p('M4 4H22V12H12V22H4ZM42 4H60V22H52V12H42ZM4 42H12V52H22V60H4ZM52 42H60V60H42V52H52Z') + p('M32 18L46 32L32 46L18 32Z', A),
  mod_schirm: p('M32 6C50 6 60 20 60 34H4C4 20 14 6 32 6Z') + l('M32 34V52C32 60 20 60 20 52', 6) + p('M24 14H40V28H24Z', A),
  mod_riss: shield(32, 2, 2) + p('M36 6L24 28L34 32L26 58L46 28L36 24L44 9Z', A),
  // Beutel
  item_brandsatz: p('M12 26H52L46 61H18ZM21 34L24 53H40L43 34Z') + p('M32 2C44 12 42 22 32 24C22 22 24 14 28 12C28 16 32 16 32 2Z', A),
  item_blendpulver: p('M10 34H54V60H10ZM18 42V52H46V42Z') + p('M32 2L36 12L46 10L40 18L46 27H18L24 18L18 10L28 12Z', A),
  item_rauchkapsel: p('M14 44H50V61H14ZM22 49V56H42V49Z') + o(20, 32, 9) + o(44, 32, 9) + o(32, 26, 11) + o(32, 11, 6, A) + o(46, 14, 4, A),
  item_klarsalz: p('M14 14H50V60H14ZM22 24V52H42V24Z') + p('M18 3H46V10H18Z') + p('M32 27L41 38L32 49L23 38Z', A),
  item_saatkapsel: p('M32 4C50 12 56 28 50 44C46 54 40 59 32 61C24 59 18 54 14 44C8 28 14 12 32 4ZM32 14C20 22 17 32 22 43C25 49 28 51 32 52C36 51 39 49 42 43C47 32 44 22 32 14Z') + shield(32, 21, 1, A),
};
