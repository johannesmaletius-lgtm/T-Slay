import { describe, expect, test } from 'vitest';
import { chargedDamage, createBattle, endRound, forecast, legalTargets, previewAction, skillInfo, useSkill, validateAction } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleState, EnemyDef, Intent } from '../src/core/types';

const dummy = (over: Partial<EnemyDef> = {}): EnemyDef => ({
  id: 'dummy', name: 'Attrappe', maxHp: 40, tier: 'normal', script: [{ kind: 'rest' }], line: '', ...over,
});

function battle(enemies: EnemyDef[] = [dummy()], over: Partial<BattleConfig> = {}): BattleState {
  return createBattle({ seed: 7, team: ['kael', 'nyra', 'veyr', 'sera'], enemies, ...over }).state;
}
const act = (s: BattleState, skillId: string, targetId?: string) => {
  const r = useSkill(s, { actorId: skillId.split('_')[0]!, skillId, targetId });
  if (!r.ok) throw new Error(`${skillId}: ${r.reason}`);
  return r.state;
};
const foe = (s: BattleState, i = 0) => s.enemies[i]!;
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const setIntent = (s: BattleState, i: number, intent: Intent) => { s.enemies[i]!.intent = intent; return s; };
const E0 = 'e0', E1 = 'e1';

describe('Energie, Ziele, Sperren', () => {
  test('Start: 4 Energie, Runde 1, alle Skills bereit', () => {
    const s = battle();
    expect([s.energy, s.round, s.phase]).toEqual([4, 1, 'player']);
    expect(validateAction(s, { actorId: 'nyra', skillId: 'nyra_flurry', targetId: E0 }).ok).toBe(true);
  });
  test('Kosten werden nur bei gültiger Aktion bezahlt', () => {
    let s = battle();
    s = act(s, 'nyra_flurry', E0);
    expect(s.energy).toBe(2);
    const bad = useSkill(s, { actorId: 'kael', skillId: 'kael_breach', targetId: 'sera' });
    expect(bad.ok).toBe(false);
    expect(bad.state.energy).toBe(2);
  });
  test('zu wenig Energie blockiert mit Grund', () => {
    let s = battle();
    s = act(s, 'nyra_flurry', E0);
    s = act(s, 'kael_bastion');
    const r = useSkill(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: E0 });
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('energy');
  });
  test('derselbe Skill geht nicht zweimal pro Runde (Doppelklick)', () => {
    let s = battle();
    s = act(s, 'nyra_cut', E0);
    const r = useSkill(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: E0 });
    expect([r.ok, r.reason, r.state.energy]).toEqual([false, 'cooldown', 3]);
  });
  test('fremder oder toter Held kann nicht handeln', () => {
    const s = battle();
    expect(validateAction(s, { actorId: 'kael', skillId: 'nyra_cut', targetId: E0 }).reason).toBe('actor');
    hero(s, 'nyra').hp = 0;
    expect(validateAction(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: E0 }).reason).toBe('actor');
  });
  test('Störsignal braucht Angriffsabsicht, Kurswechsel einen Einzelangriff', () => {
    const s = battle([dummy(), dummy()]);
    setIntent(s, 0, { kind: 'block', amount: 5 });
    setIntent(s, 1, { kind: 'sweep', damage: 6 });
    expect(legalTargets(s, 'veyr_disrupt')).toEqual([E1]);
    expect(legalTargets(s, 'veyr_redirect')).toEqual([]);
  });
});

describe('Cooldown nach Kampfvertrag', () => {
  test('CD1: Runde 1 benutzt, Runde 2 gesperrt, Runde 3 bereit', () => {
    let s = act(battle(), 'nyra_trail', E0);
    s = endRound(s).state;
    expect(skillInfo(s, 'nyra_trail').lockedRounds).toBe(1);
    s = endRound(s).state;
    expect(skillInfo(s, 'nyra_trail').ready).toBe(true);
  });
  test('CD2: Runde 2 und 3 gesperrt, Runde 4 bereit', () => {
    let s = act(battle(), 'kael_bastion');
    s = endRound(s).state;
    expect(skillInfo(s, 'kael_bastion').lockedRounds).toBe(2);
    s = endRound(s).state;
    expect(skillInfo(s, 'kael_bastion').lockedRounds).toBe(1);
    s = endRound(s).state;
    expect(skillInfo(s, 'kael_bastion').ready).toBe(true);
  });
  test('Letzte Reserve zweimal je Kampf mit zwei Runden Pause', () => {
    let s = battle();
    hero(s, 'sera').hp = 24;
    s = act(s, 'sera_reserve', 'sera');
    expect(hero(s, 'sera').hp).toBe(30);
    s = endRound(endRound(s).state).state;
    expect(validateAction(s, { actorId: 'sera', skillId: 'sera_reserve', targetId: 'kael' }).reason).toBe('cooldown');
    s = act(endRound(s).state, 'sera_reserve', 'kael');
    expect(skillInfo(s, 'sera_reserve').usesLeft).toBe(0);
    s = endRound(endRound(endRound(s).state).state).state;
    expect(validateAction(s, { actorId: 'sera', skillId: 'sera_reserve', targetId: 'kael' }).reason).toBe('uses');
  });
});

describe('Effekte', () => {
  test('Schildbrecher gegen Block 7 / LP 16 ergibt Block 0 / LP 15', () => {
    const s = battle([dummy({ maxHp: 16, startBlock: 7 })]);
    const n = act(s, 'kael_breach', E0);
    expect([foe(n).block, foe(n).hp]).toEqual([0, 15]);
  });
  test('Blockentfernung überträgt nicht auf LP', () => {
    const s = battle([dummy({ maxHp: 16, startBlock: 1 })]);
    expect(foe(act(s, 'kael_breach', E0)).hp).toBe(11);
  });
  test('Nadelspur setzt Marke nach dem Schaden, Klingensturm verbraucht sie', () => {
    let s = act(battle([dummy({ maxHp: 16 }), dummy()]), 'nyra_trail', E0);
    expect([foe(s).hp, foe(s).marked]).toEqual([14, true]);
    s = act(s, 'nyra_flurry', E0);
    expect([foe(s).hp, s.energy, foe(s).intent]).toEqual([0, 1, null]);
  });
  test('Marke verfällt auch bei voll geblocktem Treffer', () => {
    const s = battle([dummy({ startBlock: 30 })]);
    foe(s).marked = true;
    const n = act(s, 'sera_pulse', E0);
    expect([foe(n).marked, foe(n).block, foe(n).hp]).toEqual([false, 22, 40]);
  });
  test('Nadelspur verbraucht alte Marke und setzt eine neue', () => {
    const s = battle();
    foe(s).marked = true;
    const n = act(s, 'nyra_trail', E0);
    expect([foe(n).hp, foe(n).marked]).toEqual([34, true]);
  });
  test('keine Marke auf besiegten Gegner', () => {
    const s = battle([dummy({ maxHp: 2 }), dummy()]);
    expect(foe(act(s, 'nyra_trail', E0)).marked).toBe(false);
  });
  test('Bastion schützt nur Lebende', () => {
    const s = battle();
    hero(s, 'veyr').hp = 0;
    const n = act(s, 'kael_bastion');
    expect(n.heroes.map((h) => h.block)).toEqual([4, 4, 0, 4]);
  });
  test('Heilung belebt nicht wieder', () => {
    const s = battle();
    hero(s, 'veyr').hp = 0;
    expect(legalTargets(s, 'sera_reserve')).not.toContain('veyr');
  });
  test('Klarwasser entfernt Wunde vor dem Tick', () => {
    const s = battle();
    hero(s, 'nyra').wound = 2;
    const n = endRound(act(s, 'sera_clean', 'nyra')).state;
    expect([hero(n, 'nyra').wound, hero(n, 'nyra').hp]).toEqual([0, 28]);
  });
  test('Klarwasser entfernt zuerst Wunde, dann Gestört', () => {
    const s = battle();
    Object.assign(hero(s, 'nyra'), { wound: 2, jam: true });
    const n = act(s, 'sera_clean', 'nyra');
    expect([hero(n, 'nyra').wound, hero(n, 'nyra').jam]).toEqual([0, true]);
  });
});

describe('Absichten verändern', () => {
  test('Deckung 8 gegen Angriff 12 lässt 4 LP durch, mit Störsignal 0', () => {
    const s = setIntent(battle(), 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    const a = act(s, 'kael_cover', 'sera');
    expect(hero(endRound(a).state, 'sera').hp).toBe(26);
    expect(hero(endRound(act(a, 'veyr_disrupt', E0)).state, 'sera').hp).toBe(30);
  });
  test('Störsignal gegen Flächenangriff nur −3', () => {
    const s = setIntent(battle(), 0, { kind: 'sweep', damage: 8 });
    expect(foe(act(s, 'veyr_disrupt', E0)).intent).toMatchObject({ damage: 5 });
  });
  test('Kurswechsel lenkt auf höchsten Block vor Bonus und gibt +4', () => {
    let s = setIntent(battle(), 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    s = act(s, 'kael_cover', 'kael');
    s = act(s, 'veyr_redirect', E0);
    expect(foe(s).intent).toMatchObject({ targetId: 'kael' });
    expect(hero(s, 'kael').block).toBe(12);
    expect(hero(endRound(s).state, 'kael').hp).toBe(38);
  });
  test('Kurswechsel bei Gleichstand: kleinster Slot', () => {
    const s = setIntent(battle(), 0, { kind: 'attack', targetId: 'sera', damage: 5 });
    expect(foe(act(s, 'veyr_redirect', E0)).intent).toMatchObject({ targetId: 'kael' });
  });
});

describe('Gegnerphase', () => {
  test('besiegter Gegner handelt nicht (Szenario A1)', () => {
    let s = battle([dummy({ maxHp: 16 }), dummy({ maxHp: 21 })]);
    setIntent(s, 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    setIntent(s, 1, { kind: 'block', amount: 8 });
    s = act(act(s, 'nyra_trail', E0), 'nyra_flurry', E0);
    const r = endRound(s);
    expect(hero(r.state, 'sera').hp).toBe(30);
    expect(foe(r.state, 1).block).toBe(8);
    expect(r.events.filter((e) => e.type === 'enemyActed').length).toBe(1);
  });
  test('Gegnerblock hält eine Spielerphase und stapelt nicht', () => {
    let s = battle([dummy({ script: [{ kind: 'block', amount: 6 }] })]);
    s = endRound(s).state;
    expect(foe(s).block).toBe(6);
    s = endRound(s).state;
    expect(foe(s).block).toBe(6);
  });
  test('Heldenblock verfällt zur neuen Runde', () => {
    expect(hero(endRound(act(battle(), 'kael_cover', 'kael')).state, 'kael').block).toBe(0);
  });
  test('Wunde: zwei Ticks à 2 LP, Block hilft nicht', () => {
    let s = battle();
    hero(s, 'kael').wound = 2;
    s = act(s, 'kael_cover', 'kael');
    s = endRound(s).state;
    expect([hero(s, 'kael').hp, hero(s, 'kael').wound]).toEqual([36, 1]);
    s = endRound(endRound(s).state).state;
    expect([hero(s, 'kael').hp, hero(s, 'kael').wound]).toEqual([34, 0]);
  });
  test('Zusatzeffekt nur bei LP-Schaden', () => {
    const s = setIntent(battle(), 0, { kind: 'attack', targetId: 'kael', damage: 6, rider: 'wound' });
    expect(hero(endRound(s).state, 'kael').wound).toBe(2);
    expect(hero(endRound(act(s, 'kael_cover', 'kael')).state, 'kael').wound).toBe(0);
  });
  test('Gestört: +1 Kosten für genau eine Fähigkeit, endet am Rundenende', () => {
    let s = setIntent(battle(), 0, { kind: 'attack', targetId: 'nyra', damage: 3, rider: 'jam' });
    s = endRound(s).state;
    expect(skillInfo(s, 'nyra_cut').cost).toBe(2);
    const n = act(s, 'nyra_cut', E0);
    expect([n.energy, skillInfo(n, 'nyra_trail').cost]).toEqual([2, 1]);
    expect(hero(endRound(s).state, 'nyra').jam).toBe(false);
  });
  test('stirbt das Ziel in der Gegnerphase, trifft der nächste Angriff den Schwächsten', () => {
    const s = battle([dummy(), dummy()]);
    hero(s, 'sera').hp = 5;
    hero(s, 'nyra').hp = 9;
    setIntent(s, 0, { kind: 'attack', targetId: 'sera', damage: 9 });
    setIntent(s, 1, { kind: 'attack', targetId: 'sera', damage: 4 });
    const r = endRound(s);
    expect([hero(r.state, 'sera').hp, hero(r.state, 'nyra').hp]).toEqual([0, 5]);
    const i = r.events.findIndex((e) => e.type === 'intentChanged' && e.reason === 'retarget');
    const j = r.events.findIndex((e) => e.type === 'damage' && e.targetId === 'nyra');
    expect(i).toBeGreaterThan(-1);
    expect(i).toBeLessThan(j);
  });
  test('Aufladung: genug Schaden bricht den schweren Schlag ab', () => {
    const boss = dummy({ script: [{ kind: 'charge', threshold: 10 }, { kind: 'attack', damage: 20, pick: 'front', heavy: true }, { kind: 'rest' }] });
    const s = battle([boss]);
    expect(foe(s).intent).toMatchObject({ kind: 'charge', threshold: 10 });
    expect(foe(endRound(s).state).intent).toMatchObject({ kind: 'attack', damage: 20 });
    const hit = act(s, 'nyra_flurry', E0);
    expect(foe(hit).intent).toMatchObject({ kind: 'rest', broken: true });
    expect(foe(endRound(hit).state).intent).toMatchObject({ kind: 'rest' });
  });
  test('Stärke erhöht künftige Angriffe, nicht den schon gezeigten', () => {
    const s = battle([dummy({ script: [{ kind: 'buff', amount: 2, all: true }, { kind: 'rest' }] }), dummy({ script: [{ kind: 'attack', damage: 5, pick: 'front' }] })]);
    const n = endRound(s).state;
    expect(hero(n, 'kael').hp).toBe(33);
    expect(foe(n, 1).intent).toMatchObject({ damage: 7 });
  });
  test('Schutzhaltung gibt dem Verbündeten Block', () => {
    const s = battle([dummy({ script: [{ kind: 'guard', amount: 7 }] }), dummy()]);
    expect(endRound(s).state.enemies.map((e) => e.block)).toEqual([0, 7]);
  });
  test('Schutz überlebt den eigenen Zug des Beschützten in derselben Phase', () => {
    const s = battle([dummy({ script: [{ kind: 'guard', amount: 7 }] }), dummy({ script: [{ kind: 'attack', damage: 1 }] })]);
    expect(foe(endRound(s).state, 1).block).toBe(7);
  });
});

describe('Umwelt', () => {
  test('Sturm trifft alle zum angekündigten Rundenende', () => {
    let s = battle([dummy()], { hazard: { kind: 'storm', every: 2, damage: 5 } });
    s = endRound(s).state;
    expect(hero(s, 'kael').hp).toBe(38);
    s = endRound(act(s, 'kael_cover', 'nyra')).state;
    expect([hero(s, 'kael').hp, hero(s, 'nyra').hp, foe(s).hp]).toEqual([33, 28, 35]);
  });
  test('Takt: ungerade Runde Block, gerade Runde Schaden', () => {
    const s = battle([dummy({ script: [{ kind: 'attack', damage: 5, pick: 'front' }] })], { hazard: { kind: 'shift', block: 3, damage: 2 } });
    expect([foe(s).block, (foe(s).intent as { damage: number }).damage]).toEqual([3, 5]);
    const n = endRound(s).state;
    expect([foe(n).block, (foe(n).intent as { damage: number }).damage]).toEqual([0, 7]);
  });
});

describe('Ende', () => {
  test('Sieg genau einmal, danach keine Aktion', () => {
    const s = battle([dummy({ maxHp: 5 })]);
    const r = useSkill(s, { actorId: 'kael', skillId: 'kael_breach', targetId: E0 });
    expect(r.state.phase).toBe('won');
    expect(r.events.filter((e) => e.type === 'battleWon').length).toBe(1);
    expect(useSkill(r.state, { actorId: 'nyra', skillId: 'nyra_cut', targetId: E0 }).reason).toBe('phase');
    expect(endRound(r.state).events).toEqual([]);
  });
  test('Niederlage beendet die Gegnerphase sofort', () => {
    const s = battle([dummy(), dummy()]);
    s.heroes.forEach((h) => (h.hp = 1));
    setIntent(s, 0, { kind: 'sweep', damage: 5 });
    setIntent(s, 1, { kind: 'sweep', damage: 5 });
    const r = endRound(s);
    expect(r.state.phase).toBe('lost');
    expect(r.events.filter((e) => e.type === 'battleLost').length).toBe(1);
    expect(r.events.filter((e) => e.type === 'enemyActed').length).toBe(1);
  });
});

describe('Vorschau', () => {
  test('entspricht dem Ergebnis und verändert nichts', () => {
    const s = setIntent(battle([dummy({ startBlock: 4 }), dummy()]), 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    const before = structuredClone(s);
    const a = { actorId: 'kael', skillId: 'kael_breach', targetId: E0 };
    const p = previewAction(s, a);
    expect(s).toEqual(before);
    expect(p.ok && p.after).toEqual(useSkill(s, a).state);
  });
  test('ungültige Vorschau nennt den Grund', () => {
    expect(previewAction(battle(), { actorId: 'kael', skillId: 'kael_breach', targetId: 'kael' }).reason).toBe('target');
  });
  test('Rundenprognose entspricht dem echten Rundenende', () => {
    const s = setIntent(battle(), 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    hero(s, 'kael').wound = 1;
    const f = forecast(s);
    const n = endRound(s).state;
    for (const h of n.heroes) expect(f[h.uid]!.hp).toBe(h.hp);
    expect(f['sera']).toMatchObject({ loss: 12, hp: 18, dies: false });
  });
});

describe('Befunde aus dem unabhängigen Spieltest', () => {
  const charger = dummy({ id: 'lader', script: [{ kind: 'charge', threshold: 30 }, { kind: 'attack', damage: 20 }] });
  const booster = dummy({ id: 'taktgeberin', script: [{ kind: 'buff', amount: 3, all: true }, { kind: 'rest' }] });
  test('angekündigter schwerer Schlag zählt die Verstärkung aus demselben Gegnerzug mit', () => {
    for (const order of [[charger, booster], [booster, charger]]) {
      const s = battle(order), i = order.indexOf(charger);
      const shown = chargedDamage(s, foe(s, i));
      const next = foe(endRound(s).state, i).intent;
      expect(next).toMatchObject({ kind: 'attack', damage: 23 });
      expect(shown).toBe(23);
    }
  });
});
