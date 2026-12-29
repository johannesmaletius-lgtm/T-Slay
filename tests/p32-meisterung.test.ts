import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import type { RunState } from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { resolveSkill } from '../src/core/battle';
import { worlds } from '../src/content/worlds';
import { upgrades } from '../src/content/upgrades';
import { skillChanges } from '../src/ui/text';
import type { Grade } from '../src/core/types';
import { act, battle, dummy } from './util';

const START = ['kael_breach', 'kael_cover', 'kael_bastion', 'nyra_cut', 'nyra_trail', 'nyra_flurry', 'veyr_fragment', 'veyr_disrupt', 'veyr_redirect', 'sera_pulse', 'sera_clean', 'sera_reserve'];
const all = (g: Grade, n = 12) => Object.fromEntries(START.slice(0, n).map((id) => [id, g]));
const win = (r: RunState): RunState => {
  const b = structuredClone(r.battle!);
  b.phase = 'won';
  b.enemies.forEach((e) => (e.hp = 0));
  return R.finishBattle({ ...r, battle: b });
};
/** Ein gewonnener Kampf dieser Art in der gewünschten Welt. */
const after = (type: string, act: number, ups: Record<string, Grade>, seed = 'm'): RunState => {
  let r = R.newRun({ seed, difficulty: 0 });
  r = { ...r, act, upgrades: ups, bossEncounter: worlds[act]!.encounters.boss[0] };
  const node = r.map.nodes.find((n) => n.type === type)!, prev = r.map.nodes.find((n) => n.next.includes(node.id));
  return win(R.enterNode({ ...r, pos: prev?.id ?? null }, node.id));
};
const masters = (r: RunState) => r.reward!.boons.filter((b) => b.kind === 'master');

describe('Meisterungen je Technik', () => {
  test('jede verbesserte Fassung hat genau zwei, beide machen sie nur besser', () => {
    for (const u of upgrades) {
      const now = resolveSkill(u.skillId, { [u.skillId]: u.variant })!, options = R.masterOptions(u.skillId, u.variant);
      expect(new Set(options).size, u.id).toBe(2);
      const texts = options.map((m) => {
        const next = resolveSkill(u.skillId, { [u.skillId]: `${u.variant}+${m}` })!, changes = skillChanges(now, next);
        expect(changes.length, `${u.id} ${m}`).toBeGreaterThan(0);
        for (const c of changes) { expect(c.good, `${u.id} ${m}: ${c.text}`).toBe(true); expect(c.text.length).toBeLessThanOrEqual(46); }
        expect(next.name).toBe(`${now.name} II`);
        return changes.map((c) => c.text).join();
      });
      expect(texts[0], u.id).not.toBe(texts[1]);
    }
  });
  test('Gegenimpuls bleibt bei vier Energie', () => {
    for (const m of R.masterOptions('veyr_redirect', 'b')) expect(resolveSkill('veyr_redirect', { veyr_redirect: `b+${m}` })!.cost).toBe(4);
  });
  test('wirken im Kampf', () => {
    const plain = act(battle([dummy()], { upgrades: { nyra_cut: 'a' } }), 'nyra_cut', 'e0').state, better = act(battle([dummy()], { upgrades: { nyra_cut: 'a+kern' } }), 'nyra_cut', 'e0').state;
    expect(plain.enemies[0]!.hp - better.enemies[0]!.hp).toBe(3);
    expect(act(battle([dummy()], { upgrades: { nyra_cut: 'a+faehrte' } }), 'nyra_cut', 'e0').state.enemies[0]!.marked).toBe(true);
  });
});

describe('Angebot', () => {
  test('erst ab der zweiten Welt und nie nach normalen Kämpfen', () => {
    expect(masters(after('elite', 0, all('a')))).toEqual([]);
    expect(masters(after('boss', 0, all('a', 6)))).toEqual([]);
    expect(masters(after('battle', 1, all('a', 6)))).toEqual([]);
    expect(masters(after('elite', 1, {}))).toEqual([]);
  });
  test('Elite: ein Paar, eine Verbesserung und ein Tausch; Boss: ein Paar und zwei Verbesserungen', () => {
    for (let i = 0; i < 12; i++) {
      const e = after('elite', 1, all('a', 6), `e${i}`), b = after('boss', 1, all('b', 6), `b${i}`);
      expect(e.reward!.boons.map((x) => x.kind).sort()).toEqual(['master', 'master', 'skill', 'upgrade']);
      expect(b.reward!.boons.map((x) => x.kind).sort()).toEqual(['master', 'master', 'upgrade', 'upgrade']);
      for (const r of [e, b]) { const [x, y] = masters(r) as { id: string; master: string }[]; expect(x!.id).toBe(y!.id); expect(x!.master).not.toBe(y!.master); }
    }
  });
  test('ist alles verbessert, füllt ein zweites Paar auf', () => {
    const r = after('elite', 1, all('a'));
    expect(masters(r)).toHaveLength(4);
    expect(new Set(masters(r).map((b) => (b as { id: string }).id)).size).toBe(2);
  });
  test('nehmen: gilt sofort, das Gegenstück ist vergeben, noch einmal geht nicht', () => {
    const r = after('boss', 1, all('a', 6)), at = r.reward!.boons.findIndex((b) => b.kind === 'master'), b = r.reward!.boons[at] as { id: string; master: 'kern' };
    const n = R.takeBoon(r, at);
    expect(n.upgrades[b.id]).toBe(`a+${b.master}`);
    expect(R.isMastered(n, b.id)).toBe(true);
    for (const m of R.masterOptions(b.id, 'a')) expect(R.canMaster(n, b.id, m)).toBe(false);
  });
  test('zwei nehmen: nach der ersten Meisterung liegt ihr Gegenstück nicht mehr aus', () => {
    const r = after('boss', 1, all('a', 6));
    r.reward!.extra = 1;
    const at = r.reward!.boons.findIndex((b) => b.kind === 'master'), n = R.takeBoon(r, at);
    expect(n.reward!.boonTaken).toBe(false);
    expect(n.reward!.boons.map((b) => b.kind)).toEqual(['upgrade', 'upgrade']);
  });
  test('neu auslegen behält die Mischung', () => {
    const r = { ...after('elite', 1, all('a', 6)), water: 500 }, n = R.reroll(r);
    expect(n.water).toBeLessThan(500);
    expect(n.reward!.boons.map((b) => b.kind).sort()).toEqual(['master', 'master', 'skill', 'upgrade']);
  });
  test('ein Techniktausch nimmt auch die Meisterung mit', () => {
    const r = { ...after('elite', 1, all('a+kern')) }, at = r.reward!.boons.findIndex((b) => b.kind === 'skill');
    const n = R.takeBoon(r, at);
    expect(Object.keys(n.upgrades)).toHaveLength(11);
  });
});

describe('Markt', () => {
  const shop = (actNo: number, ups: Record<string, Grade>): RunState => {
    let r = R.newRun({ seed: 'markt', difficulty: 0 });
    const node = r.map.nodes.find((n) => n.type === 'shop')!, prev = r.map.nodes.find((n) => n.next.includes(node.id));
    r = { ...r, act: actNo, upgrades: ups, water: 999, pos: prev?.id ?? null };
    return R.enterNode(r, node.id);
  };
  test('ab der zweiten Welt ein Paar statt zwei Verbesserungen, einer schließt den anderen aus', () => {
    expect(shop(0, all('a', 6)).shop!.some((x) => x.kind === 'master')).toBe(false);
    const r = shop(1, all('a', 6)), at = r.shop!.findIndex((x) => x.kind === 'master');
    expect(r.shop!.filter((x) => x.kind === 'master')).toHaveLength(2);
    expect(r.shop!.filter((x) => x.kind === 'upgrade')).toHaveLength(1);
    const n = R.buy(r, at);
    expect(n.water).toBe(999 - r.shop![at]!.price);
    expect(R.buy(n, at + 1)).toBe(n);
  });
});

describe('Speichern', () => {
  const round = (r: RunState) => loadRun(serializeRun(r));
  test('Beute, Markt und Kampf mit Meisterung überstehen das Laden', () => {
    const r = after('elite', 1, { ...all('a', 6), kael_breach: 'a+kern' });
    expect(round(r)).toEqual(r);
  });
  test('alte Stände mit a und b bleiben gültig, Erfundenes nicht', () => {
    const r = after('elite', 1, all('b', 6)), bad = (g: string) => round({ ...r, upgrades: { ...r.upgrades, nyra_cut: g as Grade } });
    expect(round(r)).toEqual(r);
    expect(bad('a+faehrte')).not.toBeNull();
    for (const g of ['c', 'a+', 'a+quatsch', 'a+klaerung', 'a+kern+kern', '+kern']) expect(bad(g), g).toBeNull();
  });
});
