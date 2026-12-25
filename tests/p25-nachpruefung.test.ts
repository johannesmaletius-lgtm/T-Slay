import { describe, expect, test } from 'vitest';
import { createBattle, endRound, legalTargets, previewAction, skillInfo, useSkill } from '../src/core/battle';
import { enemyById } from '../src/content/enemies';
import { ownerOf, skillById } from '../src/content/heroes';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import type { BattleState, EnemyDef, Move } from '../src/core/types';

const probe = (script: Move[] = [{ kind: 'rest' }], more: Partial<EnemyDef> = {}): EnemyDef => ({ id: 'probe', name: 'Probe', maxHp: 200, tier: 'normal', script, line: '', ...more });
const start = (learned: string[], foes = [probe()], team = ['kael', 'nyra', 'sera', 'zahir']): BattleState => createBattle({ team, seed: 3, enemies: foes, learned, start: { energy: 8 } }).state;
const use = (s: BattleState, skillId: string, targetId: string): BattleState => {
  const r = useSkill(s, { actorId: ownerOf[skillId]!, skillId, targetId });
  expect(r.ok, skillId).toBe(true);
  return r.state;
};

describe('Kontrolle und angekündigte Schläge', () => {
  const charging = () => probe([{ kind: 'charge', threshold: 90 }, { kind: 'attack', damage: 30, heavy: true }, { kind: 'block', amount: 5 }]);
  test('wer beim Aufladen aussetzt, verliert auch den schweren Schlag', () => {
    for (const id of ['kael_betaeubung', 'nyra_schlafpfeil']) {
      let s = start([id], [charging()]);
      expect(s.enemies[0]!.intent?.kind).toBe('charge');
      s = use(s, id, 'e0');
      expect(s.enemies[0]!.intent, id).toEqual({ kind: 'rest', broken: true });
      s = endRound(s).state;
      expect(s.enemies[0]!.intent, id).toMatchObject({ kind: 'block' });
    }
  });
  test('der Schlafpfeil geht nicht auf fliegende oder geschützte Gegner verloren', () => {
    const s = start(['nyra_schlafpfeil'], [probe(undefined, { flight: true }), probe()]);
    expect(legalTargets(s, 'nyra_schlafpfeil')).toEqual(['e1']);
    s.enemies[1]!.controlWard = s.round;
    expect(legalTargets(s, 'nyra_schlafpfeil')).toEqual([]);
  });
  test('der letzte stehende Held setzt nie aus', () => {
    let s = start([], [probe([{ kind: 'attack', damage: 2, pick: 'front', rider: 'stun' }]), probe([{ kind: 'attack', damage: 60, pick: 'highest' }])], ['kael', 'nyra']);
    s.enemies[1]!.intent = { kind: 'attack', damage: 60, targetId: 'nyra' };
    s = endRound(s).state;
    expect(s.heroes.map((h) => h.hp > 0)).toEqual([true, false]);
    expect(skillInfo(s, 'kael_breach').ready).toBe(true);
  });
});

describe('Ladung und Echo der Gegner', () => {
  test('die Ladung verfällt, wenn das neue Muster keine Entladung kennt', () => {
    const def = probe([{ kind: 'attack', damage: 2, store: true }, { kind: 'rest' }, { kind: 'attack', damage: 4, release: true }], { scriptAlone: [{ kind: 'attack', damage: 3 }] });
    let s = start([], [def, probe(undefined, { id: 'zweiter' })]);
    s = endRound(s).state;
    expect(s.enemies[0]!.storedEnergy).toBe(3);
    s.enemies[1]!.hp = 1; s.enemies[1]!.block = 0;
    s = endRound(use(s, 'nyra_cut', 'e1')).state;
    expect(s.enemies[0]!.phase).toBe(2);
    expect(s.enemies[0]!.storedEnergy).toBeUndefined();
  });
  test('auch der Eisenphönix steht ohne alte Ladung wieder auf', () => {
    let s = endRound(start([], [enemyById['eisenphoenix']!])).state;
    expect(s.enemies[0]!.storedEnergy).toBe(3);
    Object.assign(s.enemies[0]!, { hp: 1, block: 0 });
    s = use(s, 'nyra_cut', 'e0');
    expect(s.enemies[0]!.reborn).toBe(true);
    expect(s.enemies[0]!.storedEnergy).toBeUndefined();
  });
  test('das Echo zählt Verstärkung nur einmal', () => {
    let s = start([], [probe([{ kind: 'attack', damage: 9 }], { id: 'vorbild' }), probe([{ kind: 'rest' }, { kind: 'attack', damage: 5, echo: true }])]);
    s.enemies.forEach((e) => { e.strength = 2; });
    s.enemies[0]!.intent = { kind: 'attack', targetId: 'kael', damage: 11 };
    s = endRound(s).state;
    expect(s.enemies[1]!.intent).toMatchObject({ kind: 'attack', damage: 11 });
  });
  test('wer ein Echo hat, trifft im Spiel auch auf Verbündete', () => {
    for (const e of Object.values(enemyById)) {
      if (!e.script.some((m) => m.kind === 'attack' && m.echo)) continue;
      const groups = worlds.flatMap((w) => [...Object.values(w.encounters), ...['early', 'mid', 'late', 'hard', 'elite'].map((k) => (w.expedition as unknown as Record<string, string[][]>)[k] ?? [])].flat()).filter((g) => g.includes(e.id));
      expect(groups.some((g) => g.length > 1), e.id).toBe(true);
    }
  });
});

describe('Kleinigkeiten mit Folgen', () => {
  test('eine Motte, die auflädt, steht am Boden und lässt sich ohne Flächenschaden aufhalten', () => {
    let s = start([], [probe([{ kind: 'charge', threshold: 4 }, { kind: 'mend', amount: 14 }], { flight: true }), probe()]);
    expect(s.round % 2).toBe(1);
    expect(s.enemies[0]!.airborne).toBeUndefined();
    s = use(s, 'nyra_cut', 'e0');
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'rest', broken: true });
  });
  test('Nachhall wird nie auf eine Technik gelegt, bei der er nichts tut', () => {
    for (const id of ['zahir_klonschlag', 'kael_betaeubung', 'nyra_schlafpfeil', 'sera_stromernte', 'sera_energiesaat', 'talia_lebensband', 'nyra_duenengleiter', 'veyr_camouflage']) {
      expect(R.canEcho({ upgrades: {} } as R.RunState, id), id).toBe(false);
    }
    expect(R.canEcho({ upgrades: {} } as R.RunState, 'nyra_cut')).toBe(true);
  });
  test('der Klonschlag zählt als Angriff', () => {
    let s = start(['zahir_klonschlag']);
    s = use(s, 'nyra_cut', 'e0');
    const before = s.turn!.tempo;
    const a = { actorId: 'zahir', skillId: 'zahir_klonschlag', targetId: 'e0' };
    expect(previewAction(s, a).after!.turn!.tempo).toBe(before + 1);
    expect(skillById['zahir_klonschlag']!.name).toBe('Klonschlag');
  });
});
