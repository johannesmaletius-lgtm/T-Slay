/** Einfache Spieler für Balance-Läufe. Kein Teil des Spiels. */
import { CORRODE, alive, endRound, itemTargets, legalTargets, openSluice, resolveSkill, setFacing, skillInfo, skillsOf, useItem, useSkill } from '../src/core/battle';
import { itemById } from '../src/content/items';
import * as R from '../src/core/run';
import type { Action, BattleState, EnemyDef, Flank } from '../src/core/types';

export type BotKind = 'klug' | 'mittel' | 'zufall';
/** Fähigkeit, Griff in den Beutel oder Schleuse. */
export type Step = Action | { item: number; targetId?: string } | { sluice: true };
export const applyStep = (s: BattleState, a: Step): BattleState => ('sluice' in a ? openSluice(s) : 'item' in a ? useItem(s, a.item, a.targetId) : useSkill(s, a)).state;

export function actions(s: BattleState): Step[] {
  const out: Step[] = openSluice(s).ok ? [{ sluice: true }] : [];
  if (s.itemRound !== s.round) s.items?.forEach((id, item) => { if (itemById[id]!.target === 'team') out.push({ item }); else for (const targetId of itemTargets(s, item)) out.push({ item, targetId }); });
  for (const h of alive(s.heroes)) for (const sk of skillsOf(s, h.defId)) {
    const info = skillInfo(s, sk.id);
    if (!info.ready || !info.affordable) continue;
    const t = legalTargets(s, sk.id);
    if (info.def.target === 'all-living-allies') { if (t.length) out.push({ actorId: h.uid, skillId: sk.id }); }
    else for (const targetId of t) out.push({ actorId: h.uid, skillId: sk.id, targetId });
  }
  return out;
}

/** Was nach dem ersten Fall noch kommt, zählt von Anfang an mit. Sonst ließe der Testspieler die erste Form lieber stehen. */
const ahead = (r: EnemyDef['rebirth'], maxHp: number): number => (r ? (maxHp * r.hp * 0.75) / 100 + r.strength * 3 + 12 + (r.cores ?? []).reduce((a, c) => a + c.maxHp * 0.75 + 10, 0) : 0);

/** Ätzung wirkt in den nächsten Runden weiter: 3, dann 2, dann 1. Ganz sicher ist das nicht, deshalb etwas weniger als voller Schaden. */
const pending = (n: number, hp: number): number => 0.6 * Math.min(hp, (n * (n + 1)) / 2);

function value(s: BattleState): number {
  if (s.phase === 'won') return 10_000 + s.heroes.reduce((a, h) => a + (h.hp > 0 ? h.hp : -20), 0) - s.round * 0.5 + (s.loot ?? 0) * 0.5 + (s.items?.length ?? 0) * 6;
  if (s.phase === 'lost') return -10_000;
  let v = (s.loot ?? 0) * 0.5 + (s.items?.length ?? 0) * 6 + (s.flags['vorahnung'] ?? 0) * 3 + (s.energy - s.maxEnergy) * 2.5 + (s.flags['salvage'] ?? 0) * 0.5;
  for (const h of s.heroes) v += h.hp > 0 ? h.hp + Math.min(8, h.hp) * 0.8 - h.wound * 2 - (h.jam ? 2 : 0) - (h.control ? 5 : 0) + (h.counter ? 2 : 0) + Math.min(6, h.block) * 0.3 : -30;
  for (const e of alive(s.enemies)) v -= e.hp * 0.75 + e.block * 0.4 + 7 + e.strength * 3 + (e.storedEnergy ?? 0) * 0.5 - (e.marked ? 3 : 0) + (e.reborn ? 0 : ahead(s.defs[e.uid]!.rebirth, e.maxHp)) - pending(s.flags[CORRODE + e.uid] ?? 0, e.hp);
  if (s.hypnosis) v -= s.hypnosis.damage * 0.5 + 4;
  // Was nur einmal je Kampf geht, soll nicht für Kleinigkeiten weg sein.
  for (const [id, x] of Object.entries(s.skills)) if (x.uses && resolveSkill(id, {})?.maxUsesPerBattle === 1) v -= 5 * x.uses;
  return v;
}

const key = (s: BattleState) => JSON.stringify([s.facing, s.turn, s.energy, s.items, s.itemRound, s.flags, s.hypnosis, s.heroes.map((h) => [h.hp, h.block, h.wound, h.jam, h.brace, h.counter, h.airborne, h.cloaked, h.control, h.lastStrike]), s.enemies.map((e) => [e.hp, e.block, e.marked, e.markedBy, e.intent, e.lastHitBy, e.reacted, e.hitBy, e.foreseen, e.airborne, e.control]), s.skills]);

interface Round { end: BattleState; plan: Step[]; turn?: Flank }

/** Die beste Runde. Ob sich die Schleuse lohnt, zeigt sich erst eine Runde später, deshalb schaut der Vergleich so weit voraus. */
export function bestRound(s: BattleState, width: number): Round {
  const dry = search(s, width), open = openSluice(s);
  if (!open.ok) return dry;
  const wet = search(open.state, width);
  const later = (x: Round) => value(x.end.phase === 'player' ? search(x.end, width).end : x.end);
  return later(wet) > later(dry) ? { ...wet, plan: [{ sluice: true }, ...wet.plan] } : dry;
}

/** Strahlsuche über die Zugfolge einer Runde, bewertet nach der echten Gegnerphase. `turn` ist der freie Blickwechsel vor dem ersten Zug. */
function search(s: BattleState, width: number): Round {
  type Line = { s: BattleState; plan: Step[]; turn?: Flank };
  let layer: Line[] = [{ s, plan: [] }];
  if (s.facing) {
    const turn = s.facing === 'left' ? 'right' : 'left', r = setFacing(s, turn);
    if (r.ok) layer.push({ s: r.state, plan: [], turn });
  }
  let best = layer.map((x) => ({ ...x, end: endRound(x.s).state })).sort((a, b) => value(b.end) - value(a.end))[0]!, bestV = value(best.end);
  for (let depth = 0; depth < 8 && layer.length; depth++) {
    const seen = new Map<string, Line & { end: BattleState; v: number }>();
    for (const cur of layer) for (const a of actions(cur.s)) {
      if ('sluice' in a) continue;
      const n = applyStep(cur.s, a);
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
      for (let a = actions(s); a.length && s.phase === 'player'; a = actions(s)) s = applyStep(s, a[Math.floor(rnd() * a.length)]!);
      s = endRound(s).state;
    } else s = bestRound(s, kind === 'klug' ? 7 : 1).end;
  }
  if (s.phase === 'player') throw new Error('Kampf endet nicht: ' + s.enemies.map((e) => e.defId).join('+'));
  return s;
}

export function playRun(seed: string, kind: BotKind, difficulty: number, onBattle?: (r: R.RunState, end: BattleState) => void, onStep?: (r: R.RunState) => void, contracts = false, mode?: R.RunMode, team?: string[], known = 0, coop = false): R.RunState {
  let r = R.newRun({ seed, difficulty, contracts, known, coop, ...(mode && { mode }), ...(team && { team }) });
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
        if (r.reward!.item) r = R.takeItem(r, 0);
        if (r.reward!.mods) r = R.takeMod(r, pick(r.reward!.mods.length));
        if (!r.reward!.practiceSwap) while (r.reward!.boons.length && !r.reward!.boonTaken) {
          // Nach der ersten von zwei Verbesserungen kann der Rest unmöglich sein, etwa die andere Fassung derselben Technik.
          if (r.reward!.boons.every((_, i) => R.takeBoon(r, i) === r)) break;
          r = R.takeBoon(r, pick(r.reward!.boons.length));
        }
        r = R.leaveReward(r);
        break;
      case 'rest': {
        const n = health() < 0.7 ? R.restHeal(r) : R.learnable(r).length && rnd() < 0.3 ? R.restRelearn(r) : R.restTrain(r);
        r = n === r ? R.leaveRest(r) : n;
        break;
      }
      case 'learn': {
        const l = R.learnable(r);
        r = l.length ? R.relearn(r, l[pick(l.length)]!) : R.cancelLearn(r);
        break;
      }
      case 'contract':
        r = R.chooseContract(r, [...r.offers!, null][pick(3)]!);
        break;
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
