/**
 * Direkte Verbindung zweier Browser, ohne Server: Einladung und Antwort sind zwei kurze Codes, die sich die Spieler selbst schicken, am einfachsten als Link.
 * Ohne Vermittlungsdienst im Netz finden sich die Geräte nur im selben WLAN. Ein STUN-Eintrag in `iceServers` würde das erweitern, wäre aber ein fremder Dienst.
 */
import type { Link } from '../core/coop';

const config: RTCConfiguration = { iceServers: [] };
const FORMAT = 1, OFFER = 1, ANSWER = 2, MAX_WAYS = 8;

export const rtcAvailable = (): boolean => typeof RTCPeerConnection === 'function';

// ---------- Codes ----------

/** Alles, was an einer Verbindungsbeschreibung nicht immer gleich ist. */
export interface Card { kind: 'offer' | 'answer'; /** Zu welcher Einladung eine Antwort gehört. */ tag: number; ufrag: string; pwd: string; print: number[]; ways: { ip: string; port: number }[] }

const field = (sdp: string, name: string): string => new RegExp(`^a=${name}:(\\S.*?)\\s*$`, 'm').exec(sdp)?.[1] ?? '';
const tagOf = (text: string): number => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) & 0xffff, 7);
const MDNS = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}\.local$/i, IP4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/** Kurzform einer IPv6-Adresse auf acht Gruppen. */
function groups(ip: string): number[] | null {
  const [head, tail, more] = ip.split('::');
  if (more !== undefined || !/^[\da-f:]+$/i.test(ip)) return null;
  const list = (x: string | undefined) => (x ? x.split(':').map((g) => parseInt(g, 16)) : []), a = list(head), b = list(tail);
  const all = tail === undefined ? a : [...a, ...Array<number>(Math.max(0, 8 - a.length - b.length)).fill(0), ...b];
  return all.length === 8 && all.every((g) => g >= 0 && g <= 0xffff) ? all : null;
}

export function cardOf(kind: Card['kind'], sdp: string, tag: number): Card {
  const ways = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map((m) => ({ ip: m[1]!, port: Number(m[2]) }));
  const print = field(sdp, 'fingerprint').replace(/^sha-256 /i, '').split(':').map((x) => parseInt(x, 16));
  return { kind, tag, ufrag: field(sdp, 'ice-ufrag'), pwd: field(sdp, 'ice-pwd'), print, ways };
}

/** Etwa 120 Zeichen statt der tausend einer vollen Beschreibung. */
export function pack(c: Card): string {
  const out = [FORMAT * 16 + (c.kind === 'offer' ? OFFER : ANSWER), c.tag >> 8, c.tag & 255];
  for (const x of [c.ufrag, c.pwd]) out.push(x.length, ...[...x].map((ch) => ch.charCodeAt(0)));
  out.push(...c.print);
  let n = 0;
  for (const { ip, port } of c.ways) {
    const g = IP4.test(ip) || MDNS.test(ip) ? null : groups(ip);
    const raw = IP4.test(ip) ? ip.split('.').map(Number) : MDNS.test(ip) ? ip.slice(0, 36).replaceAll('-', '').match(/../g)!.map((x) => parseInt(x, 16)) : g?.flatMap((x) => [x >> 8, x & 255]);
    if (!raw || n++ >= MAX_WAYS) continue;
    out.push(IP4.test(ip) ? 4 : MDNS.test(ip) ? 1 : 6, ...raw, port >> 8, port & 255);
  }
  return btoa(String.fromCharCode(...out)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Nimmt den Code allein, den ganzen Link oder eine Nachricht, in der er steht. Null heißt: Das ist keiner. */
export function unpack(text: string): Card | null {
  const code = /#koop=([\w-]+)/.exec(text)?.[1] ?? text.replace(/\s+/g, '');
  if (!/^[\w-]{80,600}$/.test(code)) return null;
  let b: number[];
  try { b = [...atob(code.replaceAll('-', '+').replaceAll('_', '/'))].map((c) => c.charCodeAt(0)); } catch { return null; }
  let at = 0;
  const take = (n: number): number[] => { const x = b.slice(at, at + n); at += n; return x; };
  const kind = take(1)[0]! - FORMAT * 16, [hi, lo] = take(2) as [number, number];
  // Nur diese Zeichen sind erlaubt: Der Text landet in einer Beschreibung, in der jede Zeile zählt.
  const word = () => { const x = String.fromCharCode(...take(take(1)[0] ?? 0)); return /^[\w+/-]{4,64}$/.test(x) ? x : null; };
  const ufrag = word(), pwd = word(), print = take(32), ways: Card['ways'] = [];
  if ((kind !== OFFER && kind !== ANSWER) || !ufrag || !pwd || print.length !== 32) return null;
  while (at < b.length) {
    const type = take(1)[0]!, raw = take(type === 4 ? 4 : 16), port = take(2), hex = raw.map((x) => x.toString(16).padStart(2, '0')).join('');
    if (![1, 4, 6].includes(type) || port.length !== 2) return null;
    ways.push({ ip: type === 4 ? raw.join('.') : type === 6 ? hex.match(/.{4}/g)!.map((x) => parseInt(x, 16).toString(16)).join(':') : `${hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')}.local`, port: port[0]! * 256 + port[1]! });
  }
  return ways.length && ways.length <= MAX_WAYS ? { kind: kind === OFFER ? 'offer' : 'answer', tag: hi * 256 + lo, ufrag, pwd, print, ways } : null;
}

export function sdpOf(c: Card): string {
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    ...c.ways.map((w, i) => `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${w.ip} ${w.port} typ host`),
    `a=ice-ufrag:${c.ufrag}`, `a=ice-pwd:${c.pwd}`, `a=fingerprint:sha-256 ${c.print.map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(':')}`,
    // Den Handschlag beginnt immer der Gastgeber. Begänne der Gast, liefe er ins Leere, bis die Antwort eingelöst ist, und der Browser gäbe nach etwa vier Minuten auf.
    `a=setup:${c.kind === 'offer' ? 'active' : 'passive'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}

/** Eingebettet, etwa als Artifact, führt kein Link an die richtige Stelle. Dort bleibt der nackte Code. */
export const linkable = (): boolean => window.top === window && /^https?:$/.test(location.protocol);
/** Ein Link, der das Spiel gleich an der richtigen Stelle öffnet. */
export const shareable = (code: string): string => (linkable() ? `${location.origin}${location.pathname}#koop=${code}` : code);

// ---------- Verbindung ----------

/** Manche Browser melden das Ende der Suche nie. Nach dem letzten Fund reicht ein kurzer Moment. */
function gathered(pc: RTCPeerConnection): Promise<void> {
  return new Promise((done) => {
    let timer = window.setTimeout(done, 5000);
    pc.addEventListener('icecandidate', (e) => { window.clearTimeout(timer); timer = window.setTimeout(done, e.candidate ? 300 : 0); });
  });
}

function linkOf(pc: RTCPeerConnection, ch: RTCDataChannel): Link {
  let on: Parameters<Link['listen']>[0] | null = null, over = false;
  const waiting: unknown[] = [];
  const bye = () => pc.close();
  const end = () => {
    if (over) return;
    over = true;
    window.removeEventListener('pagehide', bye);
    pc.close();
    on?.closed();
  };
  window.addEventListener('pagehide', bye);
  ch.addEventListener('message', (e) => {
    let msg: unknown;
    try { msg = JSON.parse(String(e.data)); } catch { return; }
    if (on) on.message(msg); else waiting.push(msg);
  });
  ch.addEventListener('close', end);
  pc.addEventListener('connectionstatechange', () => {
    if (pc.connectionState === 'failed') end(); else if (!over) on?.stalled?.(pc.connectionState === 'disconnected');
  });
  return {
    send: (msg) => { if (ch.readyState === 'open') ch.send(JSON.stringify(msg)); },
    listen: (x) => { on = x; for (const m of waiting.splice(0)) x.message(m); if (over) x.closed(); },
    // Der Kanal schickt vor dem Schließen noch, was ansteht. Danach räumt `end` auf.
    close: () => { on = null; ch.close(); window.setTimeout(end, 1000); },
  };
}

const opened = (pc: RTCPeerConnection, ch: RTCDataChannel): Promise<Link> => new Promise((done) => {
  const link = linkOf(pc, ch);
  if (ch.readyState === 'open') done(link); else ch.addEventListener('open', () => done(link), { once: true });
});

export interface Invitation { code: string; link: Promise<Link>; cancel(): void }
export interface HostInvitation extends Invitation {
  /** `foreign`: eine Antwort auf eine andere Einladung. `used`: Hier wurde schon eine Antwort eingelöst. */
  accept(answer: Card): Promise<'ok' | 'foreign' | 'used'>;
}

/** Null heißt: kein Netz, in dem man das Gerät finden könnte. */
export async function invite(): Promise<HostInvitation | null> {
  const pc = new RTCPeerConnection(config), ch = pc.createDataChannel('t-slay'), ready = gathered(pc), link = opened(pc, ch);
  await pc.setLocalDescription();
  await ready;
  const card = cardOf('offer', pc.localDescription!.sdp, 0);
  if (!card.ways.length) { pc.close(); return null; }
  return {
    code: pack(card), link, cancel: () => pc.close(),
    accept: async (answer) => {
      if (answer.kind !== 'answer' || answer.tag !== tagOf(card.ufrag + card.pwd)) return 'foreign';
      if (pc.signalingState !== 'have-local-offer') return 'used';
      try { await pc.setRemoteDescription({ type: 'answer', sdp: sdpOf(answer) }); return 'ok'; } catch { return 'foreign'; }
    },
  };
}

/**
 * Firefox gibt endgültig auf, wenn es fünf Sekunden lang keinen Weg zum Prüfen hat, etwa weil das Handy des Gastgebers gerade schläft.
 * Ein Weg ins Leere hält es bei der Sache, bis sich der Gastgeber meldet. 192.0.2.1 ist für Beispiele reserviert, dort ist niemand.
 */
function keepTrying(pc: RTCPeerConnection): void {
  if (!/Firefox\//.test(navigator.userAgent)) return;
  let n = 0;
  const more = () => {
    if (pc.connectionState === 'connected' || ['closed', 'failed'].includes(pc.iceConnectionState)) return window.clearInterval(timer);
    n++;
    void pc.addIceCandidate({ candidate: `candidate:${100 + n} 1 udp 1 192.0.2.1 ${1024 + (n % 60000)} typ host`, sdpMid: '0' }).catch(() => {});
  };
  const timer = window.setInterval(more, 4000);
  more();
}

/** Gast: aus der Einladung die Antwort machen. */
export async function join(offer: Card): Promise<Invitation | 'offline' | null> {
  const pc = new RTCPeerConnection(config), ready = gathered(pc);
  const link = new Promise<Link>((done) => pc.addEventListener('datachannel', (e) => void opened(pc, e.channel).then(done), { once: true }));
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp: sdpOf(offer) });
    await pc.setLocalDescription();
    keepTrying(pc);
  } catch { pc.close(); return null; }
  await ready;
  const card = cardOf('answer', pc.localDescription!.sdp, tagOf(offer.ufrag + offer.pwd));
  if (!card.ways.length) { pc.close(); return 'offline'; }
  return { code: pack(card), link, cancel: () => pc.close() };
}
