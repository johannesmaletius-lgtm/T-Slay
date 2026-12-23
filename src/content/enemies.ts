import type { EnemyDef } from '../core/types';

export const enemies: EnemyDef[] = [
  // ---------- Maren: die Wache lernt man lesen ----------
  {
    id: 'hofgardist', name: 'Hofgardist', maxHp: 24, tier: 'normal', line: 'Schlägt zu, duckt sich, schlägt härter.',
    script: [{ kind: 'attack', damage: 12 }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 16, pick: 'front' }],
  },
  {
    id: 'pikenier', name: 'Pikenier', maxHp: 20, tier: 'normal', line: 'Sucht sich immer die schwächste Stelle.',
    script: [{ kind: 'attack', damage: 15, pick: 'lowest' }, { kind: 'attack', damage: 11 }, { kind: 'block', amount: 5 }],
  },
  {
    id: 'nebellaeufer', name: 'Nebelläufer', maxHp: 17, tier: 'normal', line: 'Seine Haken hinterlassen Wunden.',
    script: [{ kind: 'attack', damage: 8, rider: 'wound' }, { kind: 'attack', damage: 12 }],
  },
  {
    id: 'signaltraeger', name: 'Signalträger', maxHp: 19, tier: 'normal', line: 'Allein harmlos. Er ist nur nie allein.',
    script: [{ kind: 'guard', amount: 7 }, { kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 9 }],
  },
  {
    id: 'klippenwaechter', name: 'Klippenwächter', maxHp: 72, startBlock: 8, tier: 'elite', line: 'Holt weit aus. Wer ihn dabei trifft, bricht den Schlag.',
    script: [{ kind: 'attack', damage: 18 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 32, pick: 'highest', heavy: true }, { kind: 'sweep', damage: 9 }, { kind: 'block', amount: 14 }],
  },
  {
    id: 'schildkommandant', name: 'Schildkommandant', maxHp: 105, startBlock: 10, tier: 'boss', line: 'Schutz, Schlag, Atempause. Das Fenster ist kurz.',
    script: [{ kind: 'attack', damage: 19 }, { kind: 'block', amount: 18 }, { kind: 'sweep', damage: 11 }, { kind: 'attack', damage: 22, pick: 'lowest' }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 20, heavy: true }, { kind: 'attack', damage: 20, rider: 'wound' }, { kind: 'block', amount: 16 }, { kind: 'attack', damage: 24, pick: 'lowest' }],
  },

  // ---------- Sahr: der Sturm trifft alle ----------
  {
    id: 'staubreiter', name: 'Staubreiter', maxHp: 30, tier: 'normal', line: 'Schnell, und schnell bei den Verwundeten.',
    script: [{ kind: 'attack', damage: 14, pick: 'lowest' }, { kind: 'attack', damage: 10, rider: 'wound' }, { kind: 'attack', damage: 16 }],
  },
  {
    id: 'glasskorpion', name: 'Glasskorpion', maxHp: 34, startBlock: 10, tier: 'normal', line: 'Der Panzer zuerst. Dann der Rest.',
    script: [{ kind: 'attack', damage: 15, rider: 'wound' }, { kind: 'block', amount: 12 }, { kind: 'attack', damage: 20 }],
  },
  {
    id: 'wasserdieb', name: 'Wasserdieb', maxHp: 27, tier: 'normal', line: 'Kappt Schläuche. Wer getroffen wird, zahlt drauf.',
    script: [{ kind: 'attack', damage: 10, rider: 'jam' }, { kind: 'attack', damage: 10, rider: 'jam', pick: 'highest' }, { kind: 'block', amount: 8 }],
  },
  {
    id: 'konvoidrohne', name: 'Konvoidrohne', maxHp: 26, tier: 'normal', line: 'Hält ihren Schirm über den Schwächsten.',
    script: [{ kind: 'guard', amount: 11 }, { kind: 'sweep', damage: 7 }, { kind: 'guard', amount: 9 }, { kind: 'buff', amount: 2, all: true }],
  },
  {
    id: 'erntekoloss', name: 'Erntekoloss', maxHp: 112, tier: 'elite', line: 'Er mahlt nicht euch. Ihr steht nur im Weg.',
    script: [{ kind: 'sweep', damage: 10 }, { kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 23, heavy: true }, { kind: 'block', amount: 18 }, { kind: 'attack', damage: 22 }],
  },
  {
    id: 'wuestenschatten', name: 'Wüstenschatten', maxHp: 175, tier: 'boss', line: 'Erst bebt der Boden. Dann wird es dunkel.',
    script: [{ kind: 'sweep', damage: 9 }, { kind: 'attack', damage: 21, rider: 'wound' }, { kind: 'charge', threshold: 24 }, { kind: 'attack', damage: 39, pick: 'highest', heavy: true }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'attack', damage: 20, pick: 'lowest' }, { kind: 'charge', threshold: 26 }, { kind: 'sweep', damage: 25, heavy: true }, { kind: 'sweep', damage: 10, rider: 'jam' }, { kind: 'block', amount: 20 }],
  },

  // ---------- Noctum: im Takt der Presse ----------
  {
    id: 'schichtlaeufer', name: 'Schichtläufer', maxHp: 26, tier: 'normal', line: 'Kämpft, weil die Schicht es verlangt.',
    script: [{ kind: 'attack', damage: 12 }, { kind: 'attack', damage: 10, rider: 'jam' }, { kind: 'rest' }],
  },
  {
    id: 'stanzdrohne', name: 'Stanzdrohne', maxHp: 44, startBlock: 8, tier: 'normal', line: 'Presst im Takt. Zählt mit.',
    script: [{ kind: 'attack', damage: 14 }, { kind: 'charge', threshold: 18 }, { kind: 'attack', damage: 30, heavy: true }, { kind: 'block', amount: 12 }],
  },
  {
    id: 'lichtschneider', name: 'Lichtschneider', maxHp: 37, tier: 'normal', line: 'Ein Strich Licht, dann ist es vorbei.',
    script: [{ kind: 'attack', damage: 20, pick: 'lowest' }, { kind: 'attack', damage: 16, rider: 'wound' }, { kind: 'sweep', damage: 10 }],
  },
  {
    id: 'aufseher', name: 'Aufseher', maxHp: 36, tier: 'normal', line: 'Seine Stimme macht die anderen stärker.',
    script: [{ kind: 'buff', amount: 3, all: true }, { kind: 'attack', damage: 12, rider: 'jam' }, { kind: 'guard', amount: 12 }, { kind: 'attack', damage: 14 }],
  },
  {
    id: 'arenachampion', name: 'Arenachampion', maxHp: 155, startBlock: 12, tier: 'elite', line: 'Drei Haltungen. Jede hat eine Lücke.',
    script: [{ kind: 'block', amount: 20 }, { kind: 'attack', damage: 24, rider: 'wound' }, { kind: 'charge', threshold: 26 }, { kind: 'attack', damage: 46, pick: 'highest', heavy: true }, { kind: 'sweep', damage: 14 }],
  },
  {
    id: 'klammer', name: 'Die Klammer', maxHp: 90, startBlock: 12, tier: 'boss', line: 'Steht vor ihm. Immer.',
    script: [{ kind: 'guard', amount: 16 }, { kind: 'attack', damage: 19 }, { kind: 'guard', amount: 14 }, { kind: 'sweep', damage: 11 }],
    scriptAlone: [{ kind: 'attack', damage: 24, pick: 'lowest' }, { kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 23, heavy: true }],
  },
  {
    id: 'direktor', name: 'Der Direktor', maxHp: 120, tier: 'boss', line: 'Er verwaltet das Wasser. Und den Durst.',
    script: [{ kind: 'attack', damage: 17, rider: 'jam' }, { kind: 'buff', amount: 2, all: true }, { kind: 'charge', threshold: 24 }, { kind: 'attack', damage: 36, pick: 'highest', heavy: true }],
    scriptAlone: [{ kind: 'sweep', damage: 13 }, { kind: 'attack', damage: 22, pick: 'lowest', rider: 'wound' }, { kind: 'charge', threshold: 26 }, { kind: 'sweep', damage: 25, heavy: true }, { kind: 'block', amount: 18 }],
  },
];
export const enemyById: Record<string, EnemyDef> = Object.fromEntries(enemies.map((e) => [e.id, e]));
