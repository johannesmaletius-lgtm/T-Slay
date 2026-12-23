import { createBattle, useSkill } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleState, EnemyDef } from '../src/core/types';

export const dummy = (over: Partial<EnemyDef> = {}): EnemyDef => ({ id: 'dummy', name: 'Attrappe', maxHp: 40, tier: 'normal', script: [{ kind: 'rest' }], line: '', ...over });
export const battle = (enemies: EnemyDef[], over: Partial<BattleConfig> = {}): BattleState => createBattle({ seed: 7, team: ['kael', 'nyra', 'veyr', 'sera'], enemies, ...over }).state;
export const act = (s: BattleState, skillId: string, targetId?: string) => {
  const r = useSkill(s, { actorId: skillId.split('_')[0]!, skillId, targetId });
  if (!r.ok) throw new Error(`${skillId}: ${r.reason}`);
  return r;
};
