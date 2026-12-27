import { describe, expect, test } from 'vitest';
import { enemyById } from '../src/content/enemies';
import { heroById } from '../src/content/heroes';
import { createBattle, endRound, forecast, skillInfo, useSkill } from '../src/core/battle';
import * as R from '../src/core/run';
import type { RunState } from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState } from '../src/core/types';
import { dummy } from './util';

const team = ['kael', 'nyra', 'talia', 'ilyan'];
const hpTotal = (s: BattleState) => s.heroes.reduce((n, h) => n + h.hp, 0);
const mantle = 'talia_wurzelmantel';
const salve = 'talia_schutzsalbe';

describe('P28: Notkeim fängt den Treffer ab statt alte LP zu farmen', () => {
  const withAttack = (raw: number, hp = 10, relics: string[] = []) => {
    const s = createBattle({ seed: 7, team, enemies: [dummy({ script: [{ kind: 'attack', damage: raw }] })], hp: { nyra: hp }, relics }).state;
    s.enemies[0]!.intent = { kind: 'attack', damage: raw, targetId: 'nyra' };
    const cast = useSkill(s, { actorId: 'talia', skillId: mantle, targetId: 'nyra' });
    if (!cast.ok) throw new Error(cast.reason);
    return cast.state;
  };

  test.each([[6, 10, 1], [9, 10, 4], [12, 7, 4]] as const)('Angriff %i: nur tatsächlicher LP-Verlust zurück', (raw, hpAfter, heal) => {
    const s = withAttack(raw);
    expect(forecast(s).nyra!.hp).toBe(hpAfter);
    const end = endRound(s);
    expect(end.state.heroes.find((h) => h.uid === 'nyra')!.hp).toBe(hpAfter);
    expect(end.events.filter((e) => e.type === 'healed' && e.targetId === 'nyra')).toEqual([
      expect.objectContaining({ type: 'healed', amount: heal, hp: hpAfter }),
    ]);
  });

  test('Vollblock heilt nicht; ein tödlicher Treffer belebt nicht wieder', () => {
    const blocked = endRound(withAttack(5));
    expect(blocked.events.filter((e) => e.type === 'healed' && e.targetId === 'nyra')).toHaveLength(0);
    expect(blocked.state.heroes.find((h) => h.uid === 'nyra')!.hp).toBe(10);
    const lethal = endRound(withAttack(12, 3));
    expect(lethal.state.heroes.find((h) => h.uid === 'nyra')!.hp).toBe(0);
    const saved = endRound(withAttack(12, 3, ['letzter_atem']));
    expect(saved.state.heroes.find((h) => h.uid === 'nyra')!.hp).toBe(3);
    expect(saved.events.filter((e) => e.type === 'healed' && e.targetId === 'nyra')).toEqual([expect.objectContaining({ amount: 2 })]);
  });

  test.each([mantle, salve])('%s: 60 Runden gegen echten Wachposten dürfen alte LP nicht auffüllen', (skillId) => {
    for (const seed of [17, 42, 99, 2026, 9999]) {
      const hp = Object.fromEntries(team.map((id) => [id, Math.ceil(heroById[id]!.maxHp / 2)]));
      let s = createBattle({ seed, team, enemies: [enemyById.wachposten!], hp, upgrades: { [skillId]: 'b' }, ...(skillId === salve && { learned: [salve] }) }).state;
      const before = hpTotal(s);
      let casts = 0;
      for (let i = 0; i < 60; i++) {
        const it = s.enemies[0]!.intent;
        if (it?.kind === 'attack') {
          const info = skillInfo(s, skillId);
          if (info.ready && info.affordable) {
            const cast = useSkill(s, { actorId: 'talia', skillId, targetId: it.targetId });
            if (!cast.ok) throw new Error(cast.reason);
            s = cast.state;
            casts++;
          }
        }
        s = endRound(s).state;
      }
      expect(s.phase).toBe('player');
      expect(casts).toBe(30);
      expect(hpTotal(s)).toBe(before);
    }
  });
});

describe('P28: Vesha – Ablehnungswasser nur ohne Wahl', () => {
  const rewardRun = (extra?: number): RunState => {
    const r = R.newRun({ seed: 'vesha-wasser', mode: 'expedition' });
    return { ...r, contract: 'varr', screen: 'reward', reward: {
      title: 'Schwerer Sieg', water: 0, boons: [
        { kind: 'vigor', heroId: 'kael', amount: 3 },
        { kind: 'vigor', heroId: 'nyra', amount: 3 },
      ], relics: [], boonTaken: false, relicTaken: false, boss: false,
      ...(extra === undefined ? {} : { extra }),
    } };
  };

  test('erste von zwei Optionen wählen, speichern, laden und zweite ablehnen', () => {
    const r = rewardRun(1), first = R.takeBoon(r, 0);
    expect(first.reward!.extra).toBe(0);
    expect(first.reward!.boonTaken).toBe(false);
    expect(first.maxHp.kael).toBe(r.maxHp.kael! + 3);
    const loaded = loadRun(serializeRun(first))!;
    expect(loaded.reward!.extra).toBe(0);
    expect(R.skipBoonWater(loaded.reward!)).toBe(0);
    const left = R.leaveReward(loaded);
    expect(left.water).toBe(first.water);
    expect(R.leaveReward(left)).toBe(left);
  });

  test('alle ablehnen gibt einmal Wasser; beide wählen gibt keinen Ablehnungsbonus', () => {
    const r = rewardRun(1), none = R.leaveReward(r);
    expect(none.water).toBe(r.water + R.SKIP_WATER);
    expect(R.leaveReward(none)).toBe(none);
    const both = R.takeBoon(R.takeBoon(r, 0), 0);
    expect(both.reward!.boonTaken).toBe(true);
    expect(R.leaveReward(both).water).toBe(r.water);
  });

  test('normale Beute unverändert; freiwilliger Praxistausch gibt nie Wasser', () => {
    const r = rewardRun();
    expect(R.leaveReward(r).water).toBe(r.water + R.SKIP_WATER);
    expect(R.leaveReward(R.takeBoon(r, 0)).water).toBe(r.water);
    expect(R.skipBoonWater({ ...r.reward!, practiceSwap: true })).toBe(0);
    expect(R.skipBoonWater({ ...r.reward!, boons: [] })).toBe(0);
  });
});
