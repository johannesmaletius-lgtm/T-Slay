import type { EnemyDef } from '../core/types';

/** Ein Formationswächter mit zwei Schutzrhythmen: in der Gruppe Deckung, allein ein mäßiger Kämpfer. */
const kettenwart: EnemyDef = {
  id: 'kettenwart', name: 'Kettenwart', tier: 'normal', maxHp: 24, startBlock: 3, look: 'hafenbastion',
  line: 'Die Kettenwarte von Haus Collas halten die Wachtrupps an den engen Hafenpassagen zusammen. Sie sorgen dafür, dass hinter ihrem Schild auch schlechter gepanzerte Wachen Platz finden.',
  script: [{ kind: 'guard', amount: 8 }, { kind: 'attack', damage: 12, pick: 'front' }, { kind: 'guard', amount: 6 }],
  scriptAlone: [{ kind: 'attack', damage: 12, pick: 'front' }, { kind: 'block', amount: 7 }],
};

/** Neue Mareen-Rollen: drei normale Einheiten und drei eigene Elite-Gegner. */
export const mareenNewEnemies: EnemyDef[] = [
  kettenwart,
  {
    id: 'ebbejaeger', name: 'Ebbejäger', tier: 'normal', maxHp: 20, look: 'nebelschleuser',
    line: 'Die Ebbejäger bewegen sich bei Niedrigwasser zwischen den Pfählen der Anlegestellen. Sie folgen verletzten Reisenden, die auf dem nassen Untergrund nur langsam vorankommen.',
    script: [{ kind: 'attack', damage: 12, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } },
      { kind: 'attack', damage: 11, pick: 'lowest', rider: 'jam' }, { kind: 'block', amount: 5 }],
  },
  {
    id: 'hafensender', name: 'Hafensender', tier: 'normal', maxHp: 21, look: 'signaltraeger',
    line: 'Der Hafensender überträgt die Befehle von Haus Ozai über das gesamte Kaigelände. In Begleitung der Kettenwarte kann er besonders ungestört arbeiten.',
    script: [{ kind: 'attack', damage: 12, pick: 'lowest', bonus: { when: 'partner', partnerId: 'kettenwart', amount: 4 } },
      { kind: 'buff', amount: 1, all: true }, { kind: 'attack', damage: 9, rider: 'jam', bonus: { when: 'partner', partnerId: 'kettenwart', amount: 4 } },
      { kind: 'rest' }],
    scriptAlone: [{ kind: 'attack', damage: 12, pick: 'lowest' }, { kind: 'block', amount: 6 }],
  },
  {
    id: 'schanzmeister', name: 'Schanzmeister', tier: 'elite', maxHp: 72, startBlock: 12, look: 'klippenwaechter',
    line: 'Der Schanzmeister von Haus Collas hat die Sicherung der äußeren Hafenmauern übernommen. Seine schwere Schutzkleidung ist dafür gebaut, die engen Übergänge selbst gegen große Trupps zu halten.',
    script: [{ kind: 'attack', damage: 17, pick: 'front' }, { kind: 'block', amount: 16 },
      { kind: 'sweep', damage: 9 }, { kind: 'attack', damage: 20, pick: 'lowest' }],
    reacts: { kind: 'phase', block: 4 },
    phaseAt: 0.45,
    script2: [{ kind: 'attack', damage: 18 }, { kind: 'block', amount: 9 }, { kind: 'sweep', damage: 12 }],
  },
  {
    id: 'kaimarschall', name: 'Kaimarschall', tier: 'elite', maxHp: 67, startBlock: 5, look: 'schildkommandant',
    line: 'Der Kaimarschall koordiniert von den Anlegestellen aus die Kontrollen der Festung. Die Wachtrupps am Hafen kennen seine Signale und sind an seine Befehle gewöhnt.',
    script: [{ kind: 'attack', damage: 17 }, { kind: 'attack', damage: 19, pick: 'lowest' },
      { kind: 'attack', damage: 21, pick: 'lowest' }, { kind: 'block', amount: 10 }],
    summon: { at: [0.65], unit: kettenwart },
  },
  {
    id: 'tangsalberin', name: 'Tangsalberin', tier: 'elite', maxHp: 73, startBlock: 4, look: 'samenhueterin',
    line: 'In den Gezeitenbecken von Mareen gewinnt die Tangsalberin Pflanzen und Algen für ihre Verbände. Sie hat sich den Kräuterfrauen angeschlossen und bewahrt ihre Vorräte vor den Transporttrupps.',
    script: [{ kind: 'attack', damage: 20, rider: 'wound' }, { kind: 'charge', threshold: 13 },
      { kind: 'mend', amount: 17, self: true }, { kind: 'sweep', damage: 14 }, { kind: 'block', amount: 8 }],
  },
];

export const mareenNewFactions = {
  kettenwart: 'collas', ebbejaeger: 'drakaren', hafensender: 'ozai',
  schanzmeister: 'collas', kaimarschall: 'ozai', tangsalberin: 'kraeuterfrauen',
} as const;

/** Zusätzliche Gruppen der normalen Expedition: keine Karten- oder Kampfzahländerung. */
export const mareenNormalGroups = {
  normal: [['kettenwart', 'pikenier'], ['nebellaeufer', 'ebbejaeger']],
  mid: [['kettenwart', 'ebbejaeger'], ['hafensender', 'kettenwart']],
  late: [['hafensender', 'kettenwart', 'pikenier'], ['nebellaeufer', 'ebbejaeger', 'siegelwache'], ['musterleser', 'nebelschleuser', 'pikenier']],
  hard: [['hafensender', 'kettenwart', 'siegelwache'], ['musterleser', 'ebbejaeger', 'nebellaeufer'], ['samenhueterin', 'kettenwart', 'pikenier']],
} satisfies Partial<Record<'normal' | 'mid' | 'late' | 'hard', string[][]>>;

/** Fünf benannte Eliten, keine Normalgegner-Gruppe als vermeintliche sechste Elite. */
export const mareenNamedElites = {
  early: [['klippenwaechter'], ['schanzmeister']],
  later: [['flutlotsin'], ['kaimarschall'], ['tangsalberin']],
} satisfies Record<'early' | 'later', string[][]>;
