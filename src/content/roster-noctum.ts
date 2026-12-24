import type { EnemyDef } from '../core/types';

/** Sechs zusätzliche Noctum-Gegner: zwei gezielte Synergien, drei unterschiedliche Elite-Prüfungen. */
export const noctumNewEnemies: EnemyDef[] = [
  {
    id: 'aetzwerfer', name: 'Ätzwerfer', maxHp: 34, tier: 'normal', look: 'schichtlaeufer',
    line: 'Die Spitze ätzt. Schützt den Getroffenen vor dem ersten Stich.',
    script: [{ kind: 'attack', damage: 13, pick: 'lowest', rider: 'wound' }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 15, pick: 'busiest' }],
  },
  {
    id: 'nahtknacker', name: 'Nahtknacker', maxHp: 39, tier: 'normal', look: 'lichtschneider',
    line: 'Die Leitungsdrohne macht seine Schläge härter. Verwundete sucht er selbst.',
    script: [
      { kind: 'attack', damage: 16, pick: 'lowest', bonus: { when: 'partner', partnerId: 'leitungsdrohne', amount: 4 } },
      { kind: 'attack', damage: 15, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } },
      { kind: 'block', amount: 8 },
    ],
  },
  {
    id: 'leitungsdrohne', name: 'Leitungsdrohne', maxHp: 30, startBlock: 2, tier: 'normal', look: 'relaiswaechter',
    line: 'Hält die Leitung und schützt den Schwächsten unter den Ihren.',
    script: [{ kind: 'guard', amount: 8 }, { kind: 'attack', damage: 12, pick: 'busiest' }, { kind: 'guard', amount: 8 }, { kind: 'attack', damage: 14 }],
    scriptAlone: [{ kind: 'attack', damage: 12 }, { kind: 'block', amount: 7 }, { kind: 'attack', damage: 13 }],
  },
  {
    id: 'pressenpanzer', name: 'Pressenpanzer', maxHp: 135, startBlock: 12, tier: 'elite', look: 'stanzdrohne',
    line: 'Der erste wuchtige Treffer jeder Runde wird abgefangen. Unter der halben LP-Grenze wechselt er in den Angriffsmodus.',
    reacts: { kind: 'plate', from: 8, less: 4 },
    script: [{ kind: 'block', amount: 15 }, { kind: 'attack', damage: 23, pick: 'front' }, { kind: 'block', amount: 11 },
      { kind: 'attack', damage: 28, pick: 'lowest', bonus: { when: 'open', amount: 4 } }],
    phaseAt: 0.5,
    script2: [{ kind: 'attack', damage: 27, pick: 'lowest' }, { kind: 'block', amount: 12 }, { kind: 'sweep', damage: 13 }, { kind: 'attack', damage: 19 }],
  },
  {
    id: 'taktkommissar', name: 'Taktkommissar', maxHp: 136, startBlock: 4, tier: 'elite', look: 'vollstreckerin',
    line: 'Er protokolliert eure Einsätze. Ein Befehl verlängert bei Einsatz die Abklingzeit der gewählten Fähigkeit; danach wächst sein Druck.',
    script: [
      { kind: 'attack', damage: 24, pick: 'busiest' },
      { kind: 'attack', damage: 20, pick: 'lowest', order: true, bonus: { when: 'loud', amount: 4 } },
      { kind: 'buff', amount: 3 }, { kind: 'attack', damage: 29, pick: 'lowest' }, { kind: 'sweep', damage: 9 },
    ],
  },
  {
    id: 'kernmechanikerin', name: 'Kernmechanikerin', maxHp: 128, startBlock: 6, tier: 'elite', look: 'musterleser',
    line: 'Eine angekündigte Eigenreparatur. Unterbrecht sie vor dem nächsten Zug; die Reparatur gelingt höchstens einmal.',
    script: [
      { kind: 'attack', damage: 16, pick: 'lowest', rider: 'wound' },
      { kind: 'charge', threshold: 16 }, { kind: 'mend', amount: 22, self: true },
      { kind: 'sweep', damage: 10 }, { kind: 'attack', damage: 24, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } },
    ],
  },
];
