import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import type { RunState } from '../src/core/run';
import { CORRODE, NEXT_BLOCK, endRound, itemTargets, legalTargets, useItem } from '../src/core/battle';
import { loadRun, serializeRun } from '../src/core/save';
import { settle } from '../src/core/unlocks';
import { relics } from '../src/content/relics';
import { items } from '../src/content/items';
import { mods } from '../src/content/mods';
import { findAt, findOpen, findOrder, findWin, lastUnlock } from '../src/content/unlocks';
import { unlockOrder } from '../src/content/heroes';
import { icon } from '../src/ui/art/icons';
import type { BattleState, EnemyDef, Intent } from '../src/core/types';
import { playRun } from '../scripts/bot';
import { act, battle, dummy } from './util';

const rel = (id: string, e?: EnemyDef[], over = {}) => battle(e ?? [dummy()], { relics: [id], ...over });
const use = (s: BattleState, id: string, target = 'e0') => act(s, id, target).state;
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const plan = (s: BattleState, i: number, it: Intent) => { s.enemies[i]!.intent = it; return s; };
const ids = ['zielfaden', 'blendglas', 'prellstein', 'mauerkrone', 'saeurephiole', 'gruenspan', 'quellstein', 'feldverband', 'staffelstab', 'zweitfeder', 'hammerkopf', 'wetzstein', 'jagdhorn', 'wellenbrecher', 'haendlerring', 'schlaufe'];

describe('Fundstücke', () => {
  test('16 neue, jedes mit eigenem Zeichen', () => {
    expect(relics.slice(-16).map((x) => x.id)).toEqual(ids);
    const all = [...relics.map((x) => x.id), ...items.map((x) => x.id), ...mods.map((x) => `mod_${x.id}`)].map((id) => icon(id));
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain(icon('unbekannt'));
  });
  test('Zielfaden: verbrauchte Marke gibt dem Schwächsten 3 Block', () => {
    const s = rel('zielfaden');
    s.enemies[0]!.marked = true;
    hero(s, 'veyr').hp = 5;
    expect(hero(use(s, 'nyra_cut'), 'veyr').block).toBe(3);
    expect(hero(use(rel('zielfaden'), 'nyra_cut'), 'nyra').block).toBe(0);
  });
  test('Blendglas: nach einem Sieg über einen Gegner ist der Zäheste markiert', () => {
    const s = rel('blendglas', [dummy({ maxHp: 3 }), dummy({ maxHp: 20 }), dummy()]);
    expect(use(s, 'nyra_cut', 'e1').enemies.map((e) => e.marked)).toEqual([false, false, false]);
    expect(use(s, 'nyra_cut').enemies.map((e) => e.marked)).toEqual([false, false, true]);
  });
  test('Prellstein: nur wenn Block den Angriff ganz aufhält, einmal je Angriff', () => {
    const hit = (block: number, it: Intent) => { const s = plan(rel('prellstein'), 0, it); s.heroes.forEach((h) => (h.block = block)); return endRound(s).state.enemies[0]!.hp; };
    expect(hit(9, { kind: 'attack', targetId: 'kael', damage: 6 })).toBe(37);
    expect(hit(2, { kind: 'attack', targetId: 'kael', damage: 6 })).toBe(40);
    expect(hit(0, { kind: 'attack', targetId: 'kael', damage: 0 })).toBe(40);
    expect(hit(9, { kind: 'sweep', damage: 4 })).toBe(37);
  });
  test('Prellstein: fällt der letzte Angreifer dabei, ist der Kampf gewonnen', () => {
    const s = plan(rel('prellstein', [dummy({ maxHp: 2 })]), 0, { kind: 'sweep', damage: 4 });
    s.heroes.forEach((h) => (h.block = 9));
    const r = endRound(s);
    expect(r.state.phase).toBe('won');
    expect(r.events.filter((e) => e.type === 'battleWon')).toHaveLength(1);
  });
  test('Mauerkrone: 10 Block bringen nächste Runde Energie', () => {
    const s = rel('mauerkrone');
    expect(endRound(s).state.energy).toBe(4);
    hero(s, 'kael').block = 9;
    expect(endRound(s).state.energy).toBe(4);
    hero(s, 'kael').block = 10;
    expect(endRound(s).state.energy).toBe(5);
  });
  test('Säurephiole ätzt ohne Rask und schreibt niemandem Schaden gut', () => {
    const s = rel('saeurephiole', [dummy(), dummy()]);
    expect(s.flags[`${CORRODE}e1`]).toBe(3);
    const n = endRound(s).state;
    expect(n.enemies.map((e) => e.hp)).toEqual([37, 37]);
    expect(n.stats.damageByHero).toEqual({});
  });
  test('Grünspan: 1 LP mehr je Rundenende', () => {
    const s = battle([dummy()], { relics: ['saeurephiole', 'gruenspan'] });
    expect(endRound(s).state.enemies[0]!.hp).toBe(36);
    const offered = (team?: string[]) => Array.from({ length: 60 }, (_, i) => { const r = R.newRun({ seed: `gr${i}`, known: 20, ...(team && { team }) }), n = r.map.nodes.find((x) => x.type === 'shop')!, p = r.map.nodes.find((x) => x.next.includes(n.id)); return R.enterNode({ ...r, pos: p?.id ?? null }, n.id).shop!; }).flat().some((x) => x.kind === 'relic' && x.id === 'gruenspan');
    expect([offered(), offered(['kael', 'nyra', 'rask', 'sera'])]).toEqual([false, true]);
  });
  test('Quellstein heilt nur Verletzte, nie über das Maximum', () => {
    expect(hero(rel('quellstein', undefined, { hp: { sera: 5 } }), 'sera').hp).toBe(11);
    const full = rel('quellstein');
    expect(full.heroes.every((h) => h.hp === h.maxHp)).toBe(true);
  });
  test('Staffelstab: einmal, sobald der Vierte handelt, auch als Siegtreffer', () => {
    let s = rel('staffelstab', [dummy(), dummy()]);
    for (const id of ['kael_breach', 'nyra_cut', 'veyr_fragment']) s = use(s, id);
    expect(s.enemies[1]!.hp).toBe(40);
    s = use(s, 'sera_pulse');
    expect(s.enemies[1]!.hp).toBe(38);
    let w = rel('staffelstab', [dummy({ maxHp: 2 }), dummy()]);
    w.enemies[1]!.hp = 21;
    for (const id of ['kael_breach', 'nyra_cut', 'veyr_fragment']) w = use(w, id, 'e1');
    w.enemies[1]!.hp = 6;
    expect(act(w, 'sera_pulse', 'e1').state.phase).toBe('won');
  });
  test('Zweite Feder: nur Runde 2', () => {
    const s = rel('zweitfeder'), two = endRound(s).state;
    expect([s.energy, two.energy, endRound(two).state.energy]).toEqual([4, 5, 4]);
  });
  test('Hammerkopf und Wetzstein zählen einmal je Einsatz und nach dem gedruckten Preis', () => {
    const lost = (id: string, relic: string[]) => 40 - use(battle([dummy()], { relics: relic }), id).enemies[0]!.hp;
    expect(lost('nyra_flurry', ['hammerkopf']) - lost('nyra_flurry', [])).toBe(3);
    expect(lost('nyra_cut', ['hammerkopf']) - lost('nyra_cut', [])).toBe(0);
    expect(lost('nyra_cut', ['wetzstein']) - lost('nyra_cut', [])).toBe(1);
    expect(lost('nyra_flurry', ['wetzstein']) - lost('nyra_flurry', [])).toBe(0);
  });
  test('Wellenbrecher: gebrochene Aufladung gibt allen 4 Block', () => {
    const s = plan(rel('wellenbrecher'), 0, { kind: 'charge', threshold: 3, next: { kind: 'sweep', damage: 9 } });
    expect(use(s, 'nyra_cut').heroes.map((h) => h.block)).toEqual([4, 4, 4, 4]);
  });
  test('alle Fundstücke zusammen überstehen ganze Kämpfe', () => {
    let s = battle([dummy({ script: [{ kind: 'attack', damage: 5 }, { kind: 'charge', threshold: 5 }, { kind: 'sweep', damage: 9 }] }), dummy()], { relics: relics.map((x) => x.id) });
    for (let n = 0; n < 8 && s.phase === 'player'; n++) { const id = 'nyra_cut'; if (legalTargets(s, id).length) s = use(s, id, legalTargets(s, id)[0]!); s = endRound(s).state; }
    expect(['player', 'won']).toContain(s.phase);
  });
});

describe('Gravuren', () => {
  const mod = (id: string, skill = 'nyra_cut', over = {}) => battle([dummy({ startBlock: 5 })], { mods: { [skill]: id }, ...over });
  const next = (s: BattleState) => endRound(s).state;
  test('Tropfen und Zünder wirken nur beim ersten Einsatz', () => {
    const a = mod('tropfen', 'nyra_cut', { hp: { sera: 5 } }), one = use(a, 'nyra_cut');
    expect([hero(one, 'sera').hp, hero(use(next(one), 'nyra_cut'), 'sera').hp]).toEqual([9, 9]);
    const plain = use(mod('rand'), 'nyra_cut'), hot = use(mod('zuender'), 'nyra_cut');
    expect(plain.enemies[0]!.hp - hot.enemies[0]!.hp).toBe(5);
    const drop = (s: BattleState) => s.enemies[0]!.hp - use(s, 'nyra_cut').enemies[0]!.hp;
    expect(drop(next(hot))).toBe(drop(next(plain)));
  });
  test('Kennung markiert danach, Schirm deckt den Schwächsten, Riss kommt vor dem Treffer', () => {
    expect(use(mod('kennung'), 'nyra_cut').enemies[0]!.marked).toBe(true);
    expect(hero(use(mod('schirm', 'nyra_cut', { hp: { sera: 5 } }), 'nyra_cut'), 'sera').block).toBe(3);
    expect(use(mod('rand'), 'nyra_cut').enemies[0]!.hp - use(mod('riss'), 'nyra_cut').enemies[0]!.hp).toBe(4);
  });
  test('nur passende Techniken lassen sich so gravieren', () => {
    const r = R.newRun({ seed: 'g' });
    const can = (skillId: string) => mods.filter((m) => R.canEngrave(r, { skillId, mod: m.id })).map((m) => m.id);
    expect(can('nyra_cut')).toContain('zuender');
    for (const id of ['zuender', 'kennung', 'riss']) expect(can('kael_bastion')).not.toContain(id);
  });
});

describe('Beutel', () => {
  const bag = (id: string, e?: EnemyDef[], over = {}) => battle(e ?? [dummy(), dummy()], { items: [id], ...over });
  test('Brandsatz geht durch Block, zählt für niemanden und kann den Kampf gewinnen', () => {
    const r = useItem(bag('item_brandsatz', [dummy({ startBlock: 9 }), dummy()]), 0);
    expect(r.state.enemies.map((e) => [e.hp, e.block])).toEqual([[35, 9], [35, 0]]);
    expect(r.state.stats.damageByHero).toEqual({});
    const w = useItem(bag('item_brandsatz', [dummy({ maxHp: 5 }), dummy({ maxHp: 4 })]), 0);
    expect(w.state.phase).toBe('won');
    expect(w.events.filter((e) => e.type === 'battleWon')).toHaveLength(1);
  });
  test('Blendpulver markiert alle, bringt aber keine Energie zurück', () => {
    const s = useItem(bag('item_blendpulver'), 0).state;
    expect(s.enemies.map((e) => [e.marked, e.markedBy])).toEqual([[true, undefined], [true, undefined]]);
    expect(use(s, 'nyra_cut').energy).toBe(3);
  });
  test('Rauchkapsel: Angriffe −3, ohne Angriff nicht einsetzbar', () => {
    const none = bag('item_rauchkapsel');
    expect([itemTargets(none, 0), useItem(none, 0).ok]).toEqual([[], false]);
    const s = plan(plan(bag('item_rauchkapsel'), 0, { kind: 'attack', targetId: 'kael', damage: 8 }), 1, { kind: 'sweep', damage: 2 });
    expect(useItem(s, 0).state.enemies.map((e) => (e.intent as { damage: number }).damage)).toEqual([5, 0]);
  });
  test('Klarsalz räumt das ganze Team auf, ohne Zustand bleibt es im Beutel', () => {
    const s = bag('item_klarsalz');
    expect(useItem(s, 0).ok).toBe(false);
    hero(s, 'kael').wound = 2; hero(s, 'sera').jam = true;
    const n = useItem(s, 0).state;
    expect(n.heroes.some((h) => h.wound > 0 || h.jam)).toBe(false);
  });
  test('Saatkapsel: Block kommt nächste Runde', () => {
    const s = useItem(bag('item_saatkapsel'), 0).state;
    expect(s.flags[`${NEXT_BLOCK}kael`]).toBe(6);
    expect(endRound(s).state.heroes.map((h) => h.block)).toEqual([6, 6, 6, 6]);
  });
});

describe('Im Run', () => {
  const at = (type: string, over: Partial<RunState>): RunState => {
    const r = R.newRun({ seed: 'run', known: 20 }), node = r.map.nodes.find((n) => n.type === type)!, prev = r.map.nodes.find((n) => n.next.includes(node.id));
    return R.enterNode({ ...r, ...over, pos: prev?.id ?? null }, node.id);
  };
  test('Feldverband, Händlerring und Jagdhorn', () => {
    const r = R.newRun({ seed: 'x' });
    expect(R.restPercent({ ...r, relics: ['feldverband'] }) - R.restPercent(r)).toBeCloseTo(0.1);
    const sum = (x: RunState) => x.shop!.reduce((n, i) => n + i.price, 0);
    const plain = at('shop', {}), cheap = at('shop', { relics: ['haendlerring'] });
    expect(sum(cheap) / sum(plain)).toBeGreaterThan(0.72);
    expect(sum(cheap) / sum(plain)).toBeLessThan(0.88);
    const hp = (x: RunState) => x.battle!.enemies[0]!.maxHp;
    expect(hp(at('boss', { relics: ['jagdhorn'] }))).toBe(Math.round(hp(at('boss', {})) * 0.9));
    expect(hp(at('elite', { relics: ['jagdhorn'] }))).toBe(hp(at('elite', {})));
  });
  test('Dritte Schlaufe: drei Plätze, speicherbar, voll nicht verkäuflich', () => {
    const three = ['item_kondensat', 'item_brandsatz', 'item_klarsalz'];
    const r = { ...at('shop', { water: 500 }), relics: ['schlaufe'], items: three.slice(0, 2) };
    expect(R.bagFull(r)).toBe(false);
    const full = { ...r, items: three };
    expect(R.bagFull(full)).toBe(true);
    expect(loadRun(serializeRun(full))).toEqual(full);
    expect(loadRun(serializeRun({ ...full, relics: [] }))).toBeNull();
    expect(R.sellRelic(full, 'schlaufe')).toBe(full);
    expect(R.sellRelic(r, 'schlaufe').relics).toEqual([]);
  });
});

describe('Freischalten', () => {
  test('Sieg 9 bis 20 öffnen je einen Fund, davor kommen die Helden', () => {
    expect([unlockOrder.length, findOrder.length, lastUnlock]).toEqual([8, 12, 20]);
    for (const [i, f] of findOrder.entries()) {
      expect(findWin(f.id)).toBe(9 + i);
      expect(findAt(9 + i)).toEqual(f);
      expect((f.kind === 'relic' ? relics : f.kind === 'mod' ? mods : items).some((x) => x.id === f.id)).toBe(true);
    }
    expect([findAt(8), findAt(21)]).toEqual([null, null]);
  });
  test('alles von früher ist und bleibt offen', () => {
    for (const x of [...relics.slice(0, 24), ...mods.slice(0, 3), ...items.slice(0, 3)]) expect(findOpen(x.id, 0)).toBe(true);
  });
  test('der Sieg nennt den Fund, jeder der 20 Siege bringt etwas', () => {
    for (let wins = 0; wins < 22; wins++) {
      const won = { ...R.newRun({ seed: 'a', id: `r${wins}` }), screen: 'won' as const }, s = settle({ wins, unlocked: 5, best: 0 }, won);
      expect(!!s.hero || !!s.find).toBe(wins < 20);
      expect(!!s.hero && !!s.find).toBe(false);
    }
  });
  test('Verschlossenes taucht im Run nicht auf, mit genug Siegen schon', () => {
    const seen = (known: number) => {
      const out = new Set<string>();
      for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) playRun(seed, 'zufall', 0, undefined, (r) => {
        r.reward?.relics.forEach((x) => out.add(x)); r.shop?.forEach((x) => 'id' in x && out.add(x.id)); r.reward?.mods?.forEach((x) => out.add(x.mod)); if (r.reward?.item) out.add(r.reward.item);
      }, false, 'expedition', undefined, known);
      return findOrder.filter((f) => out.has(f.id)).length;
    };
    expect(seen(0)).toBe(0);
    expect(seen(20)).toBeGreaterThan(0);
  });
  test('ganze Runs mit allem Offenen überstehen jeden Speicherstand', () => {
    for (const seed of ['p', 'q']) playRun(seed, 'mittel', 0, undefined, (r) => expect(loadRun(serializeRun(r))).toEqual(JSON.parse(JSON.stringify(r))), true, 'expedition', undefined, 20);
  }, 60_000);
});
