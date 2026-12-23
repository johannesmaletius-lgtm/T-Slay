import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import type { RunState } from '../src/core/run';
import { generateMap } from '../src/core/map';
import { loadRun, serializeRun } from '../src/core/save';

const fresh = (seed = 'test', difficulty = 0) => R.newRun({ seed, difficulty });
/** Beendet den laufenden Kampf als Sieg, ohne ihn zu spielen. */
const win = (r: RunState): RunState => {
  const b = structuredClone(r.battle!);
  b.phase = 'won';
  b.enemies.forEach((e) => (e.hp = 0));
  return R.finishBattle({ ...r, battle: b });
};
const goTo = (r: RunState, type: string): RunState => {
  const node = r.map.nodes.find((n) => n.type === type)!;
  const prev = r.map.nodes.find((n) => n.next.includes(node.id));
  return R.enterNode({ ...r, pos: prev?.id ?? null }, node.id);
};

describe('Karte', () => {
  const maps = Array.from({ length: 60 }, (_, i) => generateMap({ rng: i * 7919 }, 7));
  test('jeder Knoten ist erreichbar und führt zum Boss', () => {
    for (const m of maps) {
      const boss = m.nodes.find((n) => n.type === 'boss')!;
      const reach = new Set(m.nodes.filter((n) => n.layer === 0).map((n) => n.id));
      for (const n of [...m.nodes].sort((a, b) => a.layer - b.layer)) if (reach.has(n.id)) n.next.forEach((x) => reach.add(x));
      expect(reach.size).toBe(m.nodes.length);
      for (const n of m.nodes) if (n !== boss) expect(n.next.length).toBeGreaterThan(0);
    }
  });
  test('Wege kreuzen sich nie', () => {
    for (const m of maps) {
      const by = Object.fromEntries(m.nodes.map((n) => [n.id, n]));
      for (const a of m.nodes) for (const b of m.nodes) if (a.layer === b.layer && a.col < b.col)
        for (const x of a.next) for (const y of b.next) if (by[x]!.type !== 'boss') expect(by[x]!.col).toBeLessThanOrEqual(by[y]!.col);
    }
  });
  test('Start ist Kampf, vor dem Boss liegt ein Lager, Elite und Karawane kommen vor', () => {
    for (const m of maps) {
      expect(m.nodes.filter((n) => n.layer === 0).every((n) => n.type === 'battle')).toBe(true);
      expect(m.nodes.filter((n) => n.layer === 6).every((n) => n.type === 'rest')).toBe(true);
      expect(m.nodes.some((n) => n.type === 'elite')).toBe(true);
      expect(m.nodes.some((n) => n.type === 'shop')).toBe(true);
    }
  });
  test('es gibt mindestens zwei echte Weggabelungen', () => {
    for (const m of maps) expect(m.nodes.filter((n) => n.next.length > 1).length).toBeGreaterThanOrEqual(2);
  });
});

describe('Ablauf', () => {
  test('gleicher Seed ergibt denselben Run', () => expect(fresh('abc')).toEqual(fresh('abc')));
  test('nur verbundene Orte sind betretbar', () => {
    const r = R.enterNode(fresh(), 'boss');
    expect(r.screen).toBe('map');
    const first = R.availableNodes(fresh())[0]!;
    expect(R.enterNode(fresh(), first).screen).toBe('battle');
  });
  test('Sieg: LP bleiben, Ausgefallene kehren mit 1 LP zurück, Beute nur einmal', () => {
    let r = R.enterNode(fresh(), R.availableNodes(fresh())[0]!);
    r.battle!.heroes[0]!.hp = 20;
    r.battle!.heroes[2]!.hp = 0;
    r = win(r);
    expect([r.hp['kael'], r.hp['veyr'], r.screen]).toEqual([20, 1, 'reward']);
    const water = r.water;
    expect(water).toBeGreaterThan(0);
    expect(R.finishBattle(r).water).toBe(water);
    expect(r.reward!.boons.length).toBe(3);
  });
  test('Verbesserung: genau eine, danach zurück zur Karte', () => {
    let r = win(R.enterNode(fresh(), R.availableNodes(fresh())[0]!));
    r = R.takeBoon(r, 0);
    expect(Object.keys(r.upgrades).length).toBe(1);
    expect(R.takeBoon(r, 1)).toBe(r);
    expect(R.leaveReward(r).screen).toBe('map');
  });
  test('Verbesserung ablehnen bringt etwas Wasser', () => {
    const r = win(R.enterNode(fresh(), R.availableNodes(fresh())[0]!));
    const n = R.leaveReward(r);
    expect([n.screen, n.water - r.water, Object.keys(n.upgrades).length]).toEqual(['map', R.SKIP_WATER, 0]);
  });
  test('schon verbesserte Fähigkeiten werden nicht erneut angeboten', () => {
    let r = fresh();
    r.upgrades = { kael_breach: 'a', nyra_cut: 'b' };
    r = win(R.enterNode(r, R.availableNodes(r)[0]!));
    for (const b of r.reward!.boons) if (b.kind === 'upgrade') expect(b.id).not.toMatch(/kael_breach|nyra_cut/);
  });
  test('Elite gibt zusätzlich ein Fundstück zur Wahl', () => {
    const r = win(goTo(fresh(), 'elite'));
    expect(r.reward!.relics.length).toBe(2);
    const n = R.takeRelic(r, 0);
    expect(n.relics).toEqual([r.reward!.relics[0]]);
    expect(R.takeRelic(n, 1)).toBe(n);
  });
  test('Grauer Stern erhöht Maximum und aktuelle LP', () => {
    const r = R.gainRelic(fresh(), 'grauer_stern');
    expect([r.maxHp['kael'], r.hp['kael']]).toEqual([42, 42]);
  });
  test('Lager: ruhen heilt nie über das Maximum, üben gibt eine Verbesserung', () => {
    const r = goTo(fresh(), 'rest');
    r.hp['kael'] = 10;
    const a = R.restHeal(r);
    expect([a.hp['kael'], a.hp['nyra'], a.screen]).toEqual([24, 28, 'map']);
    const b = R.restTrain(r);
    expect([b.screen, b.reward!.boons.length]).toEqual(['reward', 3]);
  });
  test('Kursbuch erlaubt ruhen und üben', () => {
    let r = goTo({ ...fresh(), relics: ['kursbuch'] }, 'rest');
    r = R.restHeal(r);
    expect([r.screen, r.restUsed]).toEqual(['rest', ['heal']]);
    expect(R.restHeal(r)).toBe(r);
    expect(R.restTrain(r).screen).toBe('reward');
  });
  test('Karawane: Kauf kostet Wasser, nur einmal, nie auf Kredit', () => {
    let r = { ...goTo(fresh(), 'shop'), water: 500 };
    const item = r.shop![0]!;
    r = R.buy(r, 0);
    expect(r.water).toBe(500 - item.price);
    expect(R.buy(r, 0)).toBe(r);
    expect(R.buy({ ...r, water: 0 }, 1).water).toBe(0);
  });
  test('Ereignis: Kosten werden geprüft und verrechnet, Schaden tötet nie', () => {
    const r = goTo(fresh(), 'event');
    r.eventId = 'pruefstand';
    r.hp['sera'] = 3;
    const n = R.chooseEvent(r, 0);
    expect([n.hp['sera'], n.maxHp['sera'], n.hp['kael']]).toEqual([5, 34, 35]);
    const poor = { ...r, eventId: 'funkspruch', water: 5 };
    expect(R.chooseEvent(poor, 0)).toBe(poor);
  });
  test('Ereigniskampf gibt danach die versprochene Belohnung', () => {
    let r = goTo(fresh(), 'event');
    r.eventId = 'hinterhalt';
    r = R.chooseEvent(r, 0);
    expect(r.screen).toBe('event');
    r = R.leaveEvent(r);
    expect(r.screen).toBe('battle');
    expect(win(r).reward!.relics.length).toBe(1);
  });
  test('Boss: nächste Welt mit neuer Karte, letzter Boss beendet den Run', () => {
    let r = win(goTo(fresh(), 'boss'));
    expect(r.reward!.relics.length).toBe(3);
    r = R.leaveReward(r);
    expect([r.screen, r.act, r.pos]).toEqual(['interlude', 1, null]);
    r = R.chooseContract(R.leaveInterlude(r), null);
    expect(r.screen).toBe('map');
    r = win(goTo({ ...r, act: 2 }, 'boss'));
    expect(r.screen).toBe('won');
  });
  test('Niederlage beendet den Run', () => {
    const r = R.enterNode(fresh(), R.availableNodes(fresh())[0]!);
    const b = structuredClone(r.battle!);
    b.phase = 'lost';
    expect(R.finishBattle({ ...r, battle: b }).screen).toBe('lost');
  });
  test('Härtegrad erhöht LP und Schaden der Gegner', () => {
    const base = R.scaleEnemy('hofgardist', 0), hard = R.scaleEnemy('hofgardist', 3);
    expect(hard.maxHp).toBeGreaterThan(base.maxHp);
    expect((hard.script[0] as { damage: number }).damage).toBe((base.script[0] as { damage: number }).damage + 1);
  });
});

describe('Speichern', () => {
  test('mitten im Kampf speichern und laden ergibt denselben Zustand', () => {
    const r = R.enterNode(fresh(), R.availableNodes(fresh())[0]!);
    expect(loadRun(serializeRun(r))).toEqual(r);
  });
  test('kaputte oder fremde Daten werden verworfen', () => {
    for (const bad of [null, '', '{', '{"version":0}', '[]', '{"version":1}']) expect(loadRun(bad)).toBeNull();
  });
});

describe('Befunde aus James’ technischem Review', () => {
  test('Kursbuch: erst üben, dann ruhen geht genauso wie umgekehrt', () => {
    const camp = () => { const r = goTo({ ...fresh(), relics: ['kursbuch'] }, 'rest'); for (const id of r.team) r.hp[id] = 5; return r; };
    let a = R.leaveReward(R.takeBoon(R.restTrain(camp()), 0));
    expect(a.screen).toBe('rest');
    expect(R.restTrain(a)).toBe(a);
    a = R.restHeal(a);
    let b = R.restTrain(R.restHeal(camp()));
    b = R.leaveReward(R.takeBoon(b, 0));
    expect([a.screen, b.screen]).toEqual(['map', 'map']);
    expect(a.hp['sera']).toBe(b.hp['sera']);
    expect(Object.keys(a.upgrades)).toHaveLength(1);
  });
  test('ohne Kursbuch führt Üben zurück auf die Karte', () => expect(R.leaveReward(R.restTrain(goTo(fresh(), 'rest'))).screen).toBe('map'));

  const good = () => fresh('speicher');
  const broken: [string, (r: any) => void][] = [
    ['fehlende Felder', (r) => { for (const k of ['act', 'pos', 'maxHp', 'upgrades', 'relics']) delete r[k]; }],
    ['unbekannter Bildschirm', (r) => { r.screen = 'casino'; }],
    ['unbekannter Held', (r) => { r.team[0] = 'niemand'; }],
    ['LP keine Zahl', (r) => { r.hp.sera = 'viele'; }],
    ['LP über Maximum', (r) => { r.hp.sera = 999; }],
    ['Welt außerhalb', (r) => { r.act = 7; }],
    ['unbekanntes Fundstück', (r) => { r.relics = ['geist']; }],
    ['unbekannte Verbesserung', (r) => { r.upgrades = { nyra_cut: 'z' }; }],
    ['Position nicht auf der Karte', (r) => { r.pos = 'nirgends'; }],
    ['Weg nicht auf der Karte', (r) => { r.path = ['nirgends']; }],
    ['Kante ins Leere', (r) => { r.map.nodes[0].next = ['nirgends']; }],
    ['Kampf ohne Kampf', (r) => { r.screen = 'battle'; }],
    ['Beute ohne Beute', (r) => { r.screen = 'reward'; }],
    ['Karawane ohne Ware', (r) => { r.screen = 'shop'; }],
    ['Ereignis ohne Ereignis', (r) => { r.screen = 'event'; }],
    ['Wasser negativ', (r) => { r.water = -3; }],
    ['Statistik fehlt', (r) => { delete r.stats; }],
  ];
  test.each(broken)('Spielstand abgelehnt: %s', (_, damage) => {
    const r = JSON.parse(serializeRun(good()));
    damage(r);
    expect(loadRun(JSON.stringify(r))).toBeNull();
  });
  test('beschädigter Kampf wird abgelehnt', () => {
    const r = R.enterNode(good(), R.availableNodes(good())[0]!);
    for (const damage of [(b: any) => delete b.defs, (b: any) => (b.heroes[0].hp = null), (b: any) => (b.enemies = []), (b: any) => (b.enemies[0].defId = 'geist'), (b: any) => delete b.skills]) {
      const copy = JSON.parse(serializeRun(r));
      damage(copy.battle);
      expect(loadRun(JSON.stringify(copy))).toBeNull();
    }
  });
});

describe('Neu auslegen', () => {
  const loot = () => ({ ...win(R.enterNode(fresh('neu'), R.availableNodes(fresh('neu'))[0]!)), water: 60 });
  test('kostet Wasser, wird jedes Mal teurer und bringt andere Verbesserungen', () => {
    const r = loot();
    const a = R.reroll(r);
    expect(a.water).toBe(60 - R.rerollCost(r));
    expect(R.rerollCost(a)).toBeGreaterThan(R.rerollCost(r));
    expect(a.reward!.boons).toHaveLength(3);
    expect(a.reward!.boons).not.toEqual(r.reward!.boons);
  });
  test('verkauft nie dieselben Karten in anderer Reihenfolge, auch wenn fast alles verbessert ist', () => {
    const ids = (r: R.RunState) => r.reward!.boons.map((b) => (b.kind === 'vigor' ? b.heroId : b.id)).sort().join();
    const done = Object.fromEntries(['kael_breach', 'kael_cover', 'kael_bastion', 'nyra_cut', 'nyra_trail', 'nyra_flurry', 'veyr_fragment', 'veyr_disrupt', 'veyr_redirect'].map((k) => [k, 'a' as const]));
    let same = 0;
    for (let i = 0; i < 60; i++) {
      const start = { ...fresh(`dicht${i}`), upgrades: done };
      const r = { ...win(R.enterNode(start, R.availableNodes(start)[0]!)), water: 60 };
      if (ids(R.reroll(r)) === ids(r)) same++;
    }
    expect(same).toBe(0);
  });
  test('geht nicht ohne Wasser, nicht nach der Wahl und nicht außerhalb der Beute', () => {
    const r = loot();
    const poor = { ...r, water: R.rerollCost(r) - 1 };
    expect(R.reroll(poor)).toBe(poor);
    const taken = R.takeBoon(r, 0);
    expect(R.reroll(taken)).toBe(taken);
    const map = fresh();
    expect(R.reroll(map)).toBe(map);
  });
  test('der Zwischenstand lässt sich speichern', () => { const a = R.reroll(loot()); expect(loadRun(serializeRun(a))).toEqual(a); });
});
