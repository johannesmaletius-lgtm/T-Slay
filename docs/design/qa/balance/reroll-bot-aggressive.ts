/** Einfache Spieler für Balance-Läufe. Kein Teil des Spiels. */
import { alive, endRound, legalTargets, skillInfo, useSkill } from '../../../../src/core/battle';
import { heroById } from '../../../../src/content/heroes';
import * as R from '../../../../src/core/run';
import type { Action, BattleState } from '../../../../src/core/types';

export type BotKind = 'klug' | 'mittel' | 'zufall';

export function actions(s: BattleState): Action[] {
  const out: Action[] = [];
  for (const h of alive(s.heroes)) for (const sk of heroById[h.defId]!.skills) {
    const info = skillInfo(s, sk.id);
    if (!info.ready || !info.affordable) continue;
    const t = legalTargets(s, sk.id);
    if (info.def.target === 'all-living-allies') { if (t.length) out.push({ actorId: h.uid, skillId: sk.id }); }
    else for (const targetId of t) out.push({ actorId: h.uid, skillId: sk.id, targetId });
  }
  return out;
}

function value(s: BattleState): number {
  if (s.phase === 'won') return 10_000 + s.heroes.reduce((a, h) => a + (h.hp > 0 ? h.hp : -20), 0) - s.round * 0.5;
  if (s.phase === 'lost') return -10_000;
  let v = 0;
  for (const h of s.heroes) v += h.hp > 0 ? h.hp + Math.min(8, h.hp) * 0.8 - h.wound * 2 - (h.jam ? 2 : 0) : -30;
  for (const e of alive(s.enemies)) v -= e.hp * 0.75 + e.block * 0.4 + 7 + e.strength * 3 - (e.marked ? 3 : 0);
  if (s.skills['sera_reserve']?.uses) v -= 5 * s.skills['sera_reserve'].uses;
  return v;
}

const key = (s: BattleState) => JSON.stringify([s.energy, s.heroes.map((h) => [h.hp, h.block, h.wound, h.jam]), s.enemies.map((e) => [e.hp, e.block, e.marked, e.intent]), s.skills]);

/** Strahlsuche über die Zugfolge einer Runde, bewertet nach der echten Gegnerphase. */
export function bestRound(s: BattleState, width: number): { end: BattleState; plan: Action[] } {
  let layer: { s: BattleState; plan: Action[] }[] = [{ s, plan: [] }];
  let best = { end: endRound(s).state, plan: [] as Action[] }, bestV = value(best.end);
  for (let depth = 0; depth < 8 && layer.length; depth++) {
    const seen = new Map<string, { s: BattleState; plan: Action[]; end: BattleState; v: number }>();
    for (const cur of layer) for (const a of actions(cur.s)) {
      const n = useSkill(cur.s, a).state;
      const k = key(n);
      if (seen.has(k)) continue;
      const end = n.phase === 'player' ? endRound(n).state : n;
      seen.set(k, { s: n, plan: [...cur.plan, a], end, v: value(end) });
    }
    const list = [...seen.values()].sort((a, b) => b.v - a.v).slice(0, width);
    if (list[0] && list[0].v > bestV) { best = list[0]; bestV = list[0].v; }
    layer = list.filter((x) => x.s.phase === 'player');
  }
  return best;
}

export function playBattle(s: BattleState, kind: BotKind, rnd: () => number): BattleState {
  let guard = 0;
  while (s.phase === 'player' && guard++ < 60) {
    if (kind === 'zufall') {
      for (let a = actions(s); a.length && s.phase === 'player'; a = actions(s)) s = useSkill(s, a[Math.floor(rnd() * a.length)]!).state;
      s = endRound(s).state;
    } else s = bestRound(s, kind === 'klug' ? 7 : 1).end;
  }
  if (s.phase === 'player') throw new Error('Kampf endet nicht: ' + s.enemies.map((e) => e.defId).join('+'));
  return s;
}

const rank: Record<string,number> = {
  nyra_cut_a: 5, nyra_trail_a: 5, veyr_fragment_a: 5, kael_breach_a: 4, kael_breach_b: 4,
  nyra_cut_b: 4, nyra_trail_b: 4, nyra_flurry_a: 4, nyra_flurry_b: 4, veyr_redirect_b: 4, 
  veyr_disrupt_a: 4, kael_bastion_a: 4, sera_clean_a: 3, sera_clean_b: 3, sera_pulse_a: 3, sera_pulse_b: 3,
  kael_cover_a: 3, kael_cover_b: 3, veyr_disrupt_b: 3, veyr_fragment_b: 3,
  veyr_redirect_a: 2, sera_reserve_a: 2, sera_reserve_b: 2, kael_bastion_b: 2,
};
const rankBoon = (b:R.Boon) => b.kind==='upgrade' ? (rank[b.id]||2) : 1;
export function playRun(seed: string, kind: BotKind, difficulty: number, onBattle?: (r: R.RunState, end: BattleState) => void, onStep?: (r: R.RunState) => void, rerollPolicy=false, reportRoll?: (cost:number) => void): R.RunState {
  let r = R.newRun({ seed, difficulty });
  let x = 1;
  const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
  const health = () => r.team.reduce((a, h) => a + r.hp[h]! / r.maxHp[h]!, 0) / r.team.length;
  const pick = (n: number) => Math.floor(rnd() * n);
  for (let guard = 0; guard < 400; guard++) {
    onStep?.(r);
    switch (r.screen) {
      case 'map': {
        const nodes = R.availableNodes(r).map((id) => r.map.nodes.find((n) => n.id === id)!);
        const score = (t: string) => ({ elite: health() > 0.75 ? 5 : -5, event: 3, rest: health() < 0.6 ? 6 : 2, shop: r.water > 70 ? 4 : 0, battle: 2, boss: 0 })[t] ?? 0;
        const n = kind === 'zufall' ? nodes[pick(nodes.length)]! : [...nodes].sort((a, b) => score(b.type) - score(a.type))[0]!;
        r = R.enterNode(r, n.id);
        break;
      }
      case 'battle': {
        const end = playBattle(r.battle!, kind, rnd);
        onBattle?.(r, end);
        r = R.finishBattle({ ...r, battle: end });
        break;
      }
      case 'reward':
        if (r.reward!.relics.length) r = R.takeRelic(r, pick(r.reward!.relics.length));
        if (r.reward!.boons.length) {
          if (rerollPolicy) for(let j=0;j<3;j++) {
            if (Math.max(...r.reward!.boons.map(rankBoon))>=4 || r.water-R.rerollCost(r)<30) break;
            const cost=R.rerollCost(r), changed=R.reroll(r);
            if (r===changed) break;
            r=changed;reportRoll?.(cost);
          }
          const ratings=r.reward!.boons.map(rankBoon);
          r=R.takeBoon(r,ratings.indexOf(Math.max(...ratings)));
        }
        r = R.leaveReward(r);
        break;
      case 'rest': {
        const n = health() < 0.7 ? R.restHeal(r) : R.restTrain(r);
        r = n === r ? R.leaveRest(r) : n;
        break;
      }
      case 'shop':
        r.shop!.forEach((_, i) => { if (r.shop![i]!.kind !== 'heal' || health() < 0.6) r = R.buy(r, i); });
        r = R.leaveShop(r);
        break;
      case 'event':
        r = R.canChoose(r, 0) && (health() > 0.5 || !R.canChoose(r, 1)) ? R.chooseEvent(r, 0) : R.chooseEvent(r, 1);
        r = R.leaveEvent(r);
        break;
      case 'interlude':
        r = R.leaveInterlude(r);
        break;
      default:
        return r;
    }
  }
  throw new Error('Run endet nicht');
}
