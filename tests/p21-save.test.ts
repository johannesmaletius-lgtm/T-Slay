import { describe, expect, test } from 'vitest';
import legacy from './fixtures/saves-vor-p10.json';
import { enemyById } from '../src/content/enemies';
import { createBattle } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';

describe('P21 im Spielstand', () => {
  const bonded = (change?: (bonus: { partnerId: string; amount: number }) => void) => {
    const r = R.newRun({ seed: 'verbund', mode: 'expedition' }), node = r.map.nodes.find((n) => n.layer === 0)!;
    const battle = createBattle({ seed: 1, team: r.team, enemies: [enemyById['hafensender']!, enemyById['kettenwart']!] }).state;
    const it = battle.enemies[0]!.intent!;
    if (it.kind !== 'attack' || it.bonus?.when !== 'partner') throw new Error('Verbund fehlt');
    change?.(it.bonus);
    return serializeRun({ ...r, screen: 'battle', battleTier: 'normal', pos: node.id, path: [node.id], battle });
  };

  test('ein laufender Verbund übersteht das Speichern, ein kaputter wird abgelehnt', () => {
    expect(loadRun(bonded())).not.toBeNull();
    expect(loadRun(bonded((x) => { x.partnerId = 'gibtsnicht'; }))).toBeNull();
    expect(loadRun(bonded((x) => { x.amount = -4; }))).toBeNull();
  });

  test('alte Bossbeute aus Maren trägt den heutigen Namen, der Spielstand bleibt, wie er war', () => {
    const old = Object.entries(legacy).filter(([k]) => k.endsWith('bossbeute')).map(([, v]) => loadRun(JSON.stringify(v))!);
    expect(old.length).toBeGreaterThan(0);
    for (const r of old) {
      expect(r.reward!.title).toBe('Maren liegt hinter euch');
      expect(R.rewardTitle(r)).toBe('Mareen liegt hinter euch');
    }
  });
});
