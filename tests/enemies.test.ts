import { describe, expect, test } from 'vitest';
import { bonusOf, endRound, forecast, previewAction } from '../src/core/battle';
import type { BattleState, EnemyDef, Intent, Move } from '../src/core/types';
import { enemies, enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { bestRound } from '../scripts/bot';
import { act, battle, dummy } from './util';

const next = (s: BattleState) => endRound(s).state;
const loss = (s: BattleState, id: string) => forecast(s)[id]!.loss;
const attacker = (m: Partial<Extract<Move, { kind: 'attack' }>>, over: Partial<EnemyDef> = {}) => dummy({ script: [{ kind: 'attack', damage: 10, pick: 'front', ...m }], ...over });
const aim = (s: BattleState, targetId: string) => { const it = s.enemies[0]!.intent as Extract<Intent, { kind: 'attack' }>; it.targetId = targetId; return s; };
const enemy = (s: BattleState, i = 0) => s.enemies[i]!;

describe('Zuschlag unter einer Bedingung', () => {
  const open = attacker({ bonus: { when: 'open', amount: 4 } });
  test('Sperrspitze: +4 gegen ein Ziel mit weniger als 4 Block, entschieden am Ende der Spielerphase', () => {
    const s = battle([open]);
    expect([bonusOf(s, enemy(s)), loss(s, 'kael')]).toEqual([4, 14]);
    s.heroes[0]!.block = 3;
    expect(loss(s, 'kael')).toBe(11);
    s.heroes[0]!.block = 4;
    expect([bonusOf(s, enemy(s)), loss(s, 'kael')]).toEqual([0, 6]);
  });
  test('ein früherer Angriff in derselben Gegnerphase ändert die gezeigte Bedingung nicht mehr', () => {
    const s = battle([attacker({ damage: 5 }), open]);
    s.heroes[0]!.block = 5;
    expect(loss(s, 'kael')).toBe(10);
  });
  test('ein neues Ziel wird neu geprüft, ein umgelenkter Treffer auf Gegner bekommt nichts', () => {
    let s = battle([open, dummy()]);
    s.heroes[1]!.block = 6;
    expect(bonusOf(aim(s, 'nyra'), enemy(s))).toBe(0);
    s = aim(s, 'e1');
    expect([bonusOf(s, enemy(s)), loss(s, 'e1')]).toEqual([0, 10]);
  });
  test('Blut im Nebel: +4, solange das Ziel verwundet ist. Reinigen nimmt den Zuschlag', () => {
    const s = battle([attacker({ bonus: { when: 'wounded', amount: 4 } })]);
    expect(bonusOf(s, enemy(s))).toBe(0);
    s.heroes[0]!.wound = 1;
    expect([bonusOf(s, enemy(s)), loss(s, 'kael')]).toEqual([4, 16]);
    expect(bonusOf(act(s, 'sera_clean', 'kael').state, s.enemies[0]!)).toBe(0);
  });
  test('Staubresonanz: Angriffe laden auf, reiner Schutz dämpft, höchstens zwei Kerben', () => {
    const def = attacker({ bonus: { when: 'tempo', amount: 2 } }, { maxHp: 200 });
    const run = (...skills: [string, string?][]) => { let s = battle([def, dummy({ maxHp: 200 })]); s.energy = 9; for (const [k, t] of skills) s = act(s, k, t).state; return bonusOf(s, enemy(s)); };
    expect(run()).toBe(0);
    expect(run(['nyra_cut', 'e1'])).toBe(2);
    expect(run(['nyra_cut', 'e1'], ['kael_breach', 'e1'])).toBe(4);
    expect(run(['nyra_cut', 'e1'], ['kael_breach', 'e1'], ['veyr_fragment', 'e1'])).toBe(4);
    expect(run(['nyra_cut', 'e1'], ['kael_breach', 'e1'], ['kael_cover', 'sera'])).toBe(2);
    expect(run(['kael_cover', 'sera'], ['nyra_cut', 'e1'])).toBe(2);
    expect(run(['nyra_cut', 'e1'], ['veyr_disrupt', 'e0'])).toBe(2);
  });
  test('Kerben gelten nur für diese Runde', () => {
    const s = act(battle([attacker({ bonus: { when: 'tempo', amount: 2 } })]), 'nyra_trail', 'e0').state;
    expect([bonusOf(s, enemy(s)), bonusOf(next(s), enemy(next(s)))]).toEqual([2, 0]);
  });
  test('Linsenladung: +3, sobald in dieser Runde eine Fähigkeit mindestens 2 Energie gekostet hat', () => {
    const s = battle([attacker({ bonus: { when: 'loud', amount: 3 } }, { maxHp: 200 })]);
    expect(bonusOf(act(s, 'nyra_cut', 'e0').state, enemy(s))).toBe(0);
    const n = act(s, 'nyra_flurry', 'e0').state;
    expect([bonusOf(n, enemy(n)), bonusOf(next(n), enemy(next(n)))]).toEqual([3, 0]);
  });
  test('Stören senkt nur den Grundschaden, der Zuschlag kommt dazu', () => {
    const s = act(battle([attacker({ damage: 20, bonus: { when: 'open', amount: 4 } })]), 'veyr_disrupt', 'e0').state;
    const it = enemy(s).intent as Extract<Intent, { kind: 'attack' }>;
    expect(it.damage).toBeLessThan(20);
    expect(loss(s, 'kael')).toBe(it.damage + 4);
  });
});

describe('Messwerk: Das Ziel folgt der eingesetzten Energie', () => {
  const s0 = () => { const s = battle([attacker({ damage: 20, pick: 'busiest' }, { maxHp: 200 }), dummy({ maxHp: 200 })]); s.energy = 9; return s; };
  const target = (s: BattleState) => (enemy(s).intent as Extract<Intent, { kind: 'attack' }>).targetId;
  test('zuerst höchste LP, dann wer am meisten Energie eingesetzt hat, bei Gleichstand der vordere', () => {
    let s = s0();
    expect(target(s)).toBe('kael');
    s = act(s, 'nyra_cut', 'e1').state;
    expect(target(s)).toBe('nyra');
    s = act(s, 'veyr_fragment', 'e1').state;
    expect(target(s)).toBe('nyra');
    s = act(s, 'kael_bastion').state;
    expect(target(s)).toBe('kael');
    expect(loss(s, 'kael')).toBeGreaterThan(0);
  });
  test('Umlenken legt das Ziel fest', () => {
    const s = act(s0(), 'veyr_redirect', 'e0').state, fixed = target(s);
    expect(target(act(s, 'nyra_flurry', 'e1').state)).toBe(fixed);
  });
});

describe('Reaktionen auf Treffer', () => {
  const rich = (def: Partial<EnemyDef>) => { const s = battle([dummy({ maxHp: 100, ...def }), dummy({ maxHp: 100 })]); s.energy = 20; return s; };
  const hits = (s: BattleState, ...skills: string[]) => skills.reduce((x, k) => act(x, k, 'e0').state, s);
  test('Phasenpanzer: trifft derselbe Held zweimal nacheinander, gibt es danach einmal 4 Block', () => {
    const s = rich({ reacts: { kind: 'phase', block: 4 } });
    expect(hits(s, 'nyra_cut').enemies[0]!.block).toBe(0);
    expect(hits(s, 'nyra_cut', 'nyra_trail').enemies[0]!.block).toBe(4);
    expect(hits(s, 'nyra_cut', 'kael_breach', 'nyra_trail').enemies[0]!.block).toBe(0);
    const n = hits(s, 'nyra_cut', 'nyra_trail', 'nyra_flurry');
    expect(n.enemies[0]!.block).toBe(0);
    expect(next(n).enemies[0]!.reacted).toBeFalsy();
  });
  test('Phasenpanzer: ein ganz geblockter Treffer zählt nicht, ein tödlicher löst nichts aus', () => {
    const s = rich({ reacts: { kind: 'phase', block: 4 } });
    s.enemies[0]!.block = 50;
    expect(hits(s, 'nyra_cut', 'nyra_trail').enemies[0]!.block).toBe(42);
    const t = rich({ reacts: { kind: 'phase', block: 4 }, maxHp: 7 });
    expect(hits(t, 'nyra_cut', 'nyra_trail').enemies[0]).toMatchObject({ hp: 0, block: 0 });
  });
  test('Spröde Platte: der erste Treffer ab 9 verliert 3, kleine Treffer verbrauchen sie nicht', () => {
    const s = rich({ reacts: { kind: 'plate', from: 9, less: 3 } });
    const one = hits(s, 'nyra_cut');
    expect([one.enemies[0]!.hp, one.enemies[0]!.reacted]).toEqual([94, undefined]);
    const two = hits(one, 'nyra_flurry');
    expect([two.enemies[0]!.hp, two.enemies[0]!.reacted]).toEqual([94 - 8, true]);
    two.skills = {};
    expect(hits(two, 'nyra_flurry').enemies[0]!.hp).toBe(94 - 8 - 11);
    expect(next(two).enemies[0]!.reacted).toBeFalsy();
  });
  test('Parade: der zweite Treffer desselben Helden verliert 3, einmal je Runde', () => {
    const s = rich({ reacts: { kind: 'parry', less: 3 } });
    expect(hits(s, 'nyra_cut', 'nyra_flurry').enemies[0]!.hp).toBe(100 - 6 - 8);
    expect(hits(s, 'nyra_cut', 'kael_breach', 'nyra_flurry').enemies[0]!.hp).toBe(100 - 6 - 5 - 13);
    expect(hits(s, 'nyra_cut', 'nyra_flurry', 'nyra_trail').enemies[0]!.hp).toBe(100 - 6 - 8 - 2);
  });
  test('Vorschau sagt dasselbe voraus und verändert nichts', () => {
    const s = hits(rich({ reacts: { kind: 'parry', less: 3 } }), 'nyra_cut'), before = JSON.stringify(s), a = { actorId: 'nyra', skillId: 'nyra_flurry', targetId: 'e0' };
    expect(previewAction(s, a).after).toEqual(act(s, 'nyra_flurry', 'e0').state);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('Rufcode, Wasserpfand, Wechselschicht', () => {
  test('eine aufgeladene Verstärkung lässt sich abbrechen', () => {
    const caller = dummy({ maxHp: 19, script: [{ kind: 'charge', threshold: 8 }, { kind: 'buff', amount: 2, all: true }, { kind: 'rest' }] });
    const s = battle([caller, dummy()]);
    expect(next(next(s)).enemies.map((e) => e.strength)).toEqual([2, 2]);
    const n = act(s, 'nyra_flurry', 'e0').state;
    expect([enemy(n).intent!.kind, next(next(n)).enemies[1]!.strength]).toEqual(['rest', 0]);
  });
  const thief = dummy({ id: 'dieb', maxHp: 6, bounty: 8, script: [{ kind: 'rest' }, { kind: 'flee' }] });
  test('Pfand: wer ihn vor dem Rückzug besiegt, bekommt den Kanister', () => {
    const n = act(battle([thief, dummy()]), 'nyra_cut', 'e0').state;
    expect([n.loot, n.phase]).toEqual([8, 'player']);
  });
  test('Rückzug ist angekündigt, kein Sieg über ihn und kein Schaden', () => {
    const s = next(battle([thief, dummy()], { relics: ['echoglocke'] }));
    expect(enemy(s).intent).toEqual({ kind: 'flee' });
    const r = endRound(s);
    expect([enemy(r.state).hp, r.state.loot, r.events.filter((e) => e.type === 'defeated').length, r.events.filter((e) => e.type === 'retreated').length]).toEqual([0, undefined, 0, 1]);
    expect(endRound(next(battle([thief]))).state.phase).toBe('won');
  });
  test('das Pfand landet genau einmal in der Beute, ohne das übrige Wasser zu ändern', () => {
    const at = (loot?: number) => { let r = R.newRun({ seed: 'pfand' }); r = R.enterNode(r, r.map.nodes.find((n) => n.layer === 0)!.id); r.battle!.phase = 'won'; if (loot) r.battle!.loot = loot; return R.finishBattle(r); };
    expect(at(8).water - at().water).toBe(8);
    expect(at(8).reward!.water - at().reward!.water).toBe(8);
  });
  test('gleiche Schichtläufer starten versetzt', () => {
    const w = dummy({ shifts: true, script: [{ kind: 'attack', damage: 5 }, { kind: 'block', amount: 5 }, { kind: 'rest' }] });
    expect(battle([w, w, w]).enemies.map((e) => e.intent!.kind)).toEqual(['attack', 'block', 'rest']);
  });
});

describe('Taktbefehl', () => {
  const boss = dummy({ maxHp: 200, script: [{ kind: 'rest' }, { kind: 'attack', damage: 10, order: true }] });
  const ordered = () => { const s = battle([boss]); s.energy = 9; return next(act(act(s, 'nyra_cut', 'e0').state, 'kael_cover', 'sera').state); };
  const order = (s: BattleState) => (enemy(s).intent as Extract<Intent, { kind: 'attack' }>).order;
  test('nennt die bisher meistgenutzte bereite Fähigkeit; wer sie einsetzt, wartet eine Runde länger', () => {
    const s = ordered();
    expect(order(s)).toBe('nyra_cut');
    const n = act(s, 'nyra_cut', 'e0').state;
    expect([n.skills['nyra_cut']!.readyRound, order(n)]).toEqual([4, undefined]);
    expect(act(s, 'nyra_trail', 'e0').state.skills['nyra_trail']!.readyRound).toBe(act(battle([boss]), 'nyra_trail', 'e0').state.skills['nyra_trail']!.readyRound + 1);
    expect(order(act(s, 'nyra_trail', 'e0').state)).toBe('nyra_cut');
  });
  test('höchstens einmal je Kampf', () => {
    expect(order(next(next(ordered())))).toBeUndefined();
  });
  test('Störsignal oder ihr Ende heben den Befehl auf', () => {
    const s = ordered();
    expect(order(act(s, 'veyr_disrupt', 'e0').state)).toBeUndefined();
  });
});

describe('Die Gegner im Spiel', () => {
  test('jeder kleine Gegner hat eine eigene Regel oder ein eigenes Muster', () => {
    const own = (d: EnemyDef) => !!(d.reacts || d.oath || d.summon || d.bounty || d.shifts || d.script2 || d.scriptAlone || [...d.script].some((m) => m.kind === 'charge' || (m.kind === 'attack' && (m.bonus || m.order || m.pick === 'busiest'))));
    expect(enemies.filter((d) => d.tier !== 'boss' && !['wachposten', 'nachruecker', 'brutling', 'glutkern_kraft', 'glutkern_schild'].includes(d.id) && !own(d)).map((d) => d.id)).toEqual([]);
  });
  test('alle Begegnungen kennen ihre Gegner, höchstens drei stehen im Feld', () => {
    for (const w of worlds) for (const list of Object.values(w.encounters).flat()) {
      expect(list.length).toBeLessThanOrEqual(3);
      for (const id of list) expect(enemyById[id], id).toBeDefined();
    }
  });
  test('ein Kampf mit allen neuen Regeln übersteht Speichern und Laden', () => {
    let r = R.newRun({ seed: 'speicher' });
    r = R.enterNode(r, r.map.nodes.find((n) => n.layer === 0)!.id);
    r.battle = battle(['aufseher', 'stanzdrohne', 'wasserdieb'].map((id) => enemyById[id]!));
    for (let i = 0; i < 3; i++) {
      r = { ...r, battle: bestRound(r.battle!, 2).end };
      r.battle!.heroes.forEach((h) => { h.hp = h.maxHp; });
      expect(loadRun(serializeRun(r))).toEqual(r);
    }
  });
});
