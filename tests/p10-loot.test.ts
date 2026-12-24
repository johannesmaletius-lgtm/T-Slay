import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import type { Boon, RunState } from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { skillById } from '../src/content/heroes';
import { altById } from '../src/content/alternatives';
import { items } from '../src/content/items';
import { BAG_SIZE } from '../src/content/items';
import type { Tier } from '../src/content/worlds';

const fresh = (more: Partial<RunState> = {}, mode: R.RunMode = 'expedition'): RunState => ({ ...R.newRun({ seed: 'beute', mode }), ...more });
/** Gewinnt den nächsten Kampf dieser Stufe, ohne ihn zu spielen. */
const win = (r: RunState, tier: Tier = 'normal'): RunState => {
  const first = R.enterNode({ ...r, screen: 'map', pos: null }, r.map.nodes[0]!.id);
  const b = structuredClone(first.battle!);
  b.phase = 'won';
  b.enemies.forEach((e) => (e.hp = 0));
  return R.finishBattle({ ...first, battle: b, battleTier: tier });
};
const done = (r: RunState): RunState => R.leaveReward({ ...r, reward: { ...r.reward!, boss: false } });
/** Alle zwölf Grundfähigkeiten sind verbessert. */
const full = Object.fromEntries(R.newRun({ seed: 'x' }).team.flatMap((h) => R.skillsOfHero(R.newRun({ seed: 'x' }), h)).map((s) => [s.id, 'a' as const]));
const kinds = (l: Boon[]) => l.map((b) => b.kind).sort();
const offers = (more: Partial<RunState>, mode?: R.RunMode) => Array.from({ length: 40 }, (_, i) => win(fresh({ rng: i * 977, ...more }, mode)).reward!.boons);

describe('Expedition: Verbesserungen', () => {
  test('normale Kämpfe geben nur jedes zweite Mal eine Verbesserung, der erste schon', () => {
    let r = fresh();
    const got: number[] = [];
    for (let i = 0; i < 5; i++) { const w = win(r); got.push(w.reward!.boons.length); expect(w.reward!.water).toBeGreaterThan(0); r = done(w); }
    expect(got).toEqual([3, 2, 3, 2, 3]);
  });
  test('Eliten und Bosse geben immer eine und verschieben den Wechsel nicht', () => {
    let r = done(win(fresh()));
    for (const tier of ['elite', 'boss'] as const) { const w = win(r, tier); expect(w.reward!.boons.length).toBe(3); r = done(w); }
    expect(kinds(win(r).reward!.boons)).toEqual(['skill', 'skill']);
  });
  test('sagt vorher, ob der nächste normale Kampf eine Verbesserung bringt', () => {
    const r = fresh(), after = done(win(r));
    expect([R.upgradeNext(r), R.upgradeNext(after), R.upgradeNext(done(win(after)))]).toEqual([true, false, true]);
    expect(R.upgradeNext(done(win(fresh({}, 'kurz'))))).toBe(true);
  });
  test('ohne Verbesserung gibt es beim Weitergehen kein Wasser fürs Ablehnen', () => {
    const dry = win(done(win(fresh())));
    expect(done(dry).water).toBe(dry.water);
  });
  test('kurze Runs geben weiter nach jedem Kampf eine', () => {
    let r = fresh({}, 'kurz');
    for (let i = 0; i < 3; i++) { const w = win(r); expect(w.reward!.boons.length).toBe(3); r = done(w); }
  });
});

test('Expedition: Kämpfe geben 40 % weniger Wasser als im kurzen Run', () => {
  const at = (mode: R.RunMode, tier: Tier) => win(fresh({ rng: 5 }, mode), tier).reward!.water;
  expect([at('kurz', 'elite'), at('kurz', 'boss')]).toEqual([38, 60]);
  expect([at('expedition', 'elite'), at('expedition', 'boss')]).toEqual([23, 36]);
});

describe('Expedition: leerer Vorrat', () => {
  test('statt mehr LP liegen Gegenstand, Gravur und Wasser aus', () => {
    for (const l of offers({ upgrades: full })) expect(kinds(l)).toEqual(['item', 'mod', 'water']);
    for (const l of offers({ upgrades: full }, 'kurz')) expect(kinds(l)).toEqual(['vigor', 'vigor', 'vigor']);
  });
  test('sind noch Verbesserungen übrig, kommen sie zuerst', () => {
    const { nyra_cut: _, ...rest } = full;
    for (const l of offers({ upgrades: rest })) expect(l.filter((b) => b.kind === 'upgrade')).toHaveLength(1);
  });
  test('voller Beutel und fertige Gravuren werden nicht angeboten, Wasser bleibt', () => {
    const bag = items.slice(0, BAG_SIZE).map((x) => x.id), mods = Object.fromEntries(Object.keys(full).map((id) => [id, 'leicht']));
    for (const l of offers({ upgrades: full, items: bag })) expect(kinds(l)).toEqual(['mod', 'water']);
    for (const l of offers({ upgrades: full, items: bag, mods })) expect(kinds(l)).toEqual(['water']);
  });
  test('Nachhall nur auf Fähigkeiten, die öfter als einmal je Kampf gehen', () => {
    for (const l of offers({ upgrades: full })) for (const b of l) if (b.kind === 'mod' && b.mod === 'nachhall') expect(skillById[b.skillId]!.maxUsesPerBattle ?? 2).toBeGreaterThan(1);
  });
  test('eine Elite legt keinen zweiten Gegenstand dazu', () => {
    const w = win(fresh({ upgrades: full }), 'elite').reward!;
    expect(w.item).toBeDefined();
    expect(w.boons.some((b) => b.kind === 'item')).toBe(false);
  });
  test('genommen wird genau das, was auf der Karte steht', () => {
    const r = win(fresh({ upgrades: full }));
    const at = (kind: Boon['kind']) => r.reward!.boons.findIndex((b) => b.kind === kind), boon = <K extends Boon['kind']>(kind: K) => r.reward!.boons[at(kind)] as Extract<Boon, { kind: K }>;
    expect(R.takeBoon(r, at('item')).items).toEqual([boon('item').id]);
    expect(R.takeBoon(r, at('mod')).mods).toEqual({ [boon('mod').skillId]: boon('mod').mod });
    expect(R.takeBoon(r, at('water')).water).toBe(r.water + boon('water').amount);
    for (const k of ['item', 'mod', 'water'] as const) expect(R.takeBoon(r, at(k)).reward!.boonTaken).toBe(true);
  });
  test('ein inzwischen voller Beutel verliert nichts', () => {
    const r = win(fresh({ upgrades: full })), packed = { ...r, items: items.slice(0, BAG_SIZE).map((x) => x.id) };
    expect(R.takeBoon(packed, r.reward!.boons.findIndex((b) => b.kind === 'item'))).toBe(packed);
  });
  test('Nebenaufgabe und Karte gravieren nie dieselbe Fähigkeit, sonst ginge eine verloren', () => {
    let both = 0;
    for (let i = 0; i < 200; i++) {
      const w = win(fresh({ rng: i * 977, upgrades: full, water: 200, quest: { id: 'vorrat', n: 0 } })).reward!;
      for (const b of w.boons) if (b.kind === 'mod') { both++; expect(w.mods!.length).toBeGreaterThan(0); expect(w.mods!.map((m) => m.skillId)).not.toContain(b.skillId); }
    }
    expect(both).toBeGreaterThan(100);
  });
  test('Üben am Lager nutzt dieselbe Auswahl', () => {
    expect(kinds(R.restTrain({ ...fresh({ upgrades: full }), screen: 'rest' }).reward!.boons)).toEqual(['item', 'mod', 'water']);
  });
});

describe('Expedition: Beute speichern', () => {
  test('neue Karten und der Wechsel überstehen Speichern und Laden', () => {
    const r = win(fresh({ upgrades: full }));
    expect(loadRun(serializeRun(r))).toEqual(r);
    const n = loadRun(serializeRun(done(r)))!;
    expect(R.upgradeNext(n)).toBe(false);
  });
  test('beschädigte Karten werden abgelehnt', () => {
    const r = win(fresh({ upgrades: full }));
    for (const bad of [{ kind: 'item', id: 'geist' }, { kind: 'mod', skillId: 'nyra_cut', mod: 'geist' }, { kind: 'mod', skillId: 'geist', mod: 'leicht' }, { kind: 'water', amount: -5 }, { kind: 'gold', amount: 5 }]) expect(loadRun(JSON.stringify({ ...r, reward: { ...r.reward!, boons: [bad] } }))).toBeNull();
    expect(loadRun(JSON.stringify({ ...r, wins: -1 }))).toBeNull();
  });
});

describe('P20 freiwillige Techniktausche', () => {
 test('zwei freiwillige, reproduzierbare Tausche ohne Wasserbonus',()=>{
  const r=fresh({wins:1});const w=win(r), w2=win(r);
  expect(w.reward!.practiceSwap).toBe(true);expect(w.reward!.boons).toHaveLength(2);expect(w.reward!.boons).toEqual(w2.reward!.boons);
  const ids=w.reward!.boons.map(x=>x.kind==='skill'?x.id:'');expect(ids.every(id=>R.canLearn(w,id))).toBe(true);expect(new Set(ids.map(id=>altById[id]!.hero)).size).toBe(2);
  expect(loadRun(serializeRun(w))).toEqual(w);expect(R.reroll(w)).toBe(w);const skip=R.leaveReward(w);expect(skip.water).toBe(w.water);expect(skip.rng).toBe(w.rng);
  const bought=R.takeBoon(w,0);expect(bought.water).toBe(w.water);expect(R.equipped(bought,ids[0]!)).toBe(true);expect(bought.reward!.boonTaken).toBe(true);expect(R.takeBoon(bought,1)).toBe(bought);expect(R.leaveReward(bought).water).toBe(w.water);
  const bad={...w,reward:{...w.reward!,boons:[{kind:'water',amount:10}]}};expect(loadRun(JSON.stringify(bad))).toBeNull();
 });
 test('frühe Angebote decken die vier verschiedenen Identitätstechniken ab',()=>{
  const offers=[1,3].flatMap(wins=>win(fresh({wins})).reward!.boons).map(b=>b.kind==='skill'?b.id:'');expect(new Set(offers)).toEqual(new Set(['kael_schildtausch','nyra_nachtklinge','veyr_phasenriss','sera_quellspiegel']));
 });
 test('Gravur kollidiert nicht mit freiwilligem Tausch',()=>{
  const w=win(fresh({wins:1,upgrades:full,water:200,quest:{id:'vorrat',n:0}}));
  expect(w.reward!.boons.every(b=>b.kind==='skill'&&R.canLearn(w,b.id))).toBe(true);
  const outgoing=w.reward!.boons.flatMap(b=>b.kind==='skill'?[R.swapPreview(w,b.id)!.off]:[]);
  expect(w.reward!.mods).toBeDefined();expect(w.reward!.mods!.every(m=>!outgoing.includes(m.skillId))).toBe(true);
  const chosen=R.takeBoon(w,0);expect(Object.keys(chosen.upgrades).length).toBe(11);expect(Object.keys(chosen.upgrades)).not.toContain(outgoing[0]);
 });
});
