import type { EnemyDef } from '../core/types';
import type { FactionId } from './factions';

/** Wildtier, das auch einzeln im normalen Wüsten-Pool vorkommt. */
const wundschakal: EnemyDef = {
  id: 'wundschakal', name: 'Wundschakal', tier: 'normal', maxHp: 26, look: 'glasskorpion',
  line: 'Die Schakale folgen den Karawanen durch Sahr und warten darauf, dass verletzte Tiere zurückbleiben. Ihr Geruchssinn hilft ihnen auch in einem dichten Sandsturm.',
  script: [
    { kind: 'attack', damage: 12, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } },
    { kind: 'attack', damage: 10, rider: 'wound' },
    { kind: 'attack', damage: 15, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } },
  ],
};

/** Die sechs neuen Sahr-Gegner: drei normale Rollen und drei Eliten. */
export const sahrNewEnemies: EnemyDef[] = [
  wundschakal,
  {
    id: 'schleierwacht', name: 'Schleierwacht', tier: 'normal', maxHp: 31, startBlock: 3, look: 'duenenlaeufer',
    line: 'Die Schleierwacht begleitet Reisende der Drakaren durch die heißesten Gebiete. Der breite Stoffschirm ihrer Ausrüstung bietet den Menschen neben ihr Schutz.',
    script: [
      { kind: 'guard', amount: 7 },
      { kind: 'attack', damage: 13, rider: 'jam' },
      { kind: 'guard', amount: 8 },
      { kind: 'attack', damage: 14 },
    ],
    scriptAlone: [{ kind: 'attack', damage: 13, rider: 'jam' }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 14 }],
  },
  {
    id: 'spiegelspaeher', name: 'Spiegelspäher', tier: 'normal', maxHp: 30, startBlock: 2, look: 'musterleser',
    line: 'Der Spiegelspäher beobachtet die Dünen mithilfe seiner kleinen optischen Ausrüstung. Er arbeitet meist zusammen mit einer Schleierwacht, deren Schutz ihm freie Sicht verschafft.',
    script: [
      { kind: 'attack', damage: 12, pick: 'lowest', bonus: { when: 'partner', partnerId: 'schleierwacht', amount: 3 } },
      { kind: 'attack', damage: 16, pick: 'busiest', bonus: { when: 'partner', partnerId: 'schleierwacht', amount: 3 } },
      { kind: 'block', amount: 7 },
    ],
  },
  {
    id: 'sandkamm', name: 'Sandkamm', tier: 'elite', maxHp: 92, startBlock: 5, look: 'sandglasmotte',
    line: 'Der Sandkamm lebt zwischen den Dünen und hinterlässt tiefe Furchen im Sand. Andere Wüstentiere folgen manchmal seiner Spur und suchen dort nach Beute.',
    // One bounded, ordinary (26 LP) reinforcement; no boss brood or recursive summoning.
    summon: { at: [0.6], unit: wundschakal },
    script: [
      { kind: 'attack', damage: 18, pick: 'wounded', bonus: { when: 'wounded', amount: 3 } },
      { kind: 'guard', amount: 10 },
      { kind: 'sweep', damage: 10 },
      { kind: 'attack', damage: 19, rider: 'wound' },
      { kind: 'rest' },
    ],
  },
  {
    id: 'durstvogt', name: 'Durstvogt', tier: 'elite', maxHp: 96, startBlock: 6, look: 'salzsammler',
    line: 'Der Durstvogt überwacht für seine Fraktion die Abgabe der Wasserrationen. Er duldet selten, dass Reisende ihre Vorräte oder ihre Kräfte ohne seine Zustimmung einsetzen.',
    script: [
      { kind: 'attack', damage: 17, pick: 'lowest', rider: 'jam' },
      { kind: 'attack', damage: 18, bonus: { when: 'loud', amount: 5 } },
      { kind: 'buff', amount: 2 },
      { kind: 'attack', damage: 23, pick: 'lowest', bonus: { when: 'open', amount: 4 } },
      { kind: 'block', amount: 10 },
    ],
  },
  {
    id: 'spiegelrichterin', name: 'Spiegelrichterin', tier: 'elite', maxHp: 98, startBlock: 6, look: 'vordenker',
    line: 'Die Spiegelrichterin kennt die Ausbildung der Mutanten und trägt eine verspiegelte Schutzrüstung. Sie ist es gewohnt, ihre Gegner eine Weile zu beobachten, bevor sie selbst angreift.',
    reacts: { kind: 'parry', less: 4 },
    script: [
      { kind: 'block', amount: 10 },
      { kind: 'attack', damage: 19, pick: 'highest', order: true },
      { kind: 'attack', damage: 22, pick: 'lowest', bonus: { when: 'open', amount: 3 } },
      { kind: 'sweep', damage: 9 },
      { kind: 'rest' },
    ],
  },
];

export const sahrNewFactions: Readonly<Record<string, FactionId>> = {
  wundschakal: 'wildnis',
  schleierwacht: 'drakaren',
  spiegelspaeher: 'mutanten',
  sandkamm: 'wildnis',
  durstvogt: 'drakaren',
  spiegelrichterin: 'mutanten',
};
