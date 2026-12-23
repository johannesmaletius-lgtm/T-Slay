export interface Outcome {
  water?: number;
  /** Heilt alle Helden. */
  heal?: number;
  /** Kostet alle Helden LP, nie unter 1. */
  hurt?: number;
  maxHp?: number;
  relic?: boolean;
  upgrade?: boolean;
  fight?: string[];
}

export interface EventChoice {
  label: string;
  outcome: Outcome;
  after: string;
}

export interface EventDef {
  id: string;
  title: string;
  text: string;
  world?: 'maren' | 'sahr' | 'noctum';
  choices: EventChoice[];
}

/** Alle Folgen stehen vorher auf der Schaltfläche. Kein verdecktes Würfeln. */
export const events: EventDef[] = [
  {
    id: 'alter_brunnen', title: 'Der alte Brunnen', text: 'Kein Siegel, kein Zähler. Jemand hat einen Becher stehen lassen, sauber und umgedreht.',
    choices: [
      { label: 'Trinken', outcome: { heal: 9 }, after: 'Es schmeckt nach Stein. [sera?Sera schließt kurz die Augen.|Einen Moment lang sagt niemand etwas.]' },
      { label: 'Abfüllen', outcome: { water: 35 }, after: 'Den Becher stellt ihr zurück, wie er war.' },
    ],
  },
  {
    id: 'deserteur', title: 'Der Deserteur', text: 'Er trägt noch die Uniform, aber das Abzeichen fehlt. „Ich weiß, was in der Kiste ist. Ich will nur weg.“',
    choices: [
      { label: 'Wasser geben', outcome: { water: -20, relic: true }, after: 'Er trinkt langsam. Die Kiste lässt er offen stehen.' },
      { label: 'Ihn ziehen lassen', outcome: { heal: 4 }, after: '[kael?Kael nickt|Ihr nickt] ihm zu. Mehr war nicht nötig.' },
    ],
  },
  {
    id: 'werkstatt', title: 'Verlassene Werkstatt', text: 'Das Werkzeug liegt in Reih und Glied. Die Schleifbank läuft noch.',
    choices: [
      { label: 'Ausrüstung überarbeiten', outcome: { hurt: 4, upgrade: true }, after: 'Funken, Schnittwunden, ein besseres Werkzeug.' },
      { label: 'Teile mitnehmen', outcome: { water: 25 }, after: 'Auf der nächsten Karawane ist Metall so gut wie Wasser.' },
    ],
  },
  {
    id: 'hinterhalt', title: 'Fußspuren', text: 'Die Spuren führen im Kreis. Wer das gelegt hat, sitzt gerade hinter dem Felsen und wartet auf euch.',
    choices: [
      { label: 'Angreifen', outcome: { fight: ['@normal'], relic: true }, after: 'Ihr geht zuerst.' },
      { label: 'Umweg nehmen', outcome: { water: -10 }, after: 'Vier Stunden. Niemand folgt euch.' },
    ],
  },
  {
    id: 'wandbild', title: 'Das Wandbild', text: 'Vier Figuren, in den Fels geritzt, älter als jede Festung, die ihr kennt. Eine trägt einen Schild.',
    choices: [
      { label: 'Verweilen', outcome: { maxHp: 2 }, after: '[nyra?Nyra zeichnet|Jemand zeichnet] mit dem Finger die Klinge nach. Keiner sagt etwas.' },
      { label: 'Weiterziehen', outcome: { water: 15 }, after: 'Am Fuß der Wand liegt eine Feldflasche. Voll.' },
    ],
  },
  {
    id: 'funkspruch', title: 'Ein Funkspruch', text: '[veyr?Veyr hört ihn zuerst.|Erst ist es nur Rauschen.] Verschlüsselt, alle neun Sekunden. Das alte Zeitsiegel verrät, dass er seit Jahren sendet.',
    choices: [
      { label: 'Entschlüsseln', outcome: { water: -20, upgrade: true }, after: 'Es ist ein Übungsplan. Ein sehr guter.' },
      { label: 'Frequenz verkaufen', outcome: { water: 30 }, after: 'Irgendwer zahlt immer für Geheimnisse.' },
    ],
  },
  {
    id: 'verschuettete', title: 'Klopfzeichen', text: 'Drei kurz, drei lang. Unter dem Geröll ist jemand.',
    choices: [
      { label: 'Graben', outcome: { hurt: 5, water: 55 }, after: 'Fünf Leute und eine versiegelte Reserve. Sie bestehen darauf zu teilen. [sera?Sera sorgt dafür|Ihr sorgt dafür], dass ihnen genug bleibt.' },
      { label: 'Hilfe holen', outcome: { heal: 5 }, after: 'Die Siedlung kommt mit Schaufeln. Ihr bekommt eine Suppe.' },
    ],
  },
  {
    id: 'hafenmeisterin', world: 'maren', title: 'Die Hafenmeisterin', text: '„Ein Schiff mehr oder weniger, das sehe ich nicht. Es kommt darauf an, wie dunkel es ist.“',
    choices: [
      { label: 'Bezahlen', outcome: { water: -30, relic: true }, after: 'Sie löscht das Licht und legt etwas auf den Tresen.' },
      { label: 'Im Lager schlafen', outcome: { heal: 10 }, after: 'Es riecht nach Teer. Ihr schlaft wie Steine.' },
    ],
  },
  {
    id: 'glasfeld', world: 'sahr', title: 'Das Glasfeld', text: 'Ein Blitz hat die Düne zu Glas gebrannt. In der Mitte steckt etwas, das glänzt.',
    choices: [
      { label: 'Hinübergehen', outcome: { hurt: 6, relic: true }, after: 'Es knackt bei jedem Schritt. Unter der Scherbe steckt etwas, das nicht hierher gehört.' },
      { label: 'Den Rand absuchen', outcome: { water: 25 }, after: 'Unter dem Glas steht Tau.' },
    ],
  },
  {
    id: 'nachtmarsch', world: 'sahr', title: 'Zelte ohne Licht', text: 'Eine Wassergemeinschaft lagert im Windschatten. [sera?Sera kennt das Lied, das sie summen.|Sie summen ein Lied, das niemand von euch kennt.]',
    choices: [
      { label: 'Wasser teilen', outcome: { water: -15, heal: 14 }, after: 'Man gibt euch die Plätze in der Mitte.' },
      { label: 'Mit ihnen üben', outcome: { hurt: 3, upgrade: true }, after: 'Ihre Schritte verschwinden im Sand. [nyra?Nyra lernt schnell|Ihr lernt schnell], worauf es ankommt.' },
    ],
  },
  {
    id: 'schichtende', world: 'noctum', title: 'Schichtende', text: 'Hundert Leute stehen vor einem Tor, das nicht aufgeht. Drei tragen Waffen und schauen zu euch.',
    choices: [
      { label: 'Das Tor öffnen', outcome: { fight: ['schichtlaeufer', 'schichtlaeufer', 'aufseher'], relic: true }, after: 'Die Aufseherin sieht euch zuerst.' },
      { label: 'In der Menge verschwinden', outcome: { heal: 8 }, after: 'Jemand schiebt euch Brot zu. Niemand hebt den Kopf.' },
    ],
  },
  {
    id: 'pruefstand', world: 'noctum', title: 'Der Prüfstand', text: 'Hier testet das Werk, was es ausliefert. Die Maschine steht auf Stufe neun.',
    choices: [
      { label: 'Auf Stufe neun', outcome: { hurt: 7, maxHp: 4 }, after: 'Danach fühlt sich alles andere leicht an.' },
      { label: 'Reserve umleiten', outcome: { water: 40 }, after: 'Die Maschine wird langsamer. Dann hört man zum ersten Mal die Leute davor.' },
    ],
  },
];
export const eventById: Record<string, EventDef> = Object.fromEntries(events.map((e) => [e.id, e]));
