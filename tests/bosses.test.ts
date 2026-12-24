import { describe, expect, test } from 'vitest';
import { alive, endRound, forecast, previewAction, setFacing, useSkill } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleEvent, BattleState, Intent } from '../src/core/types';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { bestRound } from '../scripts/bot';
import { act, battle, dummy } from './util';

const next = (s: BattleState) => endRound(s).state;
const kinds = (s: BattleState) => s.enemies.map((e) => e.intent?.kind ?? null);
const count = (ev: BattleEvent[], type: BattleEvent['type']) => ev.filter((e) => e.type === type).length;

describe('Verstärkung rufen', () => {
  const helper = dummy({ id: 'helfer', name: 'Helfer', maxHp: 16, script: [{ kind: 'guard', amount: 7 }, { kind: 'attack', damage: 7 }] });
  const caller = dummy({ id: 'rufer', name: 'Rufer', maxHp: 100, script: [{ kind: 'attack', damage: 5 }, { kind: 'block', amount: 5 }], summon: { at: [0.7, 0.35], unit: helper } });
  const at = (hp: number, over: Partial<BattleConfig> = {}) => { const s = battle([caller], over); s.enemies[0]!.hp = hp; return s; };

  test('kündigt den Ruf unter der Schwelle an, statt anzugreifen, und verschiebt das Muster nur', () => {
    let s = next(at(71));
    expect(kinds(s)).toEqual(['block']);
    s = next(at(70));
    expect(s.enemies[0]!.intent).toEqual({ kind: 'summon', name: 'Helfer', hp: 16 });
    s = next(s);
    expect(s.enemies[0]!.intent!.kind).toBe('block');
  });
  test('der Neue kommt mit eigener ID, greift in der Ankunftsrunde nicht an und schützt zuerst', () => {
    const r = endRound(next(at(70)));
    expect(count(r.events, 'spawned')).toBe(1);
    expect(r.state.enemies.map((e) => e.uid)).toEqual(['e0', 'e1']);
    expect(r.events.filter((e) => e.type === 'enemyActed').map((e) => e.actorId)).toEqual(['e0']);
    expect(r.state.enemies[1]!.intent).toEqual({ kind: 'guard', amount: 7, targetId: 'e0' });
    expect(next(r.state).enemies[1]!.intent!.kind).toBe('attack');
  });
  test('beide Schwellen auf einmal: höchstens einer lebt gleichzeitig, höchstens zwei im Kampf', () => {
    let s = next(at(20)), calls = 0;
    for (let i = 0; i < 12; i++) {
      if (s.enemies[0]!.intent!.kind === 'summon') calls++;
      s = next(s);
      expect(alive(s.enemies).length).toBeLessThanOrEqual(2);
      if (i % 4 === 3 && s.enemies.at(-1)!.uid !== 'e0') s.enemies.at(-1)!.hp = 0;
      s.heroes.forEach((h) => { h.hp = h.maxHp; });
    }
    expect([calls, s.enemies.length]).toEqual([2, 3]);
  });
  test('fällt der Rufer vor dem Ruf, kommt niemand', () => {
    const s = next(at(4));
    const r = act(s, 'nyra_flurry', 'e0');
    expect([r.state.phase, r.state.enemies.length]).toEqual(['won', 1]);
  });
  test('fällt der Rufer später, zieht sich der Helfer zurück. Das ist kein Sieg über ihn', () => {
    const s = next(next(at(70, { relics: ['echoglocke'] })));
    s.enemies[0]!.hp = 3; s.enemies[0]!.block = 0;
    const r = act(s, 'nyra_flurry', 'e0');
    expect([r.state.phase, count(r.events, 'defeated'), count(r.events, 'retreated')]).toEqual(['won', 1, 1]);
  });
  test('ein angekündigter schwerer Schlag geht vor', () => {
    const s = battle([{ ...caller, script: [{ kind: 'charge', threshold: 99 }, { kind: 'attack', damage: 9, heavy: true }] }]);
    s.enemies[0]!.hp = 60;
    expect(kinds(next(s))).toEqual(['attack']);
    expect(kinds(next(next(s)))).toEqual(['summon']);
  });
  test('Vorschau und Prognose verändern den echten Kampf nicht', () => {
    const s = next(at(70)), before = JSON.stringify(s);
    forecast(s);
    previewAction(s, { actorId: 'nyra', skillId: 'nyra_flurry', targetId: 'e0' });
    endRound(s);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('Letzte Pflicht: was der Partner hinterlässt', () => {
  const a = dummy({ id: 'a', name: 'A', maxHp: 40, script: [{ kind: 'attack', damage: 10 }], scriptAlone: [{ kind: 'attack', damage: 20 }], oath: { when: 'b', hp: 8, strength: 2 } });
  const b = dummy({ id: 'b', name: 'B', maxHp: 40, oath: { when: 'a', hp: 8, strength: 2 } });
  const kill = (s: BattleState, i: number) => { s.enemies[i]!.hp = 1; return act(s, 'nyra_flurry', `e${i}`); };

  test('wirkt erst nächste Runde, genau einmal, und ändert keinen angekündigten Angriff', () => {
    const r = kill(battle([a, b]), 1);
    expect(r.state.enemies[0]).toMatchObject({ hp: 40, maxHp: 40, strength: 0, intent: { kind: 'attack', damage: 10 } });
    let s = next(r.state);
    expect(s.enemies[0]).toMatchObject({ hp: 48, maxHp: 48, strength: 2, intent: { kind: 'attack', damage: 22 } });
    s = next(next(s));
    expect(s.enemies[0]).toMatchObject({ maxHp: 48, strength: 2 });
  });
  test('gilt in beide Richtungen', () => {
    expect(next(kill(battle([a, b]), 0).state).enemies[1]).toMatchObject({ hp: 48, strength: 2 });
  });
  test('fallen beide zugleich, bekommt niemand etwas', () => {
    const s = battle([a, b], { upgrades: { veyr_fragment: 'a' } });
    s.enemies.forEach((e) => { e.hp = 1; });
    const r = act(s, 'veyr_fragment', 'e0');
    expect([r.state.phase, count(r.events, 'empowered')]).toEqual(['won', 0]);
  });
  test('überlebt Speichern im wartenden Zustand', () => {
    const r = kill(battle([a, b]), 1).state;
    expect(next(JSON.parse(JSON.stringify(r)))).toEqual(next(r));
  });
  test('Ersatz: kommt nächste Runde einmal, aber nur, solange der Rufende lebt', () => {
    const spare = dummy({ id: 'ersatz', name: 'Ersatz', maxHp: 12, script: [{ kind: 'attack', damage: 6 }] });
    const drone = dummy({ id: 'drohne', name: 'Drohne', oath: { when: 'dieb', call: spare } }), thief = dummy({ id: 'dieb', name: 'Dieb' });
    const s = next(kill(battle([thief, drone]), 0).state);
    expect(s.enemies.map((e) => [e.name, e.hp])).toEqual([['Dieb', 0], ['Drohne', 40], ['Ersatz', 12]]);
    expect(s.enemies[2]!.intent!.kind).toBe('attack');
    expect(next(s).enemies.length).toBe(3);
    const r = kill(battle([thief, drone]), 0).state;
    r.skills = {}; r.energy = 4;
    expect(kill(r, 1).state).toMatchObject({ phase: 'won' });
  });
});

describe('Zwei Flanken und Blickrichtung', () => {
  const left = dummy({ id: 'l', name: 'Links', flank: 'left' }), right = dummy({ id: 'r', name: 'Rechts', flank: 'right' });
  const plan = (s: BattleState, l: Intent, r: Intent) => { s.enemies[0]!.intent = l; s.enemies[1]!.intent = r; return s; };
  const rest: Intent = { kind: 'rest' };
  const pair = (over: Partial<BattleConfig> = {}) => battle([left, right], over);
  const turn = (s: BattleState, to: 'left' | 'right') => { const r = setFacing(s, to); if (!r.ok) throw new Error('gesperrt'); return r.state; };

  test('ohne Flanken gibt es keine Blickrichtung', () => {
    const s = battle([dummy()]);
    expect([s.facing, setFacing(s, 'left').ok]).toEqual([undefined, false]);
  });
  test('aus der Blickrichtung 4 Schaden weniger, danach wirkt Block', () => {
    const s = plan(pair(), { kind: 'attack', targetId: 'kael', damage: 12 }, rest);
    expect(forecast(turn(s, 'left'))['kael']!.loss).toBe(8);
    expect(forecast(turn(s, 'right'))['kael']!.loss).toBe(12);
    s.heroes[0]!.block = 5;
    expect(forecast(turn(s, 'left'))['kael']!.loss).toBe(3);
    expect(forecast(turn(s, 'right'))['kael']!.loss).toBe(7);
  });
  test('Fläche links und Einzelschlag rechts zugleich: jeder Held einzeln gerechnet', () => {
    const s = plan(pair(), { kind: 'sweep', damage: 8 }, { kind: 'attack', targetId: 'sera', damage: 12 });
    const loss = (x: BattleState) => ['kael', 'nyra', 'veyr', 'sera'].map((id) => forecast(x)[id]!.loss);
    expect(loss(turn(s, 'left'))).toEqual([4, 4, 4, 16]);
    expect(loss(turn(s, 'right'))).toEqual([8, 8, 8, 16]);
  });
  test('kleiner Schaden wird nie negativ', () => {
    expect(forecast(turn(plan(pair(), { kind: 'attack', targetId: 'kael', damage: 3 }, rest), 'left'))['kael']!.loss).toBe(0);
  });
  test('die letzte gezielte Aktion bestimmt den Blick', () => {
    let s = pair();
    s = act(s, 'nyra_cut', 'e0').state;
    expect(s.facing).toBe('left');
    s = act(s, 'kael_breach', 'e1').state;
    expect(s.facing).toBe('right');
    s = act(s, 'nyra_trail', 'e0').state;
    expect(s.facing).toBe('left');
  });
  test('Stören dreht zum Ziel und beides zählt zusammen', () => {
    const s = act(plan(pair(), { kind: 'attack', targetId: 'kael', damage: 20 }, rest), 'veyr_disrupt', 'e0').state;
    const it = s.enemies[0]!.intent as Extract<Intent, { kind: 'attack' }>;
    expect(it.damage).toBeLessThan(20);
    expect([s.facing, forecast(s)['kael']!.loss]).toEqual(['left', it.damage - 4]);
  });
  test('Schutz, Heilung, Flächen und ungültige Aktionen drehen nicht', () => {
    const s = turn(pair({ upgrades: { veyr_fragment: 'a' } }), 'left');
    expect(act(s, 'kael_cover', 'sera').state.facing).toBe('left');
    expect(act(s, 'veyr_fragment', 'e1').state.facing).toBe('left');
    expect(act(s, 'kael_bastion').state.facing).toBe('left');
    const bad = useSkill(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'kael' });
    expect([bad.ok, bad.state.facing]).toEqual([false, 'left']);
  });
  test('freies Drehen kostet nichts und ist nach einer gezielten Aktion gesperrt, bis zur nächsten Runde', () => {
    let s = pair();
    const t = turn(turn(act(s, 'kael_cover', 'sera').state, 'left'), 'right');
    expect([t.energy, t.rng]).toEqual([s.energy - 1, s.rng]);
    s = act(turn(s, 'left'), 'nyra_cut', 'e1').state;
    expect(setFacing(s, 'left')).toMatchObject({ ok: false, state: { facing: 'right' } });
    s = next(s);
    expect([s.facing, setFacing(s, 'left').ok]).toEqual(['right', true]);
  });
  test('auch ein Treffer, der die Klaue besiegt, dreht dorthin. Die andere behält ihren Angriff', () => {
    const s = plan(pair(), rest, { kind: 'attack', targetId: 'kael', damage: 12 });
    s.enemies[0]!.hp = 1;
    const n = act(s, 'nyra_cut', 'e0').state;
    expect([n.facing, n.enemies[1]!.intent]).toEqual(['left', { kind: 'attack', targetId: 'kael', damage: 12 }]);
    expect(forecast(n)['kael']!.loss).toBe(12);
  });
  test('Sturm und Wunde bleiben gleich, umgelenkte Treffer auf Gegner auch', () => {
    const s = turn(plan(pair({ hazard: { kind: 'storm', every: 1, damage: 5 } }), { kind: 'attack', targetId: 'e1', damage: 10 }, rest), 'left');
    s.heroes[1]!.wound = 2;
    const f = forecast(s);
    expect([f['kael']!.loss, f['nyra']!.loss, f['e1']!.loss]).toEqual([5, 7, 15]);
  });
});

describe('Die drei Bosskämpfe', () => {
  const boss = (act: number, difficulty = 0) => worlds[act]!.encounters.boss[0]!.map((id) => R.scaleEnemy(id, difficulty));
  const fight = (actNo: number, difficulty = 0) => battle(boss(actNo, difficulty), { hazard: worlds[actNo]!.hazard });

  test('Startwerte wie im Vertrag V3', () => {
    expect([0, 1, 2].map((a) => boss(a).map((e) => e.maxHp))).toEqual([[95], [85, 90], [85, 112]]);
    expect(enemyById['schildkommandant']!.summon).toMatchObject({ at: [0.7, 0.35], unit: { maxHp: 14 } });
    expect(fight(1).facing).toBeDefined();
  });
  test('ein höherer Härtegrad gilt auch für gerufene Gegner', () => {
    expect(boss(0, 3)[0]!.summon!.unit.maxHp).toBe(Math.round(14 * 1.1));
    expect(boss(0, 3)[0]!.summon!.unit.script[1]).toMatchObject({ kind: 'attack', damage: 7 });
  });
  test('jeder Bosskampf endet, und jede Runde übersteht Speichern und Laden', () => {
    for (const a of [0, 1, 2]) {
      let r = R.newRun({ seed: `boss${a}` });
      r = { ...r, act: a, bossEncounter: worlds[a]!.encounters.boss[0]!, screen: 'battle', battleTier: 'boss', battle: fight(a) };
      for (let i = 0; i < 40 && r.battle!.phase === 'player'; i++) {
        const loaded = loadRun(serializeRun(r));
        expect(loaded).toEqual(r);
        r = { ...r, battle: bestRound(loaded!.battle!, 2).end };
      }
      expect(r.battle!.phase).not.toBe('player');
    }
  });

  test('ein Eid im Spielstand gilt nur, wenn der Gegner ihn auch hat', () => {
    let r = R.newRun({ seed: 'eid' });
    r = R.enterNode(r, R.availableNodes(r)[0]!);
    const text = (oath: unknown) => { const x = structuredClone(r); Object.assign(x.battle!.enemies[0]!, { defId: 'nebellaeufer', oath }); x.battle!.defs['e0'] = structuredClone(enemyById['nebellaeufer']!); return serializeRun(x); };
    expect(loadRun(text(undefined))).not.toBeNull();
    expect(loadRun(text('due'))).toBeNull();
    expect(loadRun(text('quatsch'))).toBeNull();
  });
});
