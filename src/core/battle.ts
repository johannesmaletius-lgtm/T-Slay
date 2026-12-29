/**
 * Kampfkern. Reine Zustandslogik ohne DOM und ohne Zeit.
 * Jede öffentliche Funktion lässt ihren Eingabezustand unverändert.
 */
import { heroById, loadout, ownerOf, skillById, teamEnergy } from '../content/heroes';
import { itemById } from '../content/items';
import { mastered } from '../content/masteries';
import { upgradeById } from '../content/upgrades';
import { pick, type HasRng } from './rng';
import type {
  Action, BattleEvent, BattleState, Core, Effect, EnemyDef, EnemyUnit, Flank, Grade, HazardDef, HeroUnit, Intent, MasterId, Move, Reaction, SkillDef, StepResult, TargetPick, Unit,
} from './types';

export const MARK_BONUS = 4;
export const MARK_BONUS_OIL = 7;
export const WOUND_DAMAGE = 2;
export const WOUND_DAMAGE_SALT = 1;
export const WOUND_TICKS = 2;
/** Störsignal gegen Flächenangriffe, falls die Fähigkeit nichts anderes angibt. */
export const SWEEP_DISRUPT = 3;
/** So viel weniger Schaden macht ein Angriff von der Seite, zu der die Helden schauen. */
export const FACING_GUARD = 4;
/** Ab so viel Block gilt ein Ziel nicht mehr als offen. */
export const OPEN_BLOCK = 4;
export const MAX_TEMPO = 2;
export const LOUD_COST = 2;
/** Grenzen des Schlags, den ein Held unter Einfluss führt, und der Block für die Quelle, wenn er keinen kann. */
export const HYPNOSIS = { min: 6, max: 12, block: 8 };

export interface BattleConfig {
  seed: number;
  team: string[];
  enemies: EnemyDef[];
  hp?: Record<string, number>;
  maxHp?: Record<string, number>;
  upgrades?: Record<string, Grade>;
  relics?: string[];
  hazard?: HazardDef | null;
  learned?: string[];
  mods?: Record<string, string>;
  items?: string[];
  /** Zugaben für die erste Runde. */
  start?: { energy?: number; block?: number };
}

export type Reason = 'phase' | 'actor' | 'hypnosis' | 'control' | 'skill' | 'cooldown' | 'uses' | 'energy' | 'life' | 'target' | 'item' | 'sluice';

export const reasonText: Record<Reason, string> = {
  phase: 'Gerade nicht möglich',
  actor: 'Held ist ausgefallen',
  hypnosis: 'Steht unter Einfluss',
  control: 'Setzt diese Runde aus',
  skill: 'Unbekannte Fähigkeit',
  cooldown: 'Noch nicht bereit',
  uses: 'In diesem Kampf aufgebraucht',
  energy: 'Zu wenig Energie',
  life: 'Zu wenig LP für den Preis',
  target: 'Kein gültiges Ziel',
  item: 'Nur ein Gegenstand je Runde',
  sluice: 'Die Schleuse ist schon offen',
};

// ---------- Abfragen ----------

export const has = (s: BattleState, relic: string): boolean => s.relics.includes(relic);
export const alive = <T extends Unit>(list: T[]): T[] => list.filter((u) => u.hp > 0);
export const unitById = (s: BattleState, uid: string | undefined): HeroUnit | EnemyUnit | undefined =>
  s.heroes.find((h) => h.uid === uid) ?? s.enemies.find((e) => e.uid === uid);

/** Die drei Fähigkeiten, die dieser Held in diesem Kampf hat. */
export const skillsOf = (s: BattleState, heroId: string): SkillDef[] => loadout(heroId, s.learned);

/** Fertig gerechnete Fassungen. Sie ändern sich nie, und die Vorschau fragt sehr oft danach. */
const graded = new Map<string, SkillDef>();

export function resolveSkill(skillId: string, upgrades: Record<string, Grade>): SkillDef | undefined {
  const base = skillById[skillId];
  const grade = upgrades[skillId];
  if (!base || !grade) return base;
  const key = `${skillId}_${grade}`, known = graded.get(key);
  if (known) return known;
  const [variant, master] = grade.split('+') as ['a' | 'b', MasterId?];
  const up = upgradeById[`${skillId}_${variant}`]!, better: SkillDef = { ...base, ...up.patch, name: up.name };
  const def = master ? { ...(mastered(base, better, master) ?? better), name: `${up.name} II` } : better;
  graded.set(key, def);
  return def;
}

export interface SkillInfo {
  def: SkillDef;
  owner: string;
  cost: number;
  lockedRounds: number;
  usedNow: boolean;
  usesLeft: number;
  ready: boolean;
  affordable: boolean;
}

/** Setzt diese Figur in dieser Runde aus? */
export const controlActive = (s: BattleState, u: Unit): boolean => u.control?.round === s.round;
/** Fliegende und Geschützte lassen sich nicht aussetzen. */
const controllable = (u: Unit, round: number): boolean => u.hp > 0 && !u.airborne && (u.controlWard ?? 0) < round && u.control?.round !== round;

/** Der letzte passende Einzeltreffer eines anderen Helden aus dieser Runde. */
export function cloneSource(s: BattleState, actorId: string): SkillDef | undefined {
  const from = s.heroes.filter((h) => h.uid !== actorId && h.lastStrike?.round === s.round).sort((a, b) => b.lastStrike!.order - a.lastStrike!.order)[0];
  return from && resolveSkill(from.lastStrike!.skillId, s.upgrades);
}

/** Nur reine Einzeltreffer ohne Schildverbrauch lassen sich wiederholen. */
function echoEligible(d: SkillDef): boolean {
  const hits = d.effects.filter((fx) => fx.type === 'damage');
  return d.target === 'living-enemy' && hits.length > 0 && !d.effects.some((fx) => fx.type === 'recoil') && hits.every((fx) => fx.to !== 'all-enemies' && !fx.shieldSpend);
}

const oncePerCast = new Set<Effect['type']>(['flight', 'cloak', 'cloneHit', 'stun', 'sleep', 'bankEnergy', 'shareLife', 'reflectIntent', 'recoil', 'intercept', 'drain', 'trail', 'salvage', 'debt']);
/** Bei diesen Techniken darf Nachhall nichts verdoppeln. Er wird für sie auch nicht angeboten. */
export const echoes = (d: SkillDef): boolean => d.id !== 'sera_stromernte' && !d.effects.some((fx) => oncePerCast.has(fx.type));

function controlUnit(s: BattleState, ev: BattleEvent[], u: HeroUnit | EnemyUnit, kind: 'stun' | 'sleep'): void {
  // Gegner setzen noch in dieser Runde aus, Helden in der nächsten.
  const round = s.round + (u.side === 'hero' ? 1 : 0);
  if (!controllable(u, round)) return;
  // Höchstens ein Held je Runde, nie der letzte und nie zusammen mit einer Hypnose.
  if (u.side === 'hero' && (u.cloaked || alive(s.heroes).length < 2 || s.hypnosis?.heroUid === u.uid || s.hypnosis?.expiresRound === round || s.heroes.some((h) => h.control?.round === round))) return;
  u.control = { kind, round };
  u.controlWard = round + (u.side === 'enemy' && s.defs[u.uid]?.tier === 'boss' ? 2 : 1);
  ev.push({ type: 'statusApplied', targetId: u.uid, statusId: kind, value: 1 });
  if (u.side === 'enemy') interrupt(s, ev, u);
}

/** Der Zug fällt aus. Wer gerade auflädt, verliert auch den angekündigten Schlag, wie bei genug Schaden. */
function interrupt(s: BattleState, ev: BattleEvent[], e: EnemyUnit): void {
  const charging = e.intent?.kind === 'charge', broken = charging || e.intent?.kind === 'hypnosis';
  if (e.intent?.kind === 'charge') {
    e.step += 1;
    delete e.gauge;
    // Der leere Platz hält zwei im selben Takt.
    if (s.defs[e.uid]!.paired && e.phase !== 2 && alive(s.enemies).length > 1) e.pause = true;
  }
  setIntent(ev, e, { kind: 'rest', ...(broken && { broken }) }, broken ? 'broken' : 'planned');
  if (broken && e.foreseen) comesTrue(s, ev);
  if (charging && has(s, 'wellenbrecher')) {
    relicEvent(ev, 'wellenbrecher');
    for (const h of alive(s.heroes)) gainBlock(ev, h, 3);
  }
}

function wake(ev: BattleEvent[], u: Unit): void {
  if (!u.control) return;
  ev.push({ type: 'statusRemoved', targetId: u.uid, statusId: u.control.kind });
  delete u.control;
}

/** Eigene LP wandern weiter. Nichts entsteht neu, und der Geber behält mindestens 1 LP. */
function shareLife(s: BattleState, ev: BattleEvent[], actor: Unit, target: Unit, amount: number): void {
  if (actor.uid === target.uid || target.hp <= 0) return;
  const n = Math.min(amount, actor.hp - 1, target.maxHp - target.hp);
  if (n <= 0) return;
  actor.hp -= n;
  target.hp += n;
  ev.push({ type: 'damage', sourceId: actor.uid, targetId: actor.uid, raw: n, blocked: 0, amount: n, hp: actor.hp, block: actor.block, cause: 'transfer' }, { type: 'healed', targetId: target.uid, amount: n, hp: target.hp });
  if (actor.side === 'hero') s.stats.hpLost += n;
}

export function skillInfo(s: BattleState, skillId: string): SkillInfo {
  const def = resolveSkill(skillId, s.upgrades);
  if (!def) throw new Error(`Unbekannte Fähigkeit ${skillId}`);
  const owner = ownerOf[skillId]!;
  const st = s.skills[skillId] ?? { readyRound: 0, usedRound: 0, uses: 0 };
  const hero = s.heroes.find((h) => h.uid === owner);
  const cost = Math.max(0, def.cost - (s.mods?.[skillId] === 'leicht' && st.uses === 0 && !def.effects.some((fx) => fx.type === 'reflectIntent') ? 1 : 0)) + (hero?.jam ? 1 : 0);
  const usedNow = st.usedRound === s.round;
  const lockedRounds = Math.max(0, st.readyRound - s.round);
  const usesLeft = def.maxUsesPerBattle === undefined ? Infinity : Math.max(0, def.maxUsesPerBattle - st.uses);
  return { def, owner, cost, lockedRounds, usedNow, usesLeft, ready: lockedRounds === 0 && !usedNow && usesLeft > 0 && s.hypnosis?.heroUid !== owner && !(hero && controlActive(s, hero)), affordable: s.energy >= cost };
}

export function legalTargets(s: BattleState, skillId: string): string[] {
  const def = resolveSkill(skillId, s.upgrades);
  const does = (type: Effect['type']) => !!def?.effects.some((fx) => fx.type === type);
  if (does('reflectIntent')) return alive(s.enemies).filter((e) => e.intent?.kind === 'attack' && !e.intent.reflected && s.heroes.some((h) => h.uid === (e.intent as { targetId: string }).targetId && h.hp > 0)).map((e) => e.uid);
  if (does('cloneHit') && !cloneSource(s, ownerOf[skillId]!)) return [];
  if (does('sleep')) return alive(s.enemies).filter((e) => controllable(e, s.round)).map((e) => e.uid);
  if (does('shareLife')) {
    const giver = alive(s.heroes).find((h) => h.uid === ownerOf[skillId]);
    return giver && giver.hp > 1 ? alive(s.heroes).filter((h) => h.uid !== giver.uid && h.hp < h.maxHp).map((h) => h.uid) : [];
  }
  if (does('intercept')) return s.flags['guard'] ? [] : alive(s.heroes).filter((h) => h.uid !== ownerOf[skillId]).map((h) => h.uid);
  switch (def?.target) {
    case 'self': {
      const h = alive(s.heroes).find(h => h.uid === ownerOf[skillId]);
      return h && !(does('flight') && h.airborne) && !(does('cloak') && h.cloaked) ? [h.uid] : [];
    }
    case 'living-enemy':
      return alive(s.enemies).map((e) => e.uid);
    case 'living-ally':
    case 'all-living-allies':
      return alive(s.heroes).map((h) => h.uid);
    case 'enemy-with-direct-attack-intent':
      return alive(s.enemies).filter((e) => e.intent?.kind === 'attack' || e.intent?.kind === 'sweep').map((e) => e.uid);
    case 'enemy-with-single-target-attack-intent':
      // Ein zurückgeworfener Angriff trifft schon den Gegner. Umlenken würde ihn wieder auf einen Helden ziehen.
      return alive(s.enemies).filter((e) => e.intent?.kind === 'attack' && !(e.intent.reflected && does('redirectIntent'))).map((e) => e.uid);
    default:
      return [];
  }
}

export function validateAction(s: BattleState, a: Action): { ok: boolean; reason?: Reason } {
  if (s.phase !== 'player') return { ok: false, reason: 'phase' };
  if (!skillById[a.skillId]) return { ok: false, reason: 'skill' };
  const hero = s.heroes.find((h) => h.uid === a.actorId);
  if (!hero || hero.hp <= 0 || !skillsOf(s, hero.defId).some((k) => k.id === a.skillId)) return { ok: false, reason: 'actor' };
  if (controlActive(s, hero)) return { ok: false, reason: 'control' };
  if (s.hypnosis?.heroUid === hero.uid) return { ok: false, reason: 'hypnosis' };
  const info = skillInfo(s, a.skillId);
  if (info.usesLeft <= 0) return { ok: false, reason: 'uses' };
  if (!info.ready) return { ok: false, reason: 'cooldown' };
  if (!info.affordable) return { ok: false, reason: 'energy' };
  if (info.def.effects.some((fx) => fx.type === 'recoil' && hero.hp <= fx.amount)) return { ok: false, reason: 'life' };
  const targets = legalTargets(s, a.skillId);
  const free = info.def.target === 'all-living-allies';
  if (targets.length === 0 || (!free && !targets.includes(a.targetId ?? ''))) return { ok: false, reason: 'target' };
  return { ok: true };
}

/** Schaden des angekündigten schweren Schlags. Die echte Gegnerphase zählt, damit auch Verstärkungen aus demselben Zug stimmen. */
export function chargedDamage(s: BattleState, e: EnemyUnit): number {
  if (e.intent?.kind !== 'charge') return 0;
  const then = s.phase === 'player' ? endRound(s).state.enemies.find((x) => x.uid === e.uid)?.intent : null;
  if (then?.kind === 'attack' || then?.kind === 'sweep') return then.damage;
  const next = e.intent.next;
  return next.kind === 'attack' || next.kind === 'sweep' ? next.damage + e.strength + shiftDamage(s, s.round + 1) : 0;
}

/** Schaden eines Angriffs auf Helden nach der Blickrichtung. */
export const facedDamage = (s: BattleState, e: EnemyUnit, damage: number): number =>
  s.facing && s.defs[e.uid]!.flank === s.facing ? Math.max(0, damage - FACING_GUARD) : damage;

/** Zuschlag des angekündigten Angriffs nach jetzigem Stand. */
export function bonusOf(s: BattleState, e: EnemyUnit): number {
  const it = e.intent;
  const target = it?.kind === 'attack' && it.bonus ? s.heroes.find((h) => h.uid === it.targetId) : undefined;
  if (it?.kind !== 'attack' || !it.bonus || !target) return 0;
  const bonus = it.bonus, { when, amount } = bonus;
  switch (when) {
    case 'open': return target.block < OPEN_BLOCK ? amount : 0;
    case 'wounded': return target.wound > 0 ? amount : 0;
    case 'tempo': return amount * (s.turn?.tempo ?? 0);
    case 'loud': return s.turn?.loud ? amount : 0;
    case 'partner': return alive(s.enemies).some(o => o.uid !== e.uid && o.defId === bonus.partnerId) ? amount : 0;
  }
}

/** Gezielte Fähigkeiten gegen einen einzelnen Gegner drehen die Helden zu dessen Seite, Flächen nicht. */
const turnsTo = (s: BattleState, def: SkillDef, target: Unit | undefined): Flank | undefined =>
  target?.side === 'enemy' && !def.effects.some((fx) => 'to' in fx && fx.to === 'all-enemies') ? s.defs[target.uid]!.flank : undefined;

/** Runden bis zum nächsten Sturm, 1 = am Ende dieser Runde. */
export function stormIn(s: BattleState): number {
  if (s.hazard?.kind !== 'storm') return 0;
  return s.hazard.every - ((s.round - 1) % s.hazard.every);
}

export const shiftIsFire = (round: number): boolean => round % 2 === 0;
function shiftDamage(s: BattleState, round: number): number {
  return s.hazard?.kind === 'shift' && shiftIsFire(round) && !has(s, 'sandanker') ? s.hazard.damage : 0;
}

// ---------- Aufbau ----------

export function createBattle(cfg: BattleConfig): StepResult {
  const relics = [...(cfg.relics ?? [])];
  const count: Record<string, number> = {};
  const total: Record<string, number> = {};
  for (const e of cfg.enemies) total[e.id] = (total[e.id] ?? 0) + 1;
  const s: BattleState = {
    rng: cfg.seed | 0,
    round: 0,
    phase: 'player',
    energy: 0,
    maxEnergy: teamEnergy,
    heroes: cfg.team.map((id, slot) => {
      const def = heroById[id]!;
      const maxHp = cfg.maxHp?.[id] ?? def.maxHp;
      return { uid: id, side: 'hero', defId: id, name: def.displayName, slot, hp: Math.min(maxHp, cfg.hp?.[id] ?? maxHp), maxHp, block: 0, wound: 0, jam: false };
    }),
    enemies: cfg.enemies.map((def, slot) => {
      const n = (count[def.id] = (count[def.id] ?? 0) + 1);
      return { ...newEnemy(def, slot, total[def.id]! > 1 ? `${def.name} ${'ABCD'[n - 1]}` : def.name), step: def.shifts ? n - 1 : 0 };
    }),
    skills: {},
    upgrades: { ...(cfg.upgrades ?? {}) },
    relics,
    hazard: cfg.hazard ?? null,
    flags: {},
    acted: [],
    ...(cfg.learned?.length && { learned: [...cfg.learned] }),
    ...(cfg.mods && Object.keys(cfg.mods).length && { mods: { ...cfg.mods } }),
    ...(cfg.items && { items: [...cfg.items] }),
    ...(cfg.enemies.some((e) => e.flank) && { facing: 'right' as const, turned: false }),
    stats: { energyByHero: {}, usesBySkill: {}, damageByHero: {}, hpLost: 0 },
    defs: Object.fromEntries(cfg.enemies.map((def, slot) => [`e${slot}`, def])),
  };
  const ev: BattleEvent[] = [];
  for (const e of [...s.enemies]) {
    const { brood } = s.defs[e.uid]!;
    for (let i = 0; i < (brood?.start ?? 0); i++) spawn(s, [], brood!.unit, e);
  }
  if (has(s, 'schulterplatte')) {
    ev.push({ type: 'relic', relicId: 'schulterplatte' });
    for (const h of alive(s.heroes)) gainBlock(ev, h, 4);
  }
  if (has(s, 'messlinse')) {
    const big = toughest(s);
    if (big) {
      ev.push({ type: 'relic', relicId: 'messlinse' });
      setMark(ev, big);
    }
  }
  if (has(s, 'saeurephiole')) {
    relicEvent(ev, 'saeurephiole');
    for (const e of alive(s.enemies)) addCorrode(s, ev, e, 2);
  }
  const sore = has(s, 'quellstein') ? weakest(alive(s.heroes).filter((h) => h.hp < h.maxHp)) : undefined;
  if (sore) {
    relicEvent(ev, 'quellstein');
    mend(ev, sore, 4);
  }
  if (cfg.start?.block) for (const h of alive(s.heroes)) gainBlock(ev, h, cfg.start.block);
  beginRound(s, ev, cfg.start?.energy ?? 0);
  return { state: s, events: ev };
}

const newEnemy = (def: EnemyDef, slot: number, name: string): EnemyUnit =>
  ({ uid: `e${slot}`, side: 'enemy', defId: def.id, name, slot, hp: def.maxHp, maxHp: def.maxHp, block: def.startBlock ?? 0, marked: false, strength: 0, intent: null, step: 0, phase: 0, lostThisRound: 0 });

/** Neuer Gegner mit nie wiederverwendeter ID. Die geteilten Gegnerdaten werden dabei kopiert, nicht verändert. */
function spawn(s: BattleState, ev: BattleEvent[], def: EnemyDef, caller: EnemyUnit): void {
  const e = { ...newEnemy(def, s.enemies.length, def.name), caller: caller.uid };
  s.defs = { ...s.defs, [e.uid]: def };
  s.enemies.push(e);
  ev.push({ type: 'spawned', targetId: e.uid, callerId: caller.uid });
}

// ---------- Bosse ----------

export const GAUGE_MAX = 3;
/** Mehr Schaden des geladenen Schlags je Stufe. */
export const GAUGE_DAMAGE = 2;
/** So viele Helden müssen durch eine Welle LP verlieren, damit der Druck steigt. */
export const WAVE_HEROES = 3;
export const CRACK_BONUS = 6;
export const BURST = { perWound: 2, cap: 3 };
export const COMMAND = { block: 6, strength: 1 };
export const CORE_BLOCK = 6;
/** Bleibt nur der Kraftkern, wächst sein Zuschlag. */
export const CORE_FUSED = 1;

const coreOf = (d: EnemyDef): Core | undefined => { const m = d.script[0]!; return m.kind === 'rest' ? m.aura : undefined; };
const guardedByCore = (s: BattleState, e: EnemyUnit): boolean => e.fused === 'shield' || alive(s.enemies).some((o) => o.caller === e.uid && coreOf(s.defs[o.uid]!) === 'shield');

/** Zusätzlicher Schaden des Wundbruchs an diesem Helden. */
export const burstOf = (h: HeroUnit): number => BURST.perWound * Math.min(BURST.cap, h.wound);
/** Solange der Wundbruch lädt oder kommt, ticken Wunden nicht. */
export const woundsHeld = (s: BattleState): boolean => alive(s.enemies).some((e) => {
  const it = e.intent, m = it?.kind === 'charge' ? it.next : it;
  return m?.kind === 'sweep' && !!m.burst;
});

function fill(ev: BattleEvent[], e: EnemyUnit): void {
  if (e.hp <= 0 || (e.gauge ?? 0) >= GAUGE_MAX) return;
  e.gauge = (e.gauge ?? 0) + 1;
  ev.push({ type: 'gauge', targetId: e.uid, value: e.gauge });
}

/** Ist der Block weg, fällt der Konter hinter dem Siegel aus. */
function breakSeal(s: BattleState, ev: BattleEvent[], e: EnemyUnit): void {
  if (e.hp <= 0 || e.block > 0 || e.intent?.kind !== 'attack' || !e.intent.seal || s.phase !== 'player') return;
  e.cracked = s.round;
  setIntent(ev, e, { kind: 'rest', broken: true }, 'broken');
  ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'cracked', value: CRACK_BONUS });
}

/** Ein Kern ist zerstört: Der andere verschmilzt mit dem Boss. Das zählt nicht als Sieg über ihn. */
function fuse(s: BattleState, ev: BattleEvent[], core: EnemyUnit): void {
  const boss = s.enemies.find((e) => e.uid === core.caller && e.hp > 0), lost = coreOf(s.defs[core.uid]!);
  if (!boss || !lost || boss.fused) return;
  const other = alive(s.enemies).find((o) => o.caller === boss.uid && !!coreOf(s.defs[o.uid]!));
  if (!other) return;
  const kept = coreOf(s.defs[other.uid]!)!;
  other.hp = 0;
  other.block = 0;
  other.marked = false;
  delete other.markedBy;
  other.intent = null;
  boss.fused = kept;
  const strength = s.defs[boss.uid]!.rebirth!.strength;
  if (kept === 'power') boss.strength += CORE_FUSED;
  else {
    boss.strength = Math.max(0, boss.strength - strength);
    const it = boss.intent;
    if (it?.kind === 'attack' || it?.kind === 'sweep') setIntent(ev, boss, { ...it, damage: Math.max(0, it.damage - strength) }, 'weakened');
  }
  ev.push({ type: 'fused', actorId: boss.uid, targetId: other.uid, core: kept });
}

/** Tiefe Kopie; die unveränderlichen Gegnerdaten werden geteilt. */
function clone(s: BattleState): BattleState {
  const { defs, ...rest } = s;
  return { ...structuredClone(rest), defs };
}

// ---------- Rundenbeginn ----------

function beginRound(s: BattleState, ev: BattleEvent[], bonusEnergy: number): void {
  s.round += 1;
  s.acted = [];
  if (s.facing) s.turned = false;
  s.turn = { tempo: 0, loud: false, spent: {} };
  s.flags['echo'] = 0;
  if (s.round > 1) {
    const keep = has(s, 'sturmmantel') ? 4 : 0;
    for (const h of s.heroes) h.block = Math.min(h.block, keep);
  }
  let energy = s.maxEnergy + bonusEnergy + (s.flags['vorahnung'] ?? 0) + (s.flags['bankEnergy'] ?? 0);
  energy = Math.max(0, energy - (s.flags['debt'] ?? 0));
  for (const key of ['bankEnergy', 'debt', 'guard', 'guardBy', 'guardMark']) delete s.flags[key];
  for (const key of Object.keys(s.flags)) if ([STAND, TRAIL, TRAIL_BY].some((x) => key.startsWith(x))) delete s.flags[key];
  for (const u of [...s.heroes, ...s.enemies]) if (u.control && u.control.round < s.round) wake(ev, u);
  s.flags['vorahnung'] = 0;
  if (s.round === 1 && has(s, 'windkompass')) energy += relicEvent(ev, 'windkompass');
  if (s.round === 2 && has(s, 'zweitfeder')) energy += relicEvent(ev, 'zweitfeder');
  if (s.round % 3 === 0 && has(s, 'resonanzkern')) energy += relicEvent(ev, 'resonanzkern');
  s.energy = energy;
  ev.push({ type: 'roundStarted', round: s.round });
  for (const h of alive(s.heroes)) {
    flightState(ev, h, false);
    if (!h.cloaked) continue;
    delete h.cloaked;
    ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'cloak' });
  }
  for (const e of alive(s.enemies)) {
    if (e.cores !== 'due') continue;
    e.cores = 'done';
    for (const d of s.defs[e.uid]!.rebirth!.cores!) spawn(s, ev, d, e);
  }
  for (const e of alive(s.enemies)) {
    if (e.oath !== 'due') continue;
    e.oath = 'done';
    const { hp = 0, strength = 0, call } = s.defs[e.uid]!.oath!;
    if (call) spawn(s, ev, call, e);
    if (hp || strength) {
      e.maxHp += hp;
      e.hp += hp;
      e.strength += strength;
      ev.push({ type: 'empowered', targetId: e.uid, amount: hp, hp: e.hp, maxHp: e.maxHp, strength: e.strength });
    }
  }
  if (s.hazard?.kind === 'shift' && !shiftIsFire(s.round)) for (const e of alive(s.enemies)) gainBlock(ev, e, s.hazard.block);
  for (const e of alive(s.enemies)) {
    e.lostThisRound = 0;
    delete e.reacted;
    delete e.lastHitBy;
    delete e.hitBy;
    delete e.foreseen;
    delete e.cracked;
    planIntent(s, e);
    settlePlan(s, ev, e);
    // Wer auflädt, steht am Boden. Sonst ließe sich der Schlag ohne Flächenschaden nicht aufhalten.
    flightState(ev, e, !!s.defs[e.uid]!.flight && s.round % 2 === 1 && e.intent?.kind !== 'charge');
    if (e.storedEnergy && !scriptOf(s, e).some((m) => m.kind === 'attack' && m.release)) discharge(ev, e);
    ev.push({ type: 'intentChanged', actorId: e.uid, intent: e.intent, reason: 'planned' });
  }
  for (const h of s.heroes) {
    delete h.brace;
    if (s.flags[SEED_HEAL + h.uid]) {
      delete s.flags[SEED_HEAL + h.uid];
      ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'seedHeal' });
    }
  }
  settleHypnosis(s, ev, true);
  const shaken = s.heroes[(s.flags['fuge'] ?? 0) - 1];
  if (shaken) {
    s.flags['fuge'] = 0;
    if (shaken.hp > 0) relicEvent(ev, 'schutzfuge');
    gainBlock(ev, shaken, 4);
  }
  for (const h of s.heroes) {
    const later = s.flags[NEXT_BLOCK + h.uid];
    if (!later) continue;
    delete s.flags[NEXT_BLOCK + h.uid];
    if (h.hp <= 0) continue;
    ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'nextBlock' });
    gainBlock(ev, h, later);
  }
  for (const h of alive(s.heroes)) {
    const key = RENEW + h.uid, n = s.flags[key] ?? 0;
    if (!n) continue;
    delete s.flags[key];
    ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'renew' });
    const amount = Math.min(n, h.maxHp - h.hp);
    h.hp += amount;
    if (amount) ev.push({ type: 'healed', targetId: h.uid, amount, hp: h.hp });
  }
  if (s.flags['eidring']) {
    s.flags['eidring'] = 0;
    relicEvent(ev, 'eidring');
    for (const h of alive(s.heroes)) gainBlock(ev, h, 2);
  }
  if (has(s, 'wasserwaage')) {
    const low = lowestHero(s);
    if (low) {
      relicEvent(ev, 'wasserwaage');
      gainBlock(ev, low, 3);
    }
  }
}

function discharge(ev: BattleEvent[], e: EnemyUnit): void {
  if (!e.storedEnergy) return;
  delete e.storedEnergy;
  ev.push({ type: 'statusRemoved', targetId: e.uid, statusId: 'storedEnergy' });
}

function relicEvent(ev: BattleEvent[], relicId: string): 1 {
  ev.push({ type: 'relic', relicId });
  return 1;
}

function scriptOf(s: BattleState, e: EnemyUnit): Move[] {
  const def = s.defs[e.uid]!;
  if (e.reborn) return def.rebirth!.script;
  if (e.phase === 2) return def.scriptAlone!;
  if (e.phase === 1) return def.script2!;
  return def.script;
}

/** Was eine frisch geplante Absicht sofort auslöst. */
function settlePlan(s: BattleState, ev: BattleEvent[], e: EnemyUnit): void {
  const it = e.intent, m = it?.kind === 'attack' && it.seal ? scriptOf(s, e)[(e.step - 1 + scriptOf(s, e).length) % scriptOf(s, e).length]! : undefined;
  if (m?.kind === 'attack' && m.seal) gainBlock(ev, e, m.seal - e.block);
  if ((it?.kind === 'attack' || it?.kind === 'sweep') && guardedByCore(s, e)) gainBlock(ev, e, CORE_BLOCK);
}

function planIntent(s: BattleState, e: EnemyUnit): void {
  const prev = e.intent;
  const def = s.defs[e.uid]!;
  let move: Move;
  if (def.brood?.again && !e.calls && e.hp <= e.maxHp / 2) {
    // Die Gelegenheit gibt es einmal, auch wenn gerade noch Brut lebt.
    e.calls = 1;
    if (!broodOf(s, e).length) {
      e.intent = { kind: 'multiply', count: def.brood.start, fresh: true };
      return;
    }
  }
  const young = def.brood && s.round % 2 === 0 ? broodOf(s, e).length : 0;
  if (young) {
    // Die Verdopplung ersetzt einen Zug, das Muster läuft danach dort weiter, wo es war.
    e.intent = { kind: 'multiply', count: young };
    return;
  }
  if (prev?.kind === 'charge') {
    // Ein angekündigter Schlag kommt immer, auch wenn gerade die Phase wechselt.
    move = prev.next;
    e.step += 1;
    delete e.gauge;
    if (def.paired && def.scriptAlone && e.phase !== 2 && alive(s.enemies).length === 1) e.pause = true;
  } else if (e.pause) {
    delete e.pause;
    e.intent = { kind: 'rest' };
    return;
  } else if (def.summon && e.hp <= e.maxHp * (def.summon.at[e.calls ?? 0] ?? -1) && !alive(s.enemies).some((o) => o.caller === e.uid)) {
    // Der Ruf ersetzt einen Zug, das Muster läuft danach dort weiter, wo es war.
    e.calls = (e.calls ?? 0) + 1;
    e.intent = { kind: 'summon', name: def.summon.unit.name, hp: def.summon.unit.maxHp };
    return;
  } else {
    const alone = alive(s.enemies).length === 1;
    if (def.scriptAlone && alone && e.phase !== 2) {
      e.phase = 2;
      e.step = 0;
    } else if (def.script2 && e.phase === 0 && e.hp <= e.maxHp * (def.phaseAt ?? 0.5)) {
      e.phase = 1;
      e.step = 0;
    }
    const script = scriptOf(s, e), at = (n: number) => script[(e.step + n) % script.length]!;
    // Nach der Heilung fällt sie samt ihrer Ankündigung aus dem Muster.
    if (e.mended && at(0).kind === 'charge' && at(1).kind === 'mend') e.step += 2;
    move = at(0);
    e.step += 1;
  }
  e.intent = toIntent(s, e, move);
}

function toIntent(s: BattleState, e: EnemyUnit, m: Move): Intent {
  const weak = s.round === 1 && has(s, 'funkstoerer') ? 3 : 0;
  const total = (n: number) => Math.max(0, n + e.strength + shiftDamage(s, s.round) - weak);
  const riders = (x: Extract<Move, { rider?: unknown }>) => ({ ...(x.rider && { rider: x.rider }), ...(x.woundAdd && { woundAdd: x.woundAdd }), ...(x.woundCap && { woundCap: x.woundCap }) });
  switch (m.kind) {
    case 'attack': {
      const target = pickHero(s, m.pick ?? 'random');
      const order = m.order && !e.ordered ? favourite(s) : undefined;
      if (order) e.ordered = true;
      const echo = m.echo ? alive(s.enemies).filter((x) => x.uid !== e.uid && x.lastStrike?.round === s.round - 1).sort((a, b) => b.slot - a.slot)[0] : undefined;
      const base = echo ? Math.min(ECHO_CAP, echo.lastStrike!.damage) : m.damage;
      return {
        kind: 'attack', targetId: target.uid, damage: total(base) + (m.release ? (e.storedEnergy ?? 0) : 0), ...(echo && { echo: echo.name }), ...(m.store && { store: true as const }), ...(m.release && { release: true as const }), ...riders(m), ...(m.heavy && { heavy: true }),
        ...(m.seal && { seal: true as const }), ...(m.bonus && { bonus: m.bonus }), ...(m.pick === 'busiest' && { tracks: true }), ...(order && { order }),
      };
    }
    case 'sweep':
      return { kind: 'sweep', damage: total(m.damage), ...riders(m), ...(m.heavy && { heavy: true }), ...(m.burst && { burst: true as const }), ...(m.builds && { builds: true as const }) };
    case 'hypnosis': {
      const target = chosen(s, e);
      if (target && s.defs[e.uid]!.voice) e.voiced = target.uid;
      return target ? { kind: 'hypnosis', targetId: target.uid, threshold: m.threshold } : { kind: 'attack', targetId: pickHero(s, 'random').uid, damage: total(m.instead) };
    }
    case 'guard': {
      const others = alive(s.enemies).filter((o) => o.uid !== e.uid);
      if (others.length === 0) return { kind: 'block', amount: m.amount };
      return { kind: 'guard', amount: m.amount, targetId: [...others].sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0]!.uid };
    }
    case 'charge': {
      const script = scriptOf(s, e), def = s.defs[e.uid]!, next = script[e.step % script.length]!, more = GAUGE_DAMAGE * (def.gauge ? e.gauge ?? 0 : 0);
      return {
        kind: 'charge', threshold: m.threshold + (def.hardens && e.hp < e.maxHp / 2 ? def.hardens : 0),
        next: more && (next.kind === 'attack' || next.kind === 'sweep') ? { ...next, damage: next.damage + more } : next,
      };
    }
    case 'mend':
      return mendIntent(s, e, m.amount, m.self, m.transfer);
    case 'buff':
      return { kind: 'buff', amount: m.amount, ...(m.all && { all: true }) };
    case 'block':
      return { kind: 'block', amount: m.amount };
    case 'flee':
      return { kind: 'flee' };
    case 'command': {
      const skillId = favourite(s);
      return skillId ? { kind: 'command', skillId } : { kind: 'rest' };
    }
    case 'rest':
      return { kind: 'rest', ...(m.aura && { aura: m.aura }) };
  }
}

/** Zielt auf den am stärksten verletzten Verbündeten. Ist niemand verletzt, wartet er. */
function mendIntent(s: BattleState, e: EnemyUnit, amount: number, self = false, transfer?: true): Intent {
  if (e.mended || (transfer && e.hp <= 1)) return { kind: 'rest' };
  if (self) return e.hp < e.maxHp ? { kind: 'mend', amount, targetId: e.uid } : { kind: 'rest' };
  const missing = (u: EnemyUnit) => u.maxHp - u.hp;
  const target = alive(s.enemies).filter((o) => o.uid !== e.uid && missing(o) > 0).sort((a, b) => missing(b) - missing(a) || a.slot - b.slot)[0];
  return target ? { kind: 'mend', amount, targetId: target.uid, ...(transfer && { transfer }) } : { kind: 'rest' };
}

/** Die im Kampf bisher meistgenutzte Fähigkeit, die gerade bereit ist. */
function favourite(s: BattleState): string | undefined {
  const uses = (id: string) => s.stats.usesBySkill[id] ?? 0;
  return alive(s.heroes).flatMap((h) => skillsOf(s, h.defId).map((k) => k.id)).filter((id) => skillInfo(s, id).ready).sort((a, b) => uses(b) - uses(a))[0];
}

/** Der Held mit der meisten in dieser Runde eingesetzten Energie. */
function busiest(s: BattleState): HeroUnit | undefined {
  const spent = (h: HeroUnit) => s.turn?.spent[h.uid] ?? 0;
  return visibleHeroes(s).filter((h) => spent(h) > 0).sort((a, b) => spent(b) - spent(a) || a.slot - b.slot)[0];
}

/** Getarnte sieht kein Gegner. */
const visibleHeroes = (s: BattleState): HeroUnit[] => alive(s.heroes).filter((h) => !h.cloaked);
const weakest = (list: HeroUnit[]): HeroUnit | undefined => [...list].sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0];
const lowestVisible = (s: BattleState, but?: string): HeroUnit | undefined => weakest(visibleHeroes(s).filter((h) => h.uid !== but));
const toughest = (s: BattleState): EnemyUnit | undefined => alive(s.enemies).sort((a, b) => b.hp - a.hp || a.slot - b.slot)[0];
const lowestHero = (s: BattleState): HeroUnit | undefined => weakest(alive(s.heroes));

/** Lebende Brut dieses Gegners. */
const broodOf = (s: BattleState, e: EnemyUnit): EnemyUnit[] => alive(s.enemies).filter((o) => o.caller === e.uid);

/** Der Held mit dem höchsten Energieverbrauch im ganzen Kampf. Einen Einzelnen kann niemand gegen die anderen wenden. */
function spender(s: BattleState): HeroUnit | undefined {
  const list = visibleHeroes(s), spent = (h: HeroUnit) => s.stats.energyByHero[h.uid] ?? 0;
  return list.length < 2 ? undefined : list.sort((a, b) => spent(b) - spent(a) || a.slot - b.slot)[0];
}

/** Wen eine Hypnose trifft. */
function chosen(s: BattleState, e: EnemyUnit): HeroUnit | undefined {
  if (!s.defs[e.uid]!.voice) return spender(s);
  const list = visibleHeroes(s);
  if (list.length < 2) return undefined;
  const others = e.phase === 1 ? list.filter((h) => h.uid !== e.voiced) : list;
  return [...others].sort((a, b) => b.hp - a.hp || a.slot - b.slot)[0];
}

function pickHero(s: BattleState & HasRng, how: TargetPick): HeroUnit {
  const list = alive(s.heroes);
  switch (how) {
    case 'front':
      return list[0]!;
    case 'lowest':
      return lowestHero(s)!;
    case 'busiest':
    case 'highest':
      return [...list].sort((a, b) => b.hp - a.hp || a.slot - b.slot)[0]!;
    case 'wounded': {
      const w = list.filter((h) => h.wound > 0);
      return pick(s, w.length ? w : list);
    }
    case 'random':
      return pick(s, list);
  }
}

// ---------- Grundwirkungen ----------

/** Vermerk für Block, der erst in der nächsten Runde kommt, je Held. */
export const NEXT_BLOCK = 'nextBlock:';
export const CORRODE = 'corrode:';
export const RENEW = 'renew:';
export const RALLY = 'rally:';
export const RALLY_BY = 'rallyBy:';
export const SEED_HEAL = 'seedHeal:';
/** Standfest: LP-Verlust für den ersten Angreifer, den der Block ganz aufhält. */
export const STAND = 'stand:';
/** Beutespur auf einem Gegner und wer sie gelegt hat (Platz + 1). */
export const TRAIL = 'trail:';
export const TRAIL_BY = 'trailBy:';
/** LP, die ein Held in der letzten Gegnerphase verloren hat und die Entzug noch zurückholen kann. */
export const LOST = 'lost:';
/** Mehr als so viele LP holt Entzug je Kampf nicht zurück. */
export const DRAIN_CAP = 8;
export const SALVAGE_CAP = 3;
export const CORRODE_CAP = 5;
/** Mauerkrone: So viel Block muss ein Held beim Beenden der Runde haben. */
const CROWN_BLOCK = 12;
/** Hammerkopf: ab so viel Energie zählt eine Technik als schwer. */
const HAMMER_COST = 2;
/** Energiesaat: so viel wartet höchstens auf die nächste Runde. */
export const BANK_CAP = 2;
/** Gegner laden je Speicherzug, höchstens bis zur Obergrenze. */
const CHARGE_STEP = 3, CHARGE_CAP = 6;
const ECHO_CAP = 20;

function gainBlock(ev: BattleEvent[], u: Unit, amount: number): void {
  if (u.hp <= 0 || amount <= 0) return;
  u.block += amount;
  ev.push({ type: 'block', targetId: u.uid, amount, block: u.block });
}

function addCorrode(s: BattleState, ev: BattleEvent[], e: EnemyUnit, amount: number): void {
  const key = CORRODE + e.uid;
  s.flags[key] = Math.min(CORRODE_CAP, (s.flags[key] ?? 0) + amount);
  ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'corrode', value: s.flags[key]! });
}

function setMark(ev: BattleEvent[], e: EnemyUnit, by?: string): void {
  if (e.hp <= 0) return;
  e.marked = true;
  if (by) e.markedBy = by; else delete e.markedBy;
  ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'marked', value: 1 });
}

function setIntent(ev: BattleEvent[], e: EnemyUnit, intent: Intent | null, reason: Extract<BattleEvent, { type: 'intentChanged' }>['reason']): void {
  e.intent = intent;
  ev.push({ type: 'intentChanged', actorId: e.uid, intent, reason });
}

// ---------- Hypnose ----------

const strikes = (def: SkillDef): number => def.effects.reduce((n, fx) => n + (fx.type === 'damage' ? fx.amount : 0), 0);

function hypnotize(s: BattleState, ev: BattleEvent[], e: EnemyUnit, targetId: string): void {
  const hero = visibleHeroes(s).find((h) => h.uid === targetId), victim = lowestVisible(s, targetId);
  if (!hero || !victim || s.heroes.some((h) => h.control?.round === s.round + 1)) return;
  const def = skillsOf(s, hero.defId).map((k) => resolveSkill(k.id, s.upgrades)!).find((k) => strikes(k) > 0);
  const more = s.defs[e.uid]!.script.find((m) => m.kind === 'hypnosis')?.more ?? 0;
  s.hypnosis = {
    casterUid: e.uid, heroUid: hero.uid, victimUid: victim.uid, skillId: def?.id ?? null, expiresRound: s.round + 1,
    damage: def ? Math.min(HYPNOSIS.max, Math.max(HYPNOSIS.min, strikes(def))) + more : 0,
  };
  ev.push({ type: 'statusApplied', targetId: hero.uid, statusId: 'hypnosis', value: 1 });
}

function release(s: BattleState, ev: BattleEvent[]): void {
  ev.push({ type: 'statusRemoved', targetId: s.hypnosis!.heroUid, statusId: 'hypnosis' });
  delete s.hypnosis;
}

/** Ohne Quelle, ohne den Helden oder ohne einen anderen Helden endet der Einfluss sofort. Fällt nur das Opfer, trifft es den nächsten. */
function settleHypnosis(s: BattleState, ev: BattleEvent[], anew = false): void {
  const x = s.hypnosis;
  if (!x) return;
  const victim = lowestVisible(s, x.heroUid), here = (uid: string) => (unitById(s, uid)?.hp ?? 0) > 0;
  if (!victim || !here(x.heroUid) || !here(x.casterUid)) release(s, ev);
  else if (anew || !here(x.victimUid) || !visibleHeroes(s).some((h) => h.uid === x.victimUid)) x.victimUid = victim.uid;
}

/** Der eine erzwungene Zug. Er kostet nichts und zählt nicht als Einsatz des Helden. */
function compel(s: BattleState, ev: BattleEvent[]): void {
  const x = s.hypnosis;
  if (!x) return;
  ev.push({ type: 'compelled', actorId: x.heroUid, targetId: x.skillId ? x.victimUid : x.casterUid, ...(x.skillId && { skillId: x.skillId }) });
  release(s, ev);
  if (x.skillId) hurt(s, ev, x.heroUid, unitById(s, x.victimUid)!, x.damage, 'attack', false, false, 'targeted');
  else gainBlock(ev, unitById(s, x.casterUid)!, HYPNOSIS.block);
}

type Cause = Extract<BattleEvent, { type: 'damage' }>['cause'];

function flightState(ev: BattleEvent[], u: HeroUnit | EnemyUnit, on: boolean): void {
  if (!!u.airborne === on) return;
  if (on) {
    u.airborne = true;
    ev.push({ type: 'statusApplied', targetId: u.uid, statusId: 'flight', value: 1 });
  } else {
    delete u.airborne;
    ev.push({ type: 'statusRemoved', targetId: u.uid, statusId: 'flight' });
  }
}

/** Wer auf einen Getarnten zielt, sucht sich sofort einen anderen oder setzt aus. */
function retargetCloak(s: BattleState, ev: BattleEvent[]): void {
  const seen = new Set(visibleHeroes(s).map((h) => h.uid));
  for (const e of alive(s.enemies)) {
    const it = e.intent;
    if (it?.kind === 'attack' && !it.reflected && !seen.has(it.targetId)) {
      const to = lowestVisible(s);
      const { origTargetId: _drop, ...rest } = it;
      setIntent(ev, e, to ? { ...rest, targetId: to.uid } : { kind: 'rest', hidden: true }, 'retarget');
    } else if (it?.kind === 'hypnosis' && !seen.has(it.targetId)) {
      const to = spender(s);
      setIntent(ev, e, to ? { ...it, targetId: to.uid } : { kind: 'rest', hidden: true }, 'retarget');
    }
  }
  settleHypnosis(s, ev);
}

function hurt(s: BattleState, ev: BattleEvent[], sourceId: string, u: HeroUnit | EnemyUnit, raw: number, cause: Cause, marked = false, bypassBlock = false, hitType: 'targeted' | 'area' | 'other' = 'other'): number {
  if (u.hp <= 0) return 0;
  const cloaked = u.side === 'hero' && !!u.cloaked;
  if (raw > 0 && (cloaked || (u.airborne && hitType === 'targeted'))) {
    ev.push({ type: 'damageEvaded', sourceId, targetId: u.uid, raw, reason: cloaked ? 'cloak' : 'flight' });
    return 0;
  }
  if (raw > 0 && hitType === 'area') flightState(ev, u, false);
  if (u.side === 'enemy' && cause === 'skill' && !bypassBlock && raw > 0 && u.cracked === s.round) {
    delete u.cracked;
    raw += CRACK_BONUS;
    ev.push({ type: 'statusRemoved', targetId: u.uid, statusId: 'cracked' });
  }
  const pierce = bypassBlock || cause === 'wound' || cause === 'relic';
  const blocked = pierce ? 0 : Math.min(u.block, raw);
  const before = u.hp;
  u.block -= blocked;
  u.hp = Math.max(0, u.hp - (raw - blocked));
  let saved = false;
  if (u.hp === 0 && u.side === 'hero' && has(s, 'letzter_atem') && !s.flags['atem']) {
    s.flags['atem'] = 1;
    u.hp = 1;
    saved = true;
  }
  const amount = before - u.hp;
  ev.push({ type: 'damage', sourceId, targetId: u.uid, raw, blocked, amount, hp: u.hp, block: u.block, cause, ...(marked && { marked: true }) });
  if (saved) {
    relicEvent(ev, 'letzter_atem');
    ev.push({ type: 'saved', targetId: u.uid });
  }
  if (u.side === 'hero') {
    s.stats.hpLost += amount;
    const seed = s.flags[SEED_HEAL + u.uid] ?? 0;
    if (cause === 'attack' && amount > 0 && u.hp > 0 && seed) {
      delete s.flags[SEED_HEAL + u.uid];
      ev.push({ type: 'statusRemoved', targetId: u.uid, statusId: 'seedHeal' });
      // Notkeim kann nur den gerade überlebten Treffer rückgängig machen, nie ältere Wunden.
      const heal = Math.min(seed, amount, u.maxHp - u.hp);
      u.hp += heal;
      if (heal) ev.push({ type: 'healed', targetId: u.uid, amount: heal, hp: u.hp });
    }
    if (cause === 'attack' && blocked > 0 && u.block === 0) {
      if (has(s, 'schutzfuge') && !s.flags['fuge'] && u.hp > 0) s.flags['fuge'] = s.heroes.indexOf(u) + 1;
      const by = u.brace && s.heroes.find((h) => h.uid === u.brace!.by && h.hp > 0);
      if (by) {
        by.counter = u.brace!.amount;
        ev.push({ type: 'statusApplied', targetId: by.uid, statusId: 'counter', value: by.counter });
      }
      delete u.brace;
    }
  }
  else {
    u.lostThisRound += amount;
    if (blocked > 0) breakSeal(s, ev, u);
    if (u.hp > 0 && u.intent?.kind === 'charge' && u.lostThisRound >= u.intent.threshold) {
      interrupt(s, ev, u);
    } else if (u.hp > 0 && u.intent?.kind === 'hypnosis' && u.lostThisRound >= u.intent.threshold) {
      interrupt(s, ev, u);
    }
    if (u.hp === 0 && s.defs[u.uid]!.rebirth && !u.reborn) {
      rise(s, ev, u);
      return amount;
    }
  }
  if (u.hp === 0) defeat(s, ev, u);
  return amount;
}

/** Der erste Fall ist keiner: Nichts, was an einem Sieg hängt, wird ausgelöst. Bis zur nächsten Runde ruht er. */
function rise(s: BattleState, ev: BattleEvent[], e: EnemyUnit): void {
  const { hp, strength } = s.defs[e.uid]!.rebirth!;
  e.maxHp = Math.ceil((e.maxHp * hp) / 100);
  Object.assign(e, { hp: e.maxHp, strength: e.strength + strength, block: 0, marked: false, lostThisRound: 0, step: 0, phase: 0, reborn: true });
  delete e.markedBy;
  delete e.foreseen;
  discharge(ev, e);
  if (s.flags[CORRODE + e.uid]) {
    delete s.flags[CORRODE + e.uid];
    ev.push({ type: 'statusRemoved', targetId: e.uid, statusId: 'corrode' });
  }
  ev.push({ type: 'reborn', targetId: e.uid, hp: e.hp, maxHp: e.maxHp, strength: e.strength });
  if (s.defs[e.uid]!.rebirth!.cores) e.cores = 'due';
  setIntent(ev, e, { kind: 'rest' }, 'planned');
}

/** Verlässt das Feld. Das zählt nicht als Sieg über ihn und löst nichts aus. */
function retreat(ev: BattleEvent[], e: EnemyUnit): void {
  e.hp = 0;
  e.block = 0;
  delete e.airborne;
  e.marked = false;
  delete e.markedBy;
  ev.push({ type: 'retreated', targetId: e.uid });
  setIntent(ev, e, null, 'defeated');
}

function comesTrue(s: BattleState, ev: BattleEvent[]): void {
  if (s.flags['vorahnung']) return;
  s.flags['vorahnung'] = 1;
  ev.push({ type: 'statusApplied', targetId: 'veyr', statusId: 'omen', value: 1 });
}

function defeat(s: BattleState, ev: BattleEvent[], u: HeroUnit | EnemyUnit): void {
  u.block = 0;
  delete u.airborne;
  if (u.side === 'hero') delete u.cloaked;
  for (const key of [CORRODE, RENEW, RALLY, RALLY_BY, NEXT_BLOCK, SEED_HEAL, STAND, TRAIL, TRAIL_BY, LOST]) delete s.flags[key + u.uid];
  if (u.side === 'hero') {
    u.wound = 0;
    u.jam = false;
  } else {
    u.marked = false;
    delete u.markedBy;
  }
  ev.push({ type: 'defeated', targetId: u.uid });
  if (u.side === 'enemy') {
    setIntent(ev, u, null, 'defeated');
    if (u.foreseen) comesTrue(s, ev);
    const { bounty } = s.defs[u.uid]!;
    if (bounty) {
      s.loot = (s.loot ?? 0) + bounty;
      ev.push({ type: 'loot', targetId: u.uid, amount: bounty });
    }
    fuse(s, ev, u);
    for (const e of alive(s.enemies)) {
      if (e.caller === u.uid && (s.defs[u.uid]!.summon || s.defs[u.uid]!.brood || s.defs[u.uid]!.rebirth?.cores)) {
        retreat(ev, e);
      } else if (e.uid === u.caller && e.intent?.kind === 'multiply') {
        setIntent(ev, e, { kind: 'multiply', count: broodOf(s, e).length }, 'weakened');
      } else if (!e.oath && s.defs[e.uid]!.oath?.when === u.defId) e.oath = 'due';
    }
  }
  settleHypnosis(s, ev);
  // Einer muss handeln können, sonst verlöre das Team eine ganze Runde.
  if (alive(s.heroes).length === 1) wake(ev, alive(s.heroes)[0]!);
  if (checkEnd(s, ev)) return;
  for (const e of alive(s.enemies)) {
    const it = e.intent;
    if (it?.kind === 'attack' && it.targetId === u.uid) {
      const orig = s.heroes.find((h) => h.uid === it.origTargetId && h.hp > 0 && !h.cloaked);
      const target = orig ?? lowestVisible(s);
      if (target) {
        const { origTargetId: _drop, ...rest } = it;
        setIntent(ev, e, { ...rest, targetId: target.uid }, 'retarget');
      } else setIntent(ev, e, { kind: 'rest', hidden: true }, 'retarget');
    } else if (it?.kind === 'guard' && it.targetId === u.uid) {
      setIntent(ev, e, { kind: 'block', amount: it.amount }, 'retarget');
    } else if (it?.kind === 'mend' && it.targetId === u.uid) {
      setIntent(ev, e, mendIntent(s, e, it.amount, false, it.transfer), 'retarget');
    } else if (it?.kind === 'hypnosis' && it.targetId === u.uid) {
      const target = chosen(s, e);
      if (target && s.defs[e.uid]!.voice) e.voiced = target.uid;
      setIntent(ev, e, target ? { ...it, targetId: target.uid } : { kind: 'rest' }, 'retarget');
    }
  }
}

function checkEnd(s: BattleState, ev: BattleEvent[]): boolean {
  if (s.phase !== 'player') return true;
  if (alive(s.heroes).length === 0) {
    s.phase = 'lost';
    ev.push({ type: 'battleLost' });
  } else if (alive(s.enemies).length === 0) {
    s.phase = 'won';
    ev.push({ type: 'battleWon' });
  }
  return s.phase !== 'player';
}

// ---------- Spieleraktion ----------

function applyEffect(s: BattleState, ev: BattleEvent[], actor: HeroUnit, fx: Effect, target: HeroUnit | EnemyUnit | undefined, group: boolean, shields: Map<string, number>, allowCombo = false): void {
  switch (fx.type) {
    case 'cloneHit':
      // Nur der Treffer selbst, keine Zusatzwirkung und keine Energie zurück.
      for (const hit of cloneSource(s, actor.uid)?.effects ?? []) {
        if (hit.type === 'damage' && s.phase === 'player') applyEffect(s, ev, actor, { ...hit, killEnergy: undefined, rupture: undefined, chain: undefined, opener: undefined, afterGuard: undefined, burst: undefined }, target, false, shields);
      }
      return;
    case 'stun':
    case 'sleep': {
      if (target?.side !== 'enemy') return;
      const hit = ev.some((x) => x.type === 'damage' && x.sourceId === actor.uid && x.targetId === target.uid && x.amount > 0);
      if (fx.type === 'sleep' || hit) controlUnit(s, ev, target, fx.type);
      return;
    }
    case 'bankEnergy':
      s.flags['bankEnergy'] = Math.min(BANK_CAP, (s.flags['bankEnergy'] ?? 0) + fx.amount);
      return;
    case 'recoil':
    case 'drain':
      // Preis und Entzug rechnet `useSkill` einmal je Einsatz ab.
      return;
    case 'intercept':
      if (target?.side !== 'hero' || target.uid === actor.uid || s.flags['guard']) return;
      s.flags['guard'] = target.slot + 1;
      s.flags['guardBy'] = actor.slot + 1;
      if (fx.mark) s.flags['guardMark'] = 1;
      ev.push({ type: 'statusApplied', targetId: target.uid, statusId: 'guarded', value: 1 });
      return;
    case 'stand':
      s.flags[STAND + actor.uid] = fx.amount;
      ev.push({ type: 'statusApplied', targetId: actor.uid, statusId: 'stand', value: fx.amount });
      return;
    case 'trail':
      if (target?.side !== 'enemy' || target.hp <= 0) return;
      s.flags[TRAIL + target.uid] = fx.amount;
      s.flags[TRAIL_BY + target.uid] = actor.slot + 1;
      ev.push({ type: 'statusApplied', targetId: target.uid, statusId: 'trail', value: fx.amount });
      return;
    case 'salvage':
      return;
    case 'debt':
      s.flags['debt'] = Math.max(s.flags['debt'] ?? 0, fx.amount);
      return;
    case 'shareLife':
      if (target?.side === 'hero') shareLife(s, ev, actor, target, fx.amount);
      return;
    case 'flight':
      return flightState(ev, actor, true);
    case 'cloak':
      actor.cloaked = true;
      ev.push({ type: 'statusApplied', targetId: actor.uid, statusId: 'cloak', value: 1 });
      return retargetCloak(s, ev);
    case 'removeBlock': {
      if (target?.side !== 'enemy' || target.hp <= 0) return;
      const amount = Math.min(target.block, fx.amount);
      if (amount === 0) return;
      target.block -= amount;
      ev.push({ type: 'blockRemoved', targetId: target.uid, amount, block: target.block });
      breakSeal(s, ev, target);
      return;
    }
    case 'damage': {
      const list = fx.to === 'all-enemies' ? alive(s.enemies) : target?.side === 'enemy' ? [target] : [];
      for (const e of list) {
        if (e.hp <= 0 || s.phase !== 'player') continue;
        if (e.airborne && fx.to !== 'all-enemies') { hurt(s, ev, actor.uid, e, fx.amount, 'skill', false, false, 'targeted'); continue; }
        let raw = fx.amount;
        const chained = !!fx.chain && !!e.hitBy?.some((id) => id !== actor.uid);
        const alliedMark = !!fx.direct && !fx.keepMark && e.marked && !!e.markedBy && e.markedBy !== actor.uid;
        const rallied = !!fx.direct && !!s.flags[RALLY + actor.uid] && !!s.flags[RALLY_BY + actor.uid] && s.heroes[s.flags[RALLY_BY + actor.uid]! - 1]?.uid !== actor.uid;
        if (fx.rupture) {
          const key = CORRODE + e.uid, acid = s.flags[key] ?? 0, spend = Math.min(acid, fx.rupture);
          if (spend) {
            raw += spend * 2;
            if (acid === spend) { delete s.flags[key]; ev.push({ type: 'statusRemoved', targetId: e.uid, statusId: 'corrode' }); }
            else { s.flags[key] = acid - spend; ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'corrode', value: acid - spend }); }
          }
        }
        if (fx.shieldSpend) {
          const used = Math.min(actor.block, fx.shieldSpend);
          actor.block -= used; raw += used;
          if (used) ev.push({ type: 'blockRemoved', targetId: actor.uid, amount: used, block: actor.block });
        }
        if (fx.execute && e.hp * 3 <= e.maxHp) raw += fx.execute;
        if (fx.direct && s.flags[RALLY + actor.uid]) {
          raw += s.flags[RALLY + actor.uid]!;
          delete s.flags[RALLY + actor.uid];
          delete s.flags[RALLY_BY + actor.uid];
          ev.push({ type: 'statusRemoved', targetId: actor.uid, statusId: 'rally' });
        }
        if (chained) raw += fx.chain!;
        if (fx.opener && !e.hitBy?.length) raw += fx.opener;
        if (fx.afterGuard && s.flags['caught'] === s.round - 1) raw += fx.afterGuard;
        if (fx.burst && s.flags['bankEnergy']) {
          raw += fx.burst * s.flags['bankEnergy'];
          delete s.flags['bankEnergy'];
        }
        if (fx.direct && actor.counter) {
          raw += actor.counter;
          delete actor.counter;
          ev.push({ type: 'statusRemoved', targetId: actor.uid, statusId: 'counter' });
        }
        const marked = !!fx.direct && e.marked, seen = e.marked;
        if (marked) {
          raw += has(s, 'klingenoel') ? MARK_BONUS_OIL : MARK_BONUS;
          if (!fx.keepMark) {
            e.marked = false;
            delete e.markedBy;
            ev.push({ type: 'statusRemoved', targetId: e.uid, statusId: 'marked' });
            const off = has(s, 'aetzschluessel') ? Math.min(4, e.block) : 0;
            if (off) {
              e.block -= off;
              relicEvent(ev, 'aetzschluessel');
              ev.push({ type: 'blockRemoved', targetId: e.uid, amount: off, block: e.block });
            }
            const low = has(s, 'zielfaden') ? lowestHero(s) : undefined;
            if (low) {
              relicEvent(ev, 'zielfaden');
              gainBlock(ev, low, 2);
            }
          }
        }
        if (fx.direct && has(s, 'korallfaden') && !s.flags['korall']) {
          s.flags['korall'] = 1;
          relicEvent(ev, 'korallfaden');
          raw += 5;
        }
        const r = s.defs[e.uid]!.reacts;
        if (r && !e.reacted && (r.kind === 'plate' ? raw >= r.from : r.kind === 'parry' && e.lastHitBy === actor.uid)) {
          const { less } = r as Extract<Reaction, { less: number }>;
          e.reacted = true;
          raw = Math.max(0, raw - less);
          ev.push({ type: 'reaction', actorId: e.uid, kind: r.kind, amount: less });
        }
        const hadBlock = e.block;
        const lost = hurt(s, ev, actor.uid, e, raw, 'skill', marked, fx.pierceBlock, fx.to === 'all-enemies' ? 'area' : 'targeted');
        const contact = lost > 0 || (raw > 0 && hadBlock > 0 && !fx.pierceBlock);
        if (allowCombo && contact && (chained || alliedMark || rallied) && (s.flags['teamCombo'] === undefined || s.round - s.flags['teamCombo'] >= 3) && s.phase === 'player') {
          s.flags['teamCombo'] = s.round;
          s.energy += 1;
          ev.push({ type: 'energy', amount: 1, energy: s.energy, combo: { actorId: actor.uid, targetId: e.uid } });
        }
        s.stats.damageByHero[actor.uid] = (s.stats.damageByHero[actor.uid] ?? 0) + lost;
        if (contact && !e.hitBy?.includes(actor.uid)) (e.hitBy ??= []).push(actor.uid);
        if (e.hp > 0 && e.block === 0 && (shields.get(e.uid) ?? 0) > 0 && has(s, 'bruchstein')) {
          shields.delete(e.uid);
          relicEvent(ev, 'bruchstein');
          hurt(s, ev, actor.uid, e, 4, 'relic');
        }
        if (e.hp <= 0 && s.phase === 'player') {
          const next = seen && has(s, 'blendglas') ? toughest(s) : undefined;
          if (next) {
            relicEvent(ev, 'blendglas');
            setMark(ev, next);
          }
          if (fx.killEnergy) gainEnergy(s, ev, fx.killEnergy);
          if (has(s, 'echoglocke') && !s.flags['echo']) {
            s.flags['echo'] = 1;
            relicEvent(ev, 'echoglocke');
            gainEnergy(s, ev, 1);
          }
        }
      }
      return;
    }
    case 'block': {
      if (fx.to === 'self') return gainBlock(ev, actor, fx.amount);
      if (fx.to === 'lowest-ally') {
        const low = lowestHero(s);
        if (low) gainBlock(ev, low, fx.amount);
        return;
      }
      if (group) alive(s.heroes).forEach((h) => gainBlock(ev, h, fx.amount));
      else if (target) gainBlock(ev, target, fx.amount);
      return;
    }
    case 'transferBlock': {
      if (target?.side !== 'hero' || target.hp <= 0 || target.uid === actor.uid) return;
      const amount = Math.min(actor.block, fx.amount);
      if (amount === 0) return;
      actor.block -= amount;
      ev.push({ type: 'blockRemoved', targetId: actor.uid, amount, block: actor.block });
      return gainBlock(ev, target, amount);
    }
    case 'nextBlock': {
      const list = group ? alive(s.heroes) : target?.side === 'hero' && target.hp > 0 ? [target] : [];
      for (const h of list) {
        const at = NEXT_BLOCK + h.uid;
        s.flags[at] = Math.max(s.flags[at] ?? 0, fx.amount);
        ev.push({ type: 'statusApplied', targetId: h.uid, statusId: 'nextBlock', value: s.flags[at]! });
      }
      return;
    }
    case 'heal': {
      if (target?.side !== 'hero' || target.hp <= 0) return;
      const amount = Math.min(fx.amount + (target.wound > 0 || target.jam ? (fx.afflicted ?? 0) : 0), target.maxHp - target.hp);
      target.hp += amount;
      ev.push({ type: 'healed', targetId: target.uid, amount, hp: target.hp });
      return;
    }
    case 'status': {
      if (fx.statusId !== 'marked') return;
      const list = fx.to === 'all-enemies' ? alive(s.enemies) : target?.side === 'enemy' ? [target] : [];
      list.forEach((e) => setMark(ev, e, actor.uid));
      return;
    }
    case 'brace':
      if (target?.side === 'hero' && target.hp > 0) target.brace = { by: actor.uid, amount: fx.amount };
      return;
    case 'foresee':
      if (target?.side === 'enemy' && target.hp > 0) target.foreseen = true;
      return;
    case 'energy':
      return gainEnergy(s, ev, fx.amount);
    case 'cleanse': {
      if (target?.side !== 'hero') return;
      let left = fx.count;
      if (left > 0 && target.control) {
        left -= 1;
        wake(ev, target);
      }
      if (left > 0 && s.hypnosis?.heroUid === target.uid) {
        left -= 1;
        release(s, ev);
      }
      if (left > 0 && target.wound > 0) {
        target.wound = 0;
        left -= 1;
        ev.push({ type: 'statusRemoved', targetId: target.uid, statusId: 'wound' });
      }
      if (left > 0 && target.jam) {
        target.jam = false;
        ev.push({ type: 'statusRemoved', targetId: target.uid, statusId: 'jam' });
      }
      return;
    }
    case 'reduceIntentDamage': {
      if (target?.side !== 'enemy') return;
      const it = target.intent;
      if (it?.kind !== 'attack' && it?.kind !== 'sweep') return;
      const by = it.kind === 'sweep' ? (fx.sweepAmount ?? SWEEP_DISRUPT) : fx.amount;
      const next = { ...it, damage: Math.max(0, it.damage - by) };
      if (fx.stripRider) delete next.rider;
      if (next.kind === 'attack') delete next.order;
      setIntent(ev, target, next, 'weakened');
      return;
    }
    case 'redirectIntent': {
      if (target?.side !== 'enemy' || target.intent?.kind !== 'attack') return;
      const to = visibleHeroes(s).sort((a, b) => b.block - a.block || a.slot - b.slot)[0];
      if (!to) return setIntent(ev, target, { kind: 'rest', hidden: true }, 'redirected');
      // Eine ausdrückliche Umlenkung gilt, auch wenn der Angriff sonst sein Ziel nachführt.
      const { origTargetId: _drop, tracks: _tracks, ...rest } = target.intent;
      setIntent(ev, target, { ...rest, targetId: to.uid }, 'redirected');
      gainBlock(ev, to, fx.blockBonus);
      return;
    }
    case 'reflectIntent': {
      if (target?.side !== 'enemy' || target.intent?.kind !== 'attack' || target.intent.reflected) return;
      const { tracks: _tracks, order: _order, bonus: _bonus, rider: _rider, woundAdd: _woundAdd, woundCap: _woundCap, origTargetId: _orig, ...it } = target.intent;
      // Die sichtbare Gegenreaktion fixiert den Angriff und seinen aktuellen Bonus. Kein Heldenstatus wird übertragen.
      setIntent(ev, target, { ...it, damage: it.damage + bonusOf(s, target), targetId: target.uid, origTargetId: it.targetId, reflected: true }, 'redirected');
      return;
    }
    case 'corrode': {
      const list = fx.to === 'all-enemies' ? alive(s.enemies) : target?.side === 'enemy' && target.hp > 0 ? [target] : [];
      for (const e of list) addCorrode(s, ev, e, fx.amount);
      return;
    }
    case 'seedHeal':
    case 'renew':
    case 'rally': {
      if (target?.side !== 'hero' || target.hp <= 0) return;
      const key = (fx.type === 'renew' ? RENEW : fx.type === 'seedHeal' ? SEED_HEAL : RALLY) + target.uid;
      if (fx.type === 'rally' && fx.amount >= (s.flags[key] ?? 0)) s.flags[RALLY_BY + target.uid] = actor.slot + 1;
      s.flags[key] = Math.max(s.flags[key] ?? 0, fx.amount);
      ev.push({ type: 'statusApplied', targetId: target.uid, statusId: fx.type, value: s.flags[key]! });
      return;
    }
    case 'reduceCooldown': {
      if (target?.side !== 'hero') return;
      for (const sk of skillsOf(s, target.defId)) {
        const st = s.skills[sk.id];
        if (st) st.readyRound -= fx.amount;
      }
      return;
    }
  }
}

function gainEnergy(s: BattleState, ev: BattleEvent[], amount: number): void {
  s.energy += amount;
  ev.push({ type: 'energy', amount, energy: s.energy });
}

/** Eigene LP als Preis. Kein Treffer: Block, Notkeim und Letzter Atem bleiben unberührt. */
function payLife(s: BattleState, ev: BattleEvent[], u: HeroUnit, amount: number): void {
  u.hp -= amount;
  s.stats.hpLost += amount;
  ev.push({ type: 'damage', sourceId: u.uid, targetId: u.uid, raw: amount, blocked: 0, amount, hp: u.hp, block: u.block, cause: 'transfer' });
}

function mend(ev: BattleEvent[], u: HeroUnit, most: number): number {
  const amount = Math.min(most, u.maxHp - u.hp);
  if (u.hp <= 0 || amount <= 0) return 0;
  u.hp += amount;
  ev.push({ type: 'healed', targetId: u.uid, amount, hp: u.hp });
  return amount;
}

/** Entzug sucht den Schwächsten unter denen, die gerade erst LP verloren haben. */
const lowestHurt = (s: BattleState): HeroUnit | undefined =>
  alive(s.heroes).filter((h) => s.flags[LOST + h.uid] && h.hp < h.maxHp).sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0];

/** Entzug holt nur zurück, was in der letzten Gegnerphase verloren ging. */
function recover(s: BattleState, ev: BattleEvent[], u: HeroUnit | undefined, most: number): void {
  const fresh = u ? s.flags[LOST + u.uid] ?? 0 : 0;
  if (!u || !fresh) return;
  const n = mend(ev, u, Math.min(most, fresh, DRAIN_CAP - (s.flags['drained'] ?? 0)));
  if (!n) return;
  s.flags['drained'] = (s.flags['drained'] ?? 0) + n;
  if (fresh === n) delete s.flags[LOST + u.uid]; else s.flags[LOST + u.uid] = fresh - n;
}

export interface UseResult extends StepResult {
  ok: boolean;
  reason?: Reason;
}

export function useSkill(state: BattleState, a: Action): UseResult {
  const check = validateAction(state, a);
  if (!check.ok) return { ok: false, reason: check.reason, state, events: [] };
  const s = clone(state);
  const ev: BattleEvent[] = [];
  const info = skillInfo(s, a.skillId);
  const actor = s.heroes.find((h) => h.uid === a.actorId)!;
  const group = info.def.target === 'all-living-allies';
  const target = group ? undefined : unitById(s, a.targetId);
  s.energy -= info.cost;
  const st = s.skills[a.skillId] ?? { readyRound: 0, usedRound: 0, uses: 0 };
  const again = s.mods?.[a.skillId] === 'nachhall' && st.uses === 0 && echoes(info.def);
  s.skills[a.skillId] = { readyRound: again ? s.round : s.round + info.def.cooldown + 1, usedRound: again ? 0 : s.round, uses: st.uses + 1 };
  s.stats.energyByHero[actor.uid] = (s.stats.energyByHero[actor.uid] ?? 0) + info.cost;
  s.stats.usesBySkill[a.skillId] = (s.stats.usesBySkill[a.skillId] ?? 0) + 1;
  const joins = !s.acted.includes(actor.uid);
  if (joins) s.acted.push(actor.uid);
  ev.push({ type: 'skillUsed', actorId: actor.uid, skillId: a.skillId, targetId: target?.uid, cost: info.cost });
  const turn = (s.turn ??= { tempo: 0, loud: false, spent: {} });
  turn.spent[actor.uid] = (turn.spent[actor.uid] ?? 0) + info.cost;
  if (info.cost >= LOUD_COST) turn.loud = true;
  if (info.def.effects.some((fx) => fx.type === 'damage' || fx.type === 'cloneHit')) turn.tempo = Math.min(MAX_TEMPO, turn.tempo + 1);
  else if (group || target?.side === 'hero') turn.tempo = Math.max(0, turn.tempo - 1);
  if (actor.jam) {
    actor.jam = false;
    ev.push({ type: 'statusRemoved', targetId: actor.uid, statusId: 'jam' });
  }
  const flank = turnsTo(s, info.def, target);
  if (s.facing && flank) {
    if (s.facing !== flank) ev.push({ type: 'facing', to: flank });
    s.facing = flank;
    s.turned = true;
  }
  /** Block vor der Fähigkeit: so zählt auch eine separate Blockentfernung als gebrochener Schild. */
  const shields = new Map(alive(s.enemies).map((e) => [e.uid, e.block]));
  const repeat = s.mods?.[a.skillId] === 'nachhall' && st.uses === 1 && st.readyRound === s.round;
  const comboEligible = info.cost > 0 && !repeat && !info.def.effects.some((fx) => fx.type === 'cloneHit');
  const price = info.def.effects.find((fx) => fx.type === 'recoil');
  if (price) payLife(s, ev, actor, price.amount);
  /** Wen vorher schon ein anderer getroffen hat und wer hier Wasser bringt, steht vor dem ersten Treffer fest. */
  const followed = new Set(s.enemies.filter((e) => e.hitBy?.some((id) => id !== actor.uid)).map((e) => e.uid));
  const original = new Set(s.enemies.filter((e) => !e.caller && !e.reborn).map((e) => e.uid));
  const hunted = s.enemies.filter((e) => s.flags[TRAIL + e.uid] && s.flags[TRAIL_BY + e.uid] !== actor.slot + 1).map((e) => ({ uid: e.uid, amount: s.flags[TRAIL + e.uid]! }));
  const from = ev.length;
  const mod = s.mods?.[a.skillId], first = st.uses === 0;
  // Zuschläge zählen einmal je Einsatz, beim ersten Treffer der Technik.
  let more = (has(s, 'hammerkopf') && info.def.cost >= HAMMER_COST ? 3 : 0) + (has(s, 'wetzstein') && info.def.cost === 1 ? 1 : 0) + (mod === 'zuender' && first ? 4 : 0);
  if (mod === 'riss' && target) applyEffect(s, ev, actor, { type: 'removeBlock', amount: 3 }, target, group, shields);
  for (const fx of info.def.effects) {
    if (s.phase !== 'player') break;
    const boosted = more && fx.type === 'damage' ? { ...fx, amount: fx.amount + more } : fx;
    if (boosted !== fx) more = 0;
    applyEffect(s, ev, actor, boosted, target, group, shields, comboEligible);
  }
  // Abschluss einmal je Einsatz, auch wenn der letzte Treffer den Kampf schon entschieden hat.
  const lost = new Map<string, number>(), fell = new Set<string>();
  for (const x of ev.slice(from)) {
    if (x.type === 'damage' && x.cause === 'skill' && x.sourceId === actor.uid && x.amount > 0) lost.set(x.targetId, (lost.get(x.targetId) ?? 0) + x.amount);
    if (x.type === 'defeated') fell.add(x.targetId);
  }
  const taken = [...lost.values()].reduce((n, x) => n + x, 0);
  for (const fx of info.def.effects) {
    if (fx.type === 'drain') recover(s, ev, fx.to === 'self' ? actor : lowestHurt(s), Math.min(taken, fx.amount + ([...lost.keys()].some((id) => followed.has(id)) ? fx.chain ?? 0 : 0)));
    if (fx.type === 'recoil' && fx.refund && target && fell.has(target.uid)) mend(ev, actor, fx.amount);
    if (fx.type === 'salvage' && [...lost.keys()].some((id) => original.has(id) && (!fx.last || fell.has(id)))) s.flags['salvage'] = Math.min(SALVAGE_CAP, Math.max(s.flags['salvage'] ?? 0, fx.amount));
  }
  if (comboEligible) for (const x of hunted) {
    const n = lost.get(x.uid);
    if (!n) continue;
    delete s.flags[TRAIL + x.uid];
    delete s.flags[TRAIL_BY + x.uid];
    ev.push({ type: 'statusRemoved', targetId: x.uid, statusId: 'trail' });
    recover(s, ev, lowestHurt(s), Math.min(n, x.amount));
  }
  if (echoEligible(info.def) && ev.some((x) => x.type === 'damage' && x.sourceId === actor.uid && x.cause === 'skill')) {
    actor.lastStrike = { round: s.round, skillId: a.skillId, order: Object.values(s.stats.usesBySkill).reduce((n, x) => n + x, 0) };
  }
  if (s.phase === 'player') {
    const low = lowestHero(s);
    if (mod === 'rand') gainBlock(ev, actor, 2);
    if (mod === 'schirm' && low) gainBlock(ev, low, 2);
    if (mod === 'tropfen' && first && low) mend(ev, low, 3);
    if (mod === 'kennung' && first && target?.side === 'enemy') setMark(ev, target, actor.uid);
    enemiesNotice(s, ev, actor, a.skillId);
  }
  if (joins && s.acted.length === 4 && s.phase === 'player' && has(s, 'staffelstab')) {
    relicEvent(ev, 'staffelstab');
    drainAll(s, ev, 2);
  }
  return { ok: true, state: s, events: ev };
}

/** Alle Gegner verlieren LP, durch Block hindurch und ohne Marken oder Zuschläge auszulösen. */
function drainAll(s: BattleState, ev: BattleEvent[], amount: number): void {
  for (const e of alive(s.enemies)) if (s.phase === 'player') hurt(s, ev, 'team', e, amount, 'relic');
}

// ---------- Beutel ----------

export function itemTargets(s: BattleState, index: number): string[] {
  const item = itemById[s.items?.[index] ?? ''];
  if (!item) return [];
  const does = (type: Effect['type']) => item.effects.some((fx) => fx.type === type);
  // Was gerade nichts bewirken würde, geht nicht verloren.
  if (does('reduceIntentDamage') && !alive(s.enemies).some((e) => e.intent?.kind === 'attack' || e.intent?.kind === 'sweep')) return [];
  if (does('cleanse') && !alive(s.heroes).some((h) => h.wound > 0 || h.jam || h.control || s.hypnosis?.heroUid === h.uid)) return [];
  return alive(s.heroes).filter((h) => item.target === 'team' || h.hp < h.maxHp).map((h) => h.uid);
}

/** Kostet keine Energie, geht einmal je Runde und zählt nicht als Aktion eines Helden. */
export function useItem(state: BattleState, index: number, targetId?: string): UseResult {
  const item = itemById[state.items?.[index] ?? ''];
  const no = (reason: Reason): UseResult => ({ ok: false, reason, state, events: [] });
  if (state.phase !== 'player') return no('phase');
  if (!item) return no('skill');
  if (state.itemRound === state.round) return no('item');
  const legal = itemTargets(state, index);
  if (item.target === 'team' ? !legal.length : !legal.includes(targetId ?? '')) return no('target');
  const s = clone(state);
  const group = item.target === 'team', target = group ? undefined : unitById(s, targetId);
  s.items!.splice(index, 1);
  s.itemRound = s.round;
  const ev: BattleEvent[] = [{ type: 'itemUsed', itemId: item.id, ...(target && { targetId: target.uid }) }];
  for (const fx of item.effects) {
    // Marken aus dem Beutel gehören niemandem und bringen deshalb keine Energie zurück.
    if (fx.type === 'status') alive(s.enemies).forEach((e) => setMark(ev, e));
    else {
      const each = fx.type === 'reduceIntentDamage' ? alive(s.enemies) : fx.type === 'cleanse' ? alive(s.heroes) : [target];
      for (const to of each) applyEffect(s, ev, alive(s.heroes)[0]!, fx, to, group, new Map());
    }
  }
  if (item.burn) drainAll(s, ev, item.burn);
  return { ok: true, state: s, events: ev };
}

export function previewItem(s: BattleState, index: number, targetId?: string): Preview {
  const r = useItem(s, index, targetId);
  return r.ok ? { ok: true, after: r.state, events: r.events } : { ok: false, reason: r.reason };
}

// ---------- Schleuse ----------

export interface SluiceInfo {
  uid: string;
  cost: number;
  used: boolean;
  /** Schaden der geladenen Welle ohne und mit offener Schleuse. */
  from: number;
  to: number;
}

/** Nur in der Runde, in der ein Gegner mit Schleuse eine Fläche lädt. Gebrochen heißt: nichts mehr zu öffnen. */
export function sluiceInfo(s: BattleState): SluiceInfo | null {
  for (const e of alive(s.enemies)) {
    const rule = s.defs[e.uid]!.sluice, it = e.intent;
    if (!rule || it?.kind !== 'charge' || it.next.kind !== 'sweep') continue;
    const now = chargedDamage(s, e), used = s.sluiceRound === s.round;
    const script = scriptOf(s, e), full = script[e.step % script.length] as Extract<Move, { kind: 'sweep' }>;
    return { uid: e.uid, cost: rule.cost, used, from: now + full.damage + GAUGE_DAMAGE * (s.defs[e.uid]!.gauge ? e.gauge ?? 0 : 0) - it.next.damage, to: used ? now : now - Math.min(it.next.damage, rule.less) };
  }
  return null;
}

/** Schwächt nur die geladene Welle. Kein Zug eines Helden, keine Abklingzeit, kein Würfel. */
export function openSluice(state: BattleState): UseResult {
  const no = (reason: Reason): UseResult => ({ ok: false, reason, state, events: [] });
  if (state.phase !== 'player') return no('phase');
  const info = sluiceInfo(state);
  if (!info) return no('target');
  if (info.used) return no('sluice');
  if (state.energy < info.cost) return no('energy');
  const s = clone(state), e = s.enemies.find((x) => x.uid === info.uid)!, it = e.intent as Extract<Intent, { kind: 'charge' }>, next = it.next as Extract<Move, { kind: 'sweep' }>;
  const { less } = s.defs[e.uid]!.sluice!;
  s.energy -= info.cost;
  s.sluiceRound = s.round;
  const ev: BattleEvent[] = [{ type: 'sluice', targetId: e.uid, less: Math.min(next.damage, less), cost: info.cost }];
  setIntent(ev, e, { ...it, next: { ...next, damage: Math.max(0, next.damage - less) } }, 'weakened');
  return { ok: true, state: s, events: ev };
}

export function previewSluice(s: BattleState): Preview {
  const r = openSluice(s);
  return r.ok ? { ok: true, after: r.state, events: r.events } : { ok: false, reason: r.reason };
}

/** Was die Gegner nach einer vollständig ausgeführten Fähigkeit daraus machen. */
function enemiesNotice(s: BattleState, ev: BattleEvent[], actor: HeroUnit, skillId: string): void {
  const struck = new Set(ev.map((x) => (x.type === 'damage' && x.cause === 'skill' && x.amount > 0 ? x.targetId : '')));
  for (const e of alive(s.enemies)) {
    const r = s.defs[e.uid]!.reacts;
    if (r && struck.has(e.uid)) {
      if (r.kind === 'phase' && !e.reacted && e.lastHitBy === actor.uid) {
        e.reacted = true;
        ev.push({ type: 'reaction', actorId: e.uid, kind: 'phase', amount: r.block });
        gainBlock(ev, e, r.block);
      }
      e.lastHitBy = actor.uid;
    }
    const it = e.intent;
    if (it?.kind === 'command' && it.skillId === skillId) {
      ev.push({ type: 'commanded', actorId: e.uid, skillId });
      for (const o of alive(s.enemies)) {
        gainBlock(ev, o, COMMAND.block);
        o.strength += COMMAND.strength;
        ev.push({ type: 'statusApplied', targetId: o.uid, statusId: 'strength', value: o.strength });
      }
      setIntent(ev, e, { kind: 'rest' }, 'planned');
      continue;
    }
    if (it?.kind !== 'attack') continue;
    if (it.order === skillId) {
      s.skills[skillId]!.readyRound += 1;
      const { order: _drop, ...rest } = it;
      e.intent = rest;
      ev.push({ type: 'ordered', actorId: e.uid, skillId });
    }
    const to = it.tracks ? busiest(s) : undefined;
    if (to && to.uid !== it.targetId) setIntent(ev, e, { ...(e.intent as typeof it), targetId: to.uid }, 'retarget');
  }
}

/** Freies Drehen: beliebig oft, solange in dieser Runde noch keine gezielte Aktion den Blick festgelegt hat. */
export function setFacing(state: BattleState, to: Flank): StepResult & { ok: boolean } {
  if (state.phase !== 'player' || !state.facing || state.turned) return { ok: false, state, events: [] };
  if (state.facing === to) return { ok: true, state, events: [] };
  return { ok: true, state: { ...clone(state), facing: to }, events: [{ type: 'facing', to }] };
}

// ---------- Gegnerphase ----------

export function endRound(state: BattleState): StepResult {
  if (state.phase !== 'player') return { state, events: [] };
  const s = clone(state);
  const ev: BattleEvent[] = [{ type: 'enemyPhase' }];
  let bonus = 0;
  if (has(s, 'taktgeber') && s.energy > 0) bonus += relicEvent(ev, 'taktgeber');
  if (has(s, 'doppelschluessel') && s.acted.length >= 4) bonus += relicEvent(ev, 'doppelschluessel');
  if (has(s, 'mauerkrone') && alive(s.heroes).some((h) => h.block >= CROWN_BLOCK)) bonus += relicEvent(ev, 'mauerkrone');
  if (has(s, 'eidring') && s.acted.length >= 3) s.flags['eidring'] = 1;
  for (const h of s.heroes) {
    delete h.counter;
    if (s.flags[RALLY + h.uid]) {
      delete s.flags[RALLY + h.uid]; delete s.flags[RALLY_BY + h.uid]; ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'rally' });
    }
  }
  s.energy = 0;
  for (const e of alive(s.enemies)) {
    // Wer mit seinem Anführer abzieht, ist hier schon weg.
    const key = CORRODE + e.uid, n = s.flags[key] ?? 0;
    if (!n || e.hp <= 0) continue;
    if (n === 1) { delete s.flags[key]; ev.push({ type: 'statusRemoved', targetId: e.uid, statusId: 'corrode' }); }
    else { s.flags[key] = n - 1; ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'corrode', value: n - 1 }); }
    // Ohne Rask im Team kommt die Ätzung aus einem Fundstück und zählt für niemanden.
    const rask = s.heroes.some((h) => h.uid === 'rask'), lost = hurt(s, ev, rask ? 'rask' : 'team', e, n + (has(s, 'gruenspan') ? 1 : 0), 'skill', false, true);
    if (rask) s.stats.damageByHero['rask'] = (s.stats.damageByHero['rask'] ?? 0) + lost;
    if (s.phase !== 'player') return { state: s, events: ev };
  }
  // Ab hier steht der Zuschlag fest: Was früher Zuschlagende am Ziel ändern, zählt nicht mehr.
  for (const e of alive(s.enemies)) {
    if (e.intent?.kind !== 'attack' || !e.intent.bonus) continue;
    const { bonus: _drop, ...rest } = e.intent;
    e.intent = { ...rest, damage: rest.damage + bonusOf(s, e) };
  }

  const held = woundsHeld(s);
  for (const h of s.heroes) {
    if (h.hp <= 0) continue;
    if (h.jam) {
      h.jam = false;
      ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'jam' });
    }
    if (h.wound > 0 && !held) {
      h.wound -= 1;
      hurt(s, ev, h.uid, h, has(s, 'salzkristall') ? WOUND_DAMAGE_SALT : WOUND_DAMAGE, 'wound');
      if (s.phase !== 'player') return { state: s, events: ev };
      if (h.wound === 0 && h.hp > 0) ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'wound' });
    }
  }

  // Alter Block fällt erst im eigenen Zug. Was ein Verbündeter in dieser Phase gegeben hat, bleibt.
  const fresh = new Map<string, number>();
  const note = (from: number) => { for (const x of ev.slice(from)) if (x.type === 'block') fresh.set(x.targetId, (fresh.get(x.targetId) ?? 0) + x.amount); };
  const before = ev.length;
  compel(s, ev);
  if (s.phase !== 'player') return { state: s, events: ev };
  note(before);
  for (const e of s.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    const tide = s.defs[e.uid]!.gauge === 'hold', acts = !controlActive(s, e), lostBefore = s.stats.hpLost;
    let rises = tide && !!e.dam && e.block > (fresh.get(e.uid) ?? 0);
    delete e.dam;
    e.block = Math.min(e.block, fresh.get(e.uid) ?? 0);
    const from = ev.length, did = e.intent.kind;
    if (!acts) ev.push({ type: 'enemyActed', actorId: e.uid, kind: 'rest' });
    else enemyTurn(s, ev, e, e.intent);
    note(from);
    if (tide && acts && did === 'block') e.dam = true;
    // Höchstens eine Stufe je Runde. Eine Welle leert den Pegel und füllt ihn nicht.
    rises ||= tide && acts && did === 'attack' && s.stats.hpLost > lostBefore;
    if (rises && s.phase === 'player' && did !== 'charge') fill(ev, e);
    if (s.phase !== 'player') return { state: s, events: ev };
  }

  if (s.hazard?.kind === 'storm' && stormIn(s) === 1) {
    ev.push({ type: 'storm', damage: s.hazard.damage });
    const list = has(s, 'sandanker') ? alive(s.enemies) : [...alive(s.heroes), ...alive(s.enemies)];
    for (const u of list) {
      hurt(s, ev, 'storm', u, s.hazard.damage, 'storm', false, false, 'area');
      if (s.phase !== 'player') return { state: s, events: ev };
    }
  }
  if (s.heroes.some((h) => skillsOf(s, h.defId).some((k) => k.effects.some((fx) => fx.type === 'drain')))) {
    for (const h of s.heroes) {
      const n = ev.reduce((a, x) => a + (x.type === 'damage' && x.targetId === h.uid && x.cause !== 'transfer' ? x.amount : 0), 0);
      if (n && h.hp > 0) s.flags[LOST + h.uid] = n; else delete s.flags[LOST + h.uid];
    }
  }
  beginRound(s, ev, bonus);
  return { state: s, events: ev };
}

function enemyTurn(s: BattleState, ev: BattleEvent[], e: EnemyUnit, it: Intent): void {
  let bounce = has(s, 'prellstein');
  const strike = (target: HeroUnit | EnemyUnit, { damage, rider, woundAdd, woundCap = Infinity }: Extract<Intent, { kind: 'attack' | 'sweep' }>) => {
    const held = target.block, from = ev.length;
    const lost = hurt(s, ev, e.uid, target, target.side === 'hero' ? facedDamage(s, e, damage) : damage, 'attack', false, false, it.kind === 'sweep' ? 'area' : it.kind === 'attack' && it.reflected ? 'other' : 'targeted');
    const stand = s.flags[STAND + target.uid];
    if (stand && held > 0 && lost === 0 && target.side === 'hero' && !target.cloaked && damage > 0 && e.hp > 0) {
      delete s.flags[STAND + target.uid];
      s.stats.damageByHero[target.uid] = (s.stats.damageByHero[target.uid] ?? 0) + hurt(s, ev, target.uid, e, stand, 'relic');
    }
    if (bounce && target.side === 'hero' && lost === 0 && e.hp > 0 && s.phase === 'player' && ev.slice(from).some((x) => x.type === 'damage' && x.targetId === target.uid && x.blocked > 0)) {
      bounce = false;
      relicEvent(ev, 'prellstein');
      hurt(s, ev, 'team', e, 2, 'relic');
    }
    if ((lost > 0 || rider === 'sleep') && target.side === 'hero' && target.hp > 0 && rider) {
      if (rider === 'stun' || rider === 'sleep') return controlUnit(s, ev, target, rider);
      if (rider === 'wound') target.wound = woundAdd ? Math.min(woundCap, target.wound + woundAdd) : WOUND_TICKS;
      if (rider === 'jam') target.jam = true;
      ev.push({ type: 'statusApplied', targetId: target.uid, statusId: rider, value: rider === 'wound' ? target.wound : 1 });
    }
  };
  const began = ev.length;
  ev.push({ type: 'enemyActed', actorId: e.uid, kind: it.kind, ...('targetId' in it && { targetId: it.targetId }), ...('heavy' in it && it.heavy && { heavy: true }) });
  switch (it.kind) {
    case 'attack': {
      let target = unitById(s, it.targetId);
      const by = s.heroes[(s.flags['guardBy'] ?? 0) - 1];
      const caught = !it.reflected && !!target && target.slot + 1 === s.flags['guard'] && target.side === 'hero' && !!by && by.hp > 0 && !by.airborne && !by.cloaked;
      if (caught) {
        ev.push({ type: 'guarded', actorId: by!.uid, sourceId: e.uid, targetId: target!.uid });
        target = by!;
        delete s.flags['guard'];
        s.flags['caught'] = s.round;
      }
      if (target && target.hp > 0) {
        strike(target, it);
        if (caught && s.flags['guardMark'] && s.phase === 'player') setMark(ev, e, by!.uid);
        // Ohne die eigene Verstärkung, denn wer den Schlag wiederholt, zählt seine dazu.
        e.lastStrike = { round: s.round, damage: Math.max(0, it.damage - e.strength) };
      }
      if (it.store && e.hp > 0) {
        e.storedEnergy = Math.min(CHARGE_CAP, (e.storedEnergy ?? 0) + CHARGE_STEP);
        ev.push({ type: 'statusApplied', targetId: e.uid, statusId: 'storedEnergy', value: e.storedEnergy });
      }
      if (it.release) discharge(ev, e);
      return;
    }
    case 'sweep':
      for (const h of alive(s.heroes)) {
        if (s.phase !== 'player') return;
        strike(h, it.burst ? { ...it, damage: it.damage + burstOf(h) } : it);
        if (it.burst && h.wound > 0) {
          h.wound = 0;
          ev.push({ type: 'statusRemoved', targetId: h.uid, statusId: 'wound' });
        }
      }
      if (it.builds && new Set(ev.slice(began).flatMap((x) => (x.type === 'damage' && x.sourceId === e.uid && x.cause === 'attack' && x.amount > 0 ? [x.targetId] : []))).size >= WAVE_HEROES) fill(ev, e);
      return;
    case 'block':
      return gainBlock(ev, e, it.amount);
    case 'guard': {
      const ally = s.enemies.find((o) => o.uid === it.targetId && o.hp > 0) ?? e;
      return gainBlock(ev, ally, it.amount);
    }
    case 'buff':
      for (const o of it.all ? alive(s.enemies) : [e]) {
        o.strength += it.amount;
        ev.push({ type: 'statusApplied', targetId: o.uid, statusId: 'strength', value: o.strength });
      }
      return;
    case 'mend': {
      const ally = s.enemies.find((o) => o.uid === it.targetId && o.hp > 0);
      if (!ally) return;
      if (it.transfer) {
        shareLife(s, ev, e, ally, it.amount);
        e.mended = true;
        return;
      }
      const amount = Math.min(it.amount, ally.maxHp - ally.hp);
      ally.hp += amount;
      e.mended = true;
      ev.push({ type: 'healed', targetId: ally.uid, amount, hp: ally.hp });
      return;
    }
    case 'summon':
      return spawn(s, ev, s.defs[e.uid]!.summon!.unit, e);
    case 'multiply':
      // Gezählt wird erst jetzt: Was ihr vorher erwischt habt, verdoppelt sich nicht mehr.
      if (it.fresh) {
        for (let n = 0; n < it.count; n++) spawn(s, ev, s.defs[e.uid]!.brood!.unit, e);
        return;
      }
      for (const _ of broodOf(s, e)) spawn(s, ev, s.defs[e.uid]!.brood!.unit, e);
      return;
    case 'hypnosis':
      return hypnotize(s, ev, e, it.targetId);
    case 'flee':
      retreat(ev, e);
      checkEnd(s, ev);
      return;
    case 'charge':
    case 'command':
    case 'rest':
      return;
  }
}

// ---------- Vorschau ----------

export interface Preview {
  ok: boolean;
  reason?: Reason;
  after?: BattleState;
  events?: BattleEvent[];
}

/** Dieselbe Routine wie `useSkill`; der Aufrufer übernimmt das Ergebnis nur nicht als neuen Zustand. */
export function previewAction(s: BattleState, a: Action): Preview {
  const r = useSkill(s, a);
  return r.ok ? { ok: true, after: r.state, events: r.events } : { ok: false, reason: r.reason };
}

export interface Forecast {
  hp: number;
  loss: number;
  dies: boolean;
  /** Der Treffer wäre tödlich, ein Fundstück fängt ihn auf. */
  saved: boolean;
}

/** Was passiert, wenn der Spieler jetzt die Runde beendet. */
export function forecast(s: BattleState): Record<string, Forecast> {
  // Die Keimung heilt erst nach dem Angriff. Die Vorschau zeigt den Treffer, nicht die Summe aus beidem.
  const flags = Object.fromEntries(Object.entries(s.flags).filter(([k]) => !k.startsWith(RENEW)));
  const { state: n, events } = endRound({ ...s, flags });
  const out: Record<string, Forecast> = {};
  for (const u of [...s.heroes, ...s.enemies]) {
    const hp = unitById(n, u.uid)!.hp;
    out[u.uid] = { hp, loss: Math.max(0, u.hp - hp), dies: u.hp > 0 && hp <= 0, saved: events.some((x) => x.type === 'saved' && x.targetId === u.uid) };
  }
  return out;
}
