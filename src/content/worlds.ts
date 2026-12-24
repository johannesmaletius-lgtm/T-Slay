import type { ExpeditionPlan } from '../core/map';
import type { HazardDef } from '../core/types';
import { enemyById } from './enemies';
import { mareenNormalGroups, mareenNamedElites } from './roster-mareen';

export type Tier = 'easy' | 'normal' | 'elite' | 'boss';

export interface WorldDef {
  id: 'maren' | 'sahr' | 'noctum';
  name: string;
  subtitle: string;
  /** Nennt ein Text einen Helden, steht daneben, was gilt, wenn er nicht dabei ist: `[sera?Sera erkennt|Ihr erkennt]`. Siehe `tell` in `ui/text.ts`. */
  intro: string;
  outro: string;
  /** Dank nach dem Boss. `by` spricht, wenn die Gruppe ohne Segnung unterwegs war. */
  thanks: { by: 'ozai' | 'drakaren' | 'collas'; text: string };
  rule: string | null;
  hazard: HazardDef | null;
  /** Ebenen vor dem Boss im kurzen Run. */
  layers: number;
  /** Bauplan derselben Welt in der Expedition, dazu die Gruppen je Abschnitt. Ohne `early` gelten im ersten dieselben wie im kurzen Run. `hard` ersetzt `late` ab Härtegrad 8, `elite` kommt ab dem zweiten Abschnitt zu den Eliten dazu. */
  expedition: ExpeditionPlan & { early?: string[][]; mid: string[][]; late: string[][]; hard: string[][]; elite: string[][] };
  /** Mehrere Bosse sind Alternativen: Einer davon steht schon bei der Ankunft fest. Der erste gilt für alte Stände. */
  encounters: Record<Tier, string[][]>;
}

export const worlds: WorldDef[] = [
  {
    id: 'maren', name: 'Mareen', subtitle: 'Küste. Regen seit neun Wochen.',
    intro: 'Das Meer ist salzig, das Trinkwasser gehört Haus Ozai. In der Küstenfestung liegt das Quellbuch, die Liste aller verschwiegenen Brunnen. [kael,nyra,veyr,sera?Kael kannte den Wachplan, Nyra den Weg nach draußen, Veyr die Siegel. Sera hat die Zahlen gelesen. Heute Nacht nehmen sie das Buch mit.|Den Wachplan habt ihr, den Weg nach draußen auch. Heute Nacht nehmt ihr das Buch mit.]',
    outro: 'Hinter euch schließt sich das Tor. Im Hafen wartet ein Schiff, das in keiner Liste steht. Auf der ersten Seite des Quellbuchs steht: Sahr.',
    thanks: { by: 'collas', text: 'Die Küste atmet wieder. Was ihr heute getan habt, wird dort noch lange erzählt werden.' },
    rule: null, hazard: null, layers: 6, expedition: {
      sections: [3, 2, 2], fights: [6, 8],
      mid: [['hafenbastion', 'pikenier'], ['nebelschleuser', 'nebellaeufer'], ['siegelwache', 'hofgardist'], ...mareenNormalGroups.mid],
      late: [['hafenbastion', 'nebelschleuser', 'pikenier'], ['siegelwache', 'pikenier', 'nebellaeufer'], ['hafenbastion', 'signaltraeger', 'nebellaeufer'], ['samenhueterin', 'pikenier', 'pikenier'], ...mareenNormalGroups.late],
      hard: [['hafenbastion', 'siegelwache', 'pikenier'], ['musterleser', 'hafenbastion', 'pikenier'], ['siegelwache', 'hofgardist', 'nebellaeufer'], ...mareenNormalGroups.hard],
      elite: mareenNamedElites.later,
    },
    encounters: {
      easy: [['hofgardist', 'nebellaeufer'], ['pikenier', 'signaltraeger'], ['nebellaeufer', 'pikenier']],
      normal: [['hofgardist', 'pikenier'], ['nebellaeufer', 'nebellaeufer', 'signaltraeger'], ['hofgardist', 'signaltraeger', 'nebellaeufer'], ['pikenier', 'pikenier'], ...mareenNormalGroups.normal],
      elite: mareenNamedElites.early,
      boss: [['schildkommandant'], ['gezeitenrichter'], ['brutmeister']],
    },
  },
  {
    id: 'sahr', name: 'Sahr', subtitle: 'Wüste. Der erste Brunnen ist trocken.',
    intro: 'Der Brunnen auf Seite eins ist leer gepumpt. [sera?Sera erkennt|Ihr erkennt] die Zeichen einer alten Karawane der Drakaren. Die Spuren der Konvois führen ins offene Land, und am Horizont steht eine Wand aus Staub.',
    outro: 'Als der Staub sich legt, seht ihr die Leitung. Sie endet an einer Verladestation. [veyr?Veyr vergleicht|Ihr vergleicht] das Zeichen mit dem Quellbuch: Noctum.',
    thanks: { by: 'drakaren', text: 'Die Quellen gehören wieder den Reisenden. Geht weiter. Noch ist nicht jede Tür geöffnet.' },
    rule: 'Sandsturm: Alle drei Runden verliert jeder 5 LP, auch die Gegner. Block hilft.',
    hazard: { kind: 'storm', every: 3, damage: 5 }, layers: 7, expedition: {
      sections: [4, 3, 2], fights: [7, 9],
      mid: [['salzsammler', 'wasserdieb'], ['duenenlaeufer', 'konvoidrohne'], ['glasskorpion', 'staubreiter'], ['staubreiter', 'wasserdieb', 'konvoidrohne'], ['glasskorpion','wundschakal'], ['schleierwacht','spiegelspaeher']],
      late: [['duenenlaeufer', 'sandglasmotte', 'wasserdieb'], ['salzsammler', 'glasskorpion'], ['sandglasmotte', 'staubreiter', 'nachruecker'], ['salzsammler', 'duenenlaeufer', 'konvoidrohne'], ['musterleser', 'staubreiter', 'wasserdieb'], ['salzsammler','wundschakal','nachruecker'], ['schleierwacht','spiegelspaeher','duenenlaeufer']],
      hard: [['salzsammler', 'sandglasmotte', 'wasserdieb'], ['musterleser', 'salzsammler', 'staubreiter'], ['duenenlaeufer', 'glasskorpion', 'wasserdieb'], ['glasskorpion','wundschakal','salzsammler'], ['schleierwacht','spiegelspaeher','musterleser'], ['sandglasmotte','salzsammler','nachruecker']],
      elite: [['vordenker'], ['sandkamm'], ['durstvogt']],
    },
    encounters: {
      easy: [['staubreiter', 'wasserdieb'], ['glasskorpion', 'konvoidrohne']],
      normal: [['glasskorpion', 'staubreiter'], ['staubreiter', 'wasserdieb', 'konvoidrohne'], ['staubreiter', 'staubreiter'], ['glasskorpion', 'wasserdieb'], ['glasskorpion','wundschakal'], ['schleierwacht','spiegelspaeher']],
      elite: [['erntekoloss'], ['spiegelrichterin']],
      boss: [['wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue'], ['stimmweberin'], ['glasstachel']],
    },
  },
  {
    id: 'noctum', name: 'Noctum', subtitle: 'Werkwelt. Hier endet das Wasser.',
    intro: 'Die Leitungen enden hier. Das Werk trinkt drei Welten leer und schläft nie. Oben sitzt einer, der die Hähne kennt. Ihr kennt jetzt auch seine Liste.',
    outro: '[sera?Sera gibt|Ihr gebt] das Quellbuch denen, die hier arbeiten. [nyra?Nyra sieht die ersten offenen Tore.|Die ersten Tore stehen offen.] Der Takt setzt aus. Zum ersten Mal hört man es: Wasser, das in die andere Richtung läuft.',
    thanks: { by: 'ozai', text: 'Drei Welten, ein Weg. Ihr habt mehr bewahrt als das Wasser. Die Reise ist vollendet.' },
    rule: 'Takt: In ungeraden Runden erhalten Gegner 3 Block, in geraden machen sie 2 Schaden mehr.',
    hazard: { kind: 'shift', block: 3, damage: 2 }, layers: 7, expedition: {
      sections: [4, 4, 3], fights: [8, 10],
      early: [['stanzdrohne', 'lichtschneider'], ['aufseher', 'schichtlaeufer', 'schichtlaeufer'], ['stanzdrohne', 'aufseher']],
      mid: [['druckmeister', 'schichtlaeufer', 'schichtlaeufer'], ['relaiswaechter', 'lichtschneider'], ['stanzdrohne', 'lichtschneider'], ['aufseher', 'schichtlaeufer', 'schichtlaeufer'], ['aetzwerfer','nahtknacker','schichtlaeufer']],
      late: [['vollstreckerin', 'relaiswaechter', 'schichtlaeufer'], ['druckmeister', 'stanzdrohne'], ['vollstreckerin', 'schichtlaeufer', 'schichtlaeufer'], ['druckmeister', 'relaiswaechter', 'schichtlaeufer'], ['musterleser', 'samenhueterin', 'schichtlaeufer'], ['lichtschneider', 'lichtschneider'], ['leitungsdrohne','nahtknacker','aetzwerfer'], ['aetzwerfer','schichtlaeufer','leitungsdrohne']],
      hard: [['vollstreckerin', 'druckmeister', 'schichtlaeufer'], ['musterleser', 'druckmeister', 'stanzdrohne'], ['druckmeister', 'relaiswaechter', 'stanzdrohne'], ['musterleser', 'lichtschneider', 'schichtlaeufer'], ['leitungsdrohne','nahtknacker','schichtlaeufer'], ['musterleser','samenhueterin','lichtschneider']],
      elite: [['wurzelmutter'], ['taktkommissar'], ['kernmechanikerin']],
    },
    encounters: {
      easy: [['schichtlaeufer', 'schichtlaeufer', 'schichtlaeufer'], ['lichtschneider', 'schichtlaeufer']],
      normal: [['stanzdrohne', 'lichtschneider'], ['aufseher', 'schichtlaeufer', 'schichtlaeufer'], ['stanzdrohne', 'aufseher'], ['lichtschneider', 'lichtschneider'], ['aetzwerfer','nahtknacker'], ['leitungsdrohne','nahtknacker']],
      elite: [['arenachampion'], ['pressenpanzer']],
      boss: [['klammer', 'direktor'], ['eisenphoenix'], ['druckorakel']],
    },
  },
];

/** Jeder, der in dieser Welt auftreten kann, auch Gerufene. */
export function worldFoes(act: number, mode: 'kurz' | 'expedition'): string[] {
  const { encounters, expedition: x } = worlds[act]!;
  const ids = [...Object.values(encounters), ...(mode === 'expedition' ? [x.early ?? [], x.mid, x.late, x.hard, x.elite] : [])].flat(2);
  return [...new Set(ids.flatMap((id) => { const d = enemyById[id]!; return [id, ...[d.summon?.unit.id, d.oath?.call?.id, d.brood?.unit.id].filter((c) => c !== undefined)]; }))];
}

/** Namen der drei Abschnitte einer Expedition. */
export const sectionNames = ['Einlass', 'Hinterland', 'Festung'];

/** Name für Karte und Weltentitel. Die zwei Klauen gehören zu einem einzigen Riesen. */
export const bossTitle = (ids: string[]): string => (ids[0]!.startsWith('wuestenschatten') ? 'Wüstenschatten' : ids.map((id) => enemyById[id]!.name.replace(/^(Der|Die) /, '')).join(' und '));
