import { heroById, loadout, skillById, ownerOf } from '../content/heroes';
import { altById } from '../content/alternatives';
import { contractById } from '../content/contracts';
import { itemById } from '../content/items';
import { modById } from '../content/mods';
import { questById } from '../content/quests';
import { enemyById } from '../content/enemies';
import { eventById } from '../content/events';
import { relics } from '../content/relics';
import { upgradeById } from '../content/upgrades';
import { sectionNames, worlds } from '../content/worlds';
import { GAUGE_MAX, BANK_CAP, NEXT_BLOCK, CORRODE, CORRODE_CAP, RALLY, RALLY_BY, SEED_HEAL, RENEW, STAND, TRAIL, TRAIL_BY, LOST, DRAIN_CAP, SALVAGE_CAP, resolveSkill } from './battle';
import { isMaster } from '../content/masteries';
import { SALVAGE_WORLD, SAVE_VERSION, bagSize, isTeam, masterOptions, maxDifficulty, type RunMode, type RunState } from './run';
import type { Grade, MasterId } from './types';

export function serializeRun(r: RunState): string {
  return JSON.stringify(r);
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, min = 0, max = Infinity): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const list = (v: unknown, ok: (x: unknown) => boolean): v is unknown[] => Array.isArray(v) && v.every(ok);
const dict = (v: unknown, ok: (x: unknown, key: string) => boolean): v is Obj => isObj(v) && Object.entries(v).every(([k, x]) => ok(x, k));
const known = (table: Obj) => (v: unknown): boolean => typeof v === 'string' && Object.hasOwn(table, v);

const isRelic = (v: unknown): boolean => relics.some((x) => x.id === v);
/** `a`, `b` oder mit Meisterung `a+kern`. Nur was diese Fassung wirklich anbietet, zählt. */
const isUpgradeMap = (v: unknown): boolean => dict(v, (x, k) => {
  const [variant, master, more] = String(x).split('+');
  return Object.hasOwn(upgradeById, `${k}_${variant}`) && more === undefined && (master === undefined || masterOptions(k, variant as 'a' | 'b').includes(master as MasterId));
});
const isOpt = (v: unknown, ok: (x: unknown) => boolean): boolean => v === undefined || ok(v);
/** Je Platz höchstens eine gelernte Fähigkeit. */
const isLearned = (v: unknown): boolean => list(v, known(altById)) && new Set((v as string[]).map((id) => altById[id]!.replaces)).size === v.length;
const isMods = (v: unknown): boolean => dict(v, (x, k) => known(modById)(x) && Object.hasOwn(skillById, k));
const isBag = (o: Obj): boolean => list(o['items'], known(itemById)) && o['items'].length <= bagSize(o as unknown as RunState);
const hasBuild = (o: Obj): boolean => isOpt(o['learned'], isLearned) && isOpt(o['mods'], isMods) && (o['items'] === undefined || (Array.isArray(o['relics']) && isBag(o)));
const isCounter = (v: unknown): boolean => dict(v, (x) => typeof x === 'number');
/** Ein Vermerk für die nächste Runde gehört immer einem Helden aus diesem Kampf. */
const isFlags = (v: unknown, heroes: unknown, enemies: unknown): boolean => isCounter(v) && Object.entries(v as Record<string, number>).every(([k, n]) => {
  const prefix = [NEXT_BLOCK, RENEW, RALLY, RALLY_BY, SEED_HEAL, CORRODE, STAND, TRAIL_BY, TRAIL, LOST].find((x) => k.startsWith(x));
  if (k === 'bankEnergy') return int(n, 1, BANK_CAP);
  if (k === 'teamCombo') return int(n, 1);
  if (k === 'guard' || k === 'guardBy') return int(n, 1, (heroes as unknown[]).length);
  if (k === 'guardMark') return n === 1;
  if (k === 'debt') return int(n, 1, 2);
  if (k === 'drained') return int(n, 1, DRAIN_CAP);
  if (k === 'salvage') return int(n, 1, SALVAGE_CAP);
  if (k === 'caught') return int(n, 1);
  if ((prefix === RALLY_BY || prefix === TRAIL_BY) && !int(n, 1, (heroes as unknown[]).length)) return false;
  return !prefix || (int(n, 1, prefix === CORRODE ? CORRODE_CAP : 99) && (([CORRODE, TRAIL, TRAIL_BY].includes(prefix) ? enemies : heroes) as { uid: string }[]).some((h) => k === prefix + h.uid));
});
const isStats = (v: unknown, numbers: string[]): boolean => isObj(v) && numbers.every((k) => int(v[k])) && ['energyByHero', 'usesBySkill', 'damageByHero'].every((k) => isCounter(v[k]));

function isMap(m: unknown): boolean {
  if (!isObj(m) || !int(m['layers'], 1) || !Array.isArray(m['nodes']) || m['nodes'].length === 0) return false;
  const sections = m['sections'];
  if (!isOpt(sections, (x) => list(x, (n) => int(n, 1)) && x.length === sectionNames.length && (x as number[]).reduce((a, n) => a + n + 1, 0) === m['layers'])) return false;
  const ids = new Set(m['nodes'].map((n: unknown) => (isObj(n) ? n['id'] : undefined)));
  return m['nodes'].every((n: unknown) => isObj(n) && typeof n['id'] === 'string' && int(n['layer']) && Number.isFinite(n['col']) && ['battle', 'elite', 'rest', 'event', 'shop', 'boss'].includes(String(n['type'])) && list(n['next'], (x) => ids.has(x)));
}

/** `wuestenschatten` hieß der zweite Boss vor der Aufteilung in zwei Klauen; laufende Kämpfe damit gehen weiter. */
function isBattle(b: unknown, team: unknown[]): boolean {
  if (!isObj(b) || !isObj(b['defs']) || !['player', 'won', 'lost'].includes(String(b['phase']))) return false;
  const defs = b['defs'];
  const unit = (u: unknown): u is Obj => isObj(u) && typeof u['uid'] === 'string' && typeof u['name'] === 'string' && int(u['slot']) && int(u['maxHp'], 1) && int(u['hp'], 0, u['maxHp']) && int(u['block']) && isOpt(u['airborne'], (v) => v === true) && (u['airborne'] !== true || (u['hp'] as number)>0);
  const round = b['round'] as number;
  const control = (u: Obj): boolean => isOpt(u['controlWard'], (v) => int(v, 1, round + 3)) && isOpt(u['control'], (v) => isObj(v) && ['stun', 'sleep'].includes(String(v['kind'])) && int(v['round'], round, round + 1));
  /** Es zählt die verbesserte Fassung: Manche Technik macht erst mit ihr Schaden. */
  const hits = (id: string): boolean => isUpgradeMap(b['upgrades']) && resolveSkill(id, b['upgrades'] as Record<string, Grade>)!.effects.some((fx) => fx.type === 'damage');
  const heroStrike = (u: Obj): boolean => isOpt(u['lastStrike'], (v) => isObj(v) && int(v['round'], 1, round) && int(v['order'], 1) && typeof v['skillId'] === 'string' && ownerOf[v['skillId']] === u['uid'] && hits(v['skillId']));
  const enemyStrike = (u: Obj): boolean => isOpt(u['lastStrike'], (v) => isObj(v) && int(v['round'], 1, round) && int(v['damage'])) && isOpt(u['storedEnergy'], (v) => int(v, 1, 6));
  const heroes = list(b['heroes'], (u) => unit(u) && control(u) && heroStrike(u) && team.includes(u['defId']) && int(u['wound']) && typeof u['jam'] === 'boolean' && isOpt(u['cloaked'], (v) => v === true) && (u['cloaked'] !== true || (u['hp'] as number)>0));
  const enemies = list(b['enemies'], (u) => unit(u) && control(u) && enemyStrike(u) && (known(enemyById)(u['defId']) || u['defId'] === 'wuestenschatten') && Object.hasOwn(defs, u['uid'] as string) && u['cloaked'] === undefined && (u['airborne'] !== true || (isObj(defs[u['uid'] as string]) && (defs[u['uid'] as string] as Obj)['flight']===true)) && (u['oath'] === undefined || (['due', 'done'].includes(String(u['oath'])) && isObj((defs[u['uid'] as string] as Obj)['oath']))) && int(u['step']) && (u['intent'] === null || (isObj(u['intent']) && typeof u['intent']['kind'] === 'string')));
  const up = (l: unknown, uid: unknown) => (l as Obj[]).find((u) => u['uid'] === uid && (u['hp'] as number) > 0);
  /** Nur wer hypnotisieren kann, hält jemanden, und nur einen lebenden Helden gegen einen anderen lebenden. */
  const held = (x: unknown): boolean => {
    if (!isObj(x) || b['phase'] !== 'player' || x['expiresRound'] !== b['round'] || !int(x['damage']) || x['heroUid'] === x['victimUid']) return false;
    const hero = up(b['heroes'], x['heroUid']), caster = up(b['enemies'], x['casterUid']);
    if (!hero || !caster || !up(b['heroes'], x['victimUid']) || !((defs[caster['uid'] as string] as Obj)['script'] as unknown[]).some((m) => isObj(m) && m['kind'] === 'hypnosis')) return false;
    return x['skillId'] === null || loadout(hero['defId'] as string, b['learned'] as string[] | undefined).some((k) => k.id === x['skillId'] && hits(k.id));
  };
  /** Was ein Boss sich merkt, passt zu dem, was seine gespeicherten Regeln kennen. */
  const memory = (u: Obj): boolean => {
    const d = defs[u['uid'] as string] as Obj, it = isObj(u['intent']) ? u['intent'] : {}, cores = isObj(d['rebirth']) ? d['rebirth']['cores'] : undefined, yes = (v: unknown) => v === true;
    return isOpt(u['gauge'], (v) => !!d['gauge'] && int(v, 1, GAUGE_MAX)) && isOpt(u['dam'], (v) => yes(v) && d['gauge'] === 'hold') && isOpt(u['cracked'], (v) => int(v, 1, round)) && isOpt(u['pause'], (v) => yes(v) && yes(d['paired']))
      && isOpt(u['voiced'], (v) => yes(d['voice']) && team.includes(v)) && isOpt(u['cores'], (v) => ['due', 'done'].includes(String(v)) && yes(u['reborn']) && Array.isArray(cores) && list(cores, (c) => isObj(c) && known(enemyById)(c['id'])))
      && isOpt(u['fused'], (v) => u['cores'] === 'done' && ['power', 'shield'].includes(String(v))) && (it['kind'] !== 'command' || known(skillById)(it['skillId']));
  };
  const reborn = (u: Obj): boolean => {
    const d = defs[u['uid'] as string];
    return u['reborn'] === undefined || (u['reborn'] === true && isObj(d) && isObj(d['rebirth']) && Array.isArray(d['rebirth']['script']) && d['rebirth']['script'].length > 0);
  };
  /** Ein Verbund braucht einen Partner, den es gibt. */
  const bond = (u: Obj): boolean => {
    const x = isObj(u['intent']) ? u['intent']['bonus'] : undefined;
    return !isObj(x) || x['when'] !== 'partner' || (known(enemyById)(x['partnerId']) && int(x['amount'], 1));
  };
  return heroes && enemies && (b['heroes'] as unknown[]).length === team.length && (b['enemies'] as unknown[]).length > 0
    && dict(defs, (d) => isObj(d) && Array.isArray(d['script']) && d['script'].length > 0)
    && dict(b['skills'], (x, k) => Object.hasOwn(skillById, k) && isObj(x) && typeof x['readyRound'] === 'number' && int(x['uses']))
    && (b['facing'] === undefined || b['facing'] === 'left' || b['facing'] === 'right')
    && (b['loot'] === undefined || int(b['loot']))
    && (b['enemies'] as Obj[]).every((u) => reborn(u) && memory(u) && bond(u) && isOpt(u['markedBy'], (id) => u['marked'] === true && team.includes(id)))
    && isOpt((b['flags'] as Obj)?.teamCombo, (n) => int(n, 1, round)) && isOpt(b['learned'], isLearned) && isOpt(b['hypnosis'], held)
    && (b['turn'] === undefined || (isObj(b['turn']) && int(b['turn']['tempo']) && typeof b['turn']['loud'] === 'boolean' && isCounter(b['turn']['spent'])))
    && hasBuild(b) && isOpt(b['itemRound'], (x) => int(x)) && isOpt(b['sluiceRound'], (x) => int(x))
    && int(b['round'], 1) && int(b['energy']) && int(b['maxEnergy']) && typeof b['rng'] === 'number'
    && isUpgradeMap(b['upgrades']) && list(b['relics'], isRelic) && isFlags(b['flags'], b['heroes'], b['enemies']) && Array.isArray(b['acted']) && isStats(b['stats'], ['hpLost']);
}

const isReward = (w: unknown): boolean => isObj(w) && typeof w['title'] === 'string' && int(w['water']) && typeof w['boonTaken'] === 'boolean' && typeof w['relicTaken'] === 'boolean' && typeof w['boss'] === 'boolean' && isOpt(w['rerolls'], (x) => int(x)) && isOpt(w['extra'], (x) => int(x)) && isOpt(w['practiceSwap'], (v) => typeof v === 'boolean') && (!w['practiceSwap'] || (w['boss'] === false && !w['camp'] && w['extra'] === undefined && list(w['boons'], (x) => isObj(x) && x['kind'] === 'skill') && (w['boons'] as unknown[]).length <= 2)) && isOpt(w['item'], known(itemById))
  && isOpt(w['mods'], (l) => list(l, (x) => isObj(x) && known(skillById)(x['skillId']) && known(modById)(x['mod'])))
  && list(w['relics'], isRelic) && list(w['boons'], (x) => isObj(x) && (x['kind'] === 'upgrade' ? known(upgradeById)(x['id']) : x['kind'] === 'master' ? known(skillById)(x['id']) && isMaster(x['master']) : x['kind'] === 'skill' ? known(altById)(x['id']) : x['kind'] === 'item' ? known(itemById)(x['id']) : x['kind'] === 'mod' ? known(skillById)(x['skillId']) && known(modById)(x['mod']) : x['kind'] === 'water' ? int(x['amount']) : x['kind'] === 'vigor' && known(heroById)(x['heroId']) && int(x['amount'])));
const isShop = (v: unknown): boolean => list(v, (x) => isObj(x) && int(x['price']) && typeof x['sold'] === 'boolean' && (x['kind'] === 'relic' ? isRelic(x['id']) : x['kind'] === 'upgrade' ? known(upgradeById)(x['id']) : x['kind'] === 'master' ? known(skillById)(x['id']) && isMaster(x['master']) : x['kind'] === 'skill' ? known(altById)(x['id']) : x['kind'] === 'item' ? known(itemById)(x['id']) : x['kind'] === 'heal' && int(x['amount'])));

function isRun(r: unknown): r is RunState {
  if (!isObj(r) || r['version'] !== SAVE_VERSION || typeof r['seed'] !== 'string' || typeof r['rng'] !== 'number') return false;
  const team = r['team'], map = r['map'], maxHp = r['maxHp'], hp = r['hp'];
  if (!isTeam(team) || !isMap(map) || !isOpt(r['id'], (x) => typeof x === 'string' && x !== '')) return false;
  if (!isOpt(r['wins'], (x) => int(x)) || !isOpt(r['known'], (x) => int(x)) || !isOpt(r['salvaged'], (x) => int(x, 0, SALVAGE_WORLD))) return false;
  if (!isOpt(r['mode'], (x) => x === 'kurz' || x === 'expedition') || (r['mode'] === 'expedition') !== ((map as Obj)['sections'] !== undefined)) return false;
  if (!isOpt(r['coop'], (x) => x === true)) return false;
  const nodes = (map as unknown as RunState['map']).nodes.map((n) => n.id);
  if (!isObj(maxHp) || !isObj(hp) || !team.every((id) => int(maxHp[id as string], 1) && int(hp[id as string], 0, maxHp[id as string] as number))) return false;
  if (!int(r['difficulty'], 0, maxDifficulty[(r['mode'] as RunMode | undefined) ?? 'kurz']) || !int(r['act'], 0, worlds.length - 1) || !int(r['water']) || !int(r['fights'])) return false;
  if (!(r['pos'] === null || nodes.includes(r['pos'] as string)) || !list(r['path'], (x) => nodes.includes(x as string))) return false;
  if (!isUpgradeMap(r['upgrades']) || !list(r['relics'], isRelic) || !Array.isArray(r['restUsed']) || !list(r['seenEvents'], known(eventById))) return false;
  if (!(r['pending'] === null || isObj(r['pending'])) || !isStats(r['stats'], ['battles', 'rounds', 'waterEarned', 'hpLost'])) return false;
  if (!hasBuild(r) || !isOpt(r['contract'], (x) => x === null || known(contractById)(x)) || !isOpt(r['offers'], (x) => list(x, known(contractById)))) return false;
  if (!isOpt(r['bossEncounter'], (x) => worlds[r['act'] as number]!.encounters.boss.some((ids) => JSON.stringify(ids) === JSON.stringify(x)))) return false;
  if (!isOpt(r['quest'], (q) => isObj(q) && known(questById)(q['id']) && int(q['n']) && isOpt(q['done'], (x) => typeof x === 'boolean'))) return false;
  switch (r['screen']) {
    case 'contract': return Array.isArray(r['offers']);
    case 'battle': return isBattle(r['battle'], team) && ['easy', 'normal', 'elite', 'boss'].includes(String(r['battleTier']));
    case 'reward': return isReward(r['reward']);
    case 'shop': return isShop(r['shop']);
    case 'event': return known(eventById)(r['eventId']) && (r['eventChoice'] === null || int(r['eventChoice'], 0, eventById[r['eventId'] as string]!.choices.length - 1));
    case 'map': case 'rest': case 'learn': case 'interlude': case 'won': case 'lost': return true;
    default: return false;
  }
}

/** Gibt nur vollständige Spielstände der aktuellen Version zurück. Nur bekannte P23-Anzeigenamen und alte Reflexionsziele werden migriert. */
export function loadRun(text: string | null): RunState | null {
  if (!text) return null;
  try {
    const r: unknown = JSON.parse(text);
    if (!isRun(r)) return null;
    if (r.battle) {
      // Runtime aliases intentionally keep the old IDs; no progress or equipped upgrades are lost.
      for (const enemy of r.battle.enemies) {
        if (['spiegelspaeher', 'spiegelrichterin', 'schleierwacht'].includes(enemy.defId)) {
          const current = enemyById[enemy.defId]!;
          enemy.name = current.name;
          Object.assign(r.battle.defs[enemy.uid]!, { name: current.name, line: current.line });
        }
        if (enemy.intent?.kind === 'attack' && enemy.intent.targetId.startsWith('e') && !(enemy.intent.reflected === true && enemy.intent.targetId === enemy.uid)) {
          const target = r.battle.heroes.find((h) => h.uid === (enemy.intent as { origTargetId?: string }).origTargetId && h.hp > 0) ?? r.battle.heroes.find((h) => h.hp > 0);
          if (target) { enemy.intent.targetId = target.uid; delete enemy.intent.origTargetId; }
        }
      }
    }
    return r;
  } catch {
    return null;
  }
}
