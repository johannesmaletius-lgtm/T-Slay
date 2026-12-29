/**
 * Ein Raum für zwei übers Internet. Der Vermittlungsdienst reicht Pakete nur weiter: Er merkt sich nichts, und was während eines Aussetzers kommt, ist weg.
 * Deshalb zählt der Raum die Nachrichten, bestätigt sie und schickt Fehlendes nach. Oben kommt eine `Link` heraus, die hält, was `coop.ts` erwartet.
 *
 * Rechnet nur mit der übergebenen Uhr und kennt weder Browser noch Dienst.
 */
import type { Link, Message, Seat } from './coop';

/** Erhöhen, sobald sich Pakete ändern. */
export const RELAY_VERSION = 1;
export const TIMES = {
  /** So oft klopft an, wer noch niemanden hat: erst zügig, später gemächlich. */
  knock: 2000, knockLate: 5000, late: 30_000,
  /** Unbestätigtes noch einmal schicken. */
  resend: 2000,
  /** Lebenszeichen, wenn vom anderen länger nichts kam. */
  ping: 10_000, silent: 25_000,
  /** Ab dann gilt das Netz als stockend. */
  unanswered: 4000, offline: 1500,
};

export type Packet = { v: number; seat: Seat; from: string; to?: string; ack?: number } & (
  /** `who` ist der Browser des Gasts: Lädt er neu, bekommt er seinen Platz gleich wieder. */
  | { k: 'hi'; who: string } | { k: 'data'; n: number; m: Message }
  | { k: 'ack' | 'ping' | /** Fenster zu oder neu geladen. */ 'away' | /** Absichtlich gegangen. */ 'bye' | /** Der Platz ist besetzt. */ 'full' | /** Derselbe Spieler ist in einem neueren Fenster. */ 'moved' });

export interface RoomEvents {
  /** Der andere ist da, auch wieder. */
  joined(link: Link): void;
  full(): void;
  moved(): void;
}

const KINDS = ['hi', 'data', 'ack', 'ping', 'away', 'bye', 'full', 'moved'];
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64;
const isCount = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

export function parsePacket(x: unknown): Packet | null {
  if (typeof x !== 'object' || x === null) return null;
  const p = x as Record<string, unknown>;
  const ok = p['v'] === RELAY_VERSION && (p['seat'] === 0 || p['seat'] === 1) && isId(p['from']) && (p['to'] === undefined || isId(p['to'])) && (p['ack'] === undefined || isCount(p['ack']))
    && KINDS.includes(p['k'] as string) && (p['k'] !== 'hi' || isId(p['who'])) && (p['k'] !== 'data' || (isCount(p['n']) && p['n'] > 0 && typeof p['m'] === 'object' && p['m'] !== null));
  return ok ? (p as unknown as Packet) : null;
}

type Body = { k: 'ack' | 'ping' | 'away' | 'bye' } | { k: 'data'; n: number; m: Message };

/** Eine Paarung zweier Fenster. Lädt eines neu, beginnt eine neue. */
class Session implements Link {
  heard: number;
  away = false;
  private on: Parameters<Link['listen']>[0] | null = null;
  private inbox: unknown[] = [];
  private out: { n: number; m: Message; since: number }[] = [];
  private next = 1;
  private got = 0;
  private early = new Map<number, Message>();
  private resent = 0;
  private pinged = 0;
  private stalled = false;
  private over = false;
  /** Zählt Gesendetes, um eine Bestätigung zu sparen, wenn ohnehin gerade eine Antwort hinausging. */
  private count = 0;

  constructor(readonly peer: string, readonly who: string, private put: (to: string, ack: number, body: Body) => void, private now: () => number, private left: (s: Session) => void) { this.heard = now(); }

  send(m: Message): void {
    if (this.over) return;
    const at = this.now(), n = this.next++;
    if (!this.out.length) this.resent = at;
    this.out.push({ n, m, since: at });
    this.push({ k: 'data', n, m });
  }

  listen(on: Parameters<Link['listen']>[0]): void {
    this.on = on;
    for (const m of this.inbox.splice(0)) on.message(m);
    if (this.over) on.closed(); else if (this.stalled) on.stalled?.(true);
  }

  /** Diese Seite geht. */
  close(): void {
    if (this.over) return;
    this.push({ k: 'bye' });
    this.drop();
    this.left(this);
  }

  /** Ohne Abschied beenden, etwa weil eine neue Paarung übernimmt. */
  drop(): void { this.over = true; this.on = null; }

  push(body: Body): void { this.count++; this.put(this.peer, this.got, body); }

  receive(p: Packet): void {
    if (this.over) return;
    this.heard = this.now();
    this.away = p.k === 'away';
    if (p.ack !== undefined) {
      const before = this.out.length;
      this.out = this.out.filter((x) => x.n > p.ack!);
      if (this.out.length < before) this.resent = this.heard;
    }
    if (p.k === 'bye') { const on = this.on; this.over = true; this.left(this); on?.closed(); return; }
    const count = this.count;
    if (p.k === 'data') {
      if (p.n > this.got) this.early.set(p.n, p.m);
      for (let m = this.early.get(this.got + 1); m !== undefined && !this.over; m = this.early.get(this.got + 1)) {
        this.early.delete(++this.got);
        if (this.on) this.on.message(m); else this.inbox.push(m);
      }
    }
    if ((p.k === 'data' || p.k === 'ping') && !this.over && this.count === count) this.push({ k: 'ack' });
  }

  /** Die Leitung steht wieder: Was unterwegs verloren ging, kommt noch einmal. */
  retry(): void {
    this.resent = this.pinged = this.now();
    if (this.out.length) for (const { n, m } of this.out) this.push({ k: 'data', n, m }); else this.push({ k: 'ping' });
  }

  tick(up: boolean, offline: boolean): void {
    if (this.over) return;
    const t = this.now();
    if (up && this.out.length && t - this.resent >= TIMES.resend) this.retry();
    else if (up && t - this.heard >= TIMES.ping && t - this.pinged >= TIMES.ping / 2) { this.pinged = t; this.push({ k: 'ping' }); }
    const stalled = offline || this.away || this.silent || (!!this.out.length && t - this.out[0]!.since >= TIMES.unanswered);
    if (stalled === this.stalled) return;
    this.stalled = stalled;
    this.on?.stalled?.(stalled);
  }

  get silent(): boolean { return this.now() - this.heard >= TIMES.silent; }
}

export class RelayRoom {
  private session: Session | null = null;
  /** Fenster, die einem neueren Platz gemacht haben. */
  private moved = new Set<string>();
  private up = false;
  private downAt: number;
  private knocked = -Infinity;
  private lonely: number;
  private over = false;

  /** `me` ist je Fenster neu, `who` bleibt im selben Browser gleich. */
  constructor(private seat: Seat, private me: string, private who: string, private put: (p: Packet) => void, private on: RoomEvents, private now: () => number = Date.now) { this.downAt = this.lonely = now(); }

  get online(): boolean { return this.up; }

  /** Die Leitung zum Dienst steht oder ist abgerissen. */
  line(up: boolean): void {
    if (this.over || up === this.up) return;
    this.up = up;
    if (!up) { this.downAt = this.now(); return; }
    if (this.session) this.session.retry();
    if (!this.settled) this.knock();
    this.tick();
  }

  /** Regelmäßig aufrufen, etwa jede halbe Sekunde. */
  tick(): void {
    if (this.over) return;
    const t = this.now();
    this.session?.tick(this.up, !this.up && t - this.downAt >= TIMES.offline);
    if (this.settled) this.lonely = t;
    // Auch der Gastgeber klopft, denn nach dem Neuladen seiner Seite wartet der Gast womöglich noch auf das alte Fenster.
    else if (this.up && t - this.knocked >= (t - this.lonely < TIMES.late ? TIMES.knock : TIMES.knockLate)) this.knock();
  }

  receive(raw: unknown): void {
    const p = parsePacket(raw);
    if (this.over || !p || p.seat === this.seat || (p.to !== undefined && p.to !== this.me)) return;
    if (this.seat === 0 && this.moved.has(p.from)) { if (p.k !== 'bye' && p.k !== 'away') this.send({ k: 'moved' }, p.from); return; }
    if (p.k === 'full' || p.k === 'moved') {
      if (this.seat !== 1) return;
      if (p.k === 'full') { if (!this.session) this.on.full(); return; }
      this.session?.drop();
      this.session = null;
      this.over = true;
      this.on.moved();
      return;
    }
    if (p.k === 'hi') return this.greet(p);
    if (this.session?.peer === p.from) { this.session.receive(p); this.tick(); }
  }

  /** Das Fenster schließt oder lädt neu. Der andere soll es gleich wissen, aber der Platz bleibt. */
  away(): void { if (this.session && !this.over) this.session.push({ k: 'away' }); }

  close(): void {
    if (this.over) return;
    this.session?.close();
    this.over = true;
  }

  /** Gepaart, und der andere lebt noch. */
  private get settled(): boolean { return !!this.session && !this.session.away && !this.session.silent; }

  private greet(p: Extract<Packet, { k: 'hi' }>): void {
    const s = this.session;
    if (s?.peer === p.from) {
      s.heard = this.now();
      s.away = false;
      // Die Antwort auf das erste Klopfen ging verloren. Antwortet nur der Gastgeber, sonst klopften beide endlos.
      if (this.seat === 0) this.knock(p.from);
      return;
    }
    if (this.settled && (this.seat === 1 || s!.who !== p.who)) { if (this.seat === 0) this.send({ k: 'full' }, p.from); return; }
    // Der Gast paart sich erst auf eine Antwort an ihn. Auf ein Klopfen an alle meldet er sich nur.
    if (this.seat === 1 && p.to === undefined) return this.knock();
    if (s) {
      s.drop();
      if (this.seat === 0) { this.moved.add(s.peer); this.send({ k: 'moved' }, s.peer); }
    }
    const fresh = this.session = new Session(p.from, p.who, (to, ack, body) => this.send(body, to, ack), this.now, (x) => { if (this.session === x) { this.session = null; this.lonely = this.now(); } });
    if (this.seat === 0) this.knock(p.from);
    this.on.joined(fresh);
  }

  private knock(to?: string): void {
    if (to === undefined) this.knocked = this.now();
    this.send({ k: 'hi', who: this.who }, to);
  }

  private send(body: Body | { k: 'hi'; who: string } | { k: 'full' | 'moved' }, to?: string, ack?: number): void {
    if (this.up && !this.over) this.put({ v: RELAY_VERSION, seat: this.seat, from: this.me, ...(to !== undefined && { to }), ...(ack !== undefined && { ack }), ...body });
  }
}
