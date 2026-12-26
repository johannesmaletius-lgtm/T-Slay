import { describe, expect, test } from 'vitest';
import { createBattle, endRound, itemTargets, legalTargets, previewAction, previewItem, skillInfo, useItem, useSkill, validateAction } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleState, EnemyDef, Move } from '../src/core/types';
import { heroById, loadout, ownerOf, skillById } from '../src/content/heroes';
import { alternatives } from '../src/content/alternatives';
import { upgradeById } from '../src/content/upgrades';
import * as U from './util';

const { battle } = U;
const act = (s: BattleState, skillId: string, targetId?: string): BattleState => U.act(s, skillId, targetId).state;
const dummy = (id: string, script: Move[], more: Partial<EnemyDef> = {}): EnemyDef => U.dummy({ id, script, ...more });

const team = ['kael', 'nyra', 'veyr', 'sera'];
/** Die vier Alternativen aus P7. Je Platz passt nur eine, alle 56 zugleich gibt es nicht. */
const all = ['kael_standhalten', 'nyra_sandlaeuferin', 'veyr_vorahnung', 'sera_kondensat'];
const start = (enemies: EnemyDef[], more: Partial<BattleConfig> = {}): BattleState => createBattle({ seed: 7, team, enemies, learned: all, ...more }).state;
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const hits = (damage: number, more = {}) => dummy('schläger', [{ kind: 'attack', damage, pick: 'front', ...more }]);

describe('Lernbare Fähigkeiten', () => {
  test('jede Alternative ersetzt genau einen Platz ihres Helden', () => {
    for (const a of alternatives) {
      const h = ownerOf[a.replaces]!;
      expect(ownerOf[a.id]).toBe(h);
      expect(loadout(h, []).map((k) => k.id)).toEqual(heroById[h]!.skills.map((k) => k.id));
      expect(loadout(h, [a.id]).map((k) => k.id)).toEqual(heroById[h]!.skills.map((k) => (k.id === a.replaces ? a.id : k.id)));
      expect(skillById[a.id]).toBeDefined();
      expect(upgradeById[`${a.id}_a`] && upgradeById[`${a.id}_b`]).toBeTruthy();
    }
  });

  test('nur ausgerüstete Fähigkeiten sind erlaubt', () => {
    const old = battle([hits(5)]), neu = start([hits(5)]);
    expect(validateAction(old, { actorId: 'nyra', skillId: 'nyra_sandlaeuferin', targetId: 'e0' }).ok).toBe(false);
    expect(validateAction(neu, { actorId: 'nyra', skillId: 'nyra_sandlaeuferin', targetId: 'e0' }).ok).toBe(true);
    expect(validateAction(neu, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'e0' }).ok).toBe(false);
  });

  test('Standhalten: bricht ein Angriff den Block, trifft Kael danach einmal 7 härter', () => {
    let s = start([hits(9)]);
    s = act(s, 'kael_standhalten', 'kael');
    expect(hero(s, 'kael').block).toBe(6);
    s = endRound(s).state;
    expect(hero(s, 'kael').hp).toBe(38 - 3);
    expect(hero(s, 'kael').counter).toBe(7);
    const hp = s.enemies[0]!.hp;
    s = act(s, 'kael_breach', 'e0');
    expect(hp - s.enemies[0]!.hp).toBe(12);
    expect(hero(s, 'kael').counter).toBeUndefined();
  });

  test('Standhalten: hält der Block oder vergeht die Runde, gibt es keinen Konter', () => {
    let s = act(start([hits(5)]), 'kael_standhalten', 'kael');
    s = endRound(s).state;
    expect(hero(s, 'kael').counter).toBeUndefined();
    let t = endRound(act(start([hits(9)]), 'kael_standhalten', 'kael')).state;
    expect(hero(t, 'kael').counter).toBe(7);
    t = endRound(t).state;
    expect(hero(t, 'kael').counter).toBeUndefined();
  });

  test('Sandläuferin trifft härter, wenn ein anderer das Ziel in dieser Runde schon verletzt hat', () => {
    const s = start([hits(5)], { learned: ['nyra_sandlaeuferin'] });
    const alone = act(s, 'nyra_sandlaeuferin', 'e0');
    expect(s.enemies[0]!.hp - alone.enemies[0]!.hp).toBe(5);
    const first = act(s, 'sera_pulse', 'e0'), after = act(first, 'nyra_sandlaeuferin', 'e0');
    expect(first.enemies[0]!.hp - after.enemies[0]!.hp).toBe(8);
    const own = act(act(s, 'nyra_trail', 'e0'), 'nyra_sandlaeuferin', 'e0');
    expect(s.enemies[0]!.hp - own.enemies[0]!.hp).toBe(2 + 5 + 4);
    const later = act(endRound(first).state, 'nyra_sandlaeuferin', 'e0');
    expect(first.enemies[0]!.hp - later.enemies[0]!.hp).toBe(5);
  });

  test('Vorahnung markiert und bringt Energie, wenn die Aufladung bricht oder das Ziel fällt', () => {
    const laden = dummy('lader', [{ kind: 'charge', threshold: 8 }, { kind: 'attack', damage: 20, heavy: true }]);
    let s = act(start([laden]), 'veyr_vorahnung', 'e0');
    expect(s.enemies[0]!.marked).toBe(true);
    expect(endRound(s).state.energy).toBe(4);
    s = act(s, 'nyra_sandlaeuferin', 'e0');
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'rest', broken: true });
    s = endRound(s).state;
    expect(s.energy).toBe(5);
    expect(endRound(s).state.energy).toBe(4);
    let t = start([dummy('klein', [{ kind: 'rest' }], { maxHp: 6 }), hits(5)]);
    t = act(act(t, 'veyr_vorahnung', 'e0'), 'nyra_sandlaeuferin', 'e0');
    expect(t.enemies[0]!.hp).toBe(0);
    expect(endRound(t).state.energy).toBe(5);
  });

  test('Auswaschen heilt mehr, wenn es etwas zu entfernen gibt', () => {
    const s = start([hits(5)], { hp: { kael: 20 } });
    expect(hero(act(s, 'sera_kondensat', 'kael'), 'kael').hp).toBe(24);
    const w = structuredClone(s);
    hero(w, 'kael').wound = 2;
    hero(w, 'kael').jam = true;
    const after = hero(act(w, 'sera_kondensat', 'kael'), 'kael');
    expect(after).toMatchObject({ hp: 29, wound: 0, jam: true });
  });
});

describe('Beutel', () => {
  const bag = (items: string[], more: Partial<BattleConfig> = {}) => start([hits(5)], { items, ...more });

  test('Kondensat heilt einen Verletzten, kostet keine Energie und ist danach weg', () => {
    const s = bag(['item_kondensat', 'item_schildkapsel'], { hp: { kael: 20 } });
    expect(itemTargets(s, 0)).toEqual(['kael']);
    const r = useItem(s, 0, 'kael');
    expect(r.ok).toBe(true);
    expect(hero(r.state, 'kael').hp).toBe(26);
    expect(r.state.energy).toBe(s.energy);
    expect(r.state.items).toEqual(['item_schildkapsel']);
    expect(s.items).toHaveLength(2);
  });

  test('höchstens ein Gegenstand je Runde, ungültige Nutzung verbraucht nichts', () => {
    const s = bag(['item_energiespeicher', 'item_schildkapsel']);
    const a = useItem(s, 0);
    expect(a.state.energy).toBe(5);
    expect(useItem(a.state, 0)).toMatchObject({ ok: false, reason: 'item' });
    expect(useItem(endRound(a.state).state, 0).ok).toBe(true);
    const full = bag(['item_kondensat']);
    expect(useItem(full, 0, 'kael')).toMatchObject({ ok: false, reason: 'target' });
    expect(useItem(full, 3)).toMatchObject({ ok: false });
  });

  test('Schildkapsel schützt alle Lebenden, die Vorschau rechnet wie der Einsatz', () => {
    const s = bag(['item_schildkapsel'], { hp: { veyr: 0 } });
    const r = useItem(s, 0);
    expect(r.state.heroes.map((h) => h.block)).toEqual([5, 5, 0, 5]);
    expect(previewItem(s, 0).after).toEqual(r.state);
  });
});

describe('Gravuren', () => {
  test('Nachhall: der erste Einsatz im Kampf lässt die Fähigkeit bereit', () => {
    let s = battle([hits(5)], { mods: { nyra_flurry: 'nachhall' } });
    s = act(s, 'nyra_flurry', 'e0');
    expect(skillInfo(s, 'nyra_flurry').ready).toBe(true);
    s = act(s, 'nyra_flurry', 'e0');
    expect(s.energy).toBe(0);
    expect(skillInfo(s, 'nyra_flurry').ready).toBe(false);
  });
  test('Federleicht: der erste Einsatz kostet 1 weniger', () => {
    let s = battle([hits(5)], { mods: { kael_bastion: 'leicht' } });
    expect(skillInfo(s, 'kael_bastion').cost).toBe(1);
    s = act(s, 'kael_bastion');
    expect(s.energy).toBe(3);
    expect(skillInfo(s, 'kael_bastion').cost).toBe(2);
  });
  test('Randschutz: wer die Fähigkeit nutzt, erhält 2 Block', () => {
    const s = act(battle([hits(5)], { mods: { sera_pulse: 'rand' } }), 'sera_pulse', 'e0');
    expect(hero(s, 'sera').block).toBe(2);
  });
});

describe('Neue Fundstücke und Segnungen im Kampf', () => {
  test('Schutzfuge: bricht ein Angriff den Block, hat dieser Held nächste Runde 4 Block', () => {
    const s = endRound(act(battle([hits(9)], { relics: ['schutzfuge'] }), 'kael_cover', 'kael')).state;
    expect(hero(s, 'kael').block).toBe(4);
    expect(hero(endRound(act(battle([hits(5)], { relics: ['schutzfuge'] }), 'kael_cover', 'kael')).state, 'kael').block).toBe(0);
  });
  test('Ätzschlüssel: eine verbrauchte Marke nimmt zuerst 4 Block', () => {
    const wall = dummy('wand', [{ kind: 'rest' }], { startBlock: 6 });
    const s = act(battle([wall], { relics: ['aetzschluessel'] }), 'nyra_trail', 'e0');
    const t = act(s, 'kael_breach', 'e0');
    expect(s.enemies[0]!.block).toBe(4);
    expect(s.enemies[0]!.hp - t.enemies[0]!.hp).toBe(9);
  });
  test('Eidring: handeln drei in einer Runde, haben alle nächste Runde 2 Block', () => {
    let s = battle([dummy('ruhig', [{ kind: 'rest' }])], { relics: ['eidring'] });
    s = act(act(s, 'kael_breach', 'e0'), 'nyra_cut', 'e0');
    expect(endRound(s).state.heroes.map((h) => h.block)).toEqual([0, 0, 0, 0]);
    expect(endRound(act(s, 'sera_pulse', 'e0')).state.heroes.map((h) => h.block)).toEqual([2, 2, 2, 2]);
  });
  test('Startbonus aus Segnungen gilt nur in Runde 1', () => {
    const s = battle([dummy('ruhig', [{ kind: 'rest' }])], { start: { energy: 1, block: 4 } });
    expect(s.energy).toBe(5);
    expect(s.heroes.map((h) => h.block)).toEqual([4, 4, 4, 4]);
    expect(endRound(s).state).toMatchObject({ energy: 4 });
  });
});

test('Vorschau und Einsatz stimmen für alle neuen Fähigkeiten überein', () => {
  const s = start([hits(9), dummy('lader', [{ kind: 'charge', threshold: 8 }, { kind: 'attack', damage: 20, heavy: true }])], { hp: { kael: 20 } });
  for (const id of all) for (const targetId of legalTargets(s, id)) {
    const a = { actorId: ownerOf[id]!, skillId: id, targetId };
    expect(previewAction(s, a).after).toEqual(useSkill(s, a).state);
  }
});
