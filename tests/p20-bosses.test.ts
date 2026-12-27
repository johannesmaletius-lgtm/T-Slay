import { describe, expect, test } from 'vitest';
import { alive, endRound, forecast, previewAction, skillInfo, useSkill, validateAction } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleEvent, BattleState, EnemyDef, Intent, Move } from '../src/core/types';
import { enemies, enemyById } from '../src/content/enemies';
import { factionByEnemy } from '../src/content/factions';
import { worldFoes, worlds } from '../src/content/worlds';
import { arenaUrl, assetUrl } from '../src/ui/art';
import { icon } from '../src/ui/art/icons';
import { bookEntry, glossary, intentSentence, introduce, moveText, moveValue, openingHint, woundText } from '../src/ui/text';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { actions, bestRound } from '../scripts/bot';
import { act, battle, dummy } from './util';

const next = (s: BattleState) => endRound(s).state;
const healed = (s: BattleState) => { s.heroes.forEach((h) => { h.hp = h.maxHp; }); return s; };
/** Nächste Runde mit heilen Helden, damit lange Muster nicht am Team scheitern. */
const calm = (s: BattleState) => healed(next(s));
const at = (s: BattleState, round: number) => { while (s.round < round) s = calm(s); return s; };
const count = (ev: BattleEvent[], type: BattleEvent['type']) => ev.filter((e) => e.type === type).length;
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const boss = (id: string, over: Partial<BattleConfig> = {}) => battle([enemyById[id]!], over);
/** Ein schwacher Boss: der nächste Treffer zählt voll. */
const frail = (s: BattleState, hp: number) => { s.enemies[0]!.hp = hp; s.enemies[0]!.block = 0; return s; };

describe('Gezeitenbrüter', () => {
  const brood = (s: BattleState) => alive(s.enemies).filter((e) => e.caller === 'e0');
  const leave = (s: BattleState, n: number) => { brood(s).slice(n).forEach((e) => { e.hp = 0; e.intent = null; }); return s; };

  test('beginnt mit genau zwei Brutlingen: 1 LP, kein Block, 2 Schaden, eigener Boss', () => {
    const s = boss('brutmeister');
    expect(s.enemies.map((e) => e.uid)).toEqual(['e0', 'e1', 'e2']);
    for (const e of brood(s)) {
      expect(e).toMatchObject({ defId: 'brutling', hp: 1, maxHp: 1, block: 0, caller: 'e0' });
      expect(e.intent).toMatchObject({ kind: 'attack', damage: 2 });
    }
  });

  test('das Muster läuft in ungeraden Runden, die Verdopplung unterbricht es nur', () => {
    let s = boss('brutmeister');
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { const it = s.enemies[0]!.intent!; seen.push(it.kind + ('damage' in it ? it.damage : 'amount' in it ? it.amount : '')); s = calm(leave(s, 2)); }
    expect(seen).toEqual(['attack18', 'multiply', 'block10', 'multiply', 'sweep9', 'multiply']);
  });

  test('ohne Brut beim Planen kommt der gewöhnliche Zug', () => {
    let s = leave(boss('brutmeister'), 0);
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { seen.push(s.enemies[0]!.intent!.kind); s = calm(s); }
    expect(seen).toEqual(['attack', 'block', 'sweep', 'attack', 'rest', 'attack']);
    expect(brood(s)).toHaveLength(0);
  });

  test('aus n lebenden werden 2n, die Neuen greifen erst in der nächsten Runde an', () => {
    for (const n of [0, 1, 2]) {
      const s = leave(at(boss('brutmeister'), 2), n), r = endRound(s);
      expect(count(r.events, 'spawned')).toBe(n);
      expect(brood(r.state)).toHaveLength(2 * n);
      expect(r.events.filter((e) => e.type === 'enemyActed' && e.actorId !== 'e0')).toHaveLength(n);
      expect(brood(r.state).every((e) => e.intent?.kind === 'attack')).toBe(true);
    }
  });

  test('2, 4, 8, 16, 32, 64: nie gekappt und immer mit neuer Kennung', () => {
    let s = boss('brutmeister');
    for (const [round, n] of [[3, 4], [5, 8], [7, 16], [9, 32], [11, 64]] as const) {
      s = at(s, round);
      expect(brood(s), `Runde ${round}`).toHaveLength(n);
    }
    expect(new Set(s.enemies.map((e) => e.uid)).size).toBe(s.enemies.length);
    expect(s.enemies.map((e) => e.uid)).toEqual(s.enemies.map((_, i) => `e${i}`));
  });

  test('die Absicht zählt mit, während ihr die Brut ausdünnt. Fällt die letzte, bleibt sie harmlos', () => {
    const s = at(boss('brutmeister'), 2);
    expect(s.enemies[0]!.intent).toEqual({ kind: 'multiply', count: 2 });
    const one = act(s, 'nyra_cut', 'e1').state;
    expect(one.enemies[0]!.intent).toEqual({ kind: 'multiply', count: 1 });
    const none = act(one, 'kael_breach', 'e2').state;
    expect(none.enemies[0]!.intent).toEqual({ kind: 'multiply', count: 0 });
    const r = endRound(none);
    expect([count(r.events, 'spawned'), r.state.stats.hpLost]).toEqual([0, none.stats.hpLost]);
    expect(r.state.enemies[0]!.intent!.kind).toBe('block');
  });

  test('ein einzelner Treffer nimmt genau einen, eine Fläche jeden', () => {
    const s = at(boss('brutmeister', { upgrades: { veyr_fragment: 'a' } }), 5);
    expect(brood(s)).toHaveLength(8);
    expect(brood(act(s, 'nyra_cut', brood(s)[3]!.uid).state)).toHaveLength(7);
    const swept = act(s, 'veyr_fragment', 'e0').state;
    expect([brood(swept).length, swept.enemies[0]!.hp > 0]).toEqual([0, true]);
  });

  test('fällt der Brüter, geht die ganze Brut und der Kampf ist einmal gewonnen', () => {
    const s = frail(at(boss('brutmeister', { relics: ['echoglocke'] }), 5), 1);
    const r = act(s, 'nyra_cut', 'e0');
    expect([r.state.phase, count(r.events, 'battleWon'), count(r.events, 'defeated'), count(r.events, 'retreated')]).toEqual(['won', 1, 1, 8]);
  });

  test('Härtegrad und Expedition stärken den Boss, nie die Brut', () => {
    for (const d of [0, 2, 5, 10]) {
      const r = { ...R.newRun({ seed: 'brut', mode: 'expedition', difficulty: d }), bossEncounter: ['brutmeister'] };
      const s = R.enterNode({ ...r, pos: r.map.nodes.find((n) => n.next.includes('boss'))!.id }, 'boss').battle!;
      expect(brood(s).map((e) => [e.hp, e.maxHp, e.block, (e.intent as { damage: number }).damage])).toEqual([[1, 1, 0, 2], [1, 1, 0, 2]]);
      if (d >= 1) expect(s.enemies[0]!.maxHp).toBeGreaterThan(enemyById['brutmeister']!.maxHp);
    }
  });
});

describe('Stimmweberin', () => {
  // Ohne `voice`: So wählt sie in Kämpfen, die vor dem Bossumbau gespeichert wurden. Die neue Wahl prüft tests/p27-bosses.test.ts.
  const { voice: _voice, ...before } = enemyById['stimmweberin']!;
  /** Runde 2: Sie kündigt die Hypnose an. `spent` ist die bisher eingesetzte Energie. */
  const weaving = (spent: Record<string, number> = { veyr: 5, nyra: 3 }, over: Partial<BattleConfig> = {}) => {
    const s = battle([before], over);
    s.stats.energyByHero = { ...spent };
    return calm(s);
  };
  const held = (spent?: Record<string, number>, over?: Partial<BattleConfig>) => calm(weaving(spent, over));

  test('Muster: Hypnose in Runde 2, 8, 14', () => {
    let s = boss('stimmweberin');
    const seen: string[] = [];
    for (let i = 0; i < 14; i++) { seen.push(s.enemies[0]!.intent!.kind); s = calm(s); }
    expect(seen.slice(0, 6)).toEqual(['attack', 'hypnosis', 'block', 'sweep', 'attack', 'rest']);
    expect(seen.flatMap((k, i) => (k === 'hypnosis' ? [i + 1] : []))).toEqual([2, 8, 14]);
  });

  test('zielt auf den Helden mit dem höchsten Verbrauch im ganzen Kampf, bei Gleichstand auf den vorderen Platz', () => {
    expect(weaving().enemies[0]!.intent).toEqual({ kind: 'hypnosis', targetId: 'veyr', threshold: 12 });
    expect(weaving({ sera: 4, nyra: 4 }).enemies[0]!.intent).toMatchObject({ targetId: 'nyra' });
    expect(weaving({}).enemies[0]!.intent).toMatchObject({ targetId: 'kael' });
  });

  test('ein Held allein wird nicht hypnotisiert, sondern angegriffen', () => {
    const s = boss('stimmweberin');
    s.heroes.slice(1).forEach((h) => { h.hp = 0; });
    const it = next(s).enemies[0]!.intent;
    expect(it).toMatchObject({ kind: 'attack', damage: 20, targetId: 'kael' });
  });

  test('12 verlorene LP brechen sie, Block zählt dabei nicht, danach läuft das Muster normal weiter', () => {
    const s = weaving();
    s.enemies[0]!.block = 0;
    s.enemies[0]!.lostThisRound = 11;
    const guarded = structuredClone(s);
    guarded.enemies[0]!.block = 50;
    expect(act(guarded, 'nyra_cut', 'e0').state.enemies[0]!.intent!.kind).toBe('hypnosis');
    const broken = act(s, 'nyra_cut', 'e0').state;
    expect(broken.enemies[0]!.intent).toEqual({ kind: 'rest', broken: true });
    const after = next(broken);
    expect(after.hypnosis).toBeUndefined();
    expect(after.enemies[0]!.intent).toMatchObject({ kind: 'block', amount: 8 });
  });

  test('gelingt sie, steht der Held genau eine Runde unter Einfluss', () => {
    const s = held();
    expect(s.hypnosis).toEqual({ casterUid: 'e0', heroUid: 'veyr', victimUid: expect.any(String), damage: expect.any(Number), skillId: 'veyr_fragment', expiresRound: 3 });
    expect(skillInfo(s, 'veyr_fragment').ready).toBe(false);
    expect(validateAction(s, { actorId: 'veyr', skillId: 'veyr_fragment', targetId: 'e0' })).toEqual({ ok: false, reason: 'hypnosis' });
    expect(useSkill(s, { actorId: 'veyr', skillId: 'veyr_fragment', targetId: 'e0' }).state).toBe(s);
    expect(actions(s).some((a) => 'actorId' in a && a.actorId === 'veyr')).toBe(false);
    const later = next(s);
    expect(later.hypnosis).toBeUndefined();
    expect(skillInfo(later, 'veyr_fragment').ready).toBe(true);
  });

  test('der erzwungene Schlag trifft den schwächsten anderen Helden, genau einmal und vor den Gegnern', () => {
    let s = weaving();
    hero(s, 'sera').hp = 20;
    s = next(s);
    expect(s.hypnosis).toMatchObject({ heroUid: 'veyr', victimUid: 'sera' });
    const { damage } = s.hypnosis!;
    expect(damage).toBeGreaterThanOrEqual(6);
    expect(damage).toBeLessThanOrEqual(12);
    expect(forecast(s)['sera']!.loss).toBe(damage);
    const r = endRound(s), blow = r.events.filter((e) => e.type === 'damage' && e.sourceId === 'veyr');
    expect(blow).toHaveLength(1);
    expect(r.events.findIndex((e) => e.type === 'compelled')).toBeLessThan(r.events.findIndex((e) => e.type === 'enemyActed'));
    expect(count(r.events, 'compelled')).toBe(1);
    expect(endRound(r.state).events.some((e) => e.type === 'compelled')).toBe(false);
  });

  test('Block fängt ihn ab, Heilung und Schutz gehen weiter an alle', () => {
    const s = held(), v = s.hypnosis!.victimUid;
    hero(s, v).block = 50;
    expect(forecast(s)[v]!.loss).toBe(0);
    expect(act(s, 'kael_cover', 'veyr').state.heroes.find((h) => h.uid === 'veyr')!.block).toBeGreaterThan(0);
  });

  test('er kostet weder Energie noch Abklingzeit und zählt nicht als eigener Einsatz', () => {
    const s = held(), n = next(s);
    expect([n.energy, n.skills, n.stats.energyByHero, n.stats.usesBySkill, n.stats.damageByHero]).toEqual([s.energy, s.skills, s.stats.energyByHero, s.stats.usesBySkill, s.stats.damageByHero]);
  });

  test('Reinigen löst ihn sofort, auch vor einer Wunde', () => {
    const s = held();
    hero(s, 'veyr').wound = 2;
    const r = act(s, 'sera_clean', 'veyr');
    expect(r.state.hypnosis).toBeUndefined();
    expect(hero(r.state, 'veyr').wound).toBe(2);
    expect(r.events).toContainEqual({ type: 'statusRemoved', targetId: 'veyr', statusId: 'hypnosis' });
    expect(skillInfo(r.state, 'veyr_fragment').ready).toBe(true);
  });

  test('fällt sie, ist er frei', () => {
    const s = held();
    s.enemies.push({ ...structuredClone(s.enemies[0]!), uid: 'e1', slot: 1, intent: { kind: 'rest' } });
    s.defs = { ...s.defs, e1: dummy() };
    const n = act(frail(s, 1), 'nyra_cut', 'e0').state;
    expect([n.phase, n.hypnosis]).toEqual(['player', undefined]);
  });

  test('steht nur noch einer, ist er frei. Fällt das Opfer, trifft es den Nächsten', () => {
    const s = held();
    const dying = structuredClone(s);
    const v = dying.hypnosis!.victimUid;
    Object.assign(hero(dying, v), { hp: 1, wound: 2 });
    const r = endRound(dying);
    const blow = r.events.find((e) => e.type === 'compelled') as Extract<BattleEvent, { type: 'compelled' }>;
    expect(blow.targetId).not.toBe(v);
    const pair = structuredClone(dying);
    pair.heroes.forEach((h) => { if (h.uid !== v && h.uid !== 'veyr') h.hp = 0; });
    expect(endRound(pair).events.some((e) => e.type === 'compelled')).toBe(false);
  });

  test('ohne ausgerüstete Schadenstechnik bekommt sie stattdessen 8 Block, der ihren Zug übersteht', () => {
    const s = weaving({ kael: 9 }, { learned: ['kael_standhalten'] });
    const n = next(s);
    const hurts = (id: string) => skillInfo(n, id).def.effects.some((fx) => fx.type === 'damage');
    const own = n.heroes[0]!.uid;
    expect(own).toBe('kael');
    if (n.hypnosis!.skillId) expect(hurts(n.hypnosis!.skillId)).toBe(true);
    const mute = structuredClone(n);
    mute.hypnosis = { ...mute.hypnosis!, skillId: null, damage: 0 };
    mute.enemies[0]!.intent = { kind: 'rest' };
    const after = endRound(mute);
    expect(after.state.enemies[0]!.block).toBe(8);
    expect(after.events.some((e) => e.type === 'damage' && e.sourceId === 'kael')).toBe(false);
  });

  test('Welt und Härtegrad zählen genau einmal: Expedition +1, ab Grad 3 der Schritt des Härtegrads dazu', () => {
    const plain = held().hypnosis!.damage, step = R.difficultySteps.expedition.damage, world = R.expeditionFoes[1]!.boss.damage, hard = (R.difficultySteps.expedition.hardDamage ?? 0) + (R.difficultySteps.expedition.hardBossDamage ?? 0);
    for (const [d, more] of [[0, world], [3, world + step], [5, world + step + hard]] as const) {
      const r = { ...R.newRun({ seed: 'web', mode: 'expedition', difficulty: d }), act: 1, bossEncounter: ['stimmweberin'] };
      r.map = R.expeditionMap(r.seed, 1);
      const s = R.enterNode({ ...r, pos: r.map.nodes.find((n) => n.next.includes('boss'))!.id }, 'boss').battle!;
      s.stats.energyByHero = { veyr: 5, nyra: 3 };
      expect(calm(calm(s)).hypnosis!.damage, `Grad ${d}`).toBe(plain + more);
      const lone = structuredClone(s);
      lone.heroes.slice(1).forEach((h) => { h.hp = 0; });
      expect((next(lone).enemies[0]!.intent as { damage: number }).damage).toBe(20 + more);
    }
  });
});

describe('Glasstachel', () => {
  const hit = (s: BattleState, it: Intent) => { s.enemies[0]!.intent = it; return s; };
  const sting: Intent = { kind: 'attack', targetId: 'kael', damage: 5, rider: 'wound', woundAdd: 2, woundCap: 4 };

  test('Muster und Wunden stehen an jedem seiner Treffer', () => {
    const d = enemyById['glasstachel']!;
    expect(d.script.map((m) => m.kind)).toEqual(['attack', 'attack', 'block', 'sweep', 'charge', 'sweep', 'rest']);
    for (const m of d.script) if (m.kind === 'attack' || (m.kind === 'sweep' && !m.burst)) expect(m).toMatchObject({ rider: 'wound', woundAdd: 2, woundCap: 4 });
    expect(boss('glasstachel').enemies[0]!.intent).toMatchObject({ kind: 'attack', damage: 17, rider: 'wound', woundAdd: 2, woundCap: 4 });
  });

  test('echte Treffer legen 2 Runden dazu, nie mehr als 4', () => {
    for (const [before, after] of [[0, 2], [1, 2], [2, 3], [4, 4]] as const) {
      const s = hit(boss('glasstachel'), sting);
      hero(s, 'kael').wound = before;
      // Der Tick zu Beginn der Gegnerphase zieht zuerst eins ab.
      const r = endRound(s);
      expect(hero(r.state, 'kael').wound, `vorher ${before}`).toBe(after);
      expect(r.events).toContainEqual({ type: 'statusApplied', targetId: 'kael', statusId: 'wound', value: after });
    }
  });

  test('Block verhindert sie, auch die Fläche verwundet nur, wer LP verliert', () => {
    const s = hit(boss('glasstachel'), { kind: 'sweep', damage: 8, rider: 'wound', woundAdd: 2, woundCap: 4 });
    hero(s, 'kael').block = 8;
    expect(next(s).heroes.map((h) => h.wound)).toEqual([0, 2, 2, 2]);
  });

  test('andere Gegner setzen Wunden weiter nur auf 2', () => {
    const s = battle([dummy({ script: [{ kind: 'attack', damage: 5, pick: 'front', rider: 'wound' }] })]);
    hero(s, 'kael').wound = 2;
    expect(hero(next(s), 'kael').wound).toBe(2);
  });

  test('Reinigen nimmt alles, der Salzkristall halbiert weiter jeden Tick', () => {
    const s = boss('glasstachel');
    hero(s, 'kael').wound = 4;
    expect(hero(act(s, 'sera_clean', 'kael').state, 'kael').wound).toBe(0);
    const salt = hit(boss('glasstachel', { relics: ['salzkristall'] }), { kind: 'rest' });
    hero(salt, 'kael').wound = 4;
    expect(forecast(salt)['kael']!.loss).toBe(1);
  });
});

describe('Eisenphönix', () => {
  const risen = (over: Partial<BattleConfig> = {}) => act(frail(boss('eisenphoenix', over), 1), 'nyra_cut', 'e0');

  test('der erste Fall ist keiner: gleicher Gegner, zehn Prozent mehr LP, 3 Stärke, eine Runde Ruhe', () => {
    const s = frail(boss('eisenphoenix', { learned: ['veyr_vorahnung'], relics: ['echoglocke'] }), 1);
    Object.assign(s.enemies[0]!, { marked: true, foreseen: true, lostThisRound: 9 });
    const r = act(s, 'nyra_flurry', 'e0'), e = r.state.enemies[0]!;
    expect(e).toMatchObject({ uid: 'e0', defId: 'eisenphoenix', hp: 106, maxHp: 106, strength: 3, block: 0, marked: false, lostThisRound: 0, reborn: true, intent: { kind: 'rest' } });
    expect(e.foreseen).toBeFalsy();
    expect([r.state.phase, count(r.events, 'reborn'), count(r.events, 'defeated'), count(r.events, 'battleWon')]).toEqual(['player', 1, 0, 0]);
    expect([r.state.flags['echo'], r.state.flags['vorahnung']]).toEqual([0, 0]);
    expect(r.state.energy).toBe(s.energy - skillInfo(s, 'nyra_flurry').cost);
  });

  test('überschüssiger Schaden verfällt, die LP des Treffers zählen einmal', () => {
    const r = risen(), hits = r.events.filter((e) => e.type === 'damage');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ amount: 1, hp: 0 });
    expect(r.state.stats.damageByHero['nyra']).toBe(1);
  });

  test('auch ein Fundstück oder Sturm löst es aus, und nur einmal', () => {
    const storm = frail(boss('eisenphoenix', { hazard: { kind: 'storm', every: 1, damage: 5 } }), 3);
    const r = endRound(storm);
    expect([count(r.events, 'reborn'), r.state.phase, r.state.enemies[0]!.hp]).toEqual([1, 'player', 106]);
    const relic = frail(boss('eisenphoenix', { relics: ['bruchstein'] }), 12);
    relic.enemies[0]!.block = 2;
    let n = act(relic, 'nyra_cut', 'e0').state;
    for (let i = 0; i < 40 && n.phase === 'player' && !n.enemies[0]!.reborn; i++) n = calm(n = frail(n, 1));
    expect(n.enemies.filter((e) => e.hp > 0)).toHaveLength(1);
  });

  test('das zweite Muster beginnt mit der nächsten Runde, die Stärke zählt mit', () => {
    let s = risen().state;
    const quiet = endRound(s);
    expect(quiet.state.stats.hpLost).toBe(s.stats.hpLost);
    s = healed(quiet.state);
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) { const it = s.enemies[0]!.intent!; seen.push(it.kind + ('damage' in it ? it.damage : 'amount' in it ? it.amount : '')); s = calm(s); }
    expect(seen).toEqual(['sweep17', 'attack31', 'block13', 'charge', 'sweep24', 'rest', 'sweep17']);
  });

  test('der zweite Fall ist endgültig und zählt genau einmal', () => {
    const r = act(frail(calm(risen().state), 1), 'nyra_cut', 'e0');
    expect([r.state.phase, count(r.events, 'defeated'), count(r.events, 'battleWon'), count(r.events, 'reborn')]).toEqual(['won', 1, 1, 0]);
  });

  test('Härtegrad und Expedition zählen in beiden Formen genau einmal', () => {
    const r = { ...R.newRun({ seed: 'phoenix', mode: 'expedition', difficulty: 5 }), act: 2, bossEncounter: ['eisenphoenix'] };
    r.map = R.expeditionMap(r.seed, 2);
    const s = R.enterNode({ ...r, pos: r.map.nodes.find((n) => n.next.includes('boss'))!.id }, 'boss').battle!, d = s.defs['e0']!;
    const plus = (from: Move[], to: Move[]) => to.flatMap((m, i) => ('damage' in m ? [m.damage - (from[i] as { damage: number }).damage] : []));
    const base = enemyById['eisenphoenix']!;
    expect(new Set([...plus(base.script, d.script), ...plus(base.rebirth!.script, d.rebirth!.script)])).toEqual(new Set([R.expeditionFoes[2]!.boss.damage + R.difficultySteps.expedition.damage + (R.difficultySteps.expedition.hardDamage ?? 0) + (R.difficultySteps.expedition.hardBossDamage ?? 0)]));
    const full = s.enemies[0]!.maxHp;
    expect(full).toBe(Math.round(base.maxHp * 1.15 * 1.05 * 1.1));
    expect(act(frail(s, 1), 'nyra_cut', 'e0').state.enemies[0]!.maxHp).toBe(Math.ceil((full * 110) / 100));
  });

  test('Vorschau und Ausführung sind dieselbe Rechnung', () => {
    const s = frail(boss('eisenphoenix'), 1), before = JSON.stringify(s);
    const p = previewAction(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'e0' });
    expect(p.after).toEqual(act(s, 'nyra_cut', 'e0').state);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('Druckorakel', () => {
  test('trifft immer alle, auch wenn nur noch einer steht', () => {
    let s = boss('druckorakel');
    s.heroes.slice(1).forEach((h) => { h.hp = 0; });
    const seen: string[] = [];
    for (let i = 0; i < 7; i++) {
      const it = s.enemies[0]!.intent!;
      expect(it.kind).not.toBe('attack');
      seen.push(it.kind + ('damage' in it ? it.damage : ''));
      s = next(s);
      s.heroes[0]!.hp = s.heroes[0]!.maxHp;
    }
    expect(seen).toEqual(['sweep8', 'sweep9', 'sweep11', 'charge', 'sweep10', 'rest', 'sweep8']);
  });
});

describe('Drei Begegnungen je Welt', () => {
  const ids = ['brutmeister', 'stimmweberin', 'glasstachel', 'eisenphoenix', 'druckorakel'];
  const seeds = Array.from({ length: 300 }, (_, i) => `boss-${i}`);

  test('Werte, Fraktion und Bild jedes neuen Bosses', () => {
    expect(ids.map((id) => [enemyById[id]!.maxHp, enemyById[id]!.startBlock, enemyById[id]!.tier])).toEqual([[100, 6, 'boss'], [156, 6, 'boss'], [152, 6, 'boss'], [96, 8, 'boss'], [166, 8, 'boss']]);
    expect([...ids, 'brutling'].map((id) => factionByEnemy[id])).toEqual(['kraeuterfrauen', 'mutanten', 'wildnis', 'varr', 'ozai', 'kraeuterfrauen']);
    for (const id of [...ids, 'brutling']) expect(assetUrl(`enemy/${id}/idle-01`), id).toBeTruthy();
    expect(enemies.filter((e) => e.id === 'brutling')).toHaveLength(1);
  });

  test('die bisherigen Begegnungen bleiben an erster Stelle, die Brut gehört zu Mareen', () => {
    expect(worlds.map((w) => w.encounters.boss)).toEqual([
      [['schildkommandant'], ['gezeitenrichter'], ['brutmeister']],
      [['wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue'], ['stimmweberin'], ['glasstachel']],
      [['klammer', 'direktor'], ['eisenphoenix'], ['druckorakel']],
    ]);
    expect(worldFoes(0, 'kurz')).toContain('brutling');
  });

  test('jeder neue Run zieht seinen Boss, mit und ohne Segnung denselben', () => {
    const seen = new Map<string, number>();
    for (const seed of seeds) {
      const a = R.newRun({ seed }), b = R.newRun({ seed, contracts: true });
      expect(a.bossEncounter).toEqual(b.bossEncounter);
      expect(worlds[0]!.encounters.boss).toContainEqual(a.bossEncounter);
      expect([a.screen, b.screen]).toEqual(['map', 'contract']);
      seen.set(a.bossEncounter![0]!, (seen.get(a.bossEncounter![0]!) ?? 0) + 1);
    }
    expect(seen.size).toBe(3);
    for (const n of seen.values()) expect(n).toBeGreaterThan(75);
  });

  const table: [EnemyDef['id'], number][] = ids.map((id) => [id, worlds.findIndex((w) => w.encounters.boss.some((g) => g[0] === id))]);
  test.each(table)('%s: der ganze Kampf endet und übersteht Speichern in jeder Runde und nach jedem Zug', (id, no) => {
    let r: R.RunState = { ...R.newRun({ seed: `ganz-${id}` }), act: no, bossEncounter: [id], screen: 'battle', battleTier: 'boss', battle: boss(id, { hazard: worlds[no]!.hazard }) };
    let rounds = 0;
    for (; rounds < 40 && r.battle!.phase === 'player'; rounds++) {
      const loaded = loadRun(serializeRun(r));
      expect(loaded).toEqual(r);
      expect(endRound(loaded!.battle!)).toEqual(endRound(r.battle!));
      r = { ...r, battle: bestRound(loaded!.battle!, 2).end };
    }
    expect(r.battle!.phase).not.toBe('player');
    expect(rounds).toBeGreaterThan(2);
  });
});

describe('Spielstände mit den neuen Bossen', () => {
  const save = (battleState: BattleState, no: number, id: string): R.RunState => ({ ...R.newRun({ seed: 's' }), act: no, bossEncounter: [id], screen: 'battle', battleTier: 'boss', battle: battleState });
  const loads = (s: BattleState, no: number, id: string) => loadRun(serializeRun(save(s, no, id))) !== null;

  test('Hypnose lädt nur vollständig und stimmig', () => {
    const s = boss('stimmweberin');
    const h = calm(calm(s));
    expect(h.hypnosis).toBeDefined();
    expect(loads(h, 1, 'stimmweberin')).toBe(true);
    const other = h.hypnosis!.heroUid;
    for (const bad of [{ casterUid: 'e9' }, { heroUid: 'niemand' }, { victimUid: other }, { victimUid: 'niemand' }, { skillId: 'quatsch' }, { skillId: 'sera_clean' }, { damage: -1 }, { damage: 1.5 }, { expiresRound: h.round + 1 }]) {
      expect(loads({ ...h, hypnosis: { ...h.hypnosis!, ...bad } }, 1, 'stimmweberin'), JSON.stringify(bad)).toBe(false);
    }
    const dead = structuredClone(h);
    hero(dead, dead.hypnosis!.victimUid).hp = 0;
    expect(loads(dead, 1, 'stimmweberin')).toBe(false);
  });

  test('die Wiederkehr lädt vorher und nachher, aber nur bei dem, der sie hat', () => {
    const s = frail(boss('eisenphoenix'), 1), n = act(s, 'nyra_cut', 'e0').state;
    expect([loads(s, 2, 'eisenphoenix'), loads(n, 2, 'eisenphoenix')]).toEqual([true, true]);
    const fake = boss('druckorakel');
    fake.enemies[0]!.reborn = true;
    expect(loads(fake, 2, 'druckorakel')).toBe(false);
  });

  test('ein alter Stand ohne Begegnung behält die erste', () => {
    for (const no of [0, 1, 2]) {
      const { bossEncounter: _drop, ...old } = { ...R.newRun({ seed: 'alt' }), act: no };
      expect(R.bossOf(loadRun(serializeRun(old as R.RunState))!)).toEqual(worlds[no]!.encounters.boss[0]);
    }
  });
});

describe('Was auf dem Schirm steht', () => {
  const s = boss('stimmweberin');
  test('die Absichten sagen, was jetzt passiert, und zählen richtig', () => {
    expect(intentSentence(s, { kind: 'hypnosis', targetId: 'veyr', threshold: 12 })).toBe('lenkt Veyr in der nächsten Runde. 12 LP-Verlust in dieser Runde brechen das ab');
    expect(intentSentence(s, { kind: 'multiply', count: 2 })).toBe('verdoppelt die Brut: 2 kommen dazu');
    expect(intentSentence(s, { kind: 'multiply', count: 1 })).toBe('verdoppelt die Brut: 1 kommt dazu');
    expect(intentSentence(s, { kind: 'multiply', count: 0 })).toBe('findet keine Brut mehr. Es passiert nichts');
    expect(intentSentence(s, { kind: 'attack', targetId: 'kael', damage: 15, rider: 'wound', woundAdd: 2, woundCap: 4 })).toBe('greift Kael mit 15 Schaden an und verlängert die Wunde um 2 Runden, höchstens auf 4, wenn LP verloren gehen');
    expect(intentSentence(s, { kind: 'sweep', damage: 8, rider: 'wound', woundAdd: 2, woundCap: 4 })).toBe('trifft alle Helden mit 8 Schaden und verlängert die Wunde um 2 Runden, höchstens auf 4, wenn LP verloren gehen');
  });
  test('der Wundstatus nennt die Runden, die noch bleiben', () => {
    expect(woundText(4, [])).toBe('Verliert am Rundenende 2 LP, noch 4 Runden. Block hilft nicht.');
    expect(woundText(1, ['salzkristall'])).toBe('Verliert am Rundenende 1 LP, noch 1 Runde. Block hilft nicht.');
  });
  test('jeder dieser Bosse bringt seine eigene Arena mit', () => {
    for (const [no, id] of [[1, 'stimmweberin'], [1, 'glasstachel'], [2, 'eisenphoenix'], [2, 'druckorakel'], [0, 'brutmeister']] as const) expect(arenaUrl(worlds[no]!.id, id), id).toContain(`boss/${id}/arena`);
    expect([arenaUrl('noctum', 'klammer'), arenaUrl('sahr', 'wuestenschatten_linke_klaue')]).toEqual([expect.any(String), expect.any(String)]);
  });
  test('jede Absicht der neuen Bosse hat Zeichen und Wortlaut', () => {
    const none = icon('gibt-es-nicht');
    for (const id of ['hypnosis', 'multiply']) expect(icon(id), id).not.toBe(none);
    expect([moveText({ kind: 'hypnosis', threshold: 12, instead: 18 }), moveValue({ kind: 'hypnosis', threshold: 12, instead: 18 })]).toEqual(['Lenkt einen Helden, Abbruch ab 12 LP', '']);
  });
  test('vorher verrät nichts die Regeln: kein Hinweis, keine Vorstellung, nichts im Handbuch', () => {
    for (const g of worlds.flatMap((w) => w.encounters.boss)) {
      const defs = g.flatMap((id) => { const d = enemyById[id]!; return d.brood ? [d, d.brood.unit] : [d]; });
      expect([openingHint(defs), introduce(defs, [])], g.join()).toEqual(['', null]);
    }
    expect(glossary().map((x) => x[0])).not.toContain('hypnosis');
    expect(glossary().map((x) => x[0])).toContain('wound');
    expect(bookEntry(enemyById['brutling']!)!.line).not.toMatch(/doppel|zwei|vier|mehr werden|bei einer/i);
  });
});

describe('Der Testspieler', () => {
  test('bringt auch die erste Form des Phönix zu Fall, obwohl danach eine stärkere kommt', () => {
    const s = frail(boss('eisenphoenix'), 6);
    s.enemies[0]!.intent = { kind: 'rest' };
    expect(bestRound(s, 1).end.enemies[0]!.reborn).toBe(true);
  });
  test('befreit einen gelenkten Helden, wenn sein Schlag sonst jemanden fällt', () => {
    const { voice: _voice, ...before } = enemyById['stimmweberin']!, s = battle([before]);
    s.stats.energyByHero = { veyr: 5 };
    const h = calm(calm(s));
    h.enemies[0]!.intent = { kind: 'rest' };
    h.enemies[0]!.block = 400;
    h.energy = 1;
    h.hypnosis!.damage = 40;
    hero(h, h.hypnosis!.victimUid).hp = 20;
    expect(bestRound(h, 3).plan).toContainEqual({ actorId: 'sera', skillId: 'sera_clean', targetId: 'veyr' });
  });
});
