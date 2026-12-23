/** Run-Logik: Karte, Belohnungen, Lager, Karawane, Ereignisse. Rein und seriell speicherbar. */
import { heroById, startTeam } from '../content/heroes';
import { upgrades as allUpgrades, upgradeById } from '../content/upgrades';
import { relics as allRelics } from '../content/relics';
import { enemyById } from '../content/enemies';
import { worlds, type Tier } from '../content/worlds';
import { eventById, events, type Outcome } from '../content/events';
import { createBattle } from './battle';
import { generateMap, type RunMap } from './map';
import { hashSeed, pick, randInt, shuffle } from './rng';
import type { BattleState, EnemyDef, Move } from './types';

export const SAVE_VERSION = 1;
export const SKIP_WATER = 10;
export const MAX_DIFFICULTY = 5;

export type Boon = { kind: 'upgrade'; id: string } | { kind: 'vigor'; heroId: string; amount: number };

export interface Reward {
  title: string;
  water: number;
  boons: Boon[];
  relics: string[];
  boonTaken: boolean;
  relicTaken: boolean;
  /** Geht es danach in die nächste Welt? */
  boss: boolean;
  /** Stammt die Beute aus dem Üben am Lager? */
  camp?: boolean;
  /** Wie oft wurde schon neu ausgelegt? */
  rerolls?: number;
}

export type ShopItem = { price: number; sold: boolean } & ({ kind: 'relic'; id: string } | { kind: 'upgrade'; id: string } | { kind: 'heal'; amount: number });

export type Screen = 'map' | 'battle' | 'reward' | 'rest' | 'event' | 'shop' | 'interlude' | 'won' | 'lost';

export interface RunState {
  version: number;
  seed: string;
  rng: number;
  difficulty: number;
  act: number;
  map: RunMap;
  pos: string | null;
  /** Besuchte Orte der aktuellen Welt in Reihenfolge. */
  path: string[];
  screen: Screen;
  team: string[];
  hp: Record<string, number>;
  maxHp: Record<string, number>;
  upgrades: Record<string, 'a' | 'b'>;
  relics: string[];
  water: number;
  battle: BattleState | null;
  battleTier: Tier | null;
  fights: number;
  reward: Reward | null;
  shop: ShopItem[] | null;
  restUsed: string[];
  eventId: string | null;
  eventChoice: number | null;
  /** Noch offene Zusagen eines Ereignisses. */
  pending: Outcome | null;
  seenEvents: string[];
  stats: { battles: number; rounds: number; waterEarned: number; hpLost: number; energyByHero: Record<string, number>; usesBySkill: Record<string, number>; damageByHero: Record<string, number> };
}

export const difficultyText = [
  'Grundregeln',
  'Gegner haben 10 % mehr LP',
  'Lager heilen 25 % statt 35 %',
  'Alle Angriffe machen 1 Schaden mehr',
  'Karawanen verlangen ein Viertel mehr',
  'Bosse haben weitere 20 % LP',
];

export function newRun(opts: { seed: string; difficulty?: number; team?: string[] }): RunState {
  const team = opts.team ?? startTeam;
  const r: RunState = {
    version: SAVE_VERSION, seed: opts.seed, rng: hashSeed(opts.seed), difficulty: opts.difficulty ?? 0, act: 0,
    map: { layers: 0, cols: 0, nodes: [] }, pos: null, path: [], screen: 'map', team,
    hp: {}, maxHp: {}, upgrades: {}, relics: [], water: 30,
    battle: null, battleTier: null, fights: 0, reward: null, shop: null, restUsed: [], eventId: null, eventChoice: null, pending: null, seenEvents: [],
    stats: { battles: 0, rounds: 0, waterEarned: 0, hpLost: 0, energyByHero: {}, usesBySkill: {}, damageByHero: {} },
  };
  for (const id of team) r.hp[id] = r.maxHp[id] = heroById[id]!.maxHp;
  r.map = generateMap(r, worlds[0]!.layers);
  return r;
}

export const world = (r: RunState) => worlds[r.act]!;

export function availableNodes(r: RunState): string[] {
  if (r.pos === null) return r.map.nodes.filter((n) => n.layer === 0).map((n) => n.id);
  return r.map.nodes.find((n) => n.id === r.pos)?.next ?? [];
}

// ---------- Orte betreten ----------

export function enterNode(run: RunState, nodeId: string): RunState {
  if (run.screen !== 'map' || !availableNodes(run).includes(nodeId)) return run;
  const r = structuredClone(run);
  const node = r.map.nodes.find((n) => n.id === nodeId)!;
  r.pos = nodeId;
  r.path.push(nodeId);
  switch (node.type) {
    case 'battle':
      startBattle(r, r.act === 0 ? (r.fights < 2 ? 'easy' : 'normal') : node.layer < 2 ? 'easy' : 'normal');
      break;
    case 'elite':
      startBattle(r, 'elite');
      break;
    case 'boss':
      startBattle(r, 'boss');
      break;
    case 'rest':
      r.screen = 'rest';
      r.restUsed = [];
      break;
    case 'shop':
      r.screen = 'shop';
      r.shop = stockShop(r);
      break;
    case 'event': {
      const pool = events.filter((e) => (!e.world || e.world === world(r).id) && !r.seenEvents.includes(e.id));
      const ev = pick(r, pool.length ? pool : events.filter((e) => !e.world));
      r.eventId = ev.id;
      r.eventChoice = null;
      r.seenEvents.push(ev.id);
      r.screen = 'event';
      break;
    }
  }
  return r;
}

export const scaleEnemy = (id: string, difficulty: number): EnemyDef => scaleDef(enemyById[id]!, difficulty);

function scaleDef(d: EnemyDef, difficulty: number): EnemyDef {
  if (difficulty <= 0) return d;
  const factor = 1.1 * (difficulty >= 5 && d.tier === 'boss' ? 1.2 : 1);
  const extra = difficulty >= 3 ? 1 : 0;
  const up = (script?: Move[]) => script?.map((m) => (m.kind === 'attack' || m.kind === 'sweep' ? { ...m, damage: m.damage + extra } : m));
  const script2 = up(d.script2), scriptAlone = up(d.scriptAlone);
  return {
    ...d, maxHp: Math.round(d.maxHp * factor), script: up(d.script)!, ...(script2 && { script2 }), ...(scriptAlone && { scriptAlone }),
    ...(d.summon && { summon: { ...d.summon, unit: scaleDef(d.summon.unit, difficulty) } }),
    ...(d.oath?.call && { oath: { ...d.oath, call: scaleDef(d.oath.call, difficulty) } }),
  };
}

function startBattle(r: RunState, tier: Tier, fixed?: string[]): void {
  const ids = fixed ?? pick(r, world(r).encounters[tier]);
  const { state } = createBattle({
    seed: randInt(r, 2 ** 31),
    team: r.team,
    enemies: ids.map((id) => scaleEnemy(id, r.difficulty)),
    hp: r.hp,
    maxHp: r.maxHp,
    upgrades: r.upgrades,
    relics: r.relics,
    hazard: world(r).hazard,
  });
  r.fights += 1;
  r.battle = state;
  r.battleTier = tier;
  r.screen = 'battle';
}

// ---------- Kampfende und Beute ----------

export function finishBattle(run: RunState): RunState {
  if (run.screen !== 'battle' || !run.battle || run.battle.phase === 'player') return run;
  const r = structuredClone(run);
  const b = r.battle!;
  r.stats.battles += 1;
  r.stats.rounds += b.round;
  r.stats.hpLost += b.stats.hpLost;
  for (const key of ['energyByHero', 'usesBySkill', 'damageByHero'] as const) for (const [k, v] of Object.entries(b.stats[key])) r.stats[key][k] = (r.stats[key][k] ?? 0) + v;
  if (b.phase === 'lost') {
    r.screen = 'lost';
    return r;
  }
  for (const h of b.heroes) r.hp[h.uid] = Math.max(1, h.hp);
  if (r.relics.includes('tiefenflasche')) healAll(r, 3);
  const tier = r.battleTier!;
  r.battle = null;
  r.battleTier = null;
  if (tier === 'boss' && r.act === worlds.length - 1) {
    r.screen = 'won';
    return r;
  }
  const base = tier === 'boss' ? 60 : tier === 'elite' ? 38 : 18 + randInt(r, 8);
  const water = Math.round(base * (r.relics.includes('karawanenmarke') ? 4 / 3 : 1)) + (b.loot ?? 0);
  r.water += water;
  r.stats.waterEarned += water;
  const promised = r.pending;
  r.pending = null;
  const relicCount = tier === 'boss' ? 3 : tier === 'elite' ? 2 : promised?.relic ? 1 : 0;
  r.reward = { title: tier === 'boss' ? `${world(r).name} liegt hinter euch` : tier === 'elite' ? 'Schwerer Sieg' : 'Sieg', water, boons: offerBoons(r, 3), relics: offerRelics(r, relicCount), boonTaken: false, relicTaken: false, boss: tier === 'boss' };
  r.screen = 'reward';
  return r;
}

function healAll(r: RunState, amount: number): void {
  for (const id of r.team) r.hp[id] = Math.min(r.maxHp[id]!, r.hp[id]! + amount);
}

/** Drei Verbesserungen für drei verschiedene Fähigkeiten, möglichst von verschiedenen Helden. */
function offerBoons(r: RunState, n: number): Boon[] {
  const open = shuffle(r, r.team.flatMap((h) => heroById[h]!.skills.map((s) => ({ hero: h, skill: s.id }))).filter((x) => !r.upgrades[x.skill] && upgradeById[`${x.skill}_a`]));
  const picked: typeof open = [];
  for (const x of open) if (picked.length < n && !picked.some((p) => p.hero === x.hero)) picked.push(x);
  for (const x of open) if (picked.length < n && !picked.includes(x)) picked.push(x);
  const boons: Boon[] = picked.map((x) => ({ kind: 'upgrade', id: pick(r, allUpgrades.filter((u) => u.skillId === x.skill)).id }));
  for (const heroId of shuffle(r, r.team)) if (boons.length < n) boons.push({ kind: 'vigor', heroId, amount: 5 });
  return boons;
}

function offerRelics(r: RunState, n: number): string[] {
  return shuffle(r, allRelics.map((x) => x.id).filter((id) => !r.relics.includes(id))).slice(0, n);
}

function applyBoon(r: RunState, b: Boon): void {
  if (b.kind === 'upgrade') {
    const u = upgradeById[b.id]!;
    r.upgrades[u.skillId] = u.variant;
  } else {
    r.maxHp[b.heroId]! += b.amount;
    r.hp[b.heroId]! += b.amount;
  }
}

export function gainRelic(run: RunState, id: string): RunState {
  if (run.relics.includes(id)) return run;
  const r = structuredClone(run);
  addRelic(r, id);
  return r;
}

function addRelic(r: RunState, id: string): void {
  r.relics.push(id);
  if (id === 'grauer_stern') raiseMax(r, 4);
}

function raiseMax(r: RunState, amount: number): void {
  for (const h of r.team) {
    r.maxHp[h]! += amount;
    r.hp[h]! += amount;
  }
}

export function takeBoon(run: RunState, i: number): RunState {
  const b = run.reward?.boons[i];
  if (run.screen !== 'reward' || !b || run.reward!.boonTaken) return run;
  const r = structuredClone(run);
  applyBoon(r, b);
  r.reward!.boonTaken = true;
  return r;
}

/** Neu auslegen kostet Wasser und wird bei derselben Beute jedes Mal teurer. */
export const rerollCost = (r: RunState): number => 15 + 10 * (r.reward?.rerolls ?? 0);

export function reroll(run: RunState): RunState {
  const w = run.reward;
  if (run.screen !== 'reward' || !w || w.boonTaken || !w.boons.some((b) => b.kind === 'upgrade') || run.water < rerollCost(run)) return run;
  const key = (l: Boon[]) => l.map((b) => JSON.stringify(b)).sort().join();
  const r = structuredClone(run), old = key(w.boons);
  r.water -= rerollCost(run);
  // Ein paar Versuche, damit nie genau dasselbe noch einmal liegt.
  for (let i = 0; i < 12 && key(r.reward!.boons) === old; i++) r.reward!.boons = offerBoons(r, 3);
  r.reward!.rerolls = (w.rerolls ?? 0) + 1;
  return r;
}

export function takeRelic(run: RunState, i: number): RunState {
  const id = run.reward?.relics[i];
  if (run.screen !== 'reward' || !id || run.reward!.relicTaken) return run;
  const r = structuredClone(run);
  addRelic(r, id);
  r.reward!.relicTaken = true;
  return r;
}

export function leaveReward(run: RunState): RunState {
  if (run.screen !== 'reward' || !run.reward) return run;
  const r = structuredClone(run);
  const { boss, boons, boonTaken, camp } = r.reward!;
  if (boons.length > 0 && !boonTaken) r.water += SKIP_WATER;
  r.reward = null;
  if (boss) {
    r.act += 1;
    r.pos = null;
    r.path = [];
    r.map = generateMap(r, world(r).layers);
    for (const id of r.team) r.hp[id] = Math.min(r.maxHp[id]!, r.hp[id]! + Math.ceil(r.maxHp[id]! * 0.5));
    r.screen = 'interlude';
  } else r.screen = camp ? afterCamp(r) : 'map';
  return r;
}

export function leaveInterlude(run: RunState): RunState {
  return run.screen === 'interlude' ? { ...run, screen: 'map' } : run;
}

// ---------- Lager ----------

export const restPercent = (r: RunState): number => (r.difficulty >= 2 ? 0.25 : 0.35);

/** Mit dem Kursbuch führt jede der beiden Lageraktionen zurück ans Feuer, bis beide genutzt sind. */
const afterCamp = (r: RunState): Screen => (r.relics.includes('kursbuch') && r.restUsed.length < 2 ? 'rest' : 'map');

export function restHeal(run: RunState): RunState {
  if (run.screen !== 'rest' || run.restUsed.includes('heal')) return run;
  const r = structuredClone(run);
  for (const id of r.team) r.hp[id] = Math.min(r.maxHp[id]!, r.hp[id]! + Math.ceil(r.maxHp[id]! * restPercent(r)));
  r.restUsed.push('heal');
  r.screen = afterCamp(r);
  return r;
}

export function restTrain(run: RunState): RunState {
  if (run.screen !== 'rest' || run.restUsed.includes('train')) return run;
  const r = structuredClone(run);
  r.restUsed.push('train');
  r.reward = { title: 'Übung am Feuer', water: 0, boons: offerBoons(r, 3), relics: [], boonTaken: false, relicTaken: false, boss: false, camp: true };
  r.screen = 'reward';
  return r;
}

export function leaveRest(run: RunState): RunState {
  return run.screen === 'rest' ? { ...run, screen: 'map' } : run;
}

// ---------- Karawane ----------

function stockShop(r: RunState): ShopItem[] {
  const factor = r.difficulty >= 4 ? 1.25 : 1;
  const price = (n: number) => Math.round((n + randInt(r, 9) - 4) * factor);
  const items: ShopItem[] = offerRelics(r, 2).map((id) => ({ kind: 'relic', id, price: price(75), sold: false }));
  for (const b of offerBoons(r, 3)) if (b.kind === 'upgrade') items.push({ kind: 'upgrade', id: b.id, price: price(45), sold: false });
  items.push({ kind: 'heal', amount: 10, price: price(30), sold: false });
  return items;
}

export function buy(run: RunState, i: number): RunState {
  const item = run.shop?.[i];
  if (run.screen !== 'shop' || !item || item.sold || run.water < item.price) return run;
  const r = structuredClone(run);
  const it = r.shop![i]!;
  r.water -= it.price;
  it.sold = true;
  if (it.kind === 'relic') addRelic(r, it.id);
  else if (it.kind === 'upgrade') applyBoon(r, { kind: 'upgrade', id: it.id });
  else healAll(r, it.amount);
  return r;
}

export function leaveShop(run: RunState): RunState {
  return run.screen === 'shop' ? { ...run, screen: 'map', shop: null } : run;
}

// ---------- Ereignisse ----------

export function canChoose(r: RunState, i: number): boolean {
  const c = eventById[r.eventId ?? '']?.choices[i];
  return !!c && r.eventChoice === null && r.water + Math.min(0, c.outcome.water ?? 0) >= 0;
}

export function chooseEvent(run: RunState, i: number): RunState {
  if (run.screen !== 'event' || !canChoose(run, i)) return run;
  const r = structuredClone(run);
  const o = eventById[r.eventId!]!.choices[i]!.outcome;
  r.eventChoice = i;
  r.water += o.water ?? 0;
  if (o.hurt) for (const id of r.team) r.hp[id] = Math.max(1, r.hp[id]! - o.hurt);
  if (o.maxHp) raiseMax(r, o.maxHp);
  if (o.heal) healAll(r, o.heal);
  r.pending = o.relic || o.upgrade || o.fight ? o : null;
  return r;
}

/** Nach dem Lesen des Ausgangs: Kampf, Belohnung oder zurück zur Karte. */
export function leaveEvent(run: RunState): RunState {
  if (run.screen !== 'event' || run.eventChoice === null) return run;
  const r = structuredClone(run);
  const o = r.pending;
  r.eventId = null;
  r.eventChoice = null;
  if (o?.fight) {
    startBattle(r, 'normal', o.fight[0] === '@normal' ? undefined : o.fight);
    return r;
  }
  r.pending = null;
  if (o?.relic || o?.upgrade) {
    r.reward = { title: 'Gefunden', water: 0, boons: o.upgrade ? offerBoons(r, 3) : [], relics: o.relic ? offerRelics(r, 1) : [], boonTaken: false, relicTaken: false, boss: false };
    r.screen = 'reward';
  } else r.screen = 'map';
  return r;
}
