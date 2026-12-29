/**
 * Leitung zum Vermittlungsdienst: ein öffentlicher Broadcast-Kanal von Supabase Realtime mit nicht erratbarem Namen. Dort wird nichts gespeichert, es gibt keine Tabelle und kein Konto.
 * Spricht das Protokoll direkt (Fassung 1.0.0, https://supabase.com/docs/guides/realtime/protocol), eine Bibliothek dafür wäre größer als alles hier.
 */
import { RelayRoom, type RoomEvents } from '../core/relay';
import type { Seat } from '../core/coop';
import { linkable } from './rtc';

export interface Service { url: string; key: string }

/**
 * Das Supabase-Projekt von Johannes. Der Schlüssel ist der öffentliche für Browser und kein Geheimnis, Johannes hat ihn am 29.12.2026 fürs Repository freigegeben.
 * Ein anderes Projekt lässt sich beim Bauen über die Umgebung setzen, mit leerer Adresse bleibt es beim Spiel im selben WLAN.
 */
const service: Service = { url: import.meta.env.VITE_KOOP_URL ?? 'https://pigismkfbvqqagltmxng.supabase.co', key: import.meta.env.VITE_KOOP_KEY ?? 'sb_publishable_XYIAk_SoFkxBC_VYK-qqUg_2DqiFZAL' };
/** Eingebettet sind fremde Verbindungen gesperrt, dort geht nur der direkte Weg. */
export const onlineAvailable = (): boolean => !!service.url && linkable();

const RETRY = [500, 1000, 2000, 5000, 10_000], BEAT = 20_000, PATIENCE = 8000, QUICK = 3000;

const random = (bytes: number): string => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** 128 Bit Zufall: Wer den Link nicht hat, findet den Raum nicht. */
export const newRoom = (): string => `r${random(16)}`;
/** Der Raum aus einem Link, einer Nachricht, in der er steht, oder dem nackten Code. */
export const roomOf = (text: string): string | null => /(?:#koop=|^\s*)(r[\w-]{22})(?![\w-])/.exec(text)?.[1] ?? null;

function browserId(): string {
  const key = 'tslay.koop.platz';
  try {
    const old = localStorage.getItem(key);
    if (old) return old;
    const fresh = random(9);
    localStorage.setItem(key, fresh);
    return fresh;
  } catch { return random(9); }
}

export interface OnlineEvents extends RoomEvents { /** Die Leitung zum Dienst steht oder nicht. */ line(up: boolean): void }

export class OnlineRoom {
  private room: RelayRoom;
  private socket: WebSocket | null = null;
  private up = false;
  private over = false;
  private tries = 0;
  private ref = 0;
  /** Welches Lebenszeichen noch auf Antwort wartet. */
  private beat = '';
  private timers: { retry: number; beat: number; patience: number; tick: number } = { retry: 0, beat: 0, patience: 0, tick: 0 };
  private topic: string;
  private abort = new AbortController();

  constructor(code: string, seat: Seat, private on: OnlineEvents, private to: Service = service) {
    this.topic = `realtime:tslay-${code}`;
    this.room = new RelayRoom(seat, random(9), browserId(), (p) => this.push('broadcast', { type: 'broadcast', event: 'p', payload: p }), on);
    const { signal } = this.abort, wake = () => { if (document.visibilityState === 'visible') this.check(); };
    document.addEventListener('visibilitychange', wake, { signal });
    window.addEventListener('pageshow', wake, { signal });
    window.addEventListener('online', wake, { signal });
    window.addEventListener('offline', () => this.lose(), { signal });
    window.addEventListener('pagehide', () => this.room.away(), { signal });
    this.timers.tick = window.setInterval(() => this.room.tick(), 500);
    this.connect();
  }

  close(): void {
    if (this.over) return;
    this.room.close();
    this.over = true;
    this.abort.abort();
    for (const t of Object.values(this.timers)) window.clearTimeout(t);
    window.clearInterval(this.timers.tick);
    // Schließen schickt vorher noch, was ansteht, auch den Abschied.
    this.socket?.close();
    this.socket = null;
  }

  private push(event: string, payload: object, topic = this.topic): string {
    const ref = String(++this.ref);
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify({ topic, event, payload, ref, join_ref: topic === this.topic ? '1' : null }));
    return ref;
  }

  private connect(): void {
    if (this.over || this.socket) return;
    window.clearTimeout(this.timers.retry);
    let ws: WebSocket;
    try { ws = new WebSocket(`${this.to.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(this.to.key)}&vsn=1.0.0`); } catch { return this.lose(); }
    this.socket = ws;
    this.ref = 0;
    this.beat = '';
    this.patience(PATIENCE);
    ws.addEventListener('open', () => { if (this.socket === ws) this.push('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }); });
    ws.addEventListener('close', () => { if (this.socket === ws) this.lose(); });
    ws.addEventListener('message', (e) => { if (this.socket === ws) this.receive(String(e.data)); });
  }

  private receive(text: string): void {
    let m: { topic?: string; event?: string; ref?: string | null; payload?: { status?: string; event?: string; payload?: unknown } };
    try { m = JSON.parse(text); } catch { return; }
    if (m.topic === 'phoenix') { if (m.ref === this.beat) { this.beat = ''; window.clearTimeout(this.timers.patience); } return; }
    if (m.topic !== this.topic) return;
    if (m.event === 'broadcast' && m.payload?.event === 'p') this.room.receive(m.payload.payload);
    else if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload?.status === 'ok') this.joined(); else this.lose(); }
    else if (m.event === 'phx_close' || m.event === 'phx_error') this.lose();
  }

  private joined(): void {
    window.clearTimeout(this.timers.patience);
    this.up = true;
    this.pulse();
    this.on.line(true);
    this.room.line(true);
  }

  /** Lebenszeichen an den Dienst. Bleibt die Antwort aus, ist die Leitung tot, auch wenn der Browser es noch nicht weiß. */
  private pulse(wait = PATIENCE): void {
    window.clearTimeout(this.timers.beat);
    this.timers.beat = window.setTimeout(() => { this.tries = 0; this.pulse(); }, BEAT);
    this.beat = this.push('heartbeat', {}, 'phoenix');
    this.patience(wait);
  }

  private patience(ms: number): void {
    window.clearTimeout(this.timers.patience);
    this.timers.patience = window.setTimeout(() => this.lose(), ms);
  }

  /** Nach dem Aufwachen: Schläft die Leitung noch, gleich neu verbinden, statt den nächsten Versuch abzuwarten. */
  private check(): void {
    if (this.over) return;
    this.tries = 0;
    if (!this.socket) this.connect(); else if (this.up) this.pulse(QUICK);
  }

  private lose(): void {
    if (this.over) return;
    const ws = this.socket;
    this.socket = null;
    ws?.close();
    window.clearTimeout(this.timers.beat);
    window.clearTimeout(this.timers.patience);
    window.clearTimeout(this.timers.retry);
    this.timers.retry = window.setTimeout(() => this.connect(), RETRY[Math.min(this.tries++, RETRY.length - 1)]);
    this.up = false;
    this.on.line(false);
    this.room.line(false);
  }
}
