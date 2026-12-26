import { describe, expect, test } from 'vitest';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import type { EnemyDef, Move } from '../src/core/types';
import { pushText } from '../src/ui/text';

/** Startet in Welt `act` einen Kampf der Art `type`, ohne den Weg dorthin zu spielen. */
const start = (mode: R.RunMode, act: number, type: 'battle' | 'elite' | 'boss', difficulty = 0) => {
  const r = R.newRun({ seed: 'druck', mode, difficulty });
  r.act = act;
  if (mode === 'expedition') r.map = R.expeditionMap('druck', act);
  const node = r.map.nodes.find((n) => n.layer === 0)!;
  node.type = type;
  return R.enterNode(r, node.id).battle!;
};
const hits = (d: EnemyDef) => [d.script, d.script2 ?? [], d.scriptAlone ?? []].flat().flatMap((m: Move) => (m.kind === 'attack' || m.kind === 'sweep' ? [m.damage] : []));

describe('Gegner der Expedition werden von Welt zu Welt stärker', () => {
  test('LP und Schaden steigen nie von einer Welt zur nächsten ab', () => {
    expect(R.expeditionFoes).toHaveLength(worlds.length);
    for (const kind of ['foe', 'boss'] as const) for (const key of ['hp', 'damage'] as const) {
      const row = R.expeditionFoes.map((x) => x[kind][key]);
      expect([...row].sort((a, b) => a - b)).toEqual(row);
    }
  });
  test('jeder Gegner im Kampf trägt genau den Zuschlag seiner Welt', () => {
    for (const [act] of worlds.entries()) for (const type of ['battle', 'elite', 'boss'] as const) {
      const push = R.expeditionFoes[act]![type === 'boss' ? 'boss' : 'foe'], b = start('expedition', act, type);
      for (const e of b.enemies) {
        const base = enemyById[e.defId]!, d = b.defs[e.uid]!;
        expect(e.maxHp, base.name).toBe(Math.round(base.maxHp * push.hp));
        expect(hits(d), base.name).toEqual(hits(base).map((n) => n + push.damage));
        if (base.summon) expect(d.summon!.unit.maxHp).toBe(Math.round(base.summon.unit.maxHp * push.hp));
      }
    }
  });
  test('Härtegrade kommen obendrauf', () => {
    const push = R.expeditionFoes[2]!.boss, step = R.difficultySteps.expedition, b = start('expedition', 2, 'boss', 5), base = enemyById[b.enemies[0]!.defId]!;
    expect(b.enemies[0]!.maxHp).toBe(Math.round(base.maxHp * push.hp * step.hp * step.boss));
    expect(hits(b.defs['e0']!)).toEqual(hits(base).map((n) => n + push.damage + step.damage + (step.hardDamage ?? 0) + (step.hardBossDamage ?? 0)));
  });
  test('der kurze Run kennt keinen Zuschlag', () => {
    for (const [act] of worlds.entries()) for (const type of ['battle', 'elite', 'boss'] as const) for (const e of start('kurz', act, type).enemies) expect(e.maxHp).toBe(enemyById[e.defId]!.maxHp);
  });
});

describe('Härtegrade je Modus', () => {
  const run = (mode: R.RunMode | undefined, difficulty: number) => R.newRun({ seed: 'grad', difficulty, ...(mode && { mode }) });

  test('im kurzen Run gelten die bisherigen Schritte und Texte', () => {
    expect(R.difficultySteps.kurz).toEqual({ hp: 1.1, rest: 0.25, damage: 1, price: 1.25, boss: 1.2 });
    expect(R.difficultyText('kurz')).toEqual(['Grundregeln', 'Gegner haben 10 % mehr LP', 'Lager heilen 25 % statt 35 %', 'Alle Angriffe machen 1 Schaden mehr', 'Karawanen verlangen ein Viertel mehr', 'Bosse haben weitere 20 % LP']);
  });
  test('die Expedition nennt genau die Zahlen, die in ihr gelten', () => {
    const s = R.difficultySteps.expedition, text = R.difficultyText('expedition'), pct = (n: number) => `${Math.round(n * 100)} %`;
    expect(text).toHaveLength(R.maxDifficulty.expedition + 1);
    expect(text[1]).toContain(pct(s.hp - 1));
    expect(text[2]).toContain(pct(s.rest));
    expect(text[3]).toContain(`${s.damage} Schaden`);
    expect(text[5]).toContain(pct(s.boss - 1));
  });
  test('Lager heilen je Modus und Grad so viel, wie der Text sagt', () => {
    expect([undefined, 'kurz', 'expedition'].map((m) => R.restPercent(run(m as R.RunMode | undefined, 1)))).toEqual([0.35, 0.35, 0.35]);
    expect([undefined, 'kurz', 'expedition'].map((m) => R.restPercent(run(m as R.RunMode | undefined, 2)))).toEqual([0.25, 0.25, R.difficultySteps.expedition.rest]);
  });
});

describe('Der Zuschlag steht im Handbuch', () => {
  test('je Welt eine Zeile mit genau den Zahlen, die gelten', () => {
    const lines = pushText();
    expect(lines).toHaveLength(worlds.length);
    worlds.forEach((w, i) => {
      const { foe, boss } = R.expeditionFoes[i]!, line = lines[i]!;
      expect(line.startsWith(w.name)).toBe(true);
      expect(line).toContain(`${Math.round((foe.hp - 1) * 100)} % LP`);
      expect(line).toContain(`+${foe.damage} Schaden`);
      if (boss.damage) expect(line).toContain(`Boss +${Math.round((boss.hp - 1) * 100)} % LP, +${boss.damage} Schaden`);
      else expect(line).toContain('Boss ohne Zuschlag');
    });
  });
});
