import { describe, expect, test } from 'vitest';
import { alive, createBattle, endRound, forecast, previewAction, resolveSkill, skillInfo, useSkill } from '../src/core/battle';
import type { BattleEvent, BattleState, EnemyDef, HeroUnit } from '../src/core/types';
import { heroById, ownerOf, skillById } from '../src/content/heroes';
import { upgradeById } from '../src/content/upgrades';
import { icon } from '../src/ui/art/icons';
import { describeSkill, skillBrief, skillChanges, skillMeta, statusInfo } from '../src/ui/text';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { actions, bestRound } from '../scripts/bot';
import { dummy } from './util';

type Variant = 'a' | 'b';
const fight = (id: string, variant?: Variant, foe: Partial<EnemyDef> = {}, more: Partial<Parameters<typeof createBattle>[0]> = {}): BattleState => {
  const owner = ownerOf[id]!;
  const team = [owner, ...['kael', 'nyra', 'sera'].filter((x) => x !== owner)].slice(0, 4);
  if (team.length < 4) team.push('veyr');
  return createBattle({ seed: 7, team, enemies: [dummy({ maxHp: 100, ...foe })], learned: [id], ...(variant && { upgrades: { [id]: variant } }), ...more }).state;
};
const play = (s: BattleState, id: string, targetId: string) => { const r = useSkill(s, { actorId: ownerOf[id]!, skillId: id, targetId }); if (!r.ok) throw new Error(`${id}: ${r.reason}`); return r; };
const hero = (s: BattleState, id: string): HeroUnit => s.heroes.find((h) => h.uid === id)!;
const of = (ev: BattleEvent[], type: BattleEvent['type']) => ev.filter((e) => e.type === type);
const NEXT = 'nextBlock:nyra';

describe('Rostmeißel geht durch den Block', () => {
  const id = 'rask_rostmeissel';
  const armored = (s: BattleState, block = 10) => { s.enemies[0]!.block = block; return s; };

  test('Block 10 und 100 LP werden zu Block 9 und 97 LP, die Marke bleibt', () => {
    const s = armored(fight(id));
    s.enemies[0]!.marked = true;
    const r = play(s, id, 'e0');
    expect(r.state.enemies[0]).toMatchObject({ block: 9, hp: 97, marked: true, lostThisRound: 3 });
    expect(of(r.events, 'damage')).toEqual([expect.objectContaining({ raw: 3, blocked: 0, amount: 3, block: 9 })]);
    expect(skillInfo(s, id)).toMatchObject({ cost: 1 });
    expect(skillById[id]).toMatchObject({ cost: 1, cooldown: 0 });
  });
  test('ohne Block bleibt es bei 3 Schaden', () => expect(play(armored(fight(id), 0), id, 'e0').state.enemies[0]).toMatchObject({ block: 0, hp: 97 }));
  test('Meisterschaft macht 5, Verfeinerung gibt Rask 3 Block', () => {
    expect(play(armored(fight(id, 'a')), id, 'e0').state.enemies[0]).toMatchObject({ block: 9, hp: 95 });
    const b = play(armored(fight(id, 'b')), id, 'e0').state;
    expect(b.enemies[0]).toMatchObject({ block: 9, hp: 97 });
    expect(hero(b, 'rask').block).toBe(3);
  });
  test('zählt für den Abbruch einer Aufladung, obwohl der Block hält', () => {
    const s = armored(fight(id, undefined, { script: [{ kind: 'charge', threshold: 3, next: { kind: 'attack', damage: 20 } } as never, { kind: 'rest' }] }));
    expect(s.enemies[0]!.intent?.kind).toBe('charge');
    expect(play(s, id, 'e0').state.enemies[0]!.intent).toMatchObject({ kind: 'rest', broken: true });
  });
  test('kann hinter vollem Block besiegen', () => {
    const s = armored(fight(id), 40);
    s.enemies[0]!.hp = 3;
    expect(play(s, id, 'e0').state.phase).toBe('won');
  });
  test('anderer Schaden wird weiter geblockt', () => {
    for (const x of Object.values(skillById)) for (const fx of [x, resolveSkill(x.id, { [x.id]: 'a' })!, resolveSkill(x.id, { [x.id]: 'b' })!].flatMap((y) => y.effects)) {
      if (fx.type === 'damage' && x.id !== id) expect(fx.pierceBlock, x.id).toBeUndefined();
    }
    expect(play(armored(fight('rask_rostmeissel')), 'nyra_cut', 'e0').state.enemies[0]).toMatchObject({ block: 4, hp: 100 });
  });
});

describe('Rückenwand schiebt Block weiter', () => {
  const id = 'ilyan_rueckenwand';
  const start = (own: number, variant?: Variant) => { const s = fight(id, variant); hero(s, 'ilyan').block = own; return s; };

  test('Ilyan hat 8, gibt 6 an Nyra und legt 4 dazu', () => {
    const r = play(start(8), id, 'nyra');
    expect([hero(r.state, 'ilyan').block, hero(r.state, 'nyra').block]).toEqual([2, 10]);
    expect(r.events.filter((e) => e.type === 'block' || e.type === 'blockRemoved')).toEqual([
      { type: 'blockRemoved', targetId: 'ilyan', amount: 6, block: 2 }, { type: 'block', targetId: 'nyra', amount: 6, block: 6 }, { type: 'block', targetId: 'nyra', amount: 4, block: 10 },
    ]);
    expect(skillById[id]).toMatchObject({ cost: 1, cooldown: 1, target: 'living-ally' });
  });
  test('gibt höchstens, was da ist, und erfindet nichts dazu', () => {
    for (const own of [0, 3, 6, 20]) for (const variant of [undefined, 'a', 'b'] as const) {
      const s = play(start(own, variant), id, 'kael').state, moved = Math.min(own, variant === 'a' ? 8 : 6), plus = variant === 'b' ? 6 : 4;
      expect([hero(s, 'ilyan').block, hero(s, 'kael').block], `${own} ${variant}`).toEqual([own - moved, moved + plus]);
    }
  });
  test('auf sich selbst sind es nur die 4', () => {
    const r = play(start(8), id, 'ilyan');
    expect(hero(r.state, 'ilyan').block).toBe(12);
    expect(of(r.events, 'blockRemoved')).toEqual([]);
  });
  test('ohne eigenen Block gibt es keine leere Meldung', () => expect(of(play(start(0), id, 'nyra').events, 'blockRemoved')).toEqual([]));
  test('löst keinen Konter aus', () => {
    const s = start(6);
    hero(s, 'ilyan').brace = { by: 'kael', amount: 4 };
    const r = play(s, id, 'nyra').state;
    expect(hero(r, 'ilyan').brace).toEqual({ by: 'kael', amount: 4 });
    expect(hero(r, 'kael').counter).toBeUndefined();
  });
});

describe('Wurzelmantel schützt zweimal', () => {
  const id = 'talia_wurzelmantel';

  test('jetzt 5 für das Ziel und 2 für Talia, nächste Runde einmal 3', () => {
    const r = play(fight(id), id, 'nyra');
    expect([hero(r.state, 'nyra').block, hero(r.state, 'talia').block]).toEqual([5, 2]);
    expect(r.state.flags[NEXT]).toBe(3);
    const second = endRound(r.state), third = endRound(second.state).state;
    expect(second.state.heroes.map((h) => h.block)).toEqual(second.state.heroes.map((h) => (h.uid === 'nyra' ? 3 : 0)));
    expect(second.state.flags).not.toHaveProperty([NEXT]);
    const types = second.events.map((e) => e.type);
    expect(types.lastIndexOf('block')).toBeGreaterThan(types.indexOf('roundStarted'));
    expect(hero(third, 'nyra').block).toBe(0);
    expect(skillById[id]).toMatchObject({ cost: 1, cooldown: 1 });
  });
  test('auf Talia selbst sind es 7 und später 3', () => {
    const s = play(fight(id), id, 'talia').state;
    expect(hero(s, 'talia').block).toBe(7);
    expect(hero(endRound(s).state, 'talia').block).toBe(3);
  });
  test('Meisterschaft gibt sofort 8, Verfeinerung ist jede Runde bereit', () => {
    const a = play(fight(id, 'a'), id, 'nyra').state;
    expect([hero(a, 'nyra').block, a.flags[NEXT]]).toEqual([8, 3]);
    const b = endRound(play(fight(id, 'b'), id, 'nyra').state).state;
    expect(play(b, id, 'nyra').state.flags[NEXT]).toBe(3);
  });
  test('ein zweiter Mantel zählt nicht doppelt', () => {
    const s = fight(id, 'b');
    s.flags[NEXT] = 3;
    expect(play(s, id, 'nyra').state.flags[NEXT]).toBe(3);
    s.flags[NEXT] = 5;
    expect(play(s, id, 'nyra').state.flags[NEXT]).toBe(5);
  });
  test('wer vorher fällt, bekommt nichts, und es bleibt nichts liegen', () => {
    const s = play(fight(id, undefined, { script: [{ kind: 'attack', damage: 60 }] }), id, 'nyra').state;
    s.enemies[0]!.intent = { kind: 'attack', targetId: 'nyra', damage: 60 };
    const e = endRound(s).state;
    expect(hero(e, 'nyra')).toMatchObject({ hp: 0, block: 0 });
    expect(e.flags).not.toHaveProperty([NEXT]);
  });
  test('Notkeim heilt nach einem nicht tödlichen Treffer, Vorschau zeigt Nettoverlust', () => {
    const s = play(fight(id, undefined, { script: [{ kind: 'sweep', damage: 9 }] }), id, 'nyra').state;
    const f = forecast(s), e = endRound(s).state;
    expect(f['nyra']!.loss).toBe(0);
    for (const h of alive(e.heroes)) expect(h.hp).toBe(hero(s, h.uid).hp - f[h.uid]!.loss);
  });
  test('überlebt Speichern und Laden, unsinnige Einträge werden abgelehnt', () => {
    const r = R.newRun({ seed: 'mantel', mode: 'expedition', team: ['talia', 'kael', 'nyra', 'sera'] } as never);
    const first = r.map.nodes.find((n) => n.layer === 0)!, run = structuredClone(R.enterNode(r, first.id));
    run.battle!.flags[NEXT] = 3;
    expect(loadRun(serializeRun(run))!.battle).toEqual(run.battle);
    for (const [key, v] of [['nextBlock:niemand', 3], ['nextBlock:e0', 3], [NEXT, 0], [NEXT, -2], [NEXT, 1.5]] as const) {
      const bad = structuredClone(run);
      delete bad.battle!.flags[NEXT];
      bad.battle!.flags[key] = v;
      expect(loadRun(serializeRun(bad)), `${key} ${v}`).toBeNull();
    }
  });
});

describe('Vorschau, Texte und Testspieler', () => {
  const ids = ['rask_rostmeissel', 'ilyan_rueckenwand', 'talia_wurzelmantel'];

  test('die Vorschau zeigt genau, was passiert, und ändert nichts', () => {
    for (const id of ids) for (const variant of [undefined, 'a', 'b'] as const) {
      const s = fight(id, variant), before = structuredClone(s);
      hero(s, ownerOf[id]!).block = 5; hero(before, ownerOf[id]!).block = 5;
      s.enemies[0]!.block = 7; before.enemies[0]!.block = 7;
      const a = { actorId: ownerOf[id]!, skillId: id, targetId: id.startsWith('rask') ? 'e0' : 'nyra' };
      expect(previewAction(s, a).after).toEqual(play(s, id, a.targetId).state);
      expect(s).toEqual(before);
    }
  });
  test('ganze Sätze', () => {
    expect(ids.map((id) => describeSkill(skillById[id]!))).toEqual([
      'Entfernt 1 Block. 3 Schaden durch den Block hindurch. Indirekt: Eine Marke wirkt nicht und bleibt.',
      'Verschiebt bis zu 6 eigenen Block auf einen anderen Helden. 4 Block. Nächste Runde noch einmal 3 Block.',
      '5 Block. Nächste Runde noch einmal 3 Block. Selbst 2 Block. Notkeim: Holt beim ersten überlebten Angriff mit LP-Verlust sofort bis zu 4 der dabei verlorenen LP zurück. Verfällt am Rundenende.',
    ]);
    expect(ids.map((id) => skillMeta(skillById[id]!))).toEqual(['1 Energie · jede Runde', '1 Energie · 1 Runde Pause', '1 Energie · 1 Runde Pause']);
  });
  test('Kurzform', () => {
    expect(ids.map((id) => skillBrief(skillById[id]!).map((x) => x.text))).toEqual([['−1', '3 durch Block', 'bleibt'], ['6 weiter', '+4', '+3 danach'], ['+5', '+3 danach', '+2 selbst', 'Notkeim bis 4']]);
    for (const id of ids) for (const x of skillBrief(skillById[id]!)) expect(icon(x.icon), x.icon).not.toBe(icon('unbekannt'));
  });
  test('Vorahnung nennt auch kurz den Abbruch', () => expect(skillBrief(skillById['veyr_vorahnung']!).map((x) => x.text).join(' ')).toMatch(/Abbruch/));
  test('die Verbesserungen sagen, was sich wirklich ändert', () => {
    const diff = (id: string, v: Variant) => skillChanges(skillById[id]!, resolveSkill(id, { [id]: v })!);
    expect(ids.map((id) => (['a', 'b'] as const).map((v) => diff(id, v).map((x) => x.text)))).toEqual([
      [['+2 Schaden'], ['Neu: Selbst 3 Block']], [['+2 Block verschiebbar'], ['+2 Block']], [['+3 Block'], ['Jede Runde bereit']],
    ]);
    for (const id of ids) for (const v of ['a', 'b'] as const) expect(upgradeById[`${id}_${v}`]!.text, id).toBe(`${diff(id, v).map((x) => x.text).join(', ')}.`);
  });
  test('der Tauschvergleich nennt den Weg durch den Block', () => {
    const c = skillChanges(skillById['rask_aetzkeil']!, skillById['rask_rostmeissel']!);
    expect(c).toContainEqual({ text: 'Geht durch Block', good: true });
  });
  test('der Mantel hat einen Eintrag im Handbuch und ein Zeichen', () => {
    expect(statusInfo['nextBlock']!.text).toMatch(/nächsten Runde/);
    expect(icon('nextBlock')).not.toBe(icon('unbekannt'));
  });
  test('der Testspieler setzt alle drei ein', () => {
    for (const id of ids) expect(actions(fight(id)).some((a) => 'skillId' in a && a.skillId === id), id).toBe(true);
    // Hinter dickem Block kommt nur der Rostmeißel an.
    const s = fight('rask_rostmeissel', undefined, { startBlock: 60 });
    s.enemies[0]!.block = 60; s.enemies[0]!.hp = 3;
    expect(bestRound(s, 4).plan.some((a) => 'skillId' in a && a.skillId === 'rask_rostmeissel')).toBe(true);
    expect(heroById['rask']).toBeTruthy();
  });
});
