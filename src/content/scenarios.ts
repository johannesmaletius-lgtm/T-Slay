import type { BattleConfig } from '../core/battle';
import { createBattle } from '../core/battle';
import type { BattleState, EnemyDef } from '../core/types';
import { enemyById } from './enemies';
import { startTeam } from './heroes';

const base = (id: string, maxHp: number, script: EnemyDef['script'], startBlock = 0): EnemyDef => ({ ...enemyById[id]!, maxHp, startBlock, script, script2: undefined, scriptAlone: undefined });
const make = (cfg: Omit<BattleConfig, 'seed' | 'team'>, tweak: (s: BattleState) => void): BattleState => {
  const { state } = createBattle({ seed: 1, team: startTeam, ...cfg });
  tweak(state);
  return state;
};
const aim = (s: BattleState, i: number, targetId: string) => {
  const it = s.enemies[i]!.intent;
  if (it?.kind === 'attack') it.targetId = targetId;
};

/** Feste Startlagen aus docs/gameplay/TEST-MATRIX-P1.md. Aufruf im Spiel über #szenario-a1 bis #szenario-a3. */
export const scenarios: Record<string, () => BattleState> = {
  a1: () => make({ enemies: [base('hofgardist', 16, [{ kind: 'attack', damage: 12 }]), base('signaltraeger', 21, [{ kind: 'block', amount: 8 }, { kind: 'attack', damage: 9 }])] }, (s) => aim(s, 0, 'sera')),
  a2: () => make({ enemies: [base('hofgardist', 24, [{ kind: 'attack', damage: 10 }, { kind: 'block', amount: 8 }], 8), base('pikenier', 18, [{ kind: 'attack', damage: 9 }])] }, (s) => { aim(s, 0, 'kael'); aim(s, 1, 'sera'); }),
  a3: () => make({ hp: { sera: 18 }, enemies: [base('nebellaeufer', 26, [{ kind: 'attack', damage: 14, rider: 'wound' }]), base('signaltraeger', 14, [{ kind: 'block', amount: 8 }, { kind: 'attack', damage: 9 }])] }, (s) => {
    aim(s, 0, 'sera');
    s.heroes.find((h) => h.uid === 'sera')!.wound = 2;
    for (const id of ['nyra_trail', 'kael_cover']) s.skills[id] = { readyRound: 2, usedRound: 0, uses: 1 };
  }),
};
