/** Einfache Spieler für Balance-Läufe. Kein Teil des Spiels. */
import { alive, endRound, legalTargets, setFacing, skillInfo, useSkill } from '../src/core/battle';
import { heroById } from '../src/content/heroes';
import * as R from '../src/core/run';
import type { Action, BattleState, Flank } from '../src/core/types';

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
  if (s.phase === 'won') return 10_000 + s.heroes.reduce((a, h) => a + (h.hp > 0 ? h.hp : -20), 0) - s.round * 0.5 + (s.loot ?? 0) * 0.5;
  if (s.phase === 'lost') return -10_000;
  let v = (s.loot ?? 0) * 0.5;
  for (const h of s.heroes) v += h.hp > 0 ? h.hp + Math.min(8, h.hp) * 0.8 - h.wound * 2 - (h.jam ? 2 : 0) : -30;
  for (const e of alive(s.enemies)) v -= e.hp * 0.75 + e.block * 0.4 + 7 + e.strength * 3 - (e.marked ? 3 : 0);
  if (s.skills['sera_reserve']?.uses) v -= 5 * s.skills['sera_reserve'].uses;
  return v;
}

const key = (s: BattleState) => JSON.stringify([s.facing, s.turn, s.energy, s.heroes.map((h) => [h.hp, h.block, h.wound, h.jam]), s.enemies.map((e) => [e.hp, e.block, e.marked, e.intent, e.lastHitBy, e.reacted]), s.skills]);

/** Strahlsuche über die Zugfolge einer Runde, bewertet nach der echten Gegnerphase. `turn` ist der freie Blickwechsel vor dem ersten Zug. */
export function bestRound(s: BattleState, width: number): { end: BattleState; plan: Action[]; turn?: Flank } {
  type Line = { s: BattleState; plan: Action[]; turn?: Flank };
  let layer: Line[] = [{ s, plan: [] }];
  if (s.facing) {
    const turn = s.facing === 'left' ? 'right' : 'left', r = setFacing(s, turn);
    if (r.ok) layer.push({ s: r.state, plan: [], turn });
  }
  let best = layer.map((x) => ({ ...x, end: endRound(x.s).state })).sort((a, b) => value(b.end) - value(a.end))[0]!, bestV = value(best.end);
  for (let depth = 0; depth < 8 && layer.length; depth++) {
    const seen = new Map<string, Line & { end: BattleState; v: number }>();
    for (const cur of layer) for (const a of actions(cur.s)) {
      const n = useSkill(cur.s, a).state;
      const k = key(n);
      if (seen.has(k)) continue;
      const end = n.phase === 'player' ? endRound(n).state : n;
      seen.set(k, { ...cur, s: n, plan: [...cur.plan, a], end, v: value(end) });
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

export function playRun(seed: string, kind: BotKind, difficulty: number, onBattle?: (r: R.RunState, end: BattleState) => void, onStep?: (r: R.RunState) => void): R.RunState {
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
        if (r.reward!.boons.length) r = R.takeBoon(r, pick(r.reward!.boons.length));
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
