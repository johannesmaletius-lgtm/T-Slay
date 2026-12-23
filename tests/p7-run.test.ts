import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { alternatives } from '../src/content/alternatives';
import { contracts } from '../src/content/contracts';
import { quests } from '../src/content/quests';
import { enemyById } from '../src/content/enemies';
import { playRun } from '../scripts/bot';

const fresh = (more: Partial<R.RunState> = {}): R.RunState => ({ ...R.newRun({ seed: 'p7' }), ...more });
/** Setzt den Run direkt an einen Ort dieser Art. */
function at(type: string, more: Partial<R.RunState> = {}): R.RunState {
  const r = fresh(more), n = r.map.nodes.find((x) => x.layer === 0)!;
  n.type = type as typeof n.type;
  return R.enterNode(r, n.id);
}
function win(r: R.RunState, change: (b: NonNullable<R.RunState['battle']>) => void = () => {}): R.RunState {
  const b = structuredClone(r.battle!);
  b.phase = 'won';
  b.enemies.forEach((e) => { e.hp = 0; });
  change(b);
  return R.finishBattle({ ...r, battle: b });
}
const same = (r: R.RunState) => expect(loadRun(serializeRun(r))).toEqual(r);

describe('Fähigkeiten lernen', () => {
  test('nach einem Elitekampf liegt eine lernbare Fähigkeit bei den Verbesserungen', () => {
    const r = win(at('elite'));
    const i = r.reward!.boons.findIndex((b) => b.kind === 'skill');
    expect(r.reward!.boons).toHaveLength(3);
    expect(i).toBeGreaterThanOrEqual(0);
    same(r);
    const id = (r.reward!.boons[i] as { id: string }).id;
    const n = R.takeBoon(r, i);
    expect(n.learned).toEqual([id]);
    same(n);
  });

  test('beim Tausch entfallen Verbesserung und Gravur der alten Fähigkeit, sonst nichts', () => {
    const r = at('rest', { upgrades: { kael_cover: 'a', kael_breach: 'b' }, mods: { kael_cover: 'rand' } });
    const l = R.restRelearn(r);
    expect(l.screen).toBe('learn');
    same(l);
    const n = R.relearn(l, 'kael_standhalten');
    expect(n).toMatchObject({ learned: ['kael_standhalten'], upgrades: { kael_breach: 'b' }, screen: 'map' });
    expect(n.mods).toEqual({});
    expect(n.restUsed).toEqual(['learn']);
  });

  test('am Lager geht der Tausch auch zurück, Abbrechen kostet nichts', () => {
    const r = at('rest', { learned: ['nyra_sandlaeuferin'], upgrades: { nyra_sandlaeuferin: 'a' } });
    const back = R.relearn(R.restRelearn(r), 'nyra_sandlaeuferin');
    expect(back.learned).toEqual([]);
    expect(back.upgrades).toEqual({});
    const none = R.cancelLearn(R.restRelearn(r));
    expect(none.screen).toBe('rest');
    expect(none.restUsed).toEqual([]);
  });

  test('Verbesserungen gibt es nur für ausgerüstete Fähigkeiten', () => {
    for (let i = 0; i < 40; i++) {
      const r = win(at('battle', { rng: i * 77 + 1, learned: ['kael_standhalten', 'nyra_sandlaeuferin', 'veyr_vorahnung', 'sera_kondensat'] }));
      for (const b of r.reward!.boons) if (b.kind === 'upgrade') expect(R.equipped(r, b.id.slice(0, -2)), b.id).toBe(true);
    }
  });

  test('der Kampf kennt das Gelernte und die Gravuren', () => {
    const r = at('battle', { learned: ['sera_kondensat'], mods: { sera_pulse: 'rand' }, items: ['item_kondensat'] });
    expect(r.battle).toMatchObject({ learned: ['sera_kondensat'], mods: { sera_pulse: 'rand' }, items: ['item_kondensat'] });
    same(r);
  });
});

describe('Beutel im Run', () => {
  test('Eliten lassen etwas für den Beutel da, Verbrauchtes bleibt verbraucht', () => {
    const r = win(at('elite', { items: ['item_schildkapsel'] }), (b) => { b.items = []; });
    expect(r.items).toEqual([]);
    expect(r.reward!.item).toBeTruthy();
    const n = R.takeItem(r);
    expect(n.items).toEqual([r.reward!.item]);
    expect(n.reward!.item).toBeUndefined();
    same(n);
  });

  test('ein voller Beutel tauscht nur ausdrücklich', () => {
    const r = win(at('elite', { items: ['item_schildkapsel', 'item_kondensat'] }));
    expect(R.takeItem(r)).toBe(r);
    const n = R.takeItem(r, 1);
    expect(n.items).toEqual(['item_schildkapsel', r.reward!.item]);
  });

  test('der Markt verkauft Beutelware und eine Fähigkeit, bei vollem Beutel nicht', () => {
    const r = at('shop', { water: 500 });
    const kinds = r.shop!.map((x) => x.kind);
    expect(kinds.filter((k) => k === 'item')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'skill')).toHaveLength(1);
    same(r);
    let n = r;
    r.shop!.forEach((x, i) => { if (x.kind === 'item' || x.kind === 'skill') n = R.buy(n, i); });
    expect(n.items).toHaveLength(2);
    expect(n.learned).toHaveLength(1);
    same(n);
    const full = { ...r, items: ['item_kondensat', 'item_kondensat'] };
    expect(R.buy(full, r.shop!.findIndex((x) => x.kind === 'item'))).toBe(full);
  });

  test('verkaufen bringt Wasser und nimmt den Nutzen zurück', () => {
    const r = R.gainRelic(at('shop', { water: 0, items: ['item_kondensat'] }), 'grauer_stern');
    const a = R.sellItem(r, 0);
    expect(a.items).toEqual([]);
    expect(a.water).toBe(R.SELL_ITEM);
    const b = R.sellRelic(a, 'grauer_stern');
    expect(b.relics).toEqual([]);
    expect(b.water).toBe(R.SELL_ITEM + R.SELL_RELIC);
    expect(b.maxHp).toEqual(R.newRun({ seed: 'x' }).maxHp);
    expect(R.sellRelic(b, 'grauer_stern')).toBe(b);
    expect(R.sellItem({ ...r, screen: 'map' }, 0)).toMatchObject({ screen: 'map', items: ['item_kondensat'] });
  });
});

describe('Segnungen', () => {
  const offer = R.newRun({ seed: 'v', contracts: true });
  test('vor der Welt liegen zwei verschiedene Angebote, neutral geht immer', () => {
    expect(offer.screen).toBe('contract');
    expect(new Set(offer.offers).size).toBe(2);
    same(offer);
    expect(R.chooseContract(offer, null)).toMatchObject({ screen: 'map', contract: null });
    const other = contracts.find((c) => !offer.offers!.includes(c.id))!;
    expect(R.chooseContract(offer, other.id)).toBe(offer);
    const n = R.chooseContract(offer, offer.offers![0]!);
    expect(n.contract).toBe(offer.offers![0]);
    expect(n.offers).toBeUndefined();
    same(n);
    expect(R.newRun({ seed: 'v' }).screen).toBe('map');
  });

  test('eine neue Segnung ersetzt die alte beim Weltwechsel', () => {
    let r = win(at('boss', { contract: 'ozai' }));
    r = R.leaveInterlude(R.leaveReward(r));
    expect(r.screen).toBe('contract');
    expect(R.chooseContract(r, null).contract).toBeNull();
  });

  test('Auren: Runde 1 mit 5 Energie, Lager heilen weniger', () => {
    expect(at('battle', { contract: 'ozai' }).battle!.energy).toBe(5);
    expect(R.restPercent(fresh({ contract: 'ozai' }))).toBeCloseTo(0.3);
  });
  test('Nahara: Elite +15 Wasser, normale Kämpfe −5', () => {
    const w = (type: string, contract: string | null) => win(at(type, { contract })).reward!.water;
    expect(w('elite', 'drakaren') - w('elite', null)).toBe(15);
    expect(w('battle', 'drakaren') - w('battle', null)).toBe(-5);
  });
  test('Tavren: 4 Block zu Beginn, Markt 10 % teurer', () => {
    expect(at('battle', { contract: 'collas' }).battle!.heroes.every((h) => h.block === 4)).toBe(true);
    const a = at('shop', { contract: null }).shop!, b = at('shop', { contract: 'collas' }).shop!;
    b.forEach((x, i) => expect(Math.abs(x.price - a[i]!.price * 1.1)).toBeLessThanOrEqual(1));
  });
  test('Vesha: Gegner einmalig 8 % zäher, nach Eliten zwei Verbesserungen', () => {
    const e = at('elite', { contract: 'varr' });
    const x = e.battle!.enemies[0]!;
    expect(x.maxHp).toBe(Math.round(enemyById[x.defId]!.maxHp * 1.08));
    let r = win(e);
    r = R.takeBoon(r, 0);
    expect(r.reward).toMatchObject({ boonTaken: false });
    expect(r.reward!.boons).toHaveLength(2);
    expect(R.takeBoon(r, 0).reward!.boonTaken).toBe(true);
    same(r);
  });
});

describe('Nebenaufgaben und Gravuren', () => {
  const forced = (id: string, n = 0): Partial<R.RunState> => ({ quest: { id, n } });
  test('jede Welt hat genau eine Aufgabe', () => {
    const r = R.newRun({ seed: 'q' });
    expect(quests.some((q) => q.id === r.quest!.id)).toBe(true);
    const next = R.leaveReward(win(at('boss', forced('zuegig', 1))));
    expect(next.quest!.n).toBe(0);
  });

  test('erfüllt bringt sie eine Gravur nach Wahl', () => {
    let r = win(at('elite', forced('unversehrt')));
    expect(r.reward!.mods).toHaveLength(3);
    expect(new Set(r.reward!.mods!.map((m) => m.skillId)).size).toBe(3);
    expect(r.quest!.done).toBe(true);
    same(r);
    const m = r.reward!.mods![1]!;
    r = R.takeMod(r, 1);
    expect(r.mods).toEqual({ [m.skillId]: m.mod });
    expect(r.reward!.mods).toBeUndefined();
    same(r);
  });

  test('fällt jemand, zählt der Elitekampf nicht, eine erfüllte Aufgabe zahlt nur einmal', () => {
    const r = win(at('elite', forced('unversehrt')), (b) => { b.heroes[0]!.hp = 0; });
    expect(r.reward!.mods).toBeUndefined();
    expect(r.quest).toEqual({ id: 'unversehrt', n: 0 });
    expect(win(at('elite', { quest: { id: 'unversehrt', n: 1, done: true } })).reward!.mods).toBeUndefined();
  });

  test('Zählaufgaben zählen mit', () => {
    const one = win(at('battle', forced('zuegig')), (b) => { b.round = 3; });
    expect(one.quest).toEqual({ id: 'zuegig', n: 1 });
    expect(win(at('battle', forced('zuegig')), (b) => { b.round = 4; }).quest!.n).toBe(0);
    expect(win(at('battle', forced('zuegig', 1)), (b) => { b.round = 2; }).reward!.mods).toHaveLength(3);
    const all = win(at('battle', forced('alle_vier')), (b) => { b.stats.damageByHero = { kael: 1, nyra: 1, veyr: 1, sera: 1 }; });
    expect(all.quest!.n).toBe(1);
    expect(win(at('battle', { ...forced('vorrat'), water: 200 })).reward!.mods).toHaveLength(3);
  });

  test('Gravuren gehen nur auf Fähigkeiten, die etwas davon haben', () => {
    for (let i = 0; i < 60; i++) {
      const r = win(at('elite', { ...forced('unversehrt'), rng: i * 31 + 5 }));
      for (const m of r.reward!.mods!) if (m.mod === 'nachhall') expect(m.skillId).not.toBe('sera_reserve');
    }
  });

  // Wer die Technik zweimal einsetzen kann, hat etwas vom Nachhall. Es zählt die gelernte Fassung, nicht die Grundfassung.
  const twice: [skill: string, learned: string[]][] = [['sera_reserve', []], ['sera_kreislaufritual', ['sera_kreislaufritual']]];
  test.each(twice)('Nachhall auf %s erst mit der Verbesserung auf zwei Einsätze', (skillId, learned) => {
    const echo = { skillId, mod: 'nachhall' as const };
    const plain = { ...fresh(), learned }, better = { ...plain, upgrades: { [skillId]: 'b' as const } };
    expect(R.canEngrave(plain, echo)).toBe(false);
    expect(R.canEngrave({ ...plain, upgrades: { [skillId]: 'a' as const } }, echo)).toBe(false);
    expect(R.canEngrave(better, echo)).toBe(true);
    const offered = (more: Partial<R.RunState>) => Array.from({ length: 120 }, (_, i) => win(at('elite', { ...forced('unversehrt'), ...more, rng: i * 31 + 5 })).reward!.mods!).flat().some((m) => m.skillId === skillId && m.mod === 'nachhall');
    expect(offered({ learned })).toBe(false);
    expect(offered({ learned, upgrades: { [skillId]: 'b' } })).toBe(true);
  });
});

describe('Spielstände', () => {
  test('alte Stände ohne die neuen Felder laden weiter', () => {
    const r = at('battle') as unknown as Record<string, unknown>;
    for (const k of ['learned', 'mods', 'items', 'contract', 'quest', 'offers']) delete r[k];
    const b = r['battle'] as Record<string, unknown>;
    delete b['items'];
    const n = loadRun(JSON.stringify(r));
    expect(n).not.toBeNull();
    const won = win(n!);
    expect(won.screen).toBe('reward');
    expect(loadRun(serializeRun(won))).not.toBeNull();
  });

  test('erfundene Werte werden abgelehnt', () => {
    const bad = (more: object) => expect(loadRun(JSON.stringify({ ...fresh(), ...more }))).toBeNull();
    bad({ learned: ['quatsch'] });
    bad({ learned: ['kael_standhalten', 'kael_standhalten'] });
    bad({ mods: { kael_cover: 'quatsch' } });
    bad({ mods: { quatsch: 'rand' } });
    bad({ items: ['quatsch'] });
    bad({ items: ['item_kondensat', 'item_kondensat', 'item_kondensat'] });
    bad({ contract: 'quatsch' });
    bad({ quest: { id: 'quatsch', n: 0 } });
    bad({ screen: 'contract' });
  });

  test('ganze Runs mit allem Neuen überstehen jeden Speicherstand', () => {
    let seen = 0;
    const kinds = new Set<string>();
    for (const seed of ['a', 'b', 'c']) playRun(seed, 'mittel', 0, undefined, (r) => { seen++; kinds.add(r.screen); same(r); }, true);
    expect(seen).toBeGreaterThan(60);
    for (const k of ['contract', 'reward', 'shop', 'rest']) expect(kinds).toContain(k);
  }, 60_000);
});

test('Tropfenfänger zahlt nur, wenn alle stehen', () => {
  const w = (hp: number) => win(at('battle', { relics: ['tropfenfaenger'] }), (b) => { b.heroes[2]!.hp = hp; }).reward!.water;
  expect(w(5) - w(0)).toBe(6);
});

describe('Verbesserungen für abgelegte Fähigkeiten', () => {
  const skill = alternatives[0]!.replaces;
  const swapFor = (skill: string) => alternatives.find((a) => a.replaces === skill)!.id;
  test('der Markt verkauft keine Verbesserung mehr, deren Fähigkeit gerade ersetzt wurde', () => {
    const base = R.newRun({ seed: 'ablage' });
    let r: R.RunState = { ...base, screen: 'shop', water: 200, shop: [{ kind: 'upgrade', id: `${skill}_a`, price: 45, sold: false }, { kind: 'skill', id: swapFor(skill), price: 50, sold: false }] };
    expect(R.canUpgrade(r, `${skill}_a`)).toBe(true);
    r = R.buy(r, 1);
    expect(R.canUpgrade(r, `${skill}_a`)).toBe(false);
    expect(R.buy(r, 0)).toBe(r);
    expect(r.water).toBe(150);
  });
  test('auch als zweite Karte der Beute ist sie nicht mehr wählbar', () => {
    const base = R.newRun({ seed: 'ablage' });
    let r: R.RunState = { ...base, screen: 'reward', reward: { title: 'Sieg', water: 0, boons: [{ kind: 'upgrade', id: `${skill}_a` }, { kind: 'mod', skillId: skill, mod: 'rand' }, { kind: 'skill', id: swapFor(skill) }], relics: [], boonTaken: false, relicTaken: false, boss: false, extra: 1 } };
    r = R.takeBoon(r, 2);
    expect(r.reward!.boons).toHaveLength(2);
    expect([R.takeBoon(r, 0), R.takeBoon(r, 1)]).toEqual([r, r]);
    expect(R.leaveReward(r).screen).toBe('map');
  });
});
