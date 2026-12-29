/** Run-Logik: Karte, Belohnungen, Lager, Karawane, Ereignisse. Rein und seriell speicherbar. */
import { heroById, heroes, loadout, ownerOf, skillById, startTeam } from '../content/heroes';
import { altById, alternatives } from '../content/alternatives';
import { contracts } from '../content/contracts';
import { BAG_SIZE, items } from '../content/items';
import { findOpen } from '../content/unlocks';
import { modById, mods as allMods } from '../content/mods';
import { questById, quests, type QuestDef } from '../content/quests';
import { upgrades as allUpgrades, upgradeById } from '../content/upgrades';
import { mastersFor } from '../content/masteries';
import { relics as allRelics } from '../content/relics';
import { enemyById } from '../content/enemies';
import { sectionNames, worlds, type Tier } from '../content/worlds';
import { eventById, events, type Outcome } from '../content/events';
import { createBattle, echoes, resolveSkill } from './battle';
import { generateExpedition, generateMap, sectionAt, type RunMap } from './map';
import { hashSeed, pick, randInt, shuffle } from './rng';
import type { BattleState, EnemyDef, Grade, MasterId, Move } from './types';

export const SAVE_VERSION = 1;
export const SKIP_WATER = 10;
export const SELL_ITEM = 12;
export const SELL_RELIC = 35;
export interface Push { hp: number; damage: number }
/**
 * Zuschlag auf Gegner in der Expedition, je Welt: LP-Faktor und Schaden je Angriff.
 * Der lange Weg macht das Team stärker als der kurze. Eliten zählen zu `foe`.
 */
export const expeditionFoes: { foe: Push; boss: Push }[] = [
  { foe: { hp: 1.05, damage: 1 }, boss: { hp: 1, damage: 0 } },
  { foe: { hp: 1.13, damage: 5 }, boss: { hp: 1.1, damage: 3 } },
  { foe: { hp: 1.24, damage: 7 }, boss: { hp: 1.15, damage: 6 } },
];
/**
 * Zuschlag auf alle Gegner, wenn ein Run zu zweit gespielt wird, je Welt. Kommt zu Expedition und Härtegrad dazu.
 * Der kurze Weg ist allein viel leichter, deshalb ist der Zuschlag dort größer.
 */
export const coopFoes: Record<RunMode, Push[]> = {
  kurz: [{ hp: 1.25, damage: 2 }, { hp: 1.25, damage: 3 }, { hp: 1.25, damage: 3 }],
  expedition: [{ hp: 1.15, damage: 2 }, { hp: 1.1, damage: 1 }, { hp: 1.08, damage: 1 }],
};
/** Beute in der Expedition. Sie hat fast doppelt so viele Kämpfe, deshalb ist jeder einzelne sparsamer. */
export const expeditionLoot = {
  /** Nur jeder wievielte normale Kampf bringt eine Verbesserung? */
  every: 2,
  /** Wasser als Karte, wenn nichts mehr zu verbessern ist. */
  spareWater: 25,
  /** Anteil am Wasser aus Kämpfen. */
  water: 0.6,
};

/** Bei `master` ist `id` die Technik. */
export type Boon = { kind: 'upgrade'; id: string } | { kind: 'master'; id: string; master: MasterId } | { kind: 'skill'; id: string } | { kind: 'vigor'; heroId: string; amount: number }
  | { kind: 'item'; id: string } | ({ kind: 'mod' } & Engraving) | { kind: 'water'; amount: number };
export interface Engraving { skillId: string; mod: string }

export interface Reward {
  title: string;
  water: number;
  boons: Boon[];
  relics: string[];
  boonTaken: boolean;
  relicTaken: boolean;
  /** Geht es danach in die nächste Welt? */
  boss: boolean;
  /** Freiwilliger Techniktausch an einem sonst beutefreien Expeditionssieg; kein Ablehnungswasser. */
  practiceSwap?: boolean;
  /** Stammt die Beute aus dem Üben am Lager? */
  camp?: boolean;
  /** Wie oft wurde schon neu ausgelegt? */
  rerolls?: number;
  /** Weitere Verbesserungen, die danach noch genommen werden dürfen. 0: die erste Bonuswahl ist bereits getroffen. */
  extra?: number;
  /** Etwas für den Beutel. */
  item?: string;
  /** Gravuren zur Wahl, wenn die Nebenaufgabe erfüllt ist. */
  mods?: Engraving[];
}

export type ShopItem = { price: number; sold: boolean } & ({ kind: 'relic'; id: string } | { kind: 'upgrade'; id: string } | { kind: 'master'; id: string; master: MasterId } | { kind: 'skill'; id: string } | { kind: 'item'; id: string } | { kind: 'heal'; amount: number });

export type Screen = 'map' | 'battle' | 'reward' | 'rest' | 'event' | 'shop' | 'interlude' | 'contract' | 'learn' | 'won' | 'lost';

/** `kurz` sind 23 Orte, `expedition` 39. */
export type RunMode = 'kurz' | 'expedition';

/** Mehr Wasser fangen Helden je Welt nicht auf. */
export const SALVAGE_WORLD = 9;

export interface RunState {
  version: number;
  /** Unverwechselbar je Run, hat mit den Würfeln nichts zu tun. Fehlt in Ständen vor P15. */
  id?: string;
  seed: string;
  /** Fehlt in Ständen vor P10, dann ist es ein kurzer Run. */
  mode?: RunMode;
  /** Ein gemeinsamer Run auf zwei Geräten, mit stärkeren Gegnern. */
  coop?: true;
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
  upgrades: Record<string, Grade>;
  relics: string[];
  /** Gelernte Fähigkeiten, je Platz höchstens eine. Fehlt in älteren Ständen. */
  learned?: string[];
  mods?: Record<string, string>;
  items?: string[];
  contract?: string | null;
  /** Angebotene Segnungen vor einer Welt. */
  offers?: string[];
  quest?: { id: string; n: number; done?: boolean };
  /** Boss dieser Welt, bei der Ankunft festgelegt. Fehlt in älteren Ständen. */
  bossEncounter?: string[];
  /** Von Helden aufgefangenes Wasser in dieser Welt, höchstens `SALVAGE_WORLD`. */
  salvaged?: number;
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
  /** Siege vor dem Aufbruch. Danach richtet sich, welche Funde es in diesem Run gibt. */
  known?: number;
  /** Nur Expedition: gewonnene normale Kämpfe. Daran hängt, wann es Verbesserungen gibt. */
  wins?: number;
  stats: { battles: number; rounds: number; waterEarned: number; hpLost: number; energyByHero: Record<string, number>; usesBySkill: Record<string, number>; damageByHero: Record<string, number> };
}

export interface DifficultySteps { hp: number; rest: number; damage: number; price: number; boss: number; hardDamage?: number; hardBossDamage?: number }
/** Was die Härtegrade 1 bis 5 der Reihe nach ändern. Der lange Weg verstärkt jeden Schritt, deshalb sind sie dort kleiner. */
export const difficultySteps: Record<RunMode, DifficultySteps> = {
  kurz: { hp: 1.1, rest: 0.25, damage: 1, price: 1.25, boss: 1.2 },
  expedition: { hp: 1.05, rest: 0.3, damage: 1, price: 1.25, boss: 1.1, hardDamage: 1, hardBossDamage: 1 },
};
/** Die Meistergrade 6 bis 10, nur in der Expedition. Jeder ist eine eigene Regel, keiner erhöht LP oder Schaden. */
export const maxDifficulty: Record<RunMode, number> = { kurz: 5, expedition: 10 };
export const masterSteps = { water: 25, block: 2, rest: 0.27, threshold: 2 };
/** Der erste Boss einer Expedition ist sonst auch ab Grad 3 kaum gefährlich. Gilt nur für seine eigenen Angriffe, nicht für Gerufene oder Schwellen. */
export const firstBoss = { grade: 3, damage: 1.35 };
export const isMaster = (r: { mode?: RunMode; difficulty: number }, grade: 6 | 7 | 8 | 9 | 10): boolean => r.mode === 'expedition' && r.difficulty >= grade;
const REST = 0.35, START_WATER = 30;
const stepsOf = (r: RunState): DifficultySteps => difficultySteps[r.mode ?? 'kurz'];

/** Eine Zeile je Härtegrad, mit den Zahlen des Modus. */
export function difficultyText(mode: RunMode): string[] {
  const s = difficultySteps[mode], m = masterSteps, pct = (n: number) => `${Math.round(n * 100)} %`;
  const all = [
    'Grundregeln',
    `Gegner haben ${pct(s.hp - 1)} mehr LP`,
    `Lager heilen ${pct(s.rest)} statt ${pct(REST)}`,
    `Alle Angriffe machen ${s.damage} Schaden mehr${mode === 'expedition' ? `, die Bosse in Mareen dazu ${pct(firstBoss.damage - 1)}` : ''}`,
    'Karawanen verlangen ein Viertel mehr',
    `Bosse haben weitere ${pct(s.boss - 1)} LP${s.hardDamage ? `, alle Angriffe +${s.hardDamage} Schaden, Bosse zusätzlich +${s.hardBossDamage ?? 0}` : ''}`,
    `Ihr startet mit ${m.water} statt ${START_WATER} Wasser`,
    `In Elitekämpfen beginnen Gegner mit ${m.block} Block mehr`,
    'In der Festung warten schwerere Gruppen',
    `Lager heilen nur noch ${pct(m.rest)}`,
    `Ladungen der Bosse brechen erst bei ${m.threshold} LP mehr`,
  ];
  return all.slice(0, maxDifficulty[mode] + 1);
}

/** Alles, was auf diesem Grad gilt. Grad 9 ersetzt die Lagerregel von Grad 2. */
export function difficultyRules(mode: RunMode, difficulty: number): string[] {
  const text = difficultyText(mode);
  return difficulty === 0 ? [text[0]!] : text.slice(1, difficulty + 1).filter((_, i) => !(i + 1 === 2 && difficulty >= 9));
}

/** Der Grad, den dieser Run freischaltet. Ein kurzer Run öffnet keine Meistergrade. */
export const unlockedBy = (r: RunState, unlocked: number): number | null => (r.screen === 'won' && r.difficulty >= unlocked && r.difficulty < maxDifficulty[r.mode ?? 'kurz'] ? r.difficulty + 1 : null);

/** Genau vier verschiedene Helden, auf Wunsch nur aus `open`. */
export const isTeam = (team: unknown, open: readonly string[] = heroes.map((h) => h.id)): team is string[] =>
  Array.isArray(team) && team.length === startTeam.length && new Set(team).size === team.length && team.every((id) => open.includes(id));

export function newRun(opts: { seed: string; id?: string; difficulty?: number; team?: string[]; contracts?: boolean; mode?: RunMode; known?: number; coop?: boolean }): RunState {
  const team = [...(opts.team ?? startTeam)];
  if (!isTeam(team)) throw new Error(`Kein gültiges Team: ${team}`);
  const r: RunState = {
    version: SAVE_VERSION, seed: opts.seed, rng: hashSeed(opts.seed), difficulty: opts.difficulty ?? 0, act: 0,
    map: { layers: 0, cols: 0, nodes: [] }, pos: null, path: [], screen: 'map', team,
    hp: {}, maxHp: {}, upgrades: {}, relics: [], learned: [], mods: {}, items: [], contract: null, water: isMaster({ ...opts, difficulty: opts.difficulty ?? 0 }, 6) ? masterSteps.water : START_WATER,
    battle: null, battleTier: null, fights: 0, reward: null, shop: null, restUsed: [], eventId: null, eventChoice: null, pending: null, seenEvents: [],
    stats: { battles: 0, rounds: 0, waterEarned: 0, hpLost: 0, energyByHero: {}, usesBySkill: {}, damageByHero: {} },
  };
  for (const id of team) r.hp[id] = r.maxHp[id] = heroById[id]!.maxHp;
  if (opts.mode) r.mode = opts.mode;
  if (opts.id) r.id = opts.id;
  if (opts.known) r.known = opts.known;
  if (opts.coop) r.coop = true;
  drawMap(r);
  r.quest = { id: pick(r, questPool(r)).id, n: 0 };
  chooseBoss(r);
  // Segnungen bekommt erst, wer die Grundregeln kennt.
  if (opts.contracts) offerContracts(r);
  return r;
}

export const world = (r: RunState) => worlds[r.act]!;
/** Bei Bossbeute zählt der heutige Name der Welt, nicht der aus einem alten Spielstand. */
export const rewardTitle = (r: RunState): string => (r.reward?.boss ? `${world(r).name} liegt hinter euch` : r.reward?.title ?? '');

/** Wer am Ende dieser Welt wartet. */
export const bossOf = (r: RunState): string[] => r.bossEncounter ?? world(r).encounters.boss[0]!;

/** Eigener Würfel aus dem Seed, damit Karte, Beute und Kämpfe davon unberührt bleiben. */
function chooseBoss(r: RunState): void {
  r.bossEncounter = pick({ rng: hashSeed(`${r.seed}/boss/${r.act}`) }, world(r).encounters.boss);
}

/** Karte einer Expedition. Eigener Würfel aus dem Seed: Der Weg durch eine Welt ändert die nächste nicht. */
export const expeditionMap = (seed: string, act: number): RunMap => generateExpedition({ rng: hashSeed(`${seed}/expedition/${act}`) }, worlds[act]!.expedition);

function drawMap(r: RunState): void {
  r.map = r.mode === 'expedition' ? expeditionMap(r.seed, r.act) : generateMap(r, world(r).layers);
}

export interface Progress { done: number; total: number; section: number; sections: { name: string; from: number; to: number }[] }

/** Wo die Gruppe in dieser Welt steht. Kurze Runs haben keine Abschnitte. */
export function progress(r: RunState): Progress | null {
  const s = r.map.sections;
  if (!s) return null;
  const done = r.pos === null ? 0 : r.map.nodes.find((n) => n.id === r.pos)!.layer + 1, total = r.map.layers + 1;
  let from = 0;
  const sections = s.map((n, i) => ({ name: sectionNames[i]!, from, to: (from = i === s.length - 1 ? total : from + n + 1) }));
  return { done, total, section: sectionAt(s, done), sections };
}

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
      startBattle(r, laterSets(r) ? 'normal' : r.act === 0 ? (r.fights < 2 ? 'easy' : 'normal') : node.layer < 2 ? 'easy' : 'normal');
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

/** `tough` ist ein weiterer LP-Faktor, etwa aus einer Segnung, `more` zusätzlicher Schaden je Angriff. */
export const scaleEnemy = (id: string, difficulty: number, tough = 1, more = 0, step = difficultySteps.kurz): EnemyDef => scaleDef(enemyById[id]!, difficulty, tough, more, step);

/** Dieselbe Änderung an jedem Zug, in welchem Muster er auch steht. */
const eachMove = (d: EnemyDef, change: (m: Move) => Move): EnemyDef => ({ ...d, script: d.script.map(change), ...(d.script2 && { script2: d.script2.map(change) }), ...(d.scriptAlone && { scriptAlone: d.scriptAlone.map(change) }), ...(d.rebirth && { rebirth: { ...d.rebirth, script: d.rebirth.script.map(change) } }) });

function scaleDef(d: EnemyDef, difficulty: number, tough: number, more: number, step: DifficultySteps): EnemyDef {
  if (difficulty <= 0 && tough === 1 && more === 0) return d;
  const factor = tough * (difficulty >= 1 ? step.hp : 1) * (difficulty >= 5 && d.tier === 'boss' ? step.boss : 1);
  const extra = more + (difficulty >= 3 ? step.damage : 0) + (difficulty >= 5 ? (step.hardDamage ?? 0) + (d.tier === 'boss' ? (step.hardBossDamage ?? 0) : 0) : 0);
  const harder = (m: Move): Move => (m.kind === 'attack' || m.kind === 'sweep' ? { ...m, damage: m.damage + extra } : m.kind === 'hypnosis' ? { ...m, instead: m.instead + extra, more: (m.more ?? 0) + extra } : m);
  return {
    ...eachMove(d, harder), maxHp: Math.round(d.maxHp * factor),
    ...(d.summon && { summon: { ...d.summon, unit: scaleDef(d.summon.unit, difficulty, tough, more, step) } }),
    ...(d.oath?.call && { oath: { ...d.oath, call: scaleDef(d.oath.call, difficulty, tough, more, step) } }),
  };
}

/** Gruppen der Expedition ab dem zweiten Abschnitt. */
function laterSets(r: RunState): string[][] | null {
  const p = progress(r);
  return p && p.section > 0 ? world(r).expedition[p.section === 1 ? 'mid' : isMaster(r, 8) ? 'hard' : 'late'] : null;
}

/** Gruppen für einen normalen Kampf, bei dem der Abschnitt nichts Eigenes vorgibt. */
const normalSets = (r: RunState, tier: Tier): string[][] => {
  const { expedition, encounters } = world(r);
  if (tier === 'elite' && laterSets(r)) return [...encounters.elite, ...expedition.elite];
  return (tier === 'normal' && r.mode === 'expedition' ? expedition.early : undefined) ?? encounters[tier];
};

/** Eigener Würfel je Abschnitt: jede Ebene bekommt eine andere Gruppe, so wiederholt sich keine. */
function sectionSet(r: RunState): string[] | undefined {
  const sets = laterSets(r), p = progress(r);
  if (!sets || !p) return undefined;
  const layer = r.map.nodes.find((n) => n.id === r.pos)!.layer;
  return shuffle({ rng: hashSeed(`${r.seed}/kampf/${r.act}/${p.section}`) }, sets)[(layer - p.sections[p.section]!.from) % sets.length];
}

/** Gegner, wie sie in diesem Run wirklich antreten. */
function fightDefs(r: RunState, ids: string[], tier: Tier): EnemyDef[] {
  const push = r.mode === 'expedition' ? expeditionFoes[r.act]![tier === 'boss' ? 'boss' : 'foe'] : { hp: 1, damage: 0 };
  const duo = r.coop ? coopFoes[r.mode ?? 'kurz'][r.act]! : { hp: 1, damage: 0 };
  return ids.map((id) => {
    let d = scaleEnemy(id, r.difficulty, push.hp * duo.hp * (r.contract === 'varr' ? 1.08 : 1), push.damage + duo.damage, stepsOf(r));
    if (tier === 'boss' && r.act === 0 && r.mode === 'expedition' && r.difficulty >= firstBoss.grade) d = eachMove(d, (m) => (m.kind === 'attack' || m.kind === 'sweep' ? { ...m, damage: Math.round(m.damage * firstBoss.damage) } : m));
    if (tier === 'elite' && isMaster(r, 7)) return { ...d, startBlock: (d.startBlock ?? 0) + masterSteps.block };
    if (tier === 'boss' && r.relics.includes('jagdhorn')) d = { ...d, maxHp: Math.round(d.maxHp * 0.9) };
    return tier === 'boss' && isMaster(r, 10) ? eachMove(d, (m) => (m.kind === 'charge' ? { ...m, threshold: m.threshold + masterSteps.threshold } : m)) : d;
  });
}

function startBattle(r: RunState, tier: Tier, fixed?: string[]): void {
  // Auch vor einem Boss wird gewürfelt, sonst liefe der Run danach mit anderen Zahlen weiter als bisher.
  const rolled = fixed ?? (tier === 'normal' ? sectionSet(r) : undefined) ?? pick(r, normalSets(r, tier)), ids = tier === 'boss' ? bossOf(r) : rolled;
  const { state } = createBattle({
    seed: randInt(r, 2 ** 31),
    team: r.team,
    enemies: fightDefs(r, ids, tier),
    hp: r.hp,
    maxHp: r.maxHp,
    upgrades: r.upgrades,
    relics: r.relics,
    hazard: world(r).hazard,
    learned: r.learned ?? [],
    mods: r.mods ?? {},
    items: r.items ?? [],
    start: { energy: r.contract === 'ozai' ? 1 : 0, block: r.contract === 'collas' ? 4 : 0 },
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
  // Wer den Kampf überlebt, behält die tatsächlichen LP. Gefallene stehen erst danach mit einem kleinen Notvorrat auf.
  for (const h of b.heroes) r.hp[h.uid] = h.hp > 0 ? h.hp : Math.max(1, Math.ceil(h.maxHp * 0.15));
  if (b.items) r.items = b.items;
  if (r.relics.includes('tiefenflasche')) healAll(r, 3);
  const tier = r.battleTier!;
  r.battle = null;
  r.battleTier = null;
  if (tier === 'boss' && r.act === worlds.length - 1) {
    r.screen = 'won';
    return r;
  }
  const base = tier === 'boss' ? 60 : tier === 'elite' ? 38 : 18 + randInt(r, 8);
  const long = r.mode === 'expedition';
  const salvage = Math.min(b.flags['salvage'] ?? 0, SALVAGE_WORLD - (r.salvaged ?? 0));
  if (salvage > 0) r.salvaged = (r.salvaged ?? 0) + salvage;
  const water = salvage + Math.round(base * (long ? expeditionLoot.water : 1) * (r.relics.includes('karawanenmarke') ? 4 / 3 : 1)) + (b.loot ?? 0)
    + (r.relics.includes('tropfenfaenger') && b.heroes.every((h) => h.hp > 0) ? 6 : 0) + (r.contract !== 'drakaren' ? 0 : tier === 'elite' ? 15 : tier === 'boss' ? 0 : -5);
  r.water += water;
  r.stats.waterEarned += water;
  const promised = r.pending;
  r.pending = null;
  const relicCount = tier === 'boss' ? 3 : tier === 'elite' ? 2 : promised?.relic ? 1 : 0;
  const normal = tier !== 'elite' && tier !== 'boss';
  const practiceSwap = normal && long && !upgradeNext(r);
  const boons = practiceSwap ? offerPracticeSwaps(r) : !normal || upgradeNext(r) ? offerBoons(r, 3, tier === 'elite', !normal) : [];
  if (long && normal) r.wins = (r.wins ?? 0) + 1;
  r.reward = { title: tier === 'boss' ? `${world(r).name} liegt hinter euch` : tier === 'elite' ? 'Schwerer Sieg' : 'Sieg', water, boons, ...(practiceSwap ? { practiceSwap: true } : {}), relics: offerRelics(r, relicCount), boonTaken: false, relicTaken: false, boss: tier === 'boss' };
  if (tier === 'elite') {
    r.reward.item = pick(r, openItems(r).filter((x) => !r.items?.includes(x.id))).id;
    if (r.contract === 'varr') r.reward.extra = 1;
  }
  if (advanceQuest(r, b, tier)) r.reward.mods = offerMods(r, 3, boons.flatMap((x) => x.kind === 'mod' ? [x.skillId] : x.kind === 'skill' ? [swapPreview(r, x.id)!.off] : []));
  r.screen = 'reward';
  return r;
}

/** Bringt der nächste normale Kampf eine Verbesserung? */
export const upgradeNext = (r: RunState): boolean => r.mode !== 'expedition' || (r.wins ?? 0) % expeditionLoot.every === 0;

function healAll(r: RunState, amount: number): void {
  for (const id of r.team) r.hp[id] = Math.min(r.maxHp[id]!, r.hp[id]! + amount);
}

/** Aufgaben, die dieses Team mit seinen jetzigen Fähigkeiten erfüllen kann. */
export const questPool = (r: RunState): QuestDef[] =>
  quests.filter((q) => q.id !== 'alle_vier' || r.team.every((h) => skillsOfHero(r, h).some((s) => s.effects.some((e) => e.type === 'damage'))));

/** Zählt die Nebenaufgabe weiter und meldet, ob sie gerade erfüllt wurde. */
function advanceQuest(r: RunState, b: BattleState, tier: Tier): boolean {
  const q = r.quest, def = questById[q?.id ?? ''];
  if (!q || !def || q.done || !def.counts(b, tier, r.water)) return false;
  q.n += 1;
  if (q.n < def.goal) return false;
  q.done = true;
  return true;
}

/** Die ausgerüsteten Fähigkeiten eines Helden im Run. */
export const skillsOfHero = (r: RunState, heroId: string) => loadout(heroId, r.learned);

/** Nachhall braucht mindestens zwei Einsätze je Kampf. Es zählt die gelernte Fassung. */
export const canEcho = (r: RunState, skillId: string): boolean => {
  const def = resolveSkill(skillId, r.upgrades)!;
  return (def.maxUsesPerBattle ?? 2) > 1 && echoes(def);
};

/** Billiger werden kann nur, was etwas kostet. Der Gegenimpuls bleibt immer bei vier. */
const canLighten = (r: RunState, skillId: string): boolean => {
  const def = resolveSkill(skillId, r.upgrades)!;
  return def.cost > 0 && !def.effects.some((fx) => fx.type === 'reflectIntent');
};

/** Bringt diese Gravur der Technik etwas? */
function modFits(r: RunState, skillId: string, mod: string): boolean {
  const def = resolveSkill(skillId, r.upgrades)!, foe = def.target.includes('enemy'), hits = def.effects.some((fx) => fx.type === 'damage' && fx.to !== 'all-enemies');
  switch (mod) {
    case 'nachhall': return canEcho(r, skillId);
    case 'leicht': return canLighten(r, skillId);
    case 'zuender': return hits;
    case 'riss': return foe && hits;
    case 'kennung': return foe && !def.effects.some((fx) => fx.type === 'status');
    default: return true;
  }
}

/** `taken` liegt schon als Karte aus. */
function offerMods(r: RunState, n: number, taken: string[] = []): Engraving[] {
  const open = shuffle(r, r.team.flatMap((h) => skillsOfHero(r, h)).filter((s) => !r.mods?.[s.id] && !taken.includes(s.id)));
  return open.slice(0, n).map((s) => ({ skillId: s.id, mod: pick(r, allMods.filter((m) => findOpen(m.id, r.known ?? 0) && modFits(r, s.id, m.id))).id }));
}

/** Was ein Tausch bewirkt: `off` liegt gerade im Platz, `on` kommt hinein. `back` heißt zurück zur Starttechnik. */
export function swapPreview(r: RunState, id: string): { off: string; on: string; back: boolean } | null {
  const a = altById[id];
  if (!a || !r.team.includes(a.hero)) return null;
  const off = r.learned?.find((x) => altById[x]?.replaces === a.replaces) ?? a.replaces;
  return { off, on: off === id ? a.replaces : id, back: off === id };
}
/** Beute und Markt bieten nur Neues an. Zurücktauschen geht am Lager. */
export const canLearn = (r: RunState, id: string): boolean => swapPreview(r, id)?.back === false;
/** Was dieser Run noch lernen kann. */
export const learnable = (r: RunState): string[] => alternatives.filter((a) => canLearn(r, a.id)).map((a) => a.id);

/** Tauscht eine Fähigkeit in ihren Platz oder zurück. Je Platz bleibt eine, Verbesserung und Gravur der abgelegten entfallen. */
function swapSkill(r: RunState, id: string): void {
  const swap = swapPreview(r, id);
  if (!swap) return;
  const others = (r.learned ?? []).filter((x) => x !== swap.off);
  r.learned = swap.back ? others : [...others, id];
  delete r.upgrades[swap.off];
  if (r.mods) delete r.mods[swap.off];
}

const signatures: Record<string, string> = { kael: 'kael_schildtausch', nyra: 'nyra_sandlaeuferin', veyr: 'veyr_vorahnung', sera: 'sera_stromernte', ilyan: 'ilyan_rueckenwand', rask: 'rask_nietenstoss', talia: 'talia_schutzsalbe', zahir: 'zahir_keilruf', orven: 'orven_kran', jarek: 'jarek_duell', miren: 'miren_splitter', neris: 'neris_spule' };
/** Unabhängiger RNG: optionale Beute verändert keine andere Auslage. */
function offerPracticeSwaps(r: RunState): Boon[] {
  const won = r.wins ?? 0, stage = Math.floor(won / 2), pool = learnable(r);
  const heroes = shuffle({ rng: hashSeed(`${r.seed}/swap-hero`) }, r.team);
  const order = stage < 2 ? [...heroes.slice(2 * stage, 2 * stage + 2), ...heroes.filter((_, i) => i < 2 * stage || i >= 2 * stage + 2)] : shuffle({ rng: hashSeed(`${r.seed}/swap-hero/${r.act}/${won}`) }, r.team);
  const rng = { rng: hashSeed(`${r.seed}/swap/${r.act}/${won}`) };
  const result: Boon[] = [];
  for (const h of order) {
    const options = shuffle(rng, pool.filter((id) => altById[id]!.hero === h));
    const clean = options.filter((id) => { const off = swapPreview(r, id)!.off; return !r.upgrades[off] && !r.mods?.[off]; });
    const list = clean.length ? clean : options;
    const chosen = stage < 2 && list.includes(signatures[h]!) ? signatures[h] : list[0];
    if (chosen) result.push({ kind: 'skill', id: chosen });
    if (result.length === 2) break;
  }
  return result;
}

// ---------- Meisterungen ----------

/** Meisterungen gibt es ab der zweiten Welt. */
const MASTER_ACT = 1;
/** Die zwei Meisterungen dieser verbesserten Fassung. */
export const masterOptions = (skillId: string, variant: 'a' | 'b'): MasterId[] => mastersFor(skillById[skillId]!, resolveSkill(skillId, { [skillId]: variant })!, ownerOf[skillId]!);
export const isMastered = (r: RunState, skillId: string): boolean => !!r.upgrades[skillId]?.includes('+');
/** Nur Verbessertes lässt sich meistern, und jede Technik nur einmal. */
export const canMaster = (r: RunState, skillId: string, id: MasterId): boolean => {
  const g = r.upgrades[skillId];
  return (g === 'a' || g === 'b') && equipped(r, skillId) && masterOptions(skillId, g).includes(id);
};

/** Paare zur Wahl: je Technik beide Meisterungen. Ein eigener Würfel lässt die übrige Beute, wie sie ist. */
function offerMasters(r: RunState, n: number): Boon[][] {
  if (r.act < MASTER_ACT) return [];
  const open = r.team.flatMap((h) => skillsOfHero(r, h).map((s) => s.id)).filter((id) => r.upgrades[id] && !isMastered(r, id));
  return shuffle({ rng: hashSeed(`${r.seed}/meister/${r.act}/${r.pos}/${r.rng}`) }, open).slice(0, n)
    .map((id) => masterOptions(id, r.upgrades[id] as 'a' | 'b').map((master): Boon => ({ kind: 'master', id, master })));
}

/**
 * Drei Verbesserungen für drei verschiedene Fähigkeiten, möglichst von verschiedenen Helden. `skill` legt zuletzt eine lernbare Fähigkeit dazu,
 * `master` tauscht eine Verbesserung gegen ein Paar Meisterungen, und noch eine, wenn sonst Plätze leer blieben.
 */
function offerBoons(r: RunState, count: number, skill = false, master = false): Boon[] {
  const pairs = master ? offerMasters(r, 2) : [];
  const fresh = skill ? shuffle(r, learnable(r)).slice(0, 1) : [];
  let n = count - fresh.length - Math.min(1, pairs.length);
  const open = shuffle(r, r.team.flatMap((h) => skillsOfHero(r, h).map((s) => ({ hero: h, skill: s.id }))).filter((x) => !r.upgrades[x.skill] && upgradeById[`${x.skill}_a`]));
  const picked: typeof open = [];
  for (const x of open) if (picked.length < n && !picked.some((p) => p.hero === x.hero)) picked.push(x);
  for (const x of open) if (picked.length < n && !picked.includes(x)) picked.push(x);
  const second = pairs.length > 1 && picked.length < n;
  if (second) n -= 1;
  const boons: Boon[] = picked.map((x) => ({ kind: 'upgrade', id: pick(r, allUpgrades.filter((u) => u.skillId === x.skill)).id }));
  if (r.mode === 'expedition') boons.push(...spareBoons(r, skill).slice(0, n - boons.length));
  else for (const heroId of shuffle(r, r.team)) if (boons.length < n) boons.push({ kind: 'vigor', heroId, amount: 5 });
  return [...boons, ...pairs.slice(0, second ? 2 : 1).flat(), ...fresh.map((id): Boon => ({ kind: 'skill', id }))];
}

/** Füllt in der Expedition leere Plätze, wenn kaum noch etwas zu verbessern ist. Eliten haben schon einen Gegenstand dabei. */
function spareBoons(r: RunState, elite: boolean): Boon[] {
  const item = !elite && !bagFull(r) ? [pick(r, openItems(r).filter((x) => !r.items?.includes(x.id)))] : [];
  return shuffle<Boon>(r, [...item.map((x): Boon => ({ kind: 'item', id: x.id })), ...offerMods(r, 1).map((m): Boon => ({ kind: 'mod', ...m })), { kind: 'water', amount: expeditionLoot.spareWater }]);
}

const openItems = (r: RunState) => items.filter((x) => findOpen(x.id, r.known ?? 0));

/** Grünspan nützt nur einem Team, das ätzt. */
const canCorrode = (r: RunState): boolean => r.relics.includes('saeurephiole') || r.team.some((h) => skillsOfHero(r, h).some((x) => resolveSkill(x.id, r.upgrades)!.effects.some((fx) => fx.type === 'corrode')));

function offerRelics(r: RunState, n: number): string[] {
  return shuffle(r, allRelics.map((x) => x.id).filter((id) => !r.relics.includes(id) && findOpen(id, r.known ?? 0) && (id !== 'gruenspan' || canCorrode(r)))).slice(0, n);
}

function applyBoon(r: RunState, b: Boon): void {
  if (b.kind === 'upgrade') {
    const u = upgradeById[b.id]!;
    r.upgrades[u.skillId] = u.variant;
  } else if (b.kind === 'master') r.upgrades[b.id] = `${r.upgrades[b.id] as 'a' | 'b'}+${b.master}`;
  else if (b.kind === 'skill') swapSkill(r, b.id);
  else if (b.kind === 'item') (r.items ??= []).push(b.id);
  else if (b.kind === 'mod') (r.mods ??= {})[b.skillId] = b.mod;
  else if (b.kind === 'water') r.water += b.amount;
  else {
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
    r.hp[h] = Math.min(r.maxHp[h]!, Math.max(1, r.hp[h]! + amount));
  }
}

/** Ist diese Fähigkeit gerade dabei? Nach einem Tausch hätten Verbesserung und Gravur der abgelegten keine Wirkung. */
export const equipped = (r: RunState, skillId: string): boolean => r.team.some((h) => skillsOfHero(r, h).some((s) => s.id === skillId));
/** Wirkt diese Verbesserung noch? Je Fähigkeit gilt nur eine, eine zweite hätte keinen oder den falschen Effekt. */
export const canUpgrade = (r: RunState, upgradeId: string): boolean => { const { skillId } = upgradeById[upgradeId]!; return equipped(r, skillId) && !r.upgrades[skillId]; };
/** Wirkt diese Gravur? */
export const canEngrave = (r: RunState, m: Engraving): boolean =>
  !!modById[m.mod] && equipped(r, m.skillId) && !r.mods?.[m.skillId] && modFits(r, m.skillId, m.mod);

export function takeBoon(run: RunState, i: number): RunState {
  const b = run.reward?.boons[i];
  if (run.screen !== 'reward' || !b || run.reward!.boonTaken || (b.kind === 'item' && bagFull(run))) return run;
  if ((b.kind === 'upgrade' && !canUpgrade(run, b.id)) || (b.kind === 'master' && !canMaster(run, b.id, b.master)) || (b.kind === 'mod' && !canEngrave(run, b)) || (b.kind === 'skill' && !canLearn(run, b.id))) return run;
  const r = structuredClone(run);
  applyBoon(r, b);
  const w = r.reward!;
  // Mit einer Meisterung ist auch ihr Gegenstück vergeben.
  const left = w.boons.filter((x, j) => j !== i && !(b.kind === 'master' && x.kind === 'master' && x.id === b.id));
  if (w.extra && left.length) {
    w.extra -= 1;
    w.boons = left;
  } else w.boonTaken = true;
  return r;
}

export const bagSize = (r: Pick<RunState, 'relics'>): number => BAG_SIZE + (r.relics.includes('schlaufe') ? 1 : 0);
export const bagFull = (r: RunState): boolean => (r.items?.length ?? 0) >= bagSize(r);

/** Nimmt den Gegenstand aus der Beute. Bei vollem Beutel nur im Tausch gegen `replace`. */
export function takeItem(run: RunState, replace?: number): RunState {
  const id = run.reward?.item;
  if (run.screen !== 'reward' || !id || (bagFull(run) && !run.items?.[replace ?? -1])) return run;
  const r = structuredClone(run), bag = (r.items ??= []);
  if (bagFull(run)) bag.splice(replace!, 1, id);
  else bag.push(id);
  delete r.reward!.item;
  return r;
}

export function skipItem(run: RunState): RunState {
  if (run.screen !== 'reward' || !run.reward?.item) return run;
  const r = structuredClone(run);
  delete r.reward!.item;
  return r;
}

/** Graviert eine der angebotenen Fähigkeiten; ohne Index bleibt alles, wie es ist. */
export function takeMod(run: RunState, i?: number): RunState {
  const m = i === undefined ? null : run.reward?.mods?.[i];
  if (run.screen !== 'reward' || !run.reward?.mods || m === undefined || (m && !canEngrave(run, m))) return run;
  const r = structuredClone(run);
  if (m) (r.mods ??= {})[m.skillId] = m.mod;
  delete r.reward!.mods;
  return r;
}

/** Neu auslegen kostet Wasser und wird bei derselben Beute jedes Mal teurer. */
export const rerollCost = (r: RunState): number => 15 + 10 * (r.reward?.rerolls ?? 0);

export const canReroll = (w: Reward): boolean => w.boons.some((b) => b.kind === 'upgrade' || b.kind === 'master');

export function reroll(run: RunState): RunState {
  const w = run.reward;
  if (run.screen !== 'reward' || !w || w.boonTaken || !canReroll(w) || run.water < rerollCost(run)) return run;
  const key = (l: Boon[]) => l.map((b) => JSON.stringify(b)).sort().join();
  const r = structuredClone(run), old = key(w.boons);
  r.water -= rerollCost(run);
  // Ein paar Versuche, damit nie genau dasselbe noch einmal liegt.
  const skill = w.boons.some((b) => b.kind === 'skill'), master = w.boons.some((b) => b.kind === 'master');
  // Ein Paar Meisterungen belegt einen Platz.
  const count = new Set(w.boons.map((b, i) => (b.kind === 'master' ? b.id : i))).size;
  for (let i = 0; i < 12 && key(r.reward!.boons) === old; i++) r.reward!.boons = offerBoons(r, count, skill, master);
  if (key(r.reward!.boons) === old) return run;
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

/** Ablehnungswasser gibt es nur, wenn aus diesem Angebot noch keine Option genommen wurde. */
export const skipBoonWater = (w: Reward): number =>
  w.boons.length > 0 && !w.boonTaken && !w.practiceSwap && w.extra !== 0 ? SKIP_WATER : 0;

export function leaveReward(run: RunState): RunState {
  if (run.screen !== 'reward' || !run.reward) return run;
  const r = structuredClone(run);
  const { boss, camp } = r.reward!;
  r.water += skipBoonWater(r.reward!);
  r.reward = null;
  if (boss) {
    r.act += 1;
    delete r.salvaged;
    r.pos = null;
    r.path = [];
    drawMap(r);
    r.quest = { id: pick(r, questPool(r)).id, n: 0 };
    chooseBoss(r);
    for (const id of r.team) r.hp[id] = Math.min(r.maxHp[id]!, r.hp[id]! + Math.ceil(r.maxHp[id]! * 0.5));
    r.screen = 'interlude';
  } else r.screen = camp ? afterCamp(r) : 'map';
  return r;
}

export function leaveInterlude(run: RunState): RunState {
  if (run.screen !== 'interlude') return run;
  const r = structuredClone(run);
  offerContracts(r);
  return r;
}

// ---------- Segnungen ----------

function offerContracts(r: RunState): void {
  r.contract = null;
  r.offers = shuffle(r, contracts.map((c) => c.id as string)).slice(0, 2);
  r.screen = 'contract';
}

/** `null` heißt: ohne Segnung weiter. */
export function chooseContract(run: RunState, id: string | null): RunState {
  if (run.screen !== 'contract' || (id !== null && !run.offers?.includes(id))) return run;
  const { offers: _drop, ...rest } = structuredClone(run);
  return { ...rest, contract: id, screen: 'map' };
}

// ---------- Lager ----------

export const restPercent = (r: RunState): number => (isMaster(r, 9) ? masterSteps.rest : r.difficulty >= 2 ? stepsOf(r).rest : REST) - (r.contract === 'ozai' ? 0.05 : 0) + (r.relics.includes('feldverband') ? 0.1 : 0);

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

/** Öffnet das Umlernen. Erst der Tausch selbst kostet die Lageraktion. */
export function restRelearn(run: RunState): RunState {
  return run.screen === 'rest' && !run.restUsed.includes('learn') ? { ...run, screen: 'learn' } : run;
}

export const cancelLearn = (run: RunState): RunState => (run.screen === 'learn' ? { ...run, screen: 'rest' } : run);

/** Lernt eine Fähigkeit oder legt sie wieder ab. */
export function relearn(run: RunState, id: string): RunState {
  if (run.screen !== 'learn' || !swapPreview(run, id)) return run;
  const r = structuredClone(run);
  swapSkill(r, id);
  r.restUsed.push('learn');
  r.screen = afterCamp(r);
  return r;
}

export function leaveRest(run: RunState): RunState {
  return run.screen === 'rest' ? { ...run, screen: 'map' } : run;
}

// ---------- Karawane ----------

function stockShop(r: RunState): ShopItem[] {
  const factor = (r.difficulty >= 4 ? stepsOf(r).price : 1) * (r.contract === 'collas' ? 1.1 : 1) * (r.relics.includes('haendlerring') ? 0.8 : 1);
  const price = (n: number) => Math.round((n + randInt(r, 9) - 4) * factor);
  const items: ShopItem[] = offerRelics(r, 2).map((id) => ({ kind: 'relic', id, price: price(75), sold: false }));
  const masters = offerMasters(r, 1)[0] ?? [];
  if (masters.length) {
    const cost = price(60);
    for (const b of masters) if (b.kind === 'master') items.push({ ...b, price: cost, sold: false });
  }
  // Ein Paar nimmt den Platz von zwei Verbesserungen, sonst passt das Regal nicht mehr ohne Scrollen auf einen Laptop.
  for (const b of offerBoons(r, 3).slice(0, masters.length ? 1 : 3)) if (b.kind === 'upgrade') items.push({ kind: 'upgrade', id: b.id, price: price(45), sold: false });
  for (const id of shuffle(r, learnable(r)).slice(0, 1)) items.push({ kind: 'skill', id, price: price(50), sold: false });
  for (const x of shuffle(r, openItems(r)).slice(0, 2)) items.push({ kind: 'item', id: x.id, price: price(x.price), sold: false });
  items.push({ kind: 'heal', amount: 10, price: price(30), sold: false });
  return items;
}

export function buy(run: RunState, i: number): RunState {
  const item = run.shop?.[i];
  if (run.screen !== 'shop' || !item || item.sold || run.water < item.price || (item.kind === 'item' && bagFull(run)) || (item.kind === 'upgrade' && !canUpgrade(run, item.id)) || (item.kind === 'master' && !canMaster(run, item.id, item.master)) || (item.kind === 'skill' && !canLearn(run, item.id))) return run;
  const r = structuredClone(run);
  const it = r.shop![i]!;
  r.water -= it.price;
  it.sold = true;
  if (it.kind === 'relic') addRelic(r, it.id);
  else if (it.kind === 'master') applyBoon(r, { kind: 'master', id: it.id, master: it.master });
  else if (it.kind === 'upgrade' || it.kind === 'skill') applyBoon(r, { kind: it.kind, id: it.id });
  else if (it.kind === 'item') (r.items ??= []).push(it.id);
  else healAll(r, it.amount);
  return r;
}

export function sellItem(run: RunState, i: number): RunState {
  if (run.screen !== 'shop' || !run.items?.[i]) return run;
  const r = structuredClone(run);
  r.items!.splice(i, 1);
  r.water += SELL_ITEM;
  return r;
}

/** Die Dritte Schlaufe geht erst, wenn ohne sie noch alles in den Beutel passt. */
export const canSell = (r: RunState, id: string): boolean => r.relics.includes(id) && (id !== 'schlaufe' || (r.items?.length ?? 0) <= BAG_SIZE);

export function sellRelic(run: RunState, id: string): RunState {
  if (run.screen !== 'shop' || !canSell(run, id)) return run;
  const r = structuredClone(run);
  r.relics = r.relics.filter((x) => x !== id);
  if (id === 'grauer_stern') raiseMax(r, -4);
  r.water += SELL_RELIC;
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
