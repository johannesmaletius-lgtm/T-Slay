import { describe, expect, test } from 'vitest';
import { enemyById } from '../src/content/enemies';
import { createBattle, endRound, forecast, legalTargets, resolveSkill, useSkill } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState } from '../src/core/types';
import { battle, dummy } from './util';

const slash = dummy({ script: [{ kind: 'attack', damage: 12 }] });

describe('Spielstand nach einem Treffer, den erst die Verbesserung bringt', () => {
  const stored = (skillId: string, path: 'a' | 'b', team = ['kael', 'nyra', 'veyr', 'sera']) => {
    const r = R.newRun({ seed: 'treffer', team }), node = r.map.nodes.find((n) => n.layer === 0)!, upgrades = { [skillId]: path };
    const learned = [skillId];
    const s = createBattle({ seed: 1, team, enemies: [enemyById['wachposten']!, enemyById['wachposten']!], upgrades, learned }).state;
    const hero = skillId.split('_')[0]!, used = useSkill(s, { actorId: hero, skillId, targetId: 'e0' });
    if (!used.ok) throw new Error(used.reason);
    return { hero, state: used.state, json: serializeRun({ ...r, upgrades, learned, screen: 'battle', battleTier: 'normal', pos: node.id, path: [node.id], battle: used.state }) };
  };

  test.each(['veyr_vorahnung', 'nyra_windruf'])('%s bleibt nach dem Neuladen gültig', (id) => {
    const deals = (['a', 'b'] as const).find((p) => resolveSkill(id, { [id]: p })!.effects.some((fx) => fx.type === 'damage'))!;
    const { hero, state, json } = stored(id, deals);
    expect(state.heroes.find((h) => h.uid === hero)!.lastStrike?.skillId).toBe(id);
    expect(loadRun(json)?.battle).toEqual(state);
  });

  test('eine Technik ohne Schaden als letzter Treffer wird weiter abgelehnt', () => {
    const { json } = stored('veyr_vorahnung', 'b');
    const r = JSON.parse(json);
    r.battle.upgrades = {}; r.upgrades = {};
    expect(loadRun(JSON.stringify(r))).toBeNull();
  });
});

describe('Vorschau und Ziele', () => {
  test('rettet Letzter Atem einen Helden, sagt es die Vorschau', () => {
    const s = battle([slash], { relics: ['letzter_atem'], hp: { kael: 5 } });
    const it = s.enemies[0]!.intent;
    if (it?.kind !== 'attack') throw new Error('Angriff fehlt');
    const target: BattleState = { ...s, enemies: [{ ...s.enemies[0]!, intent: { ...it, targetId: 'kael' } }] };
    expect(forecast(target)['kael']).toMatchObject({ hp: 1, loss: 4, dies: false, saved: true });
    expect(endRound(target).state.heroes.find((h) => h.uid === 'kael')!.hp).toBe(1);
    expect(forecast({ ...target, flags: { ...target.flags, atem: 1 } })['kael']).toMatchObject({ dies: true, saved: false });
  });

  test('ein zurückgeworfener Angriff lässt sich nicht auf einen Helden umlenken', () => {
    const s = battle([slash]), it = s.enemies[0]!.intent;
    if (it?.kind !== 'attack') throw new Error('Angriff fehlt');
    expect(legalTargets(s, 'veyr_redirect')).toEqual(['e0']);
    s.enemies[0]!.intent = { ...it, targetId: 'e0', origTargetId: it.targetId, reflected: true };
    expect(legalTargets(s, 'veyr_redirect')).toEqual([]);
  });
});
