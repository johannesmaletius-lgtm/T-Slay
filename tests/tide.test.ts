import { describe, expect, test } from 'vitest';
import { chargedDamage, endRound, forecast, openSluice, previewSluice, sluiceInfo } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleState, Intent } from '../src/core/types';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { assetUrl } from '../src/ui/art';
import { openingHint, traits } from '../src/ui/text';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { actions, applyStep, bestRound } from '../scripts/bot';
import { act, battle, dummy } from './util';

const tide = enemyById['gezeitenrichter']!;
const next = (s: BattleState) => endRound(s).state;
/** Eine Runde, in der sein Pegel nicht steigt: kein Schaden, kein Block, der übrig bleibt. */
const dry = (s: BattleState) => { s.heroes.forEach((h) => { h.block = 99; }); delete s.enemies[0]!.dam; return next(s); };
/** Kampf in der Runde, in der er die Flut lädt. Die Helden sind dabei wieder heil. */
function charging(over: Partial<BattleConfig> = {}, phase2 = false): BattleState {
  let s = battle([tide], over);
  if (phase2) s.enemies[0]!.hp = 50;
  while (s.enemies[0]!.intent!.kind !== 'charge') { s = dry(s); s.heroes.forEach((h) => { h.hp = h.maxHp; }); }
  return s;
}
const wave = (s: BattleState) => { const it = next(s).enemies[0]!.intent as Extract<Intent, { kind: 'sweep' }>; return [it.kind, it.damage]; };
const same = (s: BattleState, r: ReturnType<typeof openSluice>, reason: string) => {
  expect([r.ok, r.reason, r.events.length]).toEqual([false, reason, 0]);
  expect(r.state).toBe(s);
};

describe('Gezeitenrichter', () => {
  test('beide Muster mit den gemessenen Werten', () => {
    let s = battle([tide]);
    const kinds: string[] = [];
    for (let i = 0; i < 6; i++) { kinds.push(s.enemies[0]!.intent!.kind); s = next(s); s.heroes.forEach((h) => { h.hp = h.maxHp; }); }
    expect(kinds).toEqual(['attack', 'block', 'attack', 'charge', 'sweep', 'attack']);
    expect([tide.maxHp, tide.startBlock, tide.tier]).toEqual([110, 8, 'boss']);
    expect(chargedDamage(charging(), charging().enemies[0]!)).toBe(14);
    const late = charging({}, true);
    expect(chargedDamage(late, late.enemies[0]!)).toBe(18);
  });

  test('die Schleuse kostet genau 1 Energie und nimmt der nächsten Welle 3 Schaden', () => {
    for (const [phase2, from, to] of [[false, 14, 11], [true, 18, 15]] as const) {
      const s = charging({}, phase2);
      expect(sluiceInfo(s)).toMatchObject({ uid: 'e0', cost: 1, used: false, from, to });
      const r = openSluice(s);
      expect([r.ok, r.state.energy, r.state.rng]).toEqual([true, s.energy - 1, s.rng]);
      expect(wave(s)).toEqual(['sweep', from]);
      expect(wave(r.state)).toEqual(['sweep', to]);
      expect(sluiceInfo(r.state)).toMatchObject({ used: true, from, to });
      expect(r.state.enemies[0]).toMatchObject({ hp: s.enemies[0]!.hp, block: s.enemies[0]!.block });
      expect(r.state.acted).toEqual(s.acted);
    }
  });

  test('ein zweites Mal, ohne Energie oder ohne Ladung passiert nichts', () => {
    const s = charging(), once = openSluice(s).state;
    same(once, openSluice(once), 'sluice');
    const poor = { ...s, energy: 0 };
    same(poor, openSluice(poor), 'energy');
    const calm = battle([tide]);
    expect(sluiceInfo(calm)).toBeNull();
    same(calm, openSluice(calm), 'target');
    const other = battle([dummy({ script: [{ kind: 'charge', threshold: 9 }, { kind: 'sweep', damage: 9, heavy: true }] })]);
    expect(sluiceInfo(other)).toBeNull();
    same(other, openSluice(other), 'target');
    const over = { ...s, phase: 'won' as const };
    same(over, openSluice(over), 'phase');
  });

  test('Brechen geht vor: danach ist die Schleuse zu, vorher geöffnet bleibt die Energie weg', () => {
    const s = charging();
    s.enemies[0]!.block = 0;
    s.enemies[0]!.lostThisRound = 19;
    const broken = act(s, 'nyra_cut', 'e0').state;
    expect(broken.enemies[0]!.intent).toEqual({ kind: 'rest', broken: true });
    expect(sluiceInfo(broken)).toBeNull();
    same(broken, openSluice(broken), 'target');
    const both = act(openSluice(s).state, 'nyra_cut', 'e0').state;
    expect([both.enemies[0]!.intent, both.energy]).toEqual([{ kind: 'rest', broken: true }, broken.energy - 1]);
  });

  test('die Brechschwelle und Veyrs Vorahnung bleiben, wie sie sind', () => {
    const s = charging({ learned: ['veyr_vorahnung'] });
    const seen = act(s, 'veyr_vorahnung', 'e0').state;
    const e = openSluice(seen).state.enemies[0]!;
    expect(e).toMatchObject({ foreseen: true, lostThisRound: seen.enemies[0]!.lostThisRound, intent: { kind: 'charge', threshold: 20 } });
  });

  test('beim nächsten Aufladen geht sie wieder auf', () => {
    let s = openSluice(charging()).state;
    do { s = dry(s); s.heroes.forEach((h) => { h.hp = h.maxHp; }); } while (s.enemies[0]!.intent!.kind !== 'charge');
    expect(sluiceInfo(s)).toMatchObject({ used: false, from: 14, to: 11 });
  });

  test('ein Phasenwechsel in der Laderunde ändert die geladene Welle nicht', () => {
    const s = openSluice(charging()).state;
    s.enemies[0]!.hp = 40;
    expect(wave(s)).toEqual(['sweep', 11]);
  });

  test('Härtegrad und Verstärkung zählen mit', () => {
    const s = charging();
    s.enemies[0]!.strength = 2;
    expect(sluiceInfo(s)).toMatchObject({ from: 16, to: 13 });
    const hard = battle([R.scaleEnemy('gezeitenrichter', 3)]);
    expect(hard.enemies[0]!.maxHp).toBe(Math.round(110 * 1.1));
    expect(tide.sluice).toEqual({ cost: 1, less: 3 });
  });

  test('gespart werden 3 LP je lebendem Helden, Block geht vor', () => {
    const lost = (s: BattleState) => { const w = next(s); return endRound(w).state.stats.hpLost - w.stats.hpLost; };
    for (const fallen of [0, 1, 2]) {
      const s = charging();
      s.heroes.slice(0, fallen).forEach((h) => { h.hp = 0; });
      expect(lost(s) - lost(openSluice(s).state)).toBe(3 * (4 - fallen));
      for (const energy of [0, 1, 2]) expect(openSluice({ ...s, energy }).ok).toBe(energy >= 1);
    }
    const safe = next(openSluice(charging()).state);
    safe.heroes.forEach((h) => { h.block = 11; });
    expect(endRound(safe).state.stats.hpLost).toBe(safe.stats.hpLost);
  });

  test('Vorschau und Ausführung sind dieselbe Rechnung', () => {
    const s = charging(), before = JSON.stringify(s);
    const p = previewSluice(s), r = openSluice(s);
    expect(JSON.stringify(s)).toBe(before);
    expect([p.after, p.events]).toEqual([r.state, r.events]);
    expect(forecast(r.state)).toEqual(forecast(s));
  });

  test('der Testspieler kennt die Schleuse und öffnet sie nur, wenn es LP spart', () => {
    const s = charging();
    expect(actions(s)).toContainEqual({ sluice: true });
    expect(applyStep(s, { sluice: true })).toEqual(openSluice(s).state);
    // Mit nur 1 Energie bricht niemand die Ladung: Ableiten spart allen LP.
    const poor = { ...s, energy: 1 };
    poor.enemies[0]!.block = 30;
    expect(bestRound(poor, 3).plan).toContainEqual({ sluice: true });
    const weak = charging();
    weak.enemies[0]!.block = 0;
    weak.enemies[0]!.lostThisRound = 19;
    expect(bestRound(weak, 3).plan).not.toContainEqual({ sluice: true });
  });

  test('verrät seine Regel nicht, bevor es losgeht', () => {
    expect(openingHint([tide])).toBe('');
    expect(traits(tide).map((t) => t.name)).toContain('Schleuse');
  });
});

describe('Welcher Boss in Mareen wartet', () => {
  const veteran = (seed: string) => R.newRun({ seed, contracts: true });
  const seeds = Array.from({ length: 200 }, (_, i) => `boss-${i}`);
  const toBoss = (r: R.RunState) => {
    const last = r.map.nodes.find((n) => n.next.includes('boss'))!;
    return R.enterNode({ ...r, screen: 'map', pos: last.id, path: [last.id] }, 'boss');
  };

  test('schon der allererste Run zieht seinen Boss, alte Spielstände behalten den Schildkommandanten', () => {
    for (const x of seeds.slice(0, 20)) expect(R.bossOf(R.newRun({ seed: x }))).toEqual(R.bossOf(veteran(x)));
    const { bossEncounter: _drop, ...old } = veteran(seeds.find((x) => R.bossOf(veteran(x))[0] === 'gezeitenrichter')!);
    expect(loadRun(serializeRun(old as R.RunState))).toEqual(old);
    expect(R.bossOf(old as R.RunState)).toEqual(['schildkommandant']);
    expect(toBoss(old as R.RunState).battle!.enemies[0]!.defId).toBe('schildkommandant');
  });

  test('jeder ungefähr in einem Drittel der Runs, für denselben Seed immer gleich', () => {
    for (const [id] of worlds[0]!.encounters.boss) {
      const n = seeds.filter((x) => R.bossOf(veteran(x))[0] === id).length;
      expect(n, id).toBeGreaterThan(45);
      expect(n, id).toBeLessThan(90);
    }
    for (const x of seeds.slice(0, 20)) expect(R.bossOf(veteran(x))).toEqual(R.bossOf(veteran(x)));
  });

  test('Karte und Zufall des Runs hängen nicht davon ab', () => {
    for (const x of seeds.slice(0, 20)) {
      const a = veteran(x), b = { ...a, bossEncounter: ['schildkommandant'] }, c = { ...a, bossEncounter: ['gezeitenrichter'] };
      expect(a.map).toEqual(R.newRun({ seed: x }).map);
      expect(toBoss(b).rng).toBe(toBoss(c).rng);
    }
  });

  test('der angekündigte Boss steht am Ende auch da und übersteht das Laden', () => {
    for (const x of seeds.slice(0, 20)) {
      const r = R.chooseContract(veteran(x), null), loaded = loadRun(serializeRun(r))!;
      expect(loaded).toEqual(r);
      expect(toBoss(loaded).battle!.enemies.filter((e) => !e.caller).map((e) => e.defId)).toEqual(R.bossOf(r));
      expect(r.map.nodes.filter((n) => n.type === 'boss')).toHaveLength(1);
    }
  });

  test('in der nächsten Welt wartet deren eigener Boss', () => {
    let r = toBoss({ ...veteran('w'), bossEncounter: ['gezeitenrichter'] });
    const b = structuredClone(r.battle!);
    b.phase = 'won';
    b.enemies.forEach((e) => { e.hp = 0; });
    r = R.leaveReward(R.finishBattle({ ...r, battle: b }));
    expect(r.act).toBe(1);
    expect(worlds[1]!.encounters.boss).toContainEqual(r.bossEncounter);
    expect(loadRun(serializeRun(r))).toEqual(r);
  });

  test('ein Boss aus einer anderen Welt macht den Spielstand ungültig', () => {
    const r = R.chooseContract(veteran('x'), null);
    expect(loadRun(serializeRun({ ...r, bossEncounter: ['klammer', 'direktor'] }))).toBeNull();
    expect(loadRun(serializeRun({ ...r, bossEncounter: 'quatsch' as never }))).toBeNull();
  });

  test('der ganze Kampf endet, auch mit Speichern in jeder Runde', () => {
    let r: R.RunState = { ...veteran('ganz'), screen: 'battle', battleTier: 'boss', battle: battle([tide]) };
    let opened = 0;
    for (let i = 0; i < 40 && r.battle!.phase === 'player'; i++) {
      const loaded = loadRun(serializeRun(r));
      expect(loaded).toEqual(r);
      const o = openSluice(loaded!.battle!);
      if (o.ok) { opened++; expect(loadRun(serializeRun({ ...r, battle: o.state }))!.battle).toEqual(o.state); }
      r = { ...r, battle: bestRound(o.state, 2).end };
    }
    expect(r.battle!.phase).not.toBe('player');
    expect(opened).toBeGreaterThan(0);
  });

  test('eigenes Bild und eigene Arena', () => {
    expect(assetUrl('enemy/gezeitenrichter/idle-01')).toBeTruthy();
    expect(assetUrl('boss/gezeitenrichter/arena')).toBeTruthy();
  });
});
