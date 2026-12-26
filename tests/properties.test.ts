import { describe, expect, test } from 'vitest';
import { scenarios } from '../src/content/scenarios';
import { endRound, forecast, legalTargets, previewAction, previewItem, previewSluice, skillInfo, useSkill } from '../src/core/battle';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { actions, applyStep, playRun } from '../scripts/bot';
import type { BattleState } from '../src/core/types';

const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const go = (s: BattleState, skillId: string, targetId?: string) => {
  const r = useSkill(s, { actorId: skillId.split('_')[0]!, skillId, targetId });
  expect(r.reason).toBeUndefined();
  return r.state;
};

describe('Testmatrix P1', () => {
  test('A1: Kill verhindert den Angriff, B erhält seinen Block', () => {
    const s = endRound(go(go(scenarios.a1!(), 'nyra_trail', 'e0'), 'nyra_flurry', 'e0')).state;
    expect([hero(s, 'sera').hp, s.enemies[1]!.block]).toEqual([30, 8]);
  });
  test('A2: Deckung auf Sera, Kurswechsel lenkt A auf Sera mit 12 Block', () => {
    const s = go(go(scenarios.a2!(), 'kael_cover', 'sera'), 'veyr_redirect', 'e0');
    expect(s.enemies[0]!.intent).toMatchObject({ targetId: 'sera' });
    expect(hero(s, 'sera').block).toBe(12);
    expect(forecast(s)['sera']!.loss).toBe(7);
  });
  test('A3: gesperrte Fähigkeiten, Reinigung vor Tick, Heilung mit Pause', () => {
    let s = scenarios.a3!();
    expect([skillInfo(s, 'nyra_trail').ready, skillInfo(s, 'kael_cover').ready]).toEqual([false, false]);
    s = go(go(s, 'sera_clean', 'sera'), 'sera_reserve', 'sera');
    expect([hero(s, 'sera').hp, hero(s, 'sera').wound]).toEqual([25, 0]);
    s = endRound(s).state;
    expect(skillInfo(s, 'nyra_trail').ready).toBe(true);
    expect(skillInfo(s, 'sera_reserve').usesLeft).toBe(1);
    expect(skillInfo(s, 'sera_reserve').ready).toBe(false);
  });
});

describe('Dauerlauf mit Zufallszügen', () => {
  const check = (s: BattleState) => {
    for (const u of [...s.heroes, ...s.enemies]) {
      expect(u.hp).toBeGreaterThanOrEqual(0);
      expect(u.hp).toBeLessThanOrEqual(u.maxHp);
      expect(u.block).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(u.hp) && Number.isInteger(u.block)).toBe(true);
    }
    expect(s.energy).toBeGreaterThanOrEqual(0);
    if (s.phase === 'player') for (const e of s.enemies) {
      if (e.hp > 0) expect(e.intent).not.toBeNull();
      if (e.intent?.kind === 'attack') {
        const id = e.intent.targetId;
        expect([...s.heroes, ...s.enemies].find((u) => u.uid === id)!.hp).toBeGreaterThan(0);
      }
    }
  };
  test('Vorschau, Prognose und Invarianten halten über ganze Runs', () => {
    let steps = 0;
    for (let i = 0; i < 40; i++) {
      let r = R.newRun({ seed: `prop-${i}`, difficulty: i % 6 });
      // Viele Fundstücke und Verbesserungen auf einmal, damit sich Haken begegnen.
      for (const id of ['windkompass', 'bruchstein', 'echoglocke', 'letzter_atem', 'taktgeber', 'sturmmantel', 'korallfaden'].slice(i % 7)) r = R.gainRelic(r, id);
      r.items = [['item_kondensat', 'item_energiespeicher'], ['item_schildkapsel']][i % 2]!;
      r.learned = i % 3 ? ['kael_standhalten', 'veyr_vorahnung', 'sera_kondensat', 'nyra_sandlaeuferin'].slice(i % 4) : [];
      r.mods = i % 2 ? { nyra_trail: 'nachhall', kael_bastion: 'leicht', sera_pulse: 'rand' } : {};
      r.upgrades = { veyr_redirect: 'b', veyr_fragment: i % 2 ? 'a' : 'b', nyra_flurry: 'b', nyra_trail: 'b', sera_clean: 'b' };
      r.act = i % 3;
      r.bossEncounter = worlds[r.act]!.encounters.boss[i % 4 % 3]!;
      // Jeder sechste Lauf steht vor dem Gezeitenrichter, damit auch die Schleuse unter Zufallszügen hält. Ein weiteres Drittel steht vor den übrigen Bossen.
      if (i % 6 === 0) r.bossEncounter = ['gezeitenrichter'];
      if (i % 2 === 0) r.pos = r.map.nodes.find((n) => n.next.includes('boss'))!.id;
      r = R.enterNode(r, R.availableNodes(r)[0]!);
      let s = r.battle!;
      let x = i + 1;
      const rnd = (n: number) => (x = (x * 48271) % 2147483647) % n;
      for (let round = 0; round < 25 && s.phase === 'player'; round++) {
        for (let a = actions(s); a.length && s.phase === 'player' && rnd(6) > 0; a = actions(s)) {
          const act = a[rnd(a.length)]!;
          const before = JSON.stringify(s);
          const p = 'sluice' in act ? previewSluice(s) : 'item' in act ? previewItem(s, act.item, act.targetId) : previewAction(s, act);
          expect(JSON.stringify(s)).toBe(before);
          s = applyStep(s, act);
          expect(p.after).toEqual(s);
          check(s);
          steps++;
        }
        if (s.phase !== 'player') break;
        const f = forecast(s);
        const n = endRound(s).state;
        for (const u of [...n.heroes, ...n.enemies]) expect(f[u.uid]!.hp).toBe(u.hp);
        s = n;
        check(s);
      }
      expect(loadRun(serializeRun({ ...r, battle: s }))).toEqual({ ...r, battle: s });
    }
    expect(steps).toBeGreaterThan(400);
  });
  test('ganze Runs laufen ohne Sackgasse bis zum Ende', () => {
    for (let i = 0; i < 6; i++) expect(['won', 'lost']).toContain(playRun(`voll-${i}`, 'mittel', i).screen);
  }, 20000);
  test('Expeditionen laufen ohne Sackgasse bis zum Ende und lassen sich an jeder Stelle speichern', () => {
    const acts = new Set<number>();
    for (let i = 0; i < 6; i++) expect(['won', 'lost']).toContain(playRun(`lang-${i}`, 'mittel', i % 3, undefined, (r) => {
      acts.add(r.act);
      expect(loadRun(serializeRun(r))).toEqual(r);
    }, true, 'expedition').screen);
    expect(acts.size).toBeGreaterThan(1);
  }, 20000);
  test('jeder Zwischenstand echter Runs übersteht Speichern und Laden', () => {
    const seen = new Set<string>();
    // Gestaffelte Schwierigkeit, damit gewonnene und verlorene Läufe dabei sind.
    for (let i = 0; i < 12; i++) playRun(`save-${i}`, 'mittel', i % 6, undefined, (r) => {
      seen.add(r.screen);
      expect(loadRun(serializeRun(r))).toEqual(r);
    });
    expect([...seen].sort()).toEqual(['battle', 'contract', 'event', 'interlude', 'learn', 'lost', 'map', 'rest', 'reward', 'shop', 'won']);
  }, 20000);
  test('tote Ziele werden nie angeboten', () => {
    const s = scenarios.a1!();
    s.enemies[0]!.hp = 0;
    expect(legalTargets(s, 'nyra_cut')).toEqual(['e1']);
  });
});
