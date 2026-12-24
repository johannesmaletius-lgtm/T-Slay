import type { EnemyDef } from '../core/types';
import { mareenNewEnemies } from './roster-mareen';
import { sahrNewEnemies } from './roster-sahr';
import { noctumNewEnemies } from './roster-noctum';

const wachposten: EnemyDef = {
  id: 'wachposten', name: 'Wachposten', maxHp: 14, tier: 'normal', look: 'hofgardist', line: 'Kommt, wenn er gerufen wird. Geht, wenn niemand mehr ruft.',
  script: [{ kind: 'guard', amount: 5 }, { kind: 'attack', damage: 6 }],
};

const nachruecker: EnemyDef = {
  id: 'nachruecker', name: 'Nachrücker', maxHp: 12, tier: 'normal', look: 'wasserdieb', line: 'Die Drohne hat noch einen im Laderaum.',
  script: [{ kind: 'attack', damage: 7 }, { kind: 'attack', damage: 6, rider: 'jam' }],
};

/** Bleibt auf jedem Härtegrad bei 1 LP und 2 Schaden. Gefährlich ist nur, wie viele es sind. */
const brutling: EnemyDef = {
  id: 'brutling', name: 'Gezeitenbrut', maxHp: 1, tier: 'normal', look: 'bluetenmotte', line: 'Klein, nass und immer hungrig.',
  script: [{ kind: 'attack', damage: 2 }],
};

/** Wunden des Glasstachels sammeln sich an. */
const splinter = { rider: 'wound', woundAdd: 2, woundCap: 4 } as const;

const bluetenmotte: EnemyDef = {
  id: 'bluetenmotte', name: 'Blütenmotte', maxHp: 22, tier: 'normal', look: 'sandglasmotte', line: 'Trägt nur weiter, was die Mutter ihr gibt.',
  script: [{ kind: 'charge', threshold: 8 }, { kind: 'mend', amount: 14 }, { kind: 'attack', damage: 9 }, { kind: 'guard', amount: 8 }],
};

export const enemies: EnemyDef[] = [
  // ---------- Mareen: die Wache lernt man lesen ----------
  {
    id: 'hofgardist', name: 'Hofgardist', maxHp: 24, tier: 'normal', line: 'Schlägt zu, duckt sich, schlägt härter.',
    script: [{ kind: 'attack', damage: 14 }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 16, pick: 'front' }],
    reacts: { kind: 'phase', block: 4 },
  },
  {
    id: 'pikenier', name: 'Pikenier', maxHp: 20, tier: 'normal', line: 'Sucht sich immer die schwächste Stelle.',
    script: [{ kind: 'attack', damage: 13, pick: 'lowest', bonus: { when: 'open', amount: 4 } }, { kind: 'attack', damage: 13 }, { kind: 'block', amount: 5 }],
    oath: { when: 'pikenier', strength: 2 },
  },
  {
    id: 'nebellaeufer', name: 'Nebelläufer', maxHp: 19, tier: 'normal', line: 'Seine Haken hinterlassen Wunden.',
    script: [{ kind: 'attack', damage: 9, rider: 'wound' }, { kind: 'attack', damage: 12, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } }],
  },
  {
    id: 'signaltraeger', name: 'Signalträger', maxHp: 21, tier: 'normal', line: 'Allein harmlos. Er ist nur nie allein.',
    script: [{ kind: 'guard', amount: 7 }, { kind: 'charge', threshold: 8 }, { kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 10 }],
    scriptAlone: [{ kind: 'attack', damage: 10 }, { kind: 'block', amount: 7 }],
  },
  {
    id: 'klippenwaechter', name: 'Klippenwächter', maxHp: 70, startBlock: 8, tier: 'elite', line: 'Holt weit aus. Wer ihn dabei trifft, bricht den Schlag.',
    script: [{ kind: 'attack', damage: 18 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 30, pick: 'highest', heavy: true }, { kind: 'block', amount: 14 }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 14 }, { kind: 'sweep', damage: 18, heavy: true }, { kind: 'rest' }, { kind: 'attack', damage: 18 }],
  },
  wachposten,
  {
    id: 'schildkommandant', name: 'Schildkommandant', maxHp: 95, startBlock: 10, tier: 'boss', line: 'Schutz, Schlag, Atempause. Und immer noch jemand im Gang.',
    script: [{ kind: 'attack', damage: 19 }, { kind: 'block', amount: 18 }, { kind: 'sweep', damage: 11 }, { kind: 'attack', damage: 22, pick: 'lowest' }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 20, heavy: true }, { kind: 'attack', damage: 20, rider: 'wound' }, { kind: 'block', amount: 16 }, { kind: 'attack', damage: 24, pick: 'lowest' }],
    summon: { at: [0.7, 0.35], unit: wachposten },
  },
  {
    id: 'gezeitenrichter', name: 'Gezeitenrichter', maxHp: 110, startBlock: 8, tier: 'boss', line: 'Das Meer steht hinter dem Tor. Er entscheidet, wie lange.',
    script: [{ kind: 'attack', damage: 20 }, { kind: 'block', amount: 12 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 14, heavy: true }, { kind: 'attack', damage: 20 }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 18, heavy: true }, { kind: 'attack', damage: 24, pick: 'lowest' }, { kind: 'block', amount: 10 }],
    sluice: { cost: 1, less: 3 },
  },
  {
    id: 'brutmeister', name: 'Gezeitenbrüter', maxHp: 100, startBlock: 6, tier: 'boss', look: 'samenhueterin', line: 'Was die Flut zurücklässt, zieht er groß.',
    script: [{ kind: 'attack', damage: 18 }, { kind: 'block', amount: 10 }, { kind: 'sweep', damage: 9 }, { kind: 'attack', damage: 22 }, { kind: 'rest' }],
    brood: { start: 2, unit: brutling },
  },
  brutling,

  // ---------- Sahr: der Sturm trifft alle ----------
  {
    id: 'staubreiter', name: 'Staubreiter', maxHp: 31, tier: 'normal', line: 'Schnell bei den Verwundeten. Seine Staubspur stört den nächsten Griff.',
    script: [{ kind: 'attack', damage: 12, pick: 'lowest', bonus: { when: 'tempo', amount: 2 } }, { kind: 'attack', damage: 12, rider: 'jam' }, { kind: 'attack', damage: 16 }],
  },
  {
    id: 'glasskorpion', name: 'Glasskorpion', maxHp: 33, startBlock: 6, tier: 'normal', line: 'Der Panzer zuerst. Dann der Rest.',
    script: [{ kind: 'attack', damage: 16, rider: 'wound' }, { kind: 'block', amount: 10 }, { kind: 'attack', damage: 21 }],
    reacts: { kind: 'plate', from: 9, less: 3 },
  },
  {
    id: 'wasserdieb', name: 'Wasserdieb', maxHp: 28, tier: 'normal', line: 'Kappt Schläuche. Wer getroffen wird, zahlt drauf.',
    script: [{ kind: 'attack', damage: 10, rider: 'jam' }, { kind: 'attack', damage: 12, rider: 'jam', pick: 'highest' }, { kind: 'flee' }],
    bounty: 8,
  },
  nachruecker,
  {
    id: 'konvoidrohne', name: 'Konvoidrohne', maxHp: 23, tier: 'normal', line: 'Hält ihren Schirm über den Schwächsten.',
    script: [{ kind: 'guard', amount: 9 }, { kind: 'sweep', damage: 7 }, { kind: 'guard', amount: 8 }, { kind: 'buff', amount: 2, all: true }],
    oath: { when: 'wasserdieb', call: nachruecker },
  },
  {
    id: 'erntekoloss', name: 'Erntekoloss', maxHp: 105, tier: 'elite', line: 'Er mahlt nicht euch. Ihr steht nur im Weg.',
    script: [{ kind: 'sweep', damage: 9 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 21, heavy: true }, { kind: 'rest' }, { kind: 'attack', damage: 20 }],
  },
  {
    id: 'wuestenschatten_linke_klaue', name: 'Linke Klaue', maxHp: 85, tier: 'boss', look: 'boss/sahr/claw-left', flank: 'left', line: 'Der Wüstenschatten fegt mit links. Es trifft immer alle.',
    script: [{ kind: 'sweep', damage: 10 }, { kind: 'block', amount: 12 }, { kind: 'attack', damage: 17 }, { kind: 'guard', amount: 8 }],
    phaseAt: 0.5,
    script2: [{ kind: 'sweep', damage: 12 }, { kind: 'block', amount: 10 }, { kind: 'sweep', damage: 10, rider: 'wound' }, { kind: 'rest' }],
    scriptAlone: [{ kind: 'sweep', damage: 10 }, { kind: 'block', amount: 12 }, { kind: 'attack', damage: 18 }, { kind: 'rest' }],
  },
  {
    id: 'wuestenschatten_rechte_klaue', name: 'Rechte Klaue', maxHp: 90, tier: 'boss', look: 'boss/sahr/claw-right', flank: 'right', line: 'Rechts greift er gezielt zu. Wer schwach ist, ist zuerst dran.',
    script: [{ kind: 'attack', damage: 19, pick: 'lowest' }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 29, heavy: true }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'attack', damage: 20 }, { kind: 'charge', threshold: 18 }, { kind: 'attack', damage: 32, heavy: true }, { kind: 'block', amount: 10 }],
    scriptAlone: [{ kind: 'attack', damage: 20 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 30, heavy: true }, { kind: 'rest' }],
  },
  {
    id: 'stimmweberin', name: 'Stimmweberin', maxHp: 156, startBlock: 6, tier: 'boss', look: 'musterleser', line: 'Sie spricht leise. Einer von euch hört genauer hin.',
    script: [{ kind: 'attack', damage: 21, pick: 'highest' }, { kind: 'hypnosis', threshold: 12, instead: 20 }, { kind: 'block', amount: 8 }, { kind: 'sweep', damage: 12 }, { kind: 'attack', damage: 26 }, { kind: 'rest' }],
  },
  {
    id: 'glasstachel', name: 'Glasstachel', maxHp: 152, startBlock: 6, tier: 'boss', look: 'glasskorpion', line: 'Der Sand ist hier zu Glas geworden. Es bricht in der Haut ab.',
    script: [
      { kind: 'attack', damage: 17, pick: 'lowest', ...splinter }, { kind: 'attack', damage: 20, pick: 'wounded', bonus: { when: 'wounded', amount: 4 }, ...splinter }, { kind: 'sweep', damage: 10, ...splinter },
      { kind: 'block', amount: 10 }, { kind: 'charge', threshold: 18 }, { kind: 'attack', damage: 28, heavy: true, ...splinter }, { kind: 'rest' },
    ],
  },

  // ---------- Noctum: im Takt der Presse ----------
  {
    id: 'schichtlaeufer', name: 'Schichtläufer', maxHp: 26, tier: 'normal', line: 'Kämpft, weil die Schicht es verlangt. Sein Druckschlag hinterlässt Ätzspuren.',
    script: [{ kind: 'attack', damage: 15 }, { kind: 'attack', damage: 13, rider: 'wound' }, { kind: 'rest' }],
    shifts: true,
  },
  {
    id: 'stanzdrohne', name: 'Stanzdrohne', maxHp: 46, startBlock: 6, tier: 'normal', line: 'Presst im Takt. Zählt mit.',
    script: [{ kind: 'attack', damage: 16 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 33, pick: 'busiest', heavy: true }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'lichtschneider', name: 'Lichtschneider', maxHp: 39, tier: 'normal', line: 'Ein Strich Licht, dann ist es vorbei.',
    script: [{ kind: 'attack', damage: 20, pick: 'lowest', bonus: { when: 'loud', amount: 3 } }, { kind: 'attack', damage: 18, rider: 'wound', bonus: { when: 'loud', amount: 3 } }, { kind: 'sweep', damage: 11 }],
  },
  {
    id: 'aufseher', name: 'Aufseherin', maxHp: 37, tier: 'normal', line: 'Ihre Stimme gibt den anderen den Takt.',
    script: [{ kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 13, rider: 'jam', order: true }, { kind: 'guard', amount: 10 }, { kind: 'attack', damage: 16 }],
  },
  {
    id: 'arenachampion', name: 'Championin', maxHp: 140, startBlock: 10, tier: 'elite', line: 'Drei Haltungen. Jede hat eine Lücke.',
    script: [{ kind: 'block', amount: 18 }, { kind: 'attack', damage: 22, rider: 'wound' }, { kind: 'charge', threshold: 22 }, { kind: 'attack', damage: 40, pick: 'highest', heavy: true }, { kind: 'sweep', damage: 12 }],
    reacts: { kind: 'parry', less: 3 },
  },
  {
    id: 'klammer', name: 'Die Klammer', maxHp: 85, startBlock: 12, tier: 'boss', line: 'Steht vor ihm. Immer.',
    oath: { when: 'direktor', hp: 8, strength: 2 },
    script: [{ kind: 'guard', amount: 16 }, { kind: 'attack', damage: 19 }, { kind: 'guard', amount: 14 }, { kind: 'sweep', damage: 11 }],
    scriptAlone: [{ kind: 'attack', damage: 24, pick: 'lowest' }, { kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 23, heavy: true }],
  },
  {
    id: 'direktor', name: 'Der Direktor', maxHp: 112, tier: 'boss', line: 'Er verwaltet das Wasser. Und den Durst.',
    oath: { when: 'klammer', hp: 8, strength: 2 },
    script: [{ kind: 'attack', damage: 17, rider: 'jam' }, { kind: 'buff', amount: 2, all: true }, { kind: 'charge', threshold: 24 }, { kind: 'attack', damage: 36, pick: 'highest', heavy: true }],
    scriptAlone: [{ kind: 'sweep', damage: 13 }, { kind: 'attack', damage: 22, pick: 'lowest', rider: 'wound' }, { kind: 'charge', threshold: 26 }, { kind: 'sweep', damage: 25, heavy: true }, { kind: 'block', amount: 18 }],
  },
  {
    id: 'eisenphoenix', name: 'Eisenphönix', maxHp: 96, startBlock: 8, tier: 'boss', look: 'arenachampion', line: 'Haus Varr hat ihn oft verschrottet. Er steht noch in jeder Liste.',
    script: [{ kind: 'attack', damage: 22 }, { kind: 'block', amount: 12 }, { kind: 'sweep', damage: 12 }, { kind: 'attack', damage: 26 }, { kind: 'rest' }],
    rebirth: { hp: 110, strength: 3, script: [{ kind: 'sweep', damage: 14 }, { kind: 'attack', damage: 28, pick: 'lowest' }, { kind: 'block', amount: 13 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 21, heavy: true }, { kind: 'rest' }] },
  },
  {
    id: 'druckorakel', name: 'Druckorakel', maxHp: 166, startBlock: 8, tier: 'boss', look: 'direktor', line: 'Es kennt nur eine Antwort, und die gilt allen.',
    script: [{ kind: 'sweep', damage: 9 }, { kind: 'sweep', damage: 11 }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 17, heavy: true }, { kind: 'rest' }, { kind: 'sweep', damage: 12 }],
  },

  // ---------- Expedition, Mareen: Schutz, Beute, Signal ----------
  {
    id: 'hafenbastion', name: 'Hafenbastion', maxHp: 34, startBlock: 6, tier: 'normal', look: 'hofgardist', line: 'Stellt sich vor die anderen. Und steht.',
    script: [{ kind: 'attack', damage: 15, pick: 'front' }, { kind: 'guard', amount: 9 }, { kind: 'attack', damage: 17, pick: 'front' }, { kind: 'block', amount: 9 }],
    scriptAlone: [{ kind: 'attack', damage: 15 }, { kind: 'attack', damage: 13 }, { kind: 'block', amount: 7 }],
  },
  {
    id: 'nebelschleuser', name: 'Nebelschleuser', maxHp: 26, tier: 'normal', look: 'wasserdieb', line: 'Trägt Wasser an der Wache vorbei. Eures auch.',
    script: [{ kind: 'attack', damage: 13, rider: 'jam', pick: 'lowest' }, { kind: 'attack', damage: 15 }, { kind: 'flee' }],
    bounty: 6,
  },
  {
    id: 'siegelwache', name: 'Siegelwache', maxHp: 32, tier: 'normal', look: 'signaltraeger', line: 'Hebt den Stab. Dann schlagen alle fester zu.',
    script: [{ kind: 'attack', damage: 13 }, { kind: 'charge', threshold: 10 }, { kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 16 }],
    scriptAlone: [{ kind: 'attack', damage: 13 }, { kind: 'attack', damage: 16 }, { kind: 'rest' }],
  },
  {
    id: 'samenhueterin', name: 'Samenhüterin', maxHp: 28, tier: 'normal', look: 'aufseher', line: 'Sie pflegt, wen sie braucht.',
    script: [{ kind: 'attack', damage: 11 }, { kind: 'charge', threshold: 10 }, { kind: 'mend', amount: 10 }, { kind: 'guard', amount: 7 }],
    scriptAlone: [{ kind: 'attack', damage: 11 }, { kind: 'block', amount: 7 }],
  },

  // ---------- Expedition, Sahr: Rhythmus, Salz, Glas ----------
  {
    id: 'duenenlaeufer', name: 'Dünenläufer', maxHp: 36, tier: 'normal', look: 'staubreiter', line: 'Läuft, wenn der Sand still ist. Duckt sich, wenn er kommt.',
    script: [{ kind: 'attack', damage: 15, pick: 'lowest' }, { kind: 'attack', damage: 16, bonus: { when: 'tempo', amount: 2 } }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'salzsammler', name: 'Salzsammler', maxHp: 40, startBlock: 4, tier: 'normal', look: 'schichtlaeufer', line: 'Erst der Schnitt, dann das Salz.',
    script: [{ kind: 'attack', damage: 16, rider: 'wound' }, { kind: 'charge', threshold: 12 }, { kind: 'attack', damage: 26, pick: 'wounded', heavy: true }, { kind: 'rest' }],
  },
  {
    id: 'sandglasmotte', name: 'Sandglas-Motte', maxHp: 30, startBlock: 4, tier: 'normal', look: 'glasskorpion', line: 'Ihre Flügel sind schöner als ihre Absichten.',
    script: [{ kind: 'sweep', damage: 8 }, { kind: 'attack', damage: 19, pick: 'lowest' }, { kind: 'block', amount: 8 }],
    reacts: { kind: 'plate', from: 9, less: 3 },
  },
  {
    id: 'musterleser', name: 'Musterleser', maxHp: 36, startBlock: 4, tier: 'normal', look: 'nebellaeufer', line: 'Liest keine Gedanken. Nur, was ihr immer tut.',
    script: [{ kind: 'attack', damage: 13 }, { kind: 'charge', threshold: 12 }, { kind: 'attack', damage: 24, pick: 'busiest', heavy: true }, { kind: 'block', amount: 8 }],
  },

  // ---------- Expedition, Noctum: Druck, Befehl, Relais ----------
  {
    id: 'druckmeister', name: 'Druckmeister', maxHp: 44, startBlock: 6, tier: 'normal', look: 'lichtschneider', line: 'Dreht auf, bis etwas nachgibt.',
    script: [{ kind: 'attack', damage: 19, rider: 'wound' }, { kind: 'charge', threshold: 16 }, { kind: 'sweep', damage: 14, heavy: true }, { kind: 'block', amount: 12 }, { kind: 'rest' }],
  },
  {
    id: 'vollstreckerin', name: 'Vollstreckerin', maxHp: 46, startBlock: 4, tier: 'normal', look: 'aufseher', line: 'Liest das Urteil vor. Es war schon geschrieben.',
    script: [{ kind: 'attack', damage: 21, pick: 'lowest', order: true }, { kind: 'attack', damage: 19 }, { kind: 'guard', amount: 10 }, { kind: 'rest' }],
    scriptAlone: [{ kind: 'attack', damage: 21, pick: 'lowest', order: true }, { kind: 'attack', damage: 19 }, { kind: 'block', amount: 10 }, { kind: 'rest' }],
  },
  {
    id: 'relaiswaechter', name: 'Relaiswächter', maxHp: 38, tier: 'normal', look: 'konvoidrohne', line: 'Gehört niemandem. Hält trotzdem Wache.',
    script: [{ kind: 'attack', damage: 18, pick: 'busiest' }, { kind: 'guard', amount: 10 }, { kind: 'attack', damage: 19 }, { kind: 'rest' }],
    scriptAlone: [{ kind: 'attack', damage: 18, pick: 'busiest' }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 19 }],
  },

  // ---------- Expedition, Eliten: je Welt eine eigene Frage ----------
  {
    id: 'flutlotsin', name: 'Flutlotsin', maxHp: 82, startBlock: 6, tier: 'elite', look: 'nebelschleuser', line: 'Kennt jede Strömung. Eure auch.',
    script: [{ kind: 'attack', damage: 21, bonus: { when: 'tempo', amount: 2 } }, { kind: 'attack', damage: 18, pick: 'lowest', rider: 'jam' }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 19, heavy: true }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'vordenker', name: 'Vordenker', maxHp: 102, startBlock: 8, tier: 'elite', look: 'musterleser', line: 'Er hat diesen Kampf schon gesehen. Zweimal.',
    script: [{ kind: 'sweep', damage: 11 }, { kind: 'charge', threshold: 20 }, { kind: 'attack', damage: 34, pick: 'busiest', heavy: true }, { kind: 'attack', damage: 19, pick: 'lowest' }, { kind: 'block', amount: 12 }],
  },
  {
    id: 'wurzelmutter', name: 'Wurzelmutter', maxHp: 140, startBlock: 8, tier: 'elite', look: 'samenhueterin', line: 'Man fällt sie nicht. Sie treibt neu aus.',
    script: [{ kind: 'attack', damage: 25, rider: 'wound' }, { kind: 'sweep', damage: 14 }, { kind: 'charge', threshold: 25 }, { kind: 'attack', damage: 38, pick: 'highest', heavy: true }, { kind: 'block', amount: 12 }],
    summon: { at: [0.7, 0.4], unit: bluetenmotte },
  },
  bluetenmotte,
  ...mareenNewEnemies, ...sahrNewEnemies, ...noctumNewEnemies,
];
export const enemyById: Record<string, EnemyDef> = Object.fromEntries(enemies.map((e) => [e.id, e]));
