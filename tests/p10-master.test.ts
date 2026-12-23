import { describe, expect, test } from 'vitest';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import manifest from '../src/content/asset-manifest.json';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { EnemyDef, Move } from '../src/core/types';
import { bossRule } from '../src/ui/text';
import { playRun } from '../scripts/bot';

type Kind = 'battle' | 'elite' | 'boss';
const run = (difficulty: number, mode: R.RunMode = 'expedition', seed = 'meister') => R.newRun({ seed, mode, difficulty });
/** Betritt in Welt `act` einen Ort dieser Art auf Ebene `layer`, ohne den Weg dorthin zu spielen. */
const enter = (difficulty: number, act: number, type: Kind, o: { layer?: number; seed?: string; boss?: string[] } = {}) => {
  const r = run(difficulty, 'expedition', o.seed);
  r.act = act;
  r.map = R.expeditionMap(r.seed, act);
  if (o.boss) r.bossEncounter = o.boss;
  const layer = o.layer ?? 0, node = r.map.nodes.find((n) => n.layer === layer)!;
  if (layer > 0) { r.pos = r.map.nodes.find((n) => n.next.includes(node.id))!.id; r.path = [r.pos]; }
  node.type = type;
  return R.enterNode(r, node.id);
};
const moves = (d: EnemyDef): Move[] => [d.script, d.script2 ?? [], d.scriptAlone ?? []].flat();
const breaks = (d: EnemyDef) => moves(d).flatMap((m) => (m.kind === 'charge' ? [m.threshold] : []));
const hits = (d: EnemyDef) => moves(d).flatMap((m) => (m.kind === 'attack' || m.kind === 'sweep' ? [m.damage] : []));
/** Ebenen des letzten Abschnitts, auf denen gekämpft werden kann. */
const fortress = (act: number) => { const [a, b, c] = worlds[act]!.expedition.sections as [number, number, number]; return Array.from({ length: c }, (_, i) => a + 1 + b + 1 + i); };
const ids = (r: R.RunState) => r.battle!.enemies.map((e) => e.defId);

describe('Meistergrade gibt es nur in der Expedition', () => {
  test('der kurze Run endet bei 5, die Expedition bei 10', () => {
    expect(R.maxDifficulty).toEqual({ kurz: 5, expedition: 10 });
    expect(R.difficultyText('kurz')).toHaveLength(6);
    expect(R.difficultyText('expedition')).toHaveLength(11);
  });
  test('ein Sieg schaltet genau den nächsten Grad frei, ab 6 nur in der Expedition', () => {
    const win = (difficulty: number, mode: R.RunMode, unlocked: number, screen: R.Screen = 'won') => R.unlockedBy({ ...run(difficulty, mode), screen }, unlocked);
    expect(win(0, 'kurz', 0)).toBe(1);
    expect(win(4, 'kurz', 4)).toBe(5);
    expect(win(5, 'kurz', 5)).toBeNull();
    expect(win(5, 'expedition', 5)).toBe(6);
    expect(win(9, 'expedition', 9)).toBe(10);
    expect(win(10, 'expedition', 10)).toBeNull();
    expect(win(3, 'expedition', 7)).toBeNull();
    expect(win(5, 'expedition', 5, 'lost')).toBeNull();
  });
  test('Stände mit Grad 10 laden in der Expedition, im kurzen Run bleibt 5 die Grenze', () => {
    for (const d of [0, 5, 6, 10]) expect(loadRun(serializeRun(run(d)))?.difficulty).toBe(d);
    expect(loadRun(serializeRun(run(11)))).toBeNull();
    expect(loadRun(serializeRun(run(5, 'kurz')))?.difficulty).toBe(5);
    expect(loadRun(serializeRun(run(6, 'kurz')))).toBeNull();
    const old = JSON.parse(serializeRun(run(6, 'kurz'))) as Record<string, unknown>;
    delete old['mode'];
    expect(loadRun(JSON.stringify(old))).toBeNull();
  });
});

describe('Grad 6: weniger Wasser zum Start', () => {
  test('25 statt 30, vorher nicht', () => {
    expect([0, 5, 6, 10].map((d) => run(d).water)).toEqual([30, 30, 25, 25]);
  });
});

describe('Grad 7: Block in Elitekämpfen', () => {
  test('jeder Gegner im Elitekampf beginnt mit 2 Block mehr, sonst niemand', () => {
    for (const act of [0, 1, 2]) for (const type of ['battle', 'elite', 'boss'] as const) {
      const before = enter(6, act, type).battle!, after = enter(7, act, type).battle!;
      const base = (b: typeof before) => b.enemies.map((e) => b.defs[e.uid]!.startBlock ?? 0);
      expect(base(after), `${act} ${type}`).toEqual(base(before).map((n) => n + (type === 'elite' ? R.masterSteps.block : 0)));
      expect(after.enemies.map((e) => e.block)).toEqual(before.enemies.map((e) => e.block + (type === 'elite' ? R.masterSteps.block : 0)));
    }
  });
});

describe('Grad 8: schwerere Gruppen in der Festung', () => {
  test('nur im letzten Abschnitt und erst ab Grad 8', () => {
    for (const [act, w] of worlds.entries()) for (const seed of ['a', 'b', 'c']) {
      for (const layer of fortress(act)) {
        expect(w.expedition.late).toContainEqual(ids(enter(7, act, 'battle', { layer, seed })));
        expect(w.expedition.hard).toContainEqual(ids(enter(8, act, 'battle', { layer, seed })));
      }
      for (const layer of [0, w.expedition.sections[0]! + 1]) expect(ids(enter(8, act, 'battle', { layer, seed }))).toEqual(ids(enter(7, act, 'battle', { layer, seed })));
    }
  });
  test('genug Gruppen, damit sich in einer Festung keine wiederholt', () => {
    for (const [act, w] of worlds.entries()) {
      expect(w.expedition.hard.length, w.id).toBeGreaterThanOrEqual(fortress(act).length);
      const seen = fortress(act).map((layer) => ids(enter(8, act, 'battle', { layer })).join('+'));
      expect(new Set(seen).size, w.id).toBe(seen.length);
    }
  });
  test('drei Gegner, keine bekannte Gruppe, ein Dieb und ein Befehl, und niemand sieht aus wie ein anderer', () => {
    const own = manifest as Record<string, unknown>, look = (id: string) => (own[`enemy/${id}/idle-01`] ? id : enemyById[id]!.look ?? id);
    const key = (x: string[]) => [...x].sort().join('+');
    for (const w of worlds) {
      const known = [...Object.values(w.encounters).flat(), ...w.expedition.mid, ...w.expedition.late].map(key);
      for (const x of w.expedition.hard) {
        const defs = x.map((id) => enemyById[id]!), name = x.join('+');
        expect(x, name).toHaveLength(3);
        expect(known).not.toContain(key(x));
        expect(defs.every((d) => d.tier === 'normal'), name).toBe(true);
        expect(defs.filter((d) => d.bounty).length, name).toBeLessThanOrEqual(1);
        expect(defs.filter((d) => d.script.some((m) => m.kind === 'attack' && m.order)).length, name).toBeLessThanOrEqual(1);
        expect(new Set([...new Set(x)].map(look)).size, name).toBe(new Set(x).size);
      }
    }
  });
});

describe('Grad 9: Lager heilen weniger', () => {
  test('drei Punkte weniger als ab Grad 2, der Ozai-Vertrag zieht weiter fünf ab', () => {
    const heal = (d: number, contract: string | null = null) => Math.round(100 * R.restPercent({ ...run(d), contract }));
    expect([8, 9, 10].map((d) => heal(d))).toEqual([30, 27, 27]);
    expect(heal(9, 'ozai')).toBe(22);
  });
});

describe('Grad 10: Ladungen der Bosse brechen später', () => {
  const all = worlds.flatMap((w, act) => w.encounters.boss.map((boss) => ({ act, boss })));
  test('jede Bossladung braucht 2 LP mehr, LP und Schaden bleiben gleich', () => {
    for (const { act, boss } of all) {
      const nine = enter(9, act, 'boss', { boss }).battle!, ten = enter(10, act, 'boss', { boss }).battle!;
      expect(ten.enemies.map((e) => e.maxHp)).toEqual(nine.enemies.map((e) => e.maxHp));
      for (const e of ten.enemies) {
        const a = nine.defs[e.uid]!, b = ten.defs[e.uid]!;
        expect(breaks(b), b.name).toEqual(breaks(a).map((n) => n + R.masterSteps.threshold));
        expect(hits(b), b.name).toEqual(hits(a));
      }
      expect(ten.enemies.some((e) => breaks(ten.defs[e.uid]!).length > 0), boss.join('+')).toBe(true);
    }
  });
  test('Eliten und normale Gegner behalten ihre Ladung', () => {
    for (const act of [0, 1, 2]) for (const type of ['battle', 'elite'] as const) {
      const nine = enter(9, act, type).battle!, ten = enter(10, act, type).battle!;
      expect(ten.enemies.map((e) => breaks(ten.defs[e.uid]!))).toEqual(nine.enemies.map((e) => breaks(nine.defs[e.uid]!)));
    }
  });
  test('die Karte nennt vor dem Kampf dieselbe Zahl, die im Kampf gilt', () => {
    const note = (d: number) => bossRule(R.bossDefs({ ...run(d), bossEncounter: ['gezeitenrichter'] }));
    expect(note(9)).toContain('20 LP Schaden');
    expect(note(10)).toContain('22 LP Schaden');
  });
});

describe('Regeln stehen vor dem Start da', () => {
  test('jeder Grad nennt alle Regeln bis zu ihm, eine ersetzte nur einmal', () => {
    const rules = (d: number) => R.difficultyRules('expedition', d), text = R.difficultyText('expedition');
    expect(rules(0)).toEqual([text[0]]);
    expect(rules(1)).toEqual([text[1]]);
    expect(rules(8)).toEqual(text.slice(1, 9));
    expect(rules(10)).toEqual([text[1], ...text.slice(3)]);
    expect(rules(10).filter((x) => x.includes('Lager'))).toHaveLength(1);
    expect(R.difficultyRules('kurz', 5)).toEqual(R.difficultyText('kurz').slice(1));
  });
  test('die Zahlen im Text sind die Zahlen der Regeln', () => {
    const text = R.difficultyText('expedition'), m = R.masterSteps;
    expect(text[6]).toContain(`${m.water} statt 30 Wasser`);
    expect(text[7]).toContain(`${m.block} Block`);
    expect(text[8]).toContain('Festung');
    expect(text[9]).toContain(`${Math.round(m.rest * 100)} %`);
    expect(text[10]).toContain(`${m.threshold} LP`);
  });
});

describe('Ganze Runs auf Meistergraden', () => {
  test('jeder Schritt lässt sich speichern und gleich wieder laden', () => {
    for (const d of [6, 8, 10]) {
      let steps = 0;
      const end = playRun(`meister-${d}`, 'zufall', d, undefined, (r) => {
        steps++;
        if (r.screen !== 'won' && r.screen !== 'lost') expect(loadRun(serializeRun(r))).toEqual(JSON.parse(JSON.stringify(r)));
      }, true, 'expedition');
      expect(['won', 'lost']).toContain(end.screen);
      expect(end.difficulty).toBe(d);
      expect(steps).toBeGreaterThan(5);
    }
  });
});
