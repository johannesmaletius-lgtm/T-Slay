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
    id: 'maren', name: 'Mareen', subtitle: 'Die überflutete Küste, an der Trinkwasser ein Privileg ist.',
    intro: 'Seit Wochen regnet es auf Mareen. Trotzdem stehen die Menschen morgens vor den Wasserstationen Schlange. Haus Ozai kontrolliert die Anlagen, die das Meerwasser aufbereiten, und verkauft jede Ration zu einem Preis, den sich viele Familien längst nicht mehr leisten können.\n\nIn der Küstenfestung wird das Quellbuch verwahrt. Es verzeichnet die Brunnen, die entnommenen Mengen und verschlüsselte Lieferkennzeichen. [kael,nyra,veyr,sera?Kael kennt die Wachen, Nyra die Schmuggelwege. Veyr kann die Siegel lesen und Sera weiß, wonach sie im Buch suchen müssen.|Ihr habt euch einen Zugang zur Festung verschafft und wisst, wonach ihr im Buch suchen müsst.] Wenn ihr es den Menschen bringen könnt, haben sie endlich Beweise. Heute Nacht brecht ihr auf.',
    outro: 'Als ihr zum Hafen zurückkehrt, liegt das Quellbuch sicher in eurem Gepäck. Die Einträge zeigen, dass große Mengen Trinkwasser von anderen Welten abgezweigt werden. Der erste Lieferweg führt nach Sahr. Ein Frachter nimmt euch abseits der offiziellen Fahrpläne mit. Zum ersten Mal habt ihr eine Spur, der ihr folgen könnt.',
    thanks: { by: 'collas', text: 'Ich habe die Menschen an den Wasserstationen gesehen. Ihr habt ihnen heute mehr gegeben als einen Sieg: Mit diesen Aufzeichnungen können sie endlich nachweisen, was ihnen vorenthalten wurde. Folgt der Spur nach Sahr.' },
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
    id: 'sahr', name: 'Sahr', subtitle: 'Die Wüstenwelt, auf der jeder Brunnen eine Siedlung ernährt.',
    intro: 'Auf Sahr beginnt der Tag lange vor Sonnenaufgang. Die Karawanen nutzen die kühlen Stunden, um ihre Wasservorräte von Siedlung zu Siedlung zu bringen. Der Brunnen aus dem Quellbuch hätte eine ihrer wichtigsten Raststätten sein sollen. Doch sein Schacht ist leer, und frische Spuren schwerer Transporter führen von ihm weg.\n\n[sera?Sera erkennt an den Markierungen der Drakaren, dass die Reisenden ihren üblichen Weg verlassen mussten.|An den Markierungen der Drakaren erkennt ihr, dass die Reisenden ihren üblichen Weg verlassen mussten.] Neben dem Schacht entdeckt ihr neu verlegte Rohre, die unter dem Sand verschwinden. Ihr folgt den Spuren in die Dünen, während sich am Horizont ein Sandsturm zusammenzieht.',
    outro: 'Nach dem Kampf findet ihr hinter den Dünen eine Verladestation. Die Leitungen aus den Brunnen münden dort in Tanks, die für den Transport ins All bereitstehen. [veyr?Veyr gleicht das Zeichen auf den Tanks mit den Einträgen im Quellbuch ab.|Ihr vergleicht das Zeichen auf den Tanks mit den Einträgen im Quellbuch.] Ihr kennt jetzt das Ziel der Lieferungen: die Werkwelt Noctum.',
    thanks: { by: 'drakaren', text: 'Die Karawanen können an die Brunnen zurückkehren, doch die Siedlungen werden Zeit brauchen, bis ihre Vorräte wieder reichen. Ihr habt den Abfluss an dieser Station gestoppt. Findet auf Noctum heraus, wer diese Lieferungen angeordnet hat.' },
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
    id: 'noctum', name: 'Noctum', subtitle: 'Die Werkwelt unter schwarzem Himmel, in der alle Leitungen zusammenlaufen.',
    intro: 'Schon vom Landeplatz aus seht ihr die Rohrleitungen, die sich zwischen den Werkhallen von Noctum verlieren. Haus Varr verbraucht riesige Mengen Wasser für seine Industrie; Haus Ozai sichert die Versorgung und kontrolliert die Ausfuhr. Die Arbeiter verbringen ganze Schichten im künstlichen Licht und müssen trotzdem auf ihre eigene Trinkwasserration warten.\n\nDas Quellbuch weist nach, dass selbst die verarmten Siedlungen auf Sahr für diesen Betrieb zahlen. Ihr wollt den Verantwortlichen die Kontrolle über die Verteilung nehmen und die Aufzeichnungen den Menschen im Werk übergeben. Dazu müsst ihr bis in die zentrale Anlage vordringen.',
    outro: '[sera?Sera übergibt das Quellbuch den Arbeitern im Werk.|Ihr übergebt das Quellbuch den Arbeitern im Werk.] Mit den Einträgen können sie die gesperrten Lieferwege wieder freigeben. [nyra?Nyra sieht, wie sie die ersten Tore öffnen.|Ihr seht, wie sie die ersten Tore öffnen.] Vieles wird Zeit brauchen, doch in den Leitungen fließt das Wasser wieder zu den Menschen, denen es genommen wurde.',
    thanks: { by: 'ozai', text: 'Die Menschen auf Mareen, Sahr und Noctum haben nun die Möglichkeit, selbst über ihre Quellen zu entscheiden. Ihr habt ihnen die Beweise und den Zugang zurückgegeben. Was sie daraus machen, liegt in ihrer Hand.' },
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
