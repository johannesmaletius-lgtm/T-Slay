/**
 * Direkte Verbindung zweier Browser, ohne Server: Die Einladung und die Antwort sind zwei kurze Texte, die sich die Spieler selbst schicken.
 * Ohne Vermittlungsdienst im Netz finden sich die Geräte nur im selben WLAN. Ein STUN-Eintrag in `iceServers` würde das erweitern, wäre aber ein fremder Dienst.
 */
import type { Link } from '../core/coop';

const config: RTCConfiguration = { iceServers: [] };
const PREFIX = { offer: 'TSLAY1-', answer: 'TSLAY2-' } as const;
const MAX_CODE = 6000, MAX_SDP = 20_000;

export const rtcAvailable = (): boolean => typeof RTCPeerConnection === 'function' && typeof CompressionStream === 'function';

async function squeeze(data: Uint8Array<ArrayBuffer>, how: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(how)).arrayBuffer());
}

export async function encodeCode(type: 'offer' | 'answer', sdp: string): Promise<string> {
  const bytes = await squeeze(new TextEncoder().encode(sdp), new CompressionStream('deflate-raw'));
  return PREFIX[type] + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Messenger brechen lange Texte um oder setzen Leerzeichen davor, das stört hier nicht. Null heißt: kein brauchbarer Code dieser Art. */
export async function decodeCode(type: 'offer' | 'answer', text: string): Promise<string | null> {
  const code = text.replace(/\s+/g, '');
  if (!code.startsWith(PREFIX[type]) || code.length > MAX_CODE) return null;
  try {
    const raw = atob(code.slice(PREFIX[type].length).replaceAll('-', '+').replaceAll('_', '/'));
    const sdp = new TextDecoder().decode(await squeeze(Uint8Array.from(raw, (c) => c.charCodeAt(0)), new DecompressionStream('deflate-raw')));
    return sdp.startsWith('v=0') && sdp.length <= MAX_SDP ? sdp : null;
  } catch { return null; }
}

/** Manche Browser melden das Ende der Suche nie. Nach dem ersten Fund reicht ein Moment. */
function gathered(pc: RTCPeerConnection): Promise<void> {
  return new Promise((done) => {
    const limit = window.setTimeout(done, 5000);
    pc.addEventListener('icecandidate', (e) => { window.clearTimeout(limit); window.setTimeout(done, e.candidate ? 800 : 0); });
  });
}

function linkOf(pc: RTCPeerConnection, ch: RTCDataChannel): Link {
  let on: Parameters<Link['listen']>[0] | null = null, over = false;
  const waiting: unknown[] = [];
  const end = () => {
    if (over) return;
    over = true;
    window.removeEventListener('pagehide', bye);
    pc.close();
    on?.closed();
  };
  const bye = () => pc.close();
  window.addEventListener('pagehide', bye);
  ch.addEventListener('message', (e) => {
    let msg: unknown;
    try { msg = JSON.parse(String(e.data)); } catch { return; }
    if (on) on.message(msg); else waiting.push(msg);
  });
  ch.addEventListener('close', end);
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') end(); });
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

/** Gastgeber: Code verschicken, Antwort mit `accept` einlösen. False heißt, der Text war keine Antwort auf diese Einladung. */
export async function invite(): Promise<Invitation & { accept(answer: string): Promise<boolean> }> {
  const pc = new RTCPeerConnection(config), ch = pc.createDataChannel('t-slay'), ready = gathered(pc);
  const link = opened(pc, ch);
  await pc.setLocalDescription();
  await ready;
  return {
    code: await encodeCode('offer', pc.localDescription!.sdp), link, cancel: () => pc.close(),
    accept: async (text) => {
      const sdp = await decodeCode('answer', text);
      if (!sdp || pc.signalingState !== 'have-local-offer') return false;
      try { await pc.setRemoteDescription({ type: 'answer', sdp }); return true; } catch { return false; }
    },
  };
}

/** Gast: aus der Einladung die Antwort machen. Null heißt, der Text war keine Einladung. */
export async function join(text: string): Promise<Invitation | null> {
  const sdp = await decodeCode('offer', text);
  if (!sdp) return null;
  const pc = new RTCPeerConnection(config), ready = gathered(pc);
  const link = new Promise<Link>((done) => pc.addEventListener('datachannel', (e) => void opened(pc, e.channel).then(done), { once: true }));
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp });
    await pc.setLocalDescription();
  } catch { pc.close(); return null; }
  await ready;
  return { code: await encodeCode('answer', pc.localDescription!.sdp), link, cancel: () => pc.close() };
}
