import { describe, expect, test } from 'vitest';
import { createBattle, endRound, skillInfo, useSkill } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleState, EnemyDef, Intent } from '../src/core/types';
import { upgrades } from '../src/content/upgrades';
import { skillById } from '../src/content/heroes';
import { relics } from '../src/content/relics';
import { enemies, enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { events } from '../src/content/events';

const dummy = (over: Partial<EnemyDef> = {}): EnemyDef => ({ id: 'dummy', name: 'Attrappe', maxHp: 40, tier: 'normal', script: [{ kind: 'rest' }], line: '', ...over });
const battle = (enemies: EnemyDef[] = [dummy()], over: Partial<BattleConfig> = {}): BattleState => createBattle({ seed: 7, team: ['kael', 'nyra', 'veyr', 'sera'], enemies, ...over }).state;
const act = (s: BattleState, skillId: string, targetId?: string) => {
  const r = useSkill(s, { actorId: skillId.split('_')[0]!, skillId, targetId });
  if (!r.ok) throw new Error(`${skillId}: ${r.reason}`);
  return r.state;
};
const up = (skillId: string, v: 'a' | 'b', e?: EnemyDef[]) => battle(e, { upgrades: { [skillId]: v } });
const intent = (s: BattleState, i: number, it: Intent) => { s.enemies[i]!.intent = it; return s; };
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;

describe('Verbesserungen', () => {
  test('je Fähigkeit genau zwei Varianten', () => {
    for (const id of Object.keys(skillById)) expect(upgrades.filter((u) => u.skillId === id).map((u) => u.variant)).toEqual(['a', 'b']);
  });
  test('Gegenhalt schützt Kael', () => expect(hero(act(up('kael_breach', 'b'), 'kael_breach', 'e0'), 'kael').block).toBe(4));
  test('Stehende Wache ist nächste Runde bereit', () => {
    const s = endRound(act(up('kael_cover', 'b'), 'kael_cover', 'sera')).state;
    expect(skillInfo(s, 'kael_cover').ready).toBe(true);
  });
  test('Vorposten kostet 1', () => expect(act(up('kael_bastion', 'a'), 'kael_bastion').energy).toBe(3));
  test('Nadelregen markiert alle', () => expect(act(up('nyra_trail', 'b', [dummy(), dummy()]), 'nyra_trail', 'e0').enemies.map((e) => e.marked)).toEqual([true, true]));
  test('Sturmlauf gibt beim Sieg über das Ziel 2 Energie', () => {
    expect(act(up('nyra_flurry', 'b', [dummy({ maxHp: 10 }), dummy()]), 'nyra_flurry', 'e0').energy).toBe(4);
    expect(act(up('nyra_flurry', 'b'), 'nyra_flurry', 'e0').energy).toBe(2);
  });
  test('Splitterfächer trifft alle und nutzt jede Marke', () => {
    const s = up('veyr_fragment', 'a', [dummy(), dummy()]);
    s.enemies[1]!.marked = true;
    expect(act(s, 'veyr_fragment', 'e0').enemies.map((e) => e.hp)).toEqual([36, 32]);
  });
  test('Resonanz behält die Marke', () => {
    const s = up('veyr_fragment', 'b');
    s.enemies[0]!.marked = true;
    const n = act(s, 'veyr_fragment', 'e0');
    expect([n.enemies[0]!.hp, n.enemies[0]!.marked]).toEqual([30, true]);
  });
  test('Rauschen streicht Zusatzeffekt', () => {
    const s = intent(up('veyr_disrupt', 'a'), 0, { kind: 'attack', targetId: 'sera', damage: 12, rider: 'wound' });
    expect(act(s, 'veyr_disrupt', 'e0').enemies[0]!.intent).toEqual({ kind: 'attack', targetId: 'sera', damage: 3 });
  });
  test('Gegenimpuls verbraucht alle vier Energie, lenkt nur den ausgewählten Angriff auf seinen Angreifer', () => {
    const s = intent(up('veyr_redirect', 'b', [dummy(), dummy()]), 0, { kind: 'attack', targetId: 'sera', damage: 20, rider: 'wound', tracks: true });
    const after = act(s, 'veyr_redirect', 'e0');
    expect(after.energy).toBe(0);
    expect(after.enemies[0]!.intent).toMatchObject({ kind: 'attack', targetId: 'e0', damage: 20, reflected: true });
    const n = endRound(after).state;
    expect([hero(n, 'sera').hp, hero(n, 'sera').wound, n.enemies[0]!.hp, n.enemies[1]!.hp]).toEqual([hero(s, 'sera').hp, 0, 20, 40]);
  });
  test('Gegenimpuls ist auch mit Federleicht nicht billiger und ohne 4 Energie nicht nutzbar', () => {
    const s = intent(up('veyr_redirect', 'b'), 0, { kind: 'attack', targetId: 'sera', damage: 12 });
    s.mods = {veyr_redirect:'leicht'}; s.energy=3;
    expect(skillInfo(s,'veyr_redirect').cost).toBe(4);
    expect(useSkill(s,{actorId:'veyr',skillId:'veyr_redirect',targetId:'e0'})).toMatchObject({ok:false,reason:'energy'});
    s.energy=4; expect(endRound(act(s,'veyr_redirect','e0')).state.enemies[0]!.hp).toBe(28);
  });
  test('Gegenimpuls reflektiert keinen Flächenangriff und hat keine Kampf-Einsatzgrenze', () => {
    const s = intent(up('veyr_redirect','b'),0,{kind:'sweep',damage:15});
    expect(useSkill(s,{actorId:'veyr',skillId:'veyr_redirect',targetId:'e0'})).toMatchObject({ok:false,reason:'target'});
    expect(skillInfo(s,'veyr_redirect').usesLeft).toBe(Infinity);
  });
  test('Gegenimpuls wird nach zwei vollen Runden Abklingzeit wieder für vier Energie bereit', () => {
    const s = up('veyr_redirect','b',[dummy({maxHp:100,script:[{kind:'attack',damage:1}]})]);
    let n=act(s,'veyr_redirect','e0');
    n=endRound(n).state; expect(skillInfo(n,'veyr_redirect').ready).toBe(false);
    n=endRound(n).state; expect(skillInfo(n,'veyr_redirect').ready).toBe(false);
    n=endRound(n).state; expect(skillInfo(n,'veyr_redirect').ready).toBe(true);
    expect(act(n,'veyr_redirect','e0').energy).toBe(0);
  });
  test('Kühlung macht gesperrte Fähigkeit früher bereit, nie zweimal pro Runde', () => {
    let s = up('sera_clean', 'b');
    s = act(s, 'nyra_flurry', 'e0');
    s = act(s, 'sera_clean', 'nyra');
    expect(skillInfo(s, 'nyra_flurry').ready).toBe(false);
    expect(skillInfo(endRound(s).state, 'nyra_flurry').ready).toBe(true);
  });
  test('Notration geht dreimal mit einer Runde Pause', () => {
    let s = act(up('sera_reserve', 'b'), 'sera_reserve', 'kael');
    expect(skillInfo(endRound(s).state, 'sera_reserve').ready).toBe(false);
    s = act(endRound(endRound(s).state).state, 'sera_reserve', 'kael');
    s = act(endRound(endRound(s).state).state, 'sera_reserve', 'kael');
    expect(skillInfo(endRound(s).state, 'sera_reserve').usesLeft).toBe(0);
  });
});

describe('Fundstücke', () => {
  const rel = (id: string, e?: EnemyDef[], over = {}) => battle(e, { relics: [id], ...over });
  test('Windkompass: nur Runde 1 +1 Energie', () => {
    const s = rel('windkompass');
    expect([s.energy, endRound(s).state.energy]).toEqual([5, 4]);
  });
  test('Schulterplatte: 4 Block zum Start', () => expect(rel('schulterplatte').heroes.map((h) => h.block)).toEqual([4, 4, 4, 4]));
  test('Korallfaden: erster Treffer +5, danach normal', () => {
    const s = act(rel('korallfaden'), 'nyra_cut', 'e0');
    expect(s.enemies[0]!.hp).toBe(29);
    expect(act(s, 'sera_pulse', 'e0').enemies[0]!.hp).toBe(25);
  });
  test('Messlinse markiert den zähesten Gegner', () => expect(rel('messlinse', [dummy({ maxHp: 9 }), dummy()]).enemies.map((e) => e.marked)).toEqual([false, true]));
  test('Resonanzkern: jede dritte Runde +1', () => expect(endRound(endRound(rel('resonanzkern')).state).state.energy).toBe(5));
  test('Sturmmantel hält bis zu 4 Block', () => expect(hero(endRound(act(rel('sturmmantel'), 'kael_cover', 'kael')).state, 'kael').block).toBe(4));
  test('Doppelschlüssel belohnt vier handelnde Helden', () => {
    let s = rel('doppelschluessel');
    for (const id of ['kael_breach', 'nyra_cut', 'veyr_fragment', 'sera_pulse']) s = act(s, id, 'e0');
    expect(endRound(s).state.energy).toBe(5);
  });
  test('Letzter Atem rettet einmal', () => {
    const s = rel('letzter_atem');
    hero(s, 'sera').hp = 3;
    const n = endRound(intent(s, 0, { kind: 'attack', targetId: 'sera', damage: 9 })).state;
    expect(hero(n, 'sera').hp).toBe(1);
    expect(hero(endRound(intent(n, 0, { kind: 'attack', targetId: 'sera', damage: 9 })).state, 'sera').hp).toBe(0);
  });
  test('Taktgeber: höchstens 1 Energie bleibt', () => expect(endRound(rel('taktgeber')).state.energy).toBe(5));
  test('Bruchstein trifft, wenn Block fällt', () => {
    const s = act(rel('bruchstein', [dummy({ startBlock: 3 })]), 'nyra_cut', 'e0');
    expect(s.enemies[0]!.hp).toBe(33);
    expect(act(s, 'sera_pulse', 'e0').enemies[0]!.hp).toBe(29);
  });
  test('Bruchstein zählt auch Schildbrechers Blockentfernung', () => {
    expect(act(rel('bruchstein', [dummy({ startBlock: 2 })]), 'kael_breach', 'e0').enemies[0]!.hp).toBe(31);
  });
  test('Echoglocke höchstens einmal je Runde', () => {
    let s = rel('echoglocke', [dummy({ maxHp: 4 }), dummy({ maxHp: 4 }), dummy()]);
    s = act(act(s, 'sera_pulse', 'e0'), 'veyr_fragment', 'e1');
    expect(s.energy).toBe(3);
  });
  test('Sandanker: Sturm trifft nur Gegner', () => {
    const s = endRound(rel('sandanker', [dummy()], { hazard: { kind: 'storm', every: 1, damage: 5 } })).state;
    expect([hero(s, 'kael').hp, s.enemies[0]!.hp]).toEqual([38, 35]);
  });
});

describe('Inhalte sind in sich stimmig', () => {
  test('IDs eindeutig', () => {
    for (const list of [enemies, relics, upgrades, events, worlds] as { id: string }[][]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
  });
  test('jede Begegnung nennt existierende Gegner', () => {
    for (const w of worlds) for (const tier of Object.values(w.encounters)) for (const enc of tier) for (const id of enc) expect(enemyById[id], `${w.id}: ${id}`).toBeDefined();
  });
  test('auf jede Aufladung folgt ein Angriff, eine Verstärkung oder eine Heilung', () => {
    for (const e of enemies) for (const script of [e.script, e.script2, e.scriptAlone]) script?.forEach((m, i) => {
      if (m.kind === 'charge') expect(['attack', 'sweep', 'buff', 'mend']).toContain(script[(i + 1) % script.length]!.kind);
    });
  });
  test('keine Dune-Namen in Spieltexten', () => {
    const text = JSON.stringify([enemies, relics, upgrades, events, worlds]);
    expect(text).not.toMatch(/arrakis|caladan|giedi|harkonnen|atreides|fremen|sietch|mentat|spice|salusa|kaitain/i);
  });
});

describe('Befunde aus James’ technischem Review', () => {
  const both = { relics: ['bruchstein'], upgrades: { veyr_fragment: 'a' as const } };
  test('Bruchstein löst bei Flächenschaden für jeden gebrochenen Block aus', () => {
    const s = act(battle([dummy({ startBlock: 4 }), dummy({ startBlock: 4 })], both), 'veyr_fragment', 'e0');
    expect(s.enemies.map((e) => e.hp)).toEqual([36, 36]);
  });
  test('Bruchstein trifft nur Gegner, deren Block wirklich gebrochen wurde', () => {
    const s = act(battle([dummy({ startBlock: 4 }), dummy(), dummy({ startBlock: 9 })], both), 'veyr_fragment', 'e0');
    expect(s.enemies.map((e) => e.hp)).toEqual([36, 36, 40]);
  });
  test('Gegnerblock hält bis zum eigenen Zug: hypothetischer Altzustand trifft alten Block', () => {
    const s = intent(battle([dummy(), dummy()]), 0, { kind: 'attack', targetId: 'e1', damage: 12 });
    s.enemies[1]!.block = 8;
    const n = endRound(s).state;
    expect([n.enemies[1]!.hp, n.enemies[1]!.block]).toEqual([36, 0]);
  });
  test('frischer Schutz eines Verbündeten überlebt den Zug des Geschützten, alter Block nicht', () => {
    const s = intent(battle([dummy(), dummy()]), 0, { kind: 'guard', targetId: 'e1', amount: 6 });
    s.enemies[1]!.block = 5;
    expect(endRound(s).state.enemies[1]!.block).toBe(6);
  });
  test('Treffer in der Gegnerphase verbrauchen zuerst den alten Block', () => {
    const s = intent(battle([dummy(), dummy(), dummy()]), 1, { kind: 'attack', targetId: 'e2', damage: 7 });
    intent(s, 0, { kind: 'guard', targetId: 'e2', amount: 6 });
    s.enemies[2]!.block = 5;
    s.enemies[2]!.hp = 30;
    const n = endRound(s).state;
    expect([n.enemies[2]!.hp, n.enemies[2]!.block]).toEqual([30, 4]);
  });
});
