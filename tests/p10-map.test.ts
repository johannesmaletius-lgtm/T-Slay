import { createHash } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { generateExpedition, generateMap, type MapNode, type RunMap } from '../src/core/map';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { worlds } from '../src/content/worlds';
import old from './fixtures/saves-vor-p10.json';

const SEEDS = 150;
const long = (seed: string, act = 0): RunMap => R.expeditionMap(seed, act);
const maps = worlds.map((_, act) => Array.from({ length: SEEDS }, (_, i) => long(`p10-${i}`, act)));
const byId = (m: RunMap) => Object.fromEntries(m.nodes.map((n) => [n.id, n]));
const isFight = (n: MapNode) => ['battle', 'elite', 'boss'].includes(n.type);

/** Geht jeden vollständigen Weg wirklich ab, absichtlich ohne die Prüfung aus dem Generator. */
function walk(m: RunMap, visit: (path: MapNode[]) => void): void {
  const by = byId(m);
  const step = (path: MapNode[]): void => {
    const here = path[path.length - 1]!;
    if (here.type === 'boss') return visit(path);
    for (const x of here.next) step([...path, by[x]!]);
  };
  for (const n of m.nodes) if (n.layer === 0) step([n]);
}

describe('Expedition: Karte', () => {
  test('drei Welten mit 10, 12 und 14 Ebenen vor dem Boss, zusammen 39 Orte', () => {
    expect(maps.map((l) => new Set(l.map((m) => m.layers)))).toEqual([new Set([10]), new Set([12]), new Set([14])]);
    const places = maps.map(([m]) => { const seen = new Set<number>(); walk(m!, (p) => seen.add(p.length)); return [...seen]; });
    expect(places).toEqual([[11], [13], [15]]);
  });

  test('jeder Weg: Markt, zwei Lager, Lager vor dem Boss, höchstens drei Kämpfe in Folge, Kampfzahl im Rahmen', () => {
    maps.forEach((list, act) => {
      const [lo, hi] = [[6, 8], [7, 9], [8, 10]][act]!;
      for (const m of list) {
        const bad = new Set<string>();
        walk(m, (p) => {
          let row = 0, worst = 0;
          for (const n of p) { row = isFight(n) ? row + 1 : 0; worst = Math.max(worst, row); }
          const fights = p.filter(isFight).length;
          if (!p.some((n) => n.type === 'shop')) bad.add('ohne Markt');
          if (p.filter((n) => n.type === 'rest').length < 2) bad.add('weniger als zwei Lager');
          if (p[p.length - 2]!.type !== 'rest') bad.add('kein Lager vor dem Boss');
          if (worst > 3) bad.add(`${worst} Kämpfe in Folge`);
          if (fights < lo! || fights > hi!) bad.add(`${fights} Kämpfe`);
        });
        expect([...bad]).toEqual([]);
      }
    });
  }, 30_000);

  test('der Einstieg ist immer ein normaler Kampf mit mehreren Startorten', () => {
    for (const m of maps.flat()) {
      const start = m.nodes.filter((n) => n.layer === 0);
      expect(start.every((n) => n.type === 'battle')).toBe(true);
      expect(start.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('eine Elite ist nie Pflicht, kommt aber in jeder Welt vor', () => {
    for (const m of maps.flat()) {
      const by = byId(m);
      expect(m.nodes.some((n) => n.type === 'elite')).toBe(true);
      for (const n of m.nodes) if (n.next.length) expect(n.next.some((x) => by[x]!.type !== 'elite')).toBe(true);
    }
  });

  test('jeder Abschnitt bietet mindestens eine Gabelung mit verschiedenen Orten', () => {
    for (const m of maps.flat()) {
      const by = byId(m);
      let from = 0;
      for (const depth of m.sections!) {
        const inside = m.nodes.filter((n) => n.layer >= from - 1 && n.layer < from + depth - 1);
        expect(inside.some((n) => new Set(n.next.map((x) => by[x]!.type)).size > 1)).toBe(true);
        from += depth + 1;
      }
    }
  });

  test('alles ist erreichbar, Wege kreuzen sich nicht, jeder Ort hat eine eigene Kennung', () => {
    for (const m of maps.flat()) {
      const by = byId(m);
      expect(Object.keys(by)).toHaveLength(m.nodes.length);
      const reach = new Set(m.nodes.filter((n) => n.layer === 0).map((n) => n.id));
      for (const n of m.nodes) { expect(reach.has(n.id)).toBe(true); n.next.forEach((x) => reach.add(x)); }
      for (const a of m.nodes) for (const x of a.next) expect(by[x]!.layer).toBe(a.layer + 1);
      for (const a of m.nodes) for (const b of m.nodes) if (a.layer === b.layer && a.col < b.col)
        for (const x of a.next) for (const y of b.next) expect(by[x]!.col).toBeLessThanOrEqual(by[y]!.col);
    }
  });

  test('kein Lager und kein Markt direkt hintereinander', () => {
    for (const m of maps.flat()) for (const n of m.nodes) if (n.type === 'rest' || n.type === 'shop') for (const x of n.next) expect(byId(m)[x]!.type).not.toBe(n.type);
  });

  test('im Schnitt 22 bis 26 Kämpfe je Run', () => {
    let sum = 0;
    for (const list of maps) { let fights = 0, paths = 0; for (const m of list) walk(m, (p) => { paths++; fights += p.filter(isFight).length; }); sum += fights / paths; }
    expect(sum).toBeGreaterThanOrEqual(22);
    expect(sum).toBeLessThanOrEqual(26);
  }, 30_000);

  test('unmögliche Vorgaben brechen ab, statt endlos zu würfeln', () => {
    expect(() => generateExpedition({ rng: 1 }, { sections: [3, 2, 2], fights: [40, 41] })).toThrow();
  });
});

describe('Expedition: Seed und Modus', () => {
  const start = (seed: string) => R.newRun({ seed, mode: 'expedition' });
  test('gleicher Seed ergibt dieselbe Karte, verschiedene Seeds verschiedene', () => {
    expect(long('a', 1)).toEqual(long('a', 1));
    expect(new Set(maps[0]!.map((m) => JSON.stringify(m))).size).toBeGreaterThan(SEEDS * 0.95);
  });
  test('die Karte hängt nicht davon ab, wie vorher gespielt wurde', () => {
    const boss = (rng: number) => {
      let r: R.RunState = { ...start('weg'), rng, screen: 'reward', reward: { title: '', water: 0, boons: [], relics: [], boonTaken: true, relicTaken: true, boss: true } };
      r = R.leaveReward(r);
      return r.map;
    };
    expect(boss(1)).toEqual(boss(99));
    expect(boss(1)).toEqual(long('weg', 1));
  });
  test('Weltwechsel bleibt im gewählten Modus', () => {
    const next = (r: R.RunState) => R.leaveReward({ ...r, screen: 'reward', reward: { title: '', water: 0, boons: [], relics: [], boonTaken: true, relicTaken: true, boss: true } }).map.layers;
    expect(next(start('m'))).toBe(12);
    expect(next(R.newRun({ seed: 'm', mode: 'kurz' }))).toBe(7);
    expect(next({ ...start('m'), act: 1 })).toBe(14);
  });
  test('ohne Angabe bleibt es beim kurzen Run', () => {
    expect(R.newRun({ seed: 'k' }).map).toEqual(R.newRun({ seed: 'k', mode: 'kurz' }).map);
    expect(R.newRun({ seed: 'k' }).map.layers).toBe(6);
  });
  test('kurze Karten sind Bit für Bit wie vor P10', () => {
    const sha = (l: number) => createHash('sha256').update(JSON.stringify(Array.from({ length: 300 }, (_, i) => generateMap({ rng: i * 7919 }, l)))).digest('hex').slice(0, 16);
    expect([sha(6), sha(7)]).toEqual(['304fda2a9e4d7473', 'dfe33ec4c4f52f2c']);
  });
});

describe('Expedition: Fortschritt', () => {
  test('nennt Abschnitt und Ort, auch vor dem ersten Schritt und am Boss', () => {
    const r = R.newRun({ seed: 'f', mode: 'expedition' });
    const at = (layer: number) => R.progress({ ...r, pos: r.map.nodes.find((n) => n.layer === layer)!.id })!;
    expect(R.progress(r)).toMatchObject({ done: 0, total: 11, section: 0 });
    expect(at(0)).toMatchObject({ done: 1, section: 0 });
    // Nach dem Markt beginnt das Hinterland, nach dem Lager die Festung.
    expect([at(2).section, at(3).section, at(5).section, at(6).section, at(9).section]).toEqual([0, 1, 1, 2, 2]);
    expect(at(10)).toMatchObject({ done: 11, section: 2 });
    expect(R.progress(r)!.sections).toEqual([{ name: 'Einlass', from: 0, to: 4 }, { name: 'Hinterland', from: 4, to: 7 }, { name: 'Festung', from: 7, to: 11 }]);
  });
  test('kurze Runs haben keine Abschnitte', () => expect(R.progress(R.newRun({ seed: 'f' }))).toBeNull());
});

describe('Expedition: Speichern', () => {
  test('neuer Stand vor und nach dem Weltwechsel übersteht Speichern und Laden', () => {
    let r = R.newRun({ seed: 's', mode: 'expedition', contracts: true });
    for (let act = 0; act < 3; act++) {
      expect(loadRun(serializeRun(r))).toEqual(r);
      if (act === 2) break;
      const loot: R.RunState = { ...r, screen: 'reward', reward: { title: 'x', water: 0, boons: [], relics: [], boonTaken: true, relicTaken: true, boss: true } };
      const loaded = loadRun(serializeRun(loot))!;
      expect(loaded).toEqual(loot);
      expect(R.leaveReward(loaded)).toEqual(R.leaveReward(loot));
      r = R.leaveReward(loot);
    }
    expect(r.map.layers).toBe(14);
  });
  test('unbekannter Modus und unpassende Abschnitte werden abgelehnt', () => {
    const good = JSON.parse(serializeRun(R.newRun({ seed: 's', mode: 'expedition' })));
    expect(loadRun(JSON.stringify(good))).not.toBeNull();
    expect(loadRun(JSON.stringify({ ...good, mode: 'endlos' }))).toBeNull();
    expect(loadRun(JSON.stringify({ ...good, mode: 'kurz' }))).toBeNull();
    for (const sections of [undefined, 'x', [3, 2], [3, 2, 9], [0, 5, 2]]) expect(loadRun(JSON.stringify({ ...good, map: { ...good.map, sections } }))).toBeNull();
  });
  test.each(Object.entries(old))('alter Stand %s lädt unverändert und bleibt kurz', (_, save) => {
    const r = loadRun(JSON.stringify(save))!;
    expect(r).toEqual(save);
    expect(R.progress(r)).toBeNull();
    if (r.screen !== 'reward') return;
    const n = R.leaveReward(r);
    expect([n.act, n.map.layers, n.map.sections]).toEqual([1, 7, undefined]);
  });
});
