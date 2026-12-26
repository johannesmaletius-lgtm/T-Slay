import { describe, expect, test } from 'vitest';
import { DRAIN_CAP, LOST, STAND, TRAIL, cloneSource, createBattle, echoes, endRound, legalTargets, previewAction, resolveSkill, useSkill, validateAction } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState, EnemyDef, EnemyUnit, HeroUnit, Move } from '../src/core/types';

const foe = (script: Move[], more: Partial<EnemyDef> = {}): EnemyDef => ({ id: 'probe', name: 'Probe', maxHp: 200, tier: 'normal', script, line: '', ...more });
const HIT = foe([{ kind: 'attack', damage: 8, pick: 'front' }]);
const fight = (team: string[], enemies: EnemyDef[] = [HIT], more = {}): BattleState => createBattle({ seed: 7, team, enemies, ...more }).state;
const play = (s: BattleState, skillId: string, targetId?: string): BattleState => {
  const r = useSkill(s, { actorId: skillId.split('_')[0]!, skillId, ...(targetId && { targetId }) });
  if (!r.ok) throw new Error(`${skillId}: ${r.reason}`);
  return r.state;
};
const hero = (s: BattleState, id: string): HeroUnit => s.heroes.find((h) => h.uid === id)!;
const enemy = (s: BattleState, i = 0): EnemyUnit => s.enemies[i]!;
const lost = (s: BattleState, i = 0) => enemy(s, i).maxHp - enemy(s, i).hp;
const rich = (s: BattleState): BattleState => ({ ...s, energy: 20 });

describe('Orven fängt ab', () => {
  const team = ['sera', 'orven', 'nyra', 'zahir'];
  test('der Einzelangriff trifft Orven, nur der erste, und danach ist Schluss', () => {
    const s = play(fight(team, [HIT, HIT]), 'orven_arm', 'sera');
    const end = endRound(s);
    expect(end.events.filter((e) => e.type === 'guarded')).toHaveLength(1);
    expect(hero(end.state, 'orven').hp).toBe(43 - 4);
    expect(hero(end.state, 'sera').hp).toBe(30 - 8);
    expect(end.state.flags['guard']).toBeUndefined();
  });
  test('nie sich selbst, nie zwei auf einmal, und keine Fläche', () => {
    const s = fight(team, [foe([{ kind: 'sweep', damage: 5 }])]);
    expect(legalTargets(s, 'orven_arm')).toEqual(['sera', 'nyra', 'zahir']);
    const on = play(s, 'orven_arm', 'sera');
    expect(legalTargets(on, 'orven_arm')).toEqual([]);
    const end = endRound(on).state;
    expect(hero(end, 'sera').hp).toBe(25);
    expect(hero(end, 'orven').hp).toBe(42);
  });
  test('wer abgefangen wird, ist für die anderen markiert, Ausfall schlägt nur nach dem Abfangen härter zu', () => {
    let s = endRound(play(fight(team, [HIT], { upgrades: { orven_rad: 'b' } }), 'orven_arm', 'sera')).state;
    expect(enemy(s).markedBy).toBe('orven');
    s = { ...s, enemies: s.enemies.map((e) => ({ ...e, marked: false })) };
    expect(lost(play(s, 'orven_rad', 'e0'))).toBe(14);
    expect(lost(play(endRound(s).state, 'orven_rad', 'e0'))).toBe(6);
  });
  test('Standfest trifft nur, wenn der Block ganz hält, und nur einmal', () => {
    const up = { upgrades: { orven_kern: 'b' as const } };
    const s = play(fight(['orven', 'sera', 'nyra', 'zahir'], [foe([{ kind: 'attack', damage: 4, pick: 'front' }]), foe([{ kind: 'attack', damage: 4, pick: 'front' }])], up), 'orven_kern', 'orven');
    const end = endRound(s).state;
    expect([lost(end, 0), lost(end, 1)]).toEqual([5, 0]);
    expect(end.flags[`${STAND}orven`]).toBeUndefined();
    const big = endRound(play(fight(['orven', 'sera', 'nyra', 'zahir'], [foe([{ kind: 'attack', damage: 14, pick: 'front' }])], up), 'orven_kern', 'orven')).state;
    expect(lost(big)).toBe(0);
  });
  test('Standfest kann den Kampf beenden', () => {
    const s = play(fight(['orven', 'sera', 'nyra', 'zahir'], [foe([{ kind: 'attack', damage: 4, pick: 'front' }], { maxHp: 5 })], { upgrades: { orven_kern: 'b' } }), 'orven_kern', 'orven');
    expect(endRound(s).state.phase).toBe('won');
  });
});

describe('Jarek eröffnet', () => {
  const team = ['jarek', 'nyra', 'veyr', 'sera'];
  test('Erstschlag nur beim ersten Treffer der Runde', () => {
    const s = fight(team, [foe([{ kind: 'rest' }])]);
    expect(lost(play(s, 'jarek_salve', 'e0'))).toBe(10);
    const after = play(s, 'veyr_fragment', 'e0');
    expect(lost(play(after, 'jarek_salve', 'e0')) - lost(after)).toBe(6);
  });
  test('Vollzug kostet LP durch den Block hindurch und geht nicht mit zu wenig LP', () => {
    const s = fight(team, [foe([{ kind: 'rest' }])]);
    hero(s, 'jarek').block = 9;
    const r = play(s, 'jarek_voll', 'e0');
    expect([hero(r, 'jarek').hp, hero(r, 'jarek').block, lost(r)]).toEqual([26, 9, 26]);
    hero(s, 'jarek').hp = 3;
    expect(validateAction(s, { actorId: 'jarek', skillId: 'jarek_voll', targetId: 'e0' })).toEqual({ ok: false, reason: 'life' });
  });
  test('Kopfgeld gibt die LP nur zurück, wenn das Ziel fällt', () => {
    const at = (maxHp: number) => hero(play(fight(team, [foe([{ kind: 'rest' }], { maxHp })], { upgrades: { jarek_voll: 'b' } }), 'jarek_voll', 'e0'), 'jarek').hp;
    expect([at(20), at(60)]).toEqual([29, 26]);
  });
  test('Zahir kann einen Schlag mit LP-Preis nicht kopieren', () => {
    const s = fight(['jarek', 'zahir', 'veyr', 'sera'], [foe([{ kind: 'rest' }])]);
    expect(cloneSource(play(s, 'jarek_voll', 'e0'), 'zahir')).toBeUndefined();
    expect(cloneSource(play(s, 'jarek_salve', 'e0'), 'zahir')?.id).toBe('jarek_salve');
  });
});

describe('Miren holt zurück', () => {
  const team = ['sera', 'miren', 'nyra', 'kael'];
  test('nur LP aus der letzten Gegnerphase, nie mehr als der Treffer nimmt', () => {
    const s = fight(team);
    hero(s, 'sera').hp = 12;
    expect(hero(play(s, 'miren_rudel', 'e0'), 'sera').hp).toBe(12);
    const n = endRound(s).state;
    expect([hero(n, 'sera').hp, n.flags[`${LOST}sera`]]).toEqual([4, 8]);
    const bite = play(n, 'miren_rudel', 'e0');
    expect([hero(bite, 'sera').hp, bite.flags[`${LOST}sera`], bite.flags['drained']]).toEqual([6, 6, 2]);
    enemy(n).block = 3;
    expect(hero(play(n, 'miren_nacht', 'e0'), 'sera').hp).toBe(8);
    enemy(n).block = 30;
    expect(hero(play(n, 'miren_nacht', 'e0'), 'sera').hp).toBe(4);
  });
  test('je Kampf ist bei der Grenze Schluss, auch beim letzten Treffer wird geheilt', () => {
    const n = endRound(fight(team, [{ ...HIT, maxHp: 9 }])).state;
    n.flags['drained'] = DRAIN_CAP - 1;
    const r = play(n, 'miren_nacht', 'e0');
    expect([r.phase, hero(r, 'sera').hp]).toEqual(['won', 23]);
  });
  test('Beutespur heilt durch den nächsten anderen Helden, nicht durch Miren selbst', () => {
    const n = rich(endRound(fight(team, [HIT], { upgrades: { miren_haut: 'b' } })).state);
    const spur = play(n, 'miren_haut', 'e0');
    expect(spur.flags[`${TRAIL}e0`]).toBe(3);
    expect(play(spur, 'miren_rudel', 'e0').flags[`${TRAIL}e0`]).toBe(3);
    const r = play(spur, 'nyra_cut', 'e0');
    expect([hero(r, 'sera').hp, r.flags[`${TRAIL}e0`]]).toEqual([25, undefined]);
  });
  test('Meute entzieht nach einem Verbündeten mehr, Witterung lässt die Marke stehen', () => {
    const n = rich(endRound(fight(team, [HIT], { upgrades: { miren_rudel: 'b', miren_nacht: 'b' } })).state);
    expect(hero(play(n, 'miren_rudel', 'e0'), 'sera').hp).toBe(24);
    expect(hero(play(play(n, 'nyra_cut', 'e0'), 'miren_rudel', 'e0'), 'sera').hp).toBe(26);
    enemy(n).marked = true;
    const r = play(n, 'miren_nacht', 'e0');
    expect([lost(r), enemy(r).marked]).toEqual([13, true]);
  });
});

describe('Neris verschiebt', () => {
  const team = ['neris', 'nyra', 'veyr', 'sera'], calm = foe([{ kind: 'rest' }]);
  test('Vorschuss: zwei jetzt, nächste Runde zwei weniger, danach wieder normal', () => {
    const s = play(fight(team, [calm], { learned: ['neris_pumpe'] }), 'neris_pumpe', 'neris');
    expect(s.energy).toBe(6);
    const n = endRound(s).state;
    expect(n.energy).toBe(2);
    expect(endRound(n).state.energy).toBe(4);
  });
  test('Überdruck verbraucht den Speicher', () => {
    const s = rich(play(fight(team, [calm], { upgrades: { neris_kond: 'b', neris_ventil: 'b' } }), 'neris_kond', 'neris'));
    const r = play(s, 'neris_ventil', 'e0');
    expect([lost(r), r.flags['bankEnergy']]).toEqual([21, undefined]);
  });
  test('Wasser: höchster Wert zählt, Pfand nur beim letzten Treffer, Gerufene bringen nichts', () => {
    const s = fight(team, [calm]);
    expect(play(s, 'neris_druck', 'e0').flags['salvage']).toBe(2);
    const b = { upgrades: { neris_druck: 'b' as const } };
    expect(play(fight(team, [calm], b), 'neris_druck', 'e0').flags['salvage']).toBeUndefined();
    expect(play(fight(team, [{ ...calm, maxHp: 6 }], b), 'neris_druck', 'e0').flags['salvage']).toBe(3);
    enemy(s).caller = 'e9';
    expect(play(s, 'neris_druck', 'e0').flags['salvage']).toBeUndefined();
  });
  test('ausgezahlt wird einmal je Sieg und höchstens neun je Welt', () => {
    const start = R.newRun({ seed: 'wasser', team, mode: 'kurz' }), r = R.enterNode(start, R.availableNodes(start)[0]!);
    const win = (salvage: number, salvaged?: number) => R.finishBattle({ ...r, ...(salvaged && { salvaged }), battle: { ...r.battle!, phase: 'won', flags: salvage ? { salvage } : {} } });
    const base = win(0).water;
    expect([win(2).water - base, win(2).salvaged]).toEqual([2, 2]);
    expect([win(3, 8).water - base, win(3, 8).salvaged]).toEqual([1, 9]);
    expect(win(3, 9).water).toBe(base);
    expect(loadRun(serializeRun(win(2)))).toEqual(win(2));
    expect(loadRun(serializeRun({ ...win(2), salvaged: 10 }))).toBeNull();
  });
});

describe('Regeln rundherum', () => {
  test('nichts davon lässt sich mit Nachhall verdoppeln, Vorschuss nicht billiger machen', () => {
    for (const id of ['orven_arm', 'jarek_voll', 'miren_rudel', 'miren_nacht', 'neris_druck', 'neris_kond', 'neris_pumpe']) expect(echoes(resolveSkill(id, {})!), id).toBe(false);
    const r = { ...R.newRun({ seed: 'x', team: ['neris', 'nyra', 'veyr', 'sera'] }), learned: ['neris_pumpe'] };
    expect(R.canEngrave(r, { skillId: 'neris_pumpe', mod: 'leicht' } as never)).toBe(false);
    expect(R.canEngrave(r, { skillId: 'neris_druck', mod: 'leicht' } as never)).toBe(true);
  });
  test('ein laufender Kampf mit allen neuen Vermerken lädt, erfundene Werte nicht', () => {
    let r = R.newRun({ seed: 'stand', team: ['orven', 'jarek', 'miren', 'neris'], mode: 'kurz' });
    r = R.enterNode(r, R.availableNodes(r)[0]!);
    const e = r.battle!.enemies[0]!.uid;
    const flags = { guard: 3, guardBy: 1, guardMark: 1, caught: 1, debt: 2, drained: 4, salvage: 3, 'stand:orven': 5, 'lost:miren': 7, [`trail:${e}`]: 3, [`trailBy:${e}`]: 3 };
    const at = (more: Record<string, number>) => loadRun(serializeRun({ ...r, battle: { ...r.battle!, flags: { ...flags, ...more } } }));
    expect(at({})?.battle?.flags).toEqual(flags);
    for (const bad of [{ guard: 5 }, { debt: 3 }, { drained: DRAIN_CAP + 1 }, { salvage: 4 }, { 'stand:kael': 5 }, { 'trail:orven': 3 }]) expect(at(bad as unknown as Record<string, number>), JSON.stringify(bad)).toBeNull();
  });
  test('Vorschau und Zug sind gleich', () => {
    const s = fight(['orven', 'jarek', 'miren', 'neris']), a = { actorId: 'jarek', skillId: 'jarek_voll', targetId: 'e0' };
    expect(previewAction(s, a).after).toEqual(useSkill(s, a).state);
  });
});
