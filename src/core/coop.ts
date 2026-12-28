/**
 * Koop-Prototyp: ein Kampf, zwei Geräte, je zwei Helden, eine gemeinsame Energie.
 *
 * Der Gastgeber entscheidet die Reihenfolge und prüft jeden Zug. Verschickt werden nur der Aufbau und die Züge, nie der Zustand:
 * Beide Geräte rechnen selbst, das Ergebnis ist bei gleichen Zügen gleich. Eine Prüfsumme bemerkt, wenn es das einmal nicht ist.
 *
 * Damit niemand auf das Netz wartet, zeigt der Gast seinen Zug sofort und schickt mit, was er davon erwartet. Kam der Gastgeber dazwischen,
 * gilt der Zug trotzdem, solange er mindestens so viel bewirkt. Nur sonst wird er zurückgenommen.
 */
import { enemyById } from '../content/enemies';
import { ownerOf, skillById, startTeam } from '../content/heroes';
import { createBattle, endRound, reasonText, useSkill } from './battle';
import { hashSeed } from './rng';
import type { BattleEvent, BattleState } from './types';

/** Erhöhen, sobald sich Nachrichten ändern. */
export const COOP_VERSION = 2;
export const coopFoe = 'schildkommandant';

/** 0 ist der Gastgeber, 1 der Gast. */
export type Seat = 0 | 1;
export type Move = { k: 'skill'; skillId: string; targetId?: string } | { k: 'end' };
export interface CoopSetup { seed: number; guest: string[] }
/** Genug, um einen Kampf nach dem Neuladen der Seite fortzusetzen. */
export interface CoopSave extends CoopSetup { log: Move[] }

/** Eine Verbindung zum anderen Gerät. Nachrichten kommen vollständig und in Reihenfolge an. */
export interface Link {
  send(msg: Message): void;
  /** Was vorher ankam, wird nachgereicht. */
  listen(on: { message(msg: unknown): void; closed(): void; /** Das Netz stockt oder ist wieder da. Nichts geht verloren. */ stalled?(on: boolean): void }): void;
  close(): void;
}

export type Message =
  | { t: 'hello'; v: number }
  | { t: 'start'; v: number; seed: number; guest: string[]; log: Move[]; ready: [boolean, boolean]; sum: number }
  /** Zug des Gasts. `saw` ist die Wirkung, die er in der Vorschau gesehen hat. */
  | { t: 'ask'; round: number; skillId: string; targetId?: string; saw: number[] }
  | { t: 'want'; round: number; on: boolean }
  | { t: 'move'; move: Move; by: Seat; sum: number }
  /** `seen` zählt, wie viele Züge und Wünsche des Gasts darin schon berücksichtigt sind. */
  | { t: 'ready'; ready: [boolean, boolean]; seen: number }
  | { t: 'no'; text: string }
  /** Welche Fähigkeit der andere gerade in der Hand hat. Reine Anzeige. */
  | { t: 'aim'; skillId: string | null };

export interface CoopEvents {
  /** Ein Kampf beginnt oder wird nach einem Abbruch wieder aufgebaut. */
  start(): void;
  step(state: BattleState, events: BattleEvent[]): void;
  /** Bereitschaft, Verbindung oder Zielen haben sich geändert, der Kampf nicht. */
  info(): void;
  refuse(text: string): void;
  lost(): void;
  /** Beide Geräte rechnen verschieden. Hier hilft nur dieselbe Version. */
  broken(): void;
}

const STALE = 'Dein Mitspieler war schneller. Schau noch einmal.', LATE = 'Die Runde war schon zu Ende.', FOREIGN = 'Diesen Helden führt dein Mitspieler';
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x);
const isPair = (x: unknown): x is [boolean, boolean] => Array.isArray(x) && x.length === 2 && x.every((y) => typeof y === 'boolean');
const isSkill = (x: unknown): x is string => typeof x === 'string' && Object.hasOwn(skillById, x);
const isTarget = (x: unknown): x is string | undefined => x === undefined || typeof x === 'string';
const isMove = (x: unknown): x is Move => isObj(x) && (x['k'] === 'end' || (x['k'] === 'skill' && isSkill(x['skillId']) && isTarget(x['targetId'])));

/** Zwei verschiedene Helden des Startteams. Die Freischaltungen der beiden Spieler spielen so keine Rolle. */
export const isShare = (x: unknown): x is string[] => Array.isArray(x) && x.length === 2 && new Set(x).size === 2 && x.every((id) => startTeam.includes(id as string));

/** Was vom anderen Gerät kommt, gilt erst nach dieser Prüfung. */
export function parseMessage(m: unknown): Message | null {
  if (!isObj(m)) return null;
  const ok = ((): boolean => {
    switch (m['t']) {
      case 'hello': return isInt(m['v']);
      case 'start': return isInt(m['v']) && isInt(m['seed']) && isShare(m['guest']) && Array.isArray(m['log']) && m['log'].length < 5000 && m['log'].every(isMove) && isPair(m['ready']) && isInt(m['sum']);
      case 'ask': return isInt(m['round']) && isSkill(m['skillId']) && isTarget(m['targetId']) && Array.isArray(m['saw']) && m['saw'].length === 6 && m['saw'].every(isInt);
      case 'want': return isInt(m['round']) && typeof m['on'] === 'boolean';
      case 'move': return isMove(m['move']) && (m['by'] === 0 || m['by'] === 1) && isInt(m['sum']);
      case 'ready': return isPair(m['ready']) && isInt(m['seen']);
      case 'no': return typeof m['text'] === 'string';
      case 'aim': return m['skillId'] === null || isSkill(m['skillId']);
      default: return false;
    }
  })();
  return ok ? (m as unknown as Message) : null;
}

export const checksum = (s: BattleState): number => hashSeed(JSON.stringify(s));
export const openBattle = (seed: number): BattleState => createBattle({ seed, team: startTeam, enemies: [enemyById[coopFoe]!] }).state;

function apply(s: BattleState, m: Move): { ok: boolean; text?: string; state: BattleState; events: BattleEvent[] } {
  if (m.k === 'end') return s.phase === 'player' ? { ok: true, ...endRound(s) } : { ok: false, text: reasonText.phase, state: s, events: [] };
  const r = useSkill(s, { actorId: ownerOf[m.skillId]!, skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) });
  return { ...r, ...(r.reason && { text: reasonText[r.reason] }) };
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

interface Pending { move: Extract<Move, { k: 'skill' }>; round: number; /** Den Sieg zeigt erst der Gastgeber, er ließe sich nicht zurücknehmen. */ shown: boolean }

export class CoopGame {
  /** Der Stand, der zu sehen ist. Beim Gast sind eigene Züge darin schon enthalten. */
  state!: BattleState;
  setup!: CoopSetup;
  /** Was der andere gerade in der Hand hat. */
  partnerAim: string | null = null;
  private log: Move[] = [];
  private wants: [boolean, boolean] = [false, false];
  private link: Link | null = null;
  /** Beim Gast: der bestätigte Stand und die eigenen Züge, die noch unterwegs sind. */
  private base!: BattleState;
  private pending: Pending[] = [];
  private sent = 0;
  private seen = 0;
  stalled = false;
  private aimed: string | null = null;

  /** Mit `setup` ist dieses Gerät der Gastgeber, ohne wartet es als Gast auf den Aufbau. */
  constructor(private on: CoopEvents, setup?: CoopSetup) {
    this.seat = setup ? 0 : 1;
    if (setup) this.open(setup);
  }

  save(): CoopSave { return { ...this.setup, log: this.log }; }

  /** Ein gemerkter Kampf des Gastgebers. Null, wenn er nicht mehr zu dieser Version passt oder schon entschieden ist. */
  static resume(on: CoopEvents, x: unknown): CoopGame | null {
    if (!isObj(x) || !isInt(x['seed']) || !isShare(x['guest']) || !Array.isArray(x['log']) || !x['log'].every(isMove)) return null;
    const g = new CoopGame(on, { seed: x['seed'], guest: x['guest'] });
    return g.replay(x['log']) && g.state.phase === 'player' ? g : null;
  }

  readonly seat: Seat;
  get connected(): boolean { return !!this.link; }
  get started(): boolean { return !!this.setup; }
  heroesOf(seat: Seat): string[] { return seat === 1 ? this.setup.guest : startTeam.filter((id) => !this.setup.guest.includes(id)); }
  get mine(): string[] { return this.heroesOf(this.seat); }
  /** Wessen beide Helden gefallen sind, der hält die Runde nicht auf. */
  ready(seat: Seat): boolean { return this.wants[seat] || !this.state.heroes.some((h) => h.hp > 0 && this.heroesOf(seat).includes(h.uid)); }
  get partner(): Seat { return this.seat === 0 ? 1 : 0; }

  /** Neue oder erneuerte Verbindung. Der Gast meldet sich, der Gastgeber schickt daraufhin den ganzen Verlauf. */
  attach(link: Link): void {
    this.link?.close();
    this.link = link;
    this.stalled = false;
    this.aimed = this.partnerAim = null;
    link.listen({
      message: (m) => { if (this.link === link) this.receive(m); },
      closed: () => { if (this.link !== link) return; this.link = null; this.partnerAim = null; this.on.lost(); },
      stalled: (on) => { if (this.link !== link) return; this.stalled = on; if (this.started) this.on.info(); },
    });
    if (this.seat === 1) link.send({ t: 'hello', v: COOP_VERSION });
  }

  leave(): void {
    const link = this.link;
    this.link = null;
    link?.close();
  }

  // ---------- Eingaben dieses Geräts ----------

  use(skillId: string, targetId?: string): void {
    if (!this.link) return;
    const move: Pending['move'] = { k: 'skill', skillId, ...(targetId !== undefined && { targetId }) };
    if (this.seat === 0) return this.decide(0, move);
    // Der entscheidende Schlag ist schon unterwegs.
    if (this.pending.some((x) => !x.shown)) return;
    if (!this.mine.includes(ownerOf[skillId]!)) return this.on.refuse(FOREIGN);
    const r = apply(this.state, move);
    if (!r.ok) return this.on.refuse(r.text!);
    const shown = r.state.phase === 'player';
    this.pending.push({ move, round: this.state.round, shown });
    this.wants[1] = false;
    this.sent++;
    this.link.send({ t: 'ask', round: this.state.round, skillId, ...(targetId !== undefined && { targetId }), saw: outcome(r.events) });
    if (shown) { this.state = r.state; this.on.step(r.state, r.events); }
  }

  /** Fertig mit der Runde, oder doch noch nicht. Sie endet erst, wenn beide fertig sind. */
  toggleReady(): void {
    if (!this.link || this.state.phase !== 'player') return;
    const on = !this.wants[this.seat];
    if (this.seat === 0) return this.want(0, on);
    this.wants[1] = on;
    this.sent++;
    this.link.send({ t: 'want', round: this.state.round, on });
    this.on.info();
  }

  aim(skillId: string | null): void {
    if (skillId === this.aimed) return;
    this.aimed = skillId;
    this.link?.send({ t: 'aim', skillId });
  }

  /** Noch einmal mit neuem Zufall und derselben Aufteilung. Nur der Gastgeber. */
  again(seed: number): void {
    if (this.seat !== 0 || !this.link) return;
    this.open({ ...this.setup, seed });
    this.sendStart();
    this.on.start();
  }

  // ---------- Gastgeber ----------

  private open(setup: CoopSetup): void {
    this.setup = setup;
    this.state = this.base = openBattle(setup.seed);
    this.log = [];
    this.pending = [];
    this.sent = this.seen = 0;
    this.wants = [false, false];
    this.partnerAim = null;
  }

  private replay(log: Move[]): boolean {
    for (const move of log) {
      const r = apply(this.state, move);
      if (!r.ok) return false;
      this.state = r.state;
    }
    this.base = this.state;
    this.log = [...log];
    return true;
  }

  private sendReady(): void { this.link?.send({ t: 'ready', ready: this.wants, seen: this.seen }); }

  private sendStart(): void {
    this.seen = 0;
    this.link?.send({ t: 'start', v: COOP_VERSION, ...this.setup, log: this.log, ready: this.wants, sum: checksum(this.state) });
  }

  private refuse(seat: Seat, text: string): void {
    if (seat === 0) this.on.refuse(text); else this.link?.send({ t: 'no', text });
  }

  private decide(seat: Seat, move: Pending['move'], saw?: number[]): void {
    if (!this.heroesOf(seat).includes(ownerOf[move.skillId]!)) return this.refuse(seat, FOREIGN);
    const r = apply(this.state, move);
    // Der Gast hat vorher geprüft. Geht es jetzt nicht mehr, kam ihm ein Zug zuvor.
    if (!r.ok) return this.refuse(seat, saw ? STALE : r.text!);
    if (saw && !holds(outcome(r.events), saw)) return this.refuse(seat, STALE);
    // Wer noch einmal handelt, war doch nicht fertig.
    this.wants[seat] = false;
    this.perform(seat, move, r);
  }

  private perform(seat: Seat, move: Move, r: { state: BattleState; events: BattleEvent[] }): void {
    this.state = this.base = r.state;
    this.log.push(move);
    this.link?.send({ t: 'move', move, by: seat, sum: checksum(r.state) });
    this.sendReady();
    this.on.step(r.state, r.events);
  }

  private want(seat: Seat, on: boolean): void {
    this.wants[seat] = on;
    if (this.ready(0) && this.ready(1)) {
      this.wants = [false, false];
      return this.perform(seat, { k: 'end' }, endRound(this.state));
    }
    this.sendReady();
    this.on.info();
  }

  // ---------- Nachrichten ----------

  private receive(raw: unknown): void {
    const m = parseMessage(raw);
    if (!m) return;
    if (m.t === 'aim') { this.partnerAim = m.skillId; if (this.started) this.on.info(); return; }
    if (this.seat === 0) {
      if (m.t === 'hello') {
        // Auch bei anderer Version antworten: Der Gast erkennt sie daran und sagt es ebenfalls.
        this.sendStart();
        if (m.v !== COOP_VERSION) return this.fail();
        this.on.info();
      } else if (m.t === 'ask' || m.t === 'want') {
        this.seen++;
        const late = m.round !== this.state.round || this.state.phase !== 'player';
        if (m.t === 'want') { if (late) this.sendReady(); else this.want(1, m.on); }
        else if (late) this.refuse(1, LATE);
        else {
          // Wer handeln will, ist nicht fertig, auch wenn der Zug nicht mehr ging. Sonst endete die Runde ohne ihn.
          this.wants[1] = false;
          this.decide(1, { k: 'skill', skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) }, m.saw);
          this.sendReady();
          this.on.info();
        }
      }
      return;
    }
    if (m.t === 'start') return this.rebuild(m);
    if (!this.started) return;
    if (m.t === 'move') {
      const r = apply(this.base, m.move);
      if (!r.ok || checksum(r.state) !== m.sum) return this.fail();
      this.base = r.state;
      this.log.push(m.move);
      if (m.move.k === 'end') this.wants = [false, false];
      const own = m.by === 1 && m.move.k === 'skill' ? this.pending.shift() : undefined;
      const changed = this.rebase();
      if (!own?.shown) this.on.step(this.state, r.events);
      // Entscheidet der eigene Zug wider Erwarten den Kampf, ist der Schlag noch einmal ganz zu sehen.
      else if (changed) this.on.step(this.state, r.state.phase === 'player' ? [] : r.events);
    } else if (m.t === 'ready') {
      // Was danach noch unterwegs ist, weiß der Gast selbst besser.
      this.wants = [m.ready[0], m.seen < this.sent ? this.wants[1] : m.ready[1]];
      this.on.info();
    } else if (m.t === 'no') {
      this.pending.shift();
      if (this.rebase()) this.on.step(this.state, []);
      // Ist der Kampf inzwischen entschieden, braucht es keinen Hinweis mehr.
      if (this.state.phase === 'player') this.on.refuse(m.text);
    }
  }

  /** Eigene Züge, die noch unterwegs sind, wieder auf den bestätigten Stand setzen. Gibt an, ob sich das Bild ändert. */
  private rebase(): boolean {
    let s = this.base;
    for (const x of this.pending) {
      if (!x.shown || x.round !== s.round) continue;
      const r = apply(s, x.move);
      if (r.ok && r.state.phase === 'player') s = r.state;
    }
    const changed = checksum(s) !== checksum(this.state);
    this.state = s;
    return changed;
  }

  private rebuild(m: Extract<Message, { t: 'start' }>): void {
    if (m.v !== COOP_VERSION) return this.fail();
    this.open({ seed: m.seed, guest: [...m.guest] });
    if (!this.replay(m.log) || checksum(this.state) !== m.sum) return this.fail();
    this.wants = [...m.ready];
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
