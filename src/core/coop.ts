/**
 * Ein ganzer Run zu zweit: zwei Geräte, je zwei Helden, eine gemeinsame Energie.
 *
 * Der Gastgeber führt den Run. Vorher wählen beide ihre Helden (`Draft`), danach geht jeder Schritt außerhalb der Kämpfe nur gemeinsam:
 * Einer wählt etwas, der andere stimmt zu oder wählt dasselbe. Den neuen Stand verschickt der Gastgeber ganz.
 *
 * Im Kampf werden nur die Züge verschickt. Beide Geräte rechnen selbst, das Ergebnis ist bei gleichen Zügen gleich. Eine Prüfsumme bemerkt, wenn es das einmal nicht ist.
 * Damit niemand auf das Netz wartet, zeigt der Gast seinen Zug sofort und schickt mit, was er davon erwartet. Kam der Gastgeber dazwischen,
 * gilt der Zug trotzdem, solange er mindestens so viel bewirkt. Nur sonst wird er zurückgenommen.
 */
import { heroById, heroes, ownerOf, skillById, startTeam } from '../content/heroes';
import { lastUnlock } from '../content/unlocks';
import { endRound, openSluice, reasonText, setFacing, useItem, useSkill } from './battle';
import { hashSeed } from './rng';
import { finishBattle, maxDifficulty, newRun, type RunMode, type RunState } from './run';
import { loadRun } from './save';
import type { BattleEvent, BattleState, Flank } from './types';

/** Erhöhen, sobald sich Nachrichten oder Kampfregeln ändern. Sonst rechnen ein altes und ein neues Fenster verschieden. */
export const COOP_VERSION = 4;

/** 0 ist der Gastgeber, 1 der Gast. */
export type Seat = 0 | 1;
/** Was jemand im Kampf tun kann. Beutel, Schleuse und Blick gehören beiden. */
export type Act = { k: 'skill'; skillId: string; targetId?: string } | { k: 'item'; index: number; targetId?: string } | { k: 'sluice' } | { k: 'face'; to: Flank };
export type Move = Act | { k: 'end' };

/** Die Aufstellung vor dem Aufbruch, vorne zuerst. Jeder stellt zwei Helden, keiner kommt doppelt vor. */
export interface Draft { line: { id: string; seat: Seat }[]; mode: RunMode; difficulty: number }
/** Ein laufender Run. `log` sind die Züge seit Beginn des Kampfs, der in `run.battle` steht. */
export interface Trip { run: RunState; guest: string[]; log: Move[] }
export type CoopSave = { draft: Draft } | Trip;

/** Woran der andere erkennt, was gemeint ist: ein Merkmal des angetippten Knopfs, etwa `data-node`, und sein Wert. */
export interface Mark { by: string; value: string }
/** Ein Wunsch für den nächsten Schritt. Zwei gleiche Prüfsummen heißen: beide wollen dasselbe. */
export interface Pick { sum: number; label: string; mark?: Mark }

/** Eine Verbindung zum anderen Gerät. Nachrichten kommen vollständig und in Reihenfolge an. */
export interface Link {
  send(msg: Message): void;
  /** Was vorher ankam, wird nachgereicht. */
  listen(on: { message(msg: unknown): void; closed(): void; /** Das Netz stockt oder ist wieder da. Nichts geht verloren. */ stalled?(on: boolean): void }): void;
  close(): void;
}

export type Message =
  | { t: 'hello'; v: number }
  /** Aufstellung: der Gastgeber schickt den Stand, der Gast seinen Wunsch. */
  | { t: 'draft'; v: number; step: number; draft: Draft; ready: [boolean, boolean] }
  | { t: 'cast'; step: number; act: 'take' | 'front'; id: string }
  /** Der Run nach einem gemeinsamen Schritt oder nach einer neuen Verbindung. */
  | { t: 'start'; v: number; step: number; run: RunState; guest: string[]; log: Move[]; ready: [boolean, boolean]; sum: number; pick: Pick | null }
  /** Den Folgestand schickt nur der Gast mit, der Gastgeber hat seinen eigenen schon. */
  | { t: 'pick'; step: number; pick: Pick | null; next?: RunState }
  /** Zug des Gasts. `saw` ist die Wirkung, die er in der Vorschau gesehen hat. */
  | { t: 'ask'; step: number; round: number; act: Act; saw: number[] }
  /** Fertig mit der Runde oder mit der Aufstellung. `round` sagt, mit welcher. */
  | { t: 'want'; step: number; round: number; on: boolean }
  | { t: 'move'; move: Move; by: Seat; sum: number }
  /** `seen` zählt, wie viele Züge und Wünsche des Gasts darin schon berücksichtigt sind. */
  | { t: 'ready'; ready: [boolean, boolean]; seen: number }
  | { t: 'no'; text: string }
  /** Welche Fähigkeit der andere gerade in der Hand hat. Reine Anzeige. */
  | { t: 'aim'; skillId: string | null };

export interface CoopEvents {
  /** Aufstellung oder Run stehen neu da: Beginn, gemeinsamer Schritt oder Wiederaufbau. */
  start(): void;
  step(state: BattleState, events: BattleEvent[]): void;
  /** Bereitschaft, Aufstellung, Wünsche, Verbindung oder Zielen haben sich geändert, der Stand des Runs nicht. */
  info(): void;
  refuse(text: string): void;
  lost(): void;
  /** Beide Geräte rechnen verschieden. Hier hilft nur dieselbe Version. */
  broken(): void;
}

const STALE = 'Dein Mitspieler war schneller. Schau noch einmal.', LATE = 'Die Runde war schon zu Ende.', FOREIGN = 'Diesen Helden führt dein Mitspieler', TAKEN = 'Diesen Helden hat schon dein Mitspieler';
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x);
const isPair = (x: unknown): x is [boolean, boolean] => Array.isArray(x) && x.length === 2 && x.every((y) => typeof y === 'boolean');
const isSkill = (x: unknown): x is string => typeof x === 'string' && Object.hasOwn(skillById, x);
const isHero = (x: unknown): x is string => typeof x === 'string' && Object.hasOwn(heroById, x);
const isTarget = (x: unknown): x is string | undefined => x === undefined || typeof x === 'string';
const isAct = (x: unknown): x is Act => isObj(x) && ((x['k'] === 'skill' && isSkill(x['skillId']) && isTarget(x['targetId'])) || (x['k'] === 'item' && isInt(x['index']) && isTarget(x['targetId'])) || x['k'] === 'sluice' || (x['k'] === 'face' && (x['to'] === 'left' || x['to'] === 'right')));
const isMove = (x: unknown): x is Move => isAct(x) || (isObj(x) && x['k'] === 'end');
const isLog = (x: unknown): x is Move[] => Array.isArray(x) && x.length < 5000 && x.every(isMove);
const isDraft = (x: unknown): x is Draft => isObj(x) && Array.isArray(x['line']) && x['line'].length === 4 && x['line'].every((y) => isObj(y) && isHero(y['id']) && (y['seat'] === 0 || y['seat'] === 1))
  && new Set(x['line'].map((y) => y.id)).size === 4 && x['line'].filter((y) => y.seat === 1).length === 2 && (x['mode'] === 'kurz' || x['mode'] === 'expedition') && isInt(x['difficulty']) && x['difficulty'] >= 0 && x['difficulty'] <= maxDifficulty[x['mode'] as RunMode];
const isText = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;
const isPick = (x: unknown): x is Pick | null => x === null || (isObj(x) && isInt(x['sum']) && isText(x['label'], 120) && (x['mark'] === undefined || (isObj(x['mark']) && isText(x['mark']['by'], 40) && /^data-[a-z-]+$/.test(x['mark']['by'] as string) && isText(x['mark']['value'], 80))));

/** Zwei verschiedene Helden aus dem Team des Runs. */
const isShare = (x: unknown, team: string[]): x is string[] => Array.isArray(x) && x.length === 2 && new Set(x).size === 2 && x.every((id) => team.includes(id as string));

/** Was vom anderen Gerät kommt, gilt erst nach dieser Prüfung. Den Run selbst prüft `tripRun`, sobald er gebraucht wird. */
export function parseMessage(m: unknown): Message | null {
  if (!isObj(m)) return null;
  const ok = ((): boolean => {
    switch (m['t']) {
      case 'hello': return isInt(m['v']);
      case 'draft': return isInt(m['v']) && isInt(m['step']) && isDraft(m['draft']) && isPair(m['ready']);
      case 'cast': return isInt(m['step']) && (m['act'] === 'take' || m['act'] === 'front') && isHero(m['id']);
      case 'start': return isInt(m['v']) && isInt(m['step']) && isObj(m['run']) && Array.isArray(m['guest']) && isLog(m['log']) && isPair(m['ready']) && isInt(m['sum']) && isPick(m['pick']);
      case 'pick': return isInt(m['step']) && isPick(m['pick']) && (m['next'] === undefined || isObj(m['next']));
      case 'ask': return isInt(m['step']) && isInt(m['round']) && isAct(m['act']) && Array.isArray(m['saw']) && m['saw'].length === 6 && m['saw'].every(isInt);
      case 'want': return isInt(m['step']) && isInt(m['round']) && typeof m['on'] === 'boolean';
      case 'move': return isMove(m['move']) && (m['by'] === 0 || m['by'] === 1) && isInt(m['sum']);
      case 'ready': return isPair(m['ready']) && isInt(m['seen']);
      case 'no': return typeof m['text'] === 'string';
      case 'aim': return m['skillId'] === null || isSkill(m['skillId']);
      default: return false;
    }
  })();
  return ok ? (m as unknown as Message) : null;
}

/**
 * Derselbe Stand in fester Form: ohne leere Felder und mit sortierten Schlüsseln. Der Vermittlungsdienst ordnet Felder um.
 * Beide Geräte beginnen jeden Schritt damit, sonst wichen Prüfsummen ab, und alles, was über Schlüssel zählt, liefe in anderer Reihenfolge.
 */
const clean = <T>(x: T): T => JSON.parse(JSON.stringify(x, (_, v: unknown) => (isObj(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))) as T;
/** Ein Run aus fremder Hand oder aus dem Speicher. Es gelten dieselben Prüfungen wie für einen Spielstand. */
export function tripRun(x: unknown): RunState | null {
  let r: RunState | null = null;
  try { r = loadRun(JSON.stringify(x)); } catch { /* bleibt null */ }
  return r?.coop ? clean(r) : null;
}
export const checksum = (s: BattleState | RunState): number => hashSeed(JSON.stringify(s));
export const isOver = (r: RunState): boolean => r.screen === 'won' || r.screen === 'lost';
/** Die Aufstellung, mit der es losgeht. Wer nichts ändern will, tippt nur auf „Fertig“. */
export const firstDraft = (mode: RunMode, difficulty: number): Draft => ({ line: startTeam.map((id, i) => ({ id, seat: i < 2 ? 0 : 1 })), mode, difficulty });

function apply(s: BattleState, m: Move): { ok: boolean; text?: string; state: BattleState; events: BattleEvent[] } {
  switch (m.k) {
    case 'end': return s.phase === 'player' ? { ok: true, ...endRound(s) } : { ok: false, text: reasonText.phase, state: s, events: [] };
    case 'face': { const r = setFacing(s, m.to); return { ...r, ...(!r.ok && { text: 'Der Blick folgt eurer letzten gezielten Aktion' }) }; }
    default: {
      const r = m.k === 'sluice' ? openSluice(s) : m.k === 'item' ? useItem(s, m.index, m.targetId) : useSkill(s, { actorId: ownerOf[m.skillId]!, skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) });
      return { ...r, ...(r.reason && { text: reasonText[r.reason] }) };
    }
  }
}

/** Was ein Zug den Helden bringt: Schaden, Besiegte, Heilung, Block, Zustände, geänderte Absichten. */
export function outcome(events: BattleEvent[]): number[] {
  const foe = (id: string) => /^e\d+$/.test(id), n = [0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number];
  for (const x of events) {
    if (x.type === 'damage' && foe(x.targetId)) n[0] += x.amount;
    else if (x.type === 'defeated' && foe(x.targetId)) n[1]++;
    else if (x.type === 'healed' && !foe(x.targetId)) n[2] += x.amount;
    else if (x.type === 'block' && !foe(x.targetId)) n[3] += x.amount;
    else if (x.type === 'statusApplied') n[4]++;
    else if (x.type === 'intentChanged' && x.reason !== 'planned' && x.reason !== 'defeated') n[5]++;
  }
  return n;
}

/** Mindestens so gut wie erwartet. Fällt der Gegner jetzt schon, zählen kleinerer Schaden, Zustände und Absichten an ihm nicht mehr. */
export function holds(now: number[], saw: number[]): boolean {
  const felled = now[1]! > 0 && now[1]! >= saw[1]!;
  return now.every((x, i) => x >= saw[i]! || (felled && i !== 2 && i !== 3));
}

interface Pending { act: Act; round: number; /** Den Sieg zeigt erst der Gastgeber, er ließe sich nicht zurücknehmen. */ shown: boolean }

export class CoopGame {
  /** Die Aufstellung, solange noch kein Run läuft. */
  draft: Draft | null = null;
  /** Der Run, auf den sich beide geeinigt haben. Im Kampf steht darin der Kampf, wie er begann. */
  run: RunState | null = null;
  /** Der Kampf, wie er zu sehen ist. Beim Gast sind eigene Züge darin schon enthalten. Nach dem Ende bleibt der letzte Stand stehen. */
  state: BattleState | null = null;
  guest: string[] = [];
  /** Zählt gemeinsame Schritte. Was zu einem alten gehört, gilt nicht mehr. */
  step = 0;
  picks: [Pick | null, Pick | null] = [null, null];
  /** Was der andere gerade in der Hand hat. */
  partnerAim: string | null = null;
  stalled = false;
  private log: Move[] = [];
  private wants: [boolean, boolean] = [false, false];
  private link: Link | null = null;
  /** Beim Gast: der bestätigte Kampf und die eigenen Züge, die noch unterwegs sind. */
  private base: BattleState | null = null;
  private pending: Pending[] = [];
  private sent = 0;
  private seen = 0;
  private aimed: string | null = null;
  /** Nur beim Gastgeber: Folgestände, auf die sich beide noch einigen können. */
  private options = new Map<number, RunState>();
  /** Nur beim Gastgeber: der zuletzt gewählte Held je Platz. Der ältere macht dem nächsten Platz. */
  private latest: [string | null, string | null] = [null, null];
  readonly seat: Seat;

  /** Mit `setup` ist dieses Gerät der Gastgeber, ohne wartet es als Gast. */
  constructor(private on: CoopEvents, setup?: CoopSave) {
    this.seat = setup ? 0 : 1;
    if (!setup) return;
    if ('draft' in setup) this.draft = setup.draft; else { this.adopt(clean(setup.run), setup.guest); this.replay(setup.log); }
  }

  /** Was der Gastgeber sich merkt. Null, wenn der Run zu Ende ist. */
  save(): CoopSave | null {
    if (this.draft) return { draft: this.draft };
    return this.run && !isOver(this.run) ? { run: this.run, guest: this.guest, log: this.log } : null;
  }

  /** Ein gemerkter Run des Gastgebers. Rechnet eine neue Version einen Zug anders, geht es mit dem Kampf bis dahin weiter. */
  static resume(on: CoopEvents, x: unknown): CoopGame | null {
    if (!isObj(x)) return null;
    if (isDraft(x['draft'])) return new CoopGame(on, { draft: x['draft'] });
    const run = tripRun(x['run']);
    return run && !isOver(run) && isShare(x['guest'], run.team) && isLog(x['log']) ? new CoopGame(on, { run, guest: x['guest'], log: x['log'] }) : null;
  }

  get connected(): boolean { return !!this.link; }
  get started(): boolean { return !!this.draft || !!this.run; }
  get fighting(): boolean { return this.run?.screen === 'battle'; }
  get partner(): Seat { return this.seat === 0 ? 1 : 0; }
  heroesOf(seat: Seat): string[] {
    if (this.draft) return this.draft.line.filter((x) => x.seat === seat).map((x) => x.id);
    return seat === 1 ? this.guest : this.run!.team.filter((id) => !this.guest.includes(id));
  }
  get mine(): string[] { return this.heroesOf(this.seat); }
  /** Wessen beide Helden gefallen sind, der hält die Runde nicht auf. */
  ready(seat: Seat): boolean { return this.wants[seat] || (this.fighting && !this.state!.heroes.some((h) => h.hp > 0 && this.heroesOf(seat).includes(h.uid))); }

  /** Neue oder erneuerte Verbindung. Der Gast meldet sich, der Gastgeber schickt daraufhin den ganzen Stand. */
  attach(link: Link): void {
    this.link?.close();
    this.link = link;
    this.stalled = false;
    this.aimed = this.partnerAim = null;
    link.listen({
      message: (m) => { if (this.link === link) this.receive(m); },
      closed: () => { if (this.link !== link) return; this.link = null; this.partnerAim = null; this.picks[this.partner] = null; this.on.lost(); },
      stalled: (on) => { if (this.link !== link) return; this.stalled = on; if (this.started) this.on.info(); },
    });
    if (this.seat === 1) link.send({ t: 'hello', v: COOP_VERSION });
  }

  leave(): void {
    const link = this.link;
    this.link = null;
    link?.close();
  }

  // ---------- Aufstellung ----------

  /** Einen freien Helden nehmen oder einen eigenen ganz nach vorn stellen. */
  cast(act: 'take' | 'front', id: string): void {
    if (!this.link || !this.draft) return;
    if (this.seat === 0) this.arrange(0, act, id); else this.link.send({ t: 'cast', step: this.step, act, id });
  }

  /** Länge und Härtegrad legt der Gastgeber fest. */
  aimFor(mode: RunMode, difficulty: number): void {
    if (this.seat !== 0 || !this.draft) return;
    this.redraft({ ...this.draft, mode, difficulty: Math.min(difficulty, maxDifficulty[mode]) });
  }

  private arrange(seat: Seat, act: 'take' | 'front', id: string): void {
    const d = this.draft!, own = d.line.filter((x) => x.seat === seat), there = d.line.find((x) => x.id === id);
    if (there && there.seat !== seat) return this.refuse(seat, TAKEN);
    if (act === 'front' ? !there || d.line[0] === there : there) return;
    if (act === 'front') return this.redraft({ ...d, line: [there!, ...d.line.filter((x) => x !== there)] });
    const out = own.find((x) => x.id !== this.latest[seat])!;
    this.latest[seat] = id;
    this.redraft({ ...d, line: d.line.map((x) => (x === out ? { id, seat } : x)) });
  }

  /** Nach jeder Änderung schauen beide noch einmal hin. */
  private redraft(draft: Draft): void {
    this.draft = draft;
    this.wants = [false, false];
    this.sendDraft();
    this.on.info();
  }

  private sendDraft(): void { this.link?.send({ t: 'draft', v: COOP_VERSION, step: this.step, draft: this.draft!, ready: this.wants }); }

  /** Beide sind fertig. Der Zufall entsteht hier, alles Weitere folgt aus ihm. Wie bei den Helden sind auch alle Funde offen. */
  private depart(): void {
    const { line, mode, difficulty } = this.draft!, dice = () => Math.random().toString(36).slice(2, 8).padEnd(6, '0');
    this.embark(newRun({ seed: dice(), id: `koop-${dice()}${dice()}${dice()}`, mode, difficulty, team: line.map((x) => x.id), contracts: true, coop: true, known: lastUnlock }), line.filter((x) => x.seat === 1).map((x) => x.id));
  }

  private embark(run: RunState, guest: string[]): void {
    this.step++;
    this.adopt(clean(run), guest);
    this.sendStart();
    this.on.start();
  }

  /** Nach dem Ende noch ein Run mit denselben Helden zur Auswahl. Nur der Gastgeber. */
  again(): void {
    if (this.seat !== 0 || !this.run || !isOver(this.run)) return;
    this.draft = { line: this.run.team.map((id) => ({ id, seat: this.guest.includes(id) ? 1 : 0 })), mode: this.run.mode ?? 'kurz', difficulty: this.run.difficulty };
    this.run = this.state = this.base = null;
    this.latest = [null, null];
    this.step++;
    this.clear();
    this.sendDraft();
    this.on.start();
  }

  // ---------- Gemeinsame Schritte ----------

  /** Dieser Spieler möchte so weitergehen. Es gilt, sobald der andere dasselbe will. */
  propose(next: RunState, label: string, mark?: Mark): void {
    if (!this.link || !this.run || this.fighting || isOver(this.run)) return;
    const to = clean(next), sum = checksum(to), pick: Pick = { sum, label: label.slice(0, 120), ...(mark && { mark }) };
    if (sum === checksum(this.run)) return;
    if (this.seat === 0) { this.options.set(sum, to); this.choose(0, pick); return; }
    this.picks[1] = pick;
    this.link.send({ t: 'pick', step: this.step, pick, next: to });
    this.on.info();
  }

  /** Dem Wunsch des anderen zustimmen. `sum` ist der Wunsch, der gerade zu sehen war. */
  agree(sum: number): void {
    const pick = this.picks[this.partner];
    if (!this.link || pick?.sum !== sum) return;
    if (this.seat === 0) return this.choose(0, pick);
    this.picks[1] = pick;
    this.link.send({ t: 'pick', step: this.step, pick });
    this.on.info();
  }

  /** Den eigenen Wunsch zurücknehmen. */
  withdraw(): void {
    if (!this.link || !this.picks[this.seat]) return;
    if (this.seat === 0) return this.choose(0, null);
    this.picks[1] = null;
    this.link.send({ t: 'pick', step: this.step, pick: null });
    this.on.info();
  }

  /** Gastgeber: Hier fällt die Entscheidung, in der Reihenfolge, in der die Wünsche ankommen. */
  private choose(seat: Seat, pick: Pick | null): void {
    this.picks[seat] = pick;
    const [a, b] = this.picks, to = a && b && a.sum === b.sum ? this.options.get(a.sum) : undefined;
    if (to) return this.embark(to, this.guest);
    if (seat === 0) this.link?.send({ t: 'pick', step: this.step, pick });
    this.on.info();
  }

  // ---------- Kampf: Eingaben dieses Geräts ----------

  use(act: Act): void {
    if (!this.link || !this.fighting) return;
    if (this.seat === 0) return this.decide(0, act);
    // Der entscheidende Schlag ist schon unterwegs.
    if (this.pending.some((x) => !x.shown)) return;
    if (!this.may(1, act)) return this.on.refuse(FOREIGN);
    const s = this.state!, r = apply(s, act);
    if (!r.ok) return this.on.refuse(r.text!);
    const shown = r.state.phase === 'player';
    this.pending.push({ act, round: s.round, shown });
    this.wants[1] = false;
    this.sent++;
    this.link.send({ t: 'ask', step: this.step, round: s.round, act, saw: outcome(r.events) });
    if (shown) { this.state = r.state; this.on.step(r.state, r.events); }
  }

  /** Fertig mit der Runde oder der Aufstellung, oder doch noch nicht. Es geht erst weiter, wenn beide fertig sind. */
  toggleReady(): void {
    if (!this.link || !(this.draft || this.fighting)) return;
    const on = !this.wants[this.seat];
    if (this.seat === 0) return this.want(0, on);
    this.wants[1] = on;
    this.sent++;
    this.link.send({ t: 'want', step: this.step, round: this.round, on });
    this.on.info();
  }

  aim(skillId: string | null): void {
    if (skillId === this.aimed) return;
    this.aimed = skillId;
    this.link?.send({ t: 'aim', skillId });
  }

  /** Worauf sich ein „Fertig“ bezieht: die Runde oder genau diese Aufstellung. */
  private get round(): number { return this.fighting ? this.state!.round : this.draft ? hashSeed(JSON.stringify(clean(this.draft))) : 0; }
  private may(seat: Seat, act: Act): boolean { return act.k !== 'skill' || this.heroesOf(seat).includes(ownerOf[act.skillId]!); }

  // ---------- Stand aufbauen ----------

  private clear(): void {
    this.log = [];
    this.pending = [];
    this.wants = [false, false];
    this.picks = [null, null];
    this.options.clear();
    this.partnerAim = null;
  }

  private adopt(run: RunState, guest: string[]): void {
    this.draft = null;
    this.run = run;
    this.guest = [...guest];
    this.state = this.base = run.battle;
    this.clear();
  }

  private replay(log: Move[]): boolean {
    for (const move of log) {
      const r = this.fighting && this.state ? apply(this.state, move) : null;
      // Ein entschiedener Kampf steht nie im Verlauf, er gehört schon zum nächsten Schritt.
      if (!r?.ok || r.state.phase !== 'player') return false;
      this.state = this.base = r.state;
      this.log.push(move);
    }
    return true;
  }

  /** Der Kampf ist entschieden. Beide Geräte kennen den Endstand und rechnen den Run selbst weiter. */
  private close(end: BattleState): void {
    const run = clean(finishBattle({ ...this.run!, battle: end }));
    this.step++;
    this.adopt(run, this.guest);
    this.state = this.base = end;
  }

  // ---------- Gastgeber ----------

  private sendReady(): void { this.link?.send({ t: 'ready', ready: this.wants, seen: this.seen }); }

  private sendStart(): void {
    this.seen = 0;
    const run = this.run!;
    this.link?.send({ t: 'start', v: COOP_VERSION, step: this.step, run, guest: this.guest, log: this.log, ready: this.wants, sum: checksum(this.fighting ? this.state! : run), pick: this.picks[0] });
  }

  private refuse(seat: Seat, text: string): void {
    if (seat === 0) this.on.refuse(text); else this.link?.send({ t: 'no', text });
  }

  private decide(seat: Seat, act: Act, saw?: number[]): void {
    if (!this.may(seat, act)) return this.refuse(seat, FOREIGN);
    const r = apply(this.state!, act);
    // Der Gast hat vorher geprüft. Geht es jetzt nicht mehr, kam ihm ein Zug zuvor.
    if (!r.ok) return this.refuse(seat, saw ? STALE : r.text!);
    if (saw && !holds(outcome(r.events), saw)) return this.refuse(seat, STALE);
    // Wer noch einmal handelt, war doch nicht fertig.
    this.wants[seat] = false;
    this.perform(seat, act, r);
  }

  private perform(seat: Seat, move: Move, r: { state: BattleState; events: BattleEvent[] }): void {
    this.state = this.base = r.state;
    this.log.push(move);
    this.link?.send({ t: 'move', move, by: seat, sum: checksum(r.state) });
    if (r.state.phase === 'player') this.sendReady(); else this.close(r.state);
    this.on.step(r.state, r.events);
  }

  private want(seat: Seat, on: boolean): void {
    this.wants[seat] = on;
    if (this.ready(0) && this.ready(1)) {
      if (this.draft) return this.depart();
      this.wants = [false, false];
      return this.perform(seat, { k: 'end' }, endRound(this.state!));
    }
    if (this.draft) this.sendDraft(); else this.sendReady();
    this.on.info();
  }

  // ---------- Nachrichten ----------

  private receive(raw: unknown): void {
    const m = parseMessage(raw);
    if (!m) return;
    if (m.t === 'aim') { this.partnerAim = m.skillId; if (this.started) this.on.info(); return; }
    if (this.seat === 0) this.hear(m); else this.follow(m);
  }

  private hear(m: Message): void {
    if (m.t === 'hello') {
      this.picks[1] = null;
      // Auch bei anderer Version antworten: Der Gast erkennt sie daran und sagt es ebenfalls.
      if (this.draft) { this.seen = 0; this.sendDraft(); } else this.sendStart();
      if (m.v !== COOP_VERSION) return this.fail();
      return this.on.info();
    }
    // Was der Gast vor einem gemeinsamen Schritt losgeschickt hat, ist überholt.
    if (!('step' in m) || m.step !== this.step) return;
    switch (m.t) {
      case 'cast': if (this.draft) this.arrange(1, m.act, m.id); return;
      case 'pick': return this.consider(m.pick, m.next);
      case 'want': {
        this.seen++;
        if (!this.draft && !this.fighting) return;
        if (m.round === this.round) this.want(1, m.on); else if (this.draft) this.sendDraft(); else this.sendReady();
        return;
      }
      case 'ask': {
        this.seen++;
        if (!this.fighting) return;
        if (m.round !== this.round) return this.refuse(1, LATE);
        // Wer handeln will, ist nicht fertig, auch wenn der Zug nicht mehr ging. Sonst endete die Runde ohne ihn.
        this.wants[1] = false;
        this.decide(1, m.act, m.saw);
        if (this.fighting) this.sendReady();
        this.on.info();
      }
    }
  }

  /** Einen Folgestand vom Gast nimmt der Gastgeber nur, wenn er zu diesem Run gehört. Gelten kann er erst, wenn hier jemand zustimmt. */
  private consider(pick: Pick | null, next?: RunState): void {
    if (!this.run || this.fighting || isOver(this.run)) return;
    if (pick && next && !this.options.has(pick.sum)) {
      const to = tripRun(next);
      if (!to || to.id !== this.run.id || to.team.join() !== this.run.team.join() || checksum(to) !== pick.sum) return;
      this.options.set(pick.sum, to);
    }
    this.choose(1, pick);
  }

  private follow(m: Message): void {
    if (m.t === 'draft') {
      if (m.v !== COOP_VERSION) return this.fail();
      const fresh = !this.draft || m.step !== this.step;
      this.step = m.step;
      this.draft = m.draft;
      this.run = this.state = this.base = null;
      if (fresh) { this.clear(); this.sent = 0; }
      this.wants = [...m.ready];
      return fresh ? this.on.start() : this.on.info();
    }
    if (m.t === 'start') return this.rebuild(m);
    if (m.t === 'pick') {
      if (m.step !== this.step) return;
      this.picks[0] = m.pick;
      return this.on.info();
    }
    if (m.t === 'no') {
      if (this.draft) return this.on.refuse(m.text);
      if (!this.fighting) return;
      this.pending.shift();
      if (this.rebase()) this.on.step(this.state!, []);
      return this.on.refuse(m.text);
    }
    if (!this.fighting) return;
    if (m.t === 'move') {
      const r = apply(this.base!, m.move);
      if (!r.ok || checksum(r.state) !== m.sum) return this.fail();
      this.base = r.state;
      this.log.push(m.move);
      if (m.move.k === 'end') this.wants = [false, false];
      const own = m.by === 1 && m.move.k !== 'end' ? this.pending.shift() : undefined;
      const changed = this.rebase();
      if (r.state.phase !== 'player') this.close(r.state);
      if (!own?.shown) this.on.step(this.state!, r.events);
      // Entscheidet der eigene Zug wider Erwarten den Kampf, ist der Schlag noch einmal ganz zu sehen.
      else if (changed) this.on.step(this.state!, r.state.phase === 'player' ? [] : r.events);
    } else if (m.t === 'ready') {
      // Was danach noch unterwegs ist, weiß der Gast selbst besser.
      this.wants = [m.ready[0], m.seen < this.sent ? this.wants[1] : m.ready[1]];
      this.on.info();
    }
  }

  /** Eigene Züge, die noch unterwegs sind, wieder auf den bestätigten Stand setzen. Gibt an, ob sich das Bild ändert. */
  private rebase(): boolean {
    let s = this.base!;
    for (const x of this.pending) {
      if (!x.shown || x.round !== s.round) continue;
      const r = apply(s, x.act);
      if (r.ok && r.state.phase === 'player') s = r.state;
    }
    const changed = checksum(s) !== checksum(this.state!);
    this.state = s;
    return changed;
  }

  private rebuild(m: Extract<Message, { t: 'start' }>): void {
    const run = m.v === COOP_VERSION ? tripRun(m.run) : null;
    if (!run || !isShare(m.guest, run.team)) return this.fail();
    this.step = m.step;
    this.adopt(run, m.guest);
    this.sent = 0;
    if (!this.replay(m.log) || checksum(this.fighting ? this.state! : run) !== m.sum) return this.fail();
    this.wants = [...m.ready];
    this.picks[0] = m.pick;
    this.on.start();
  }

  private fail(): void {
    const link = this.link;
    this.link = null;
    // Erst nach der letzten Nachricht schließen, sonst käme sie nicht mehr an.
    link?.close();
    this.on.broken();
  }
}

/** Alle Helden, die zur Wahl stehen. Zu zweit braucht es keine Freischaltung. */
export const everyone: string[] = heroes.map((h) => h.id);
