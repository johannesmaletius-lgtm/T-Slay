/**
 * Koop-Prototyp: ein Kampf, zwei Geräte, je zwei Helden, eine gemeinsame Energie.
 *
 * Der Gastgeber entscheidet die Reihenfolge und prüft jeden Zug. Verschickt werden nur der Aufbau und die Züge, nie der Zustand:
 * Beide Geräte rechnen selbst, das Ergebnis ist bei gleichen Zügen gleich. Eine Prüfsumme bemerkt, wenn es das einmal nicht ist.
 */
import { enemyById } from '../content/enemies';
import { ownerOf, skillById, startTeam } from '../content/heroes';
import { createBattle, endRound, reasonText, useSkill } from './battle';
import { hashSeed } from './rng';
import type { BattleEvent, BattleState } from './types';

/** Erhöhen, sobald sich Nachrichten ändern. */
export const COOP_VERSION = 1;
export const coopFoe = 'schildkommandant';

/** 0 ist der Gastgeber, 1 der Gast. */
export type Seat = 0 | 1;
export type Move = { k: 'skill'; skillId: string; targetId?: string } | { k: 'end' };
export interface CoopSetup { seed: number; guest: string[] }

/** Eine Verbindung zum anderen Gerät. Nachrichten kommen vollständig und in Reihenfolge an. */
export interface Link {
  send(msg: Message): void;
  /** Was vorher ankam, wird nachgereicht. */
  listen(on: { message(msg: unknown): void; closed(): void }): void;
  close(): void;
}

export type Message =
  | { t: 'hello'; v: number }
  | { t: 'start'; v: number; seed: number; guest: string[]; log: Move[]; ready: [boolean, boolean]; sum: number }
  /** Bitte des Gasts. `rev` ist der Stand, den er dabei gesehen hat. */
  | { t: 'ask'; rev: number; skillId: string; targetId?: string }
  | { t: 'want'; rev: number; on: boolean }
  | { t: 'move'; move: Move; by: Seat; sum: number }
  | { t: 'ready'; ready: [boolean, boolean] }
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

const STALE = 'Dein Mitspieler war schneller. Schau noch einmal.';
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
      case 'ask': return isInt(m['rev']) && isSkill(m['skillId']) && isTarget(m['targetId']);
      case 'want': return isInt(m['rev']) && typeof m['on'] === 'boolean';
      case 'move': return isMove(m['move']) && (m['by'] === 0 || m['by'] === 1) && isInt(m['sum']);
      case 'ready': return isPair(m['ready']);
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

export class CoopGame {
  state!: BattleState;
  setup!: CoopSetup;
  /** Was der andere gerade in der Hand hat. */
  partnerAim: string | null = null;
  private log: Move[] = [];
  private wants: [boolean, boolean] = [false, false];
  private link: Link | null = null;
  /** Der Gast wartet auf die Antwort des Gastgebers. */
  private asking = false;
  private aimed: string | null = null;

  /** Mit `setup` ist dieses Gerät der Gastgeber, ohne wartet es als Gast auf den Aufbau. */
  constructor(private on: CoopEvents, setup?: CoopSetup) {
    this.seat = setup ? 0 : 1;
    if (setup) this.open(setup);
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
    this.asking = false;
    this.aimed = this.partnerAim = null;
    link.listen({
      message: (m) => { if (this.link === link) this.receive(m); },
      closed: () => { if (this.link !== link) return; this.link = null; this.asking = false; this.partnerAim = null; this.on.lost(); },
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
    if (!this.link || this.asking) return;
    if (this.seat === 0) return this.decide(0, { k: 'skill', skillId, ...(targetId !== undefined && { targetId }) });
    this.asking = true;
    this.link.send({ t: 'ask', rev: this.log.length, skillId, ...(targetId !== undefined && { targetId }) });
  }

  /** Fertig mit der Runde, oder doch noch nicht. Sie endet erst, wenn beide fertig sind. */
  toggleReady(): void {
    if (!this.link || this.asking || this.state.phase !== 'player') return;
    const on = !this.wants[this.seat];
    if (this.seat === 0) return this.want(0, on);
    this.asking = true;
    this.link.send({ t: 'want', rev: this.log.length, on });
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
    this.state = openBattle(setup.seed);
    this.log = [];
    this.wants = [false, false];
    this.partnerAim = null;
  }

  private sendStart(): void {
    this.link?.send({ t: 'start', v: COOP_VERSION, ...this.setup, log: this.log, ready: this.wants, sum: checksum(this.state) });
  }

  private refuse(seat: Seat, text: string): void {
    if (seat === 0) this.on.refuse(text); else this.link?.send({ t: 'no', text });
  }

  private decide(seat: Seat, move: Extract<Move, { k: 'skill' }>): void {
    if (!this.heroesOf(seat).includes(ownerOf[move.skillId]!)) return this.refuse(seat, 'Diesen Helden führt dein Mitspieler');
    const r = apply(this.state, move);
    if (!r.ok) return this.refuse(seat, r.text!);
    // Wer noch einmal handelt, war doch nicht fertig.
    this.wants[seat] = false;
    this.perform(seat, move, r);
  }

  private perform(seat: Seat, move: Move, r: { state: BattleState; events: BattleEvent[] }): void {
    this.state = r.state;
    this.log.push(move);
    this.link?.send({ t: 'move', move, by: seat, sum: checksum(r.state) });
    this.link?.send({ t: 'ready', ready: this.wants });
    this.on.step(r.state, r.events);
  }

  private want(seat: Seat, on: boolean): void {
    this.wants[seat] = on;
    if (this.ready(0) && this.ready(1)) {
      this.wants = [false, false];
      return this.perform(seat, { k: 'end' }, endRound(this.state));
    }
    this.link?.send({ t: 'ready', ready: this.wants });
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
        if (m.rev !== this.log.length) this.refuse(1, STALE);
        else if (this.state.phase !== 'player') this.refuse(1, reasonText.phase);
        else if (m.t === 'want') this.want(1, m.on);
        else this.decide(1, { k: 'skill', skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) });
      }
      return;
    }
    switch (m.t) {
      case 'start': return this.rebuild(m);
      case 'move': {
        if (!this.started) return;
        const r = apply(this.state, m.move);
        if (!r.ok || checksum(r.state) !== m.sum) return this.fail();
        this.state = r.state;
        this.log.push(m.move);
        if (m.by === 1) this.asking = false;
        if (m.move.k === 'end') this.wants = [false, false];
        return this.on.step(r.state, r.events);
      }
      case 'ready':
        if (!this.started) return;
        if (m.ready[1] !== this.wants[1]) this.asking = false;
        this.wants = [...m.ready];
        return this.on.info();
      case 'no':
        this.asking = false;
        return this.on.refuse(m.text);
    }
  }

  private rebuild(m: Extract<Message, { t: 'start' }>): void {
    if (m.v !== COOP_VERSION) return this.fail();
    this.open({ seed: m.seed, guest: [...m.guest] });
    for (const move of m.log) {
      const r = apply(this.state, move);
      if (!r.ok) return this.fail();
      this.state = r.state;
    }
    if (checksum(this.state) !== m.sum) return this.fail();
    this.log = [...m.log];
    this.wants = [...m.ready];
    this.asking = false;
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
