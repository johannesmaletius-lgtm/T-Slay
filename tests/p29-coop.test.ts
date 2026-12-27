import { describe, expect, test } from 'vitest';
import { COOP_VERSION, CoopGame, checksum, coopFoe, parseMessage, type CoopEvents, type Link, type Message, type Seat } from '../src/core/coop';
import { enemyById } from '../src/content/enemies';
import { ownerOf } from '../src/content/heroes';
import type { Action } from '../src/core/types';
import { decodeCode, encodeCode } from '../src/ui/rtc';
import { actions } from '../scripts/bot';

type Raw = { t: string } & Record<string, unknown>;

/** Zwei Enden einer Leitung. Nachrichten warten, bis `flush` sie zustellt, damit sich Züge überkreuzen können. */
function wire() {
  const ends = [0, 1].map(() => ({ on: null as Parameters<Link['listen']>[0] | null, inbox: [] as string[] }));
  let open = true;
  const cut = () => { if (!open) return; open = false; for (const e of ends) e.on?.closed(); };
  const link = (i: Seat): Link => ({
    send: (m) => { if (open) ends[1 - i]!.inbox.push(JSON.stringify(m)); },
    listen: (on) => { ends[i]!.on = on; },
    close: () => { ends[i]!.on = null; cut(); },
  });
  const flush = () => { for (let any = true; any;) { any = false; for (const e of ends) { const m = e.inbox.shift(); if (m !== undefined) { any = true; e.on?.message(JSON.parse(m)); } } } };
  return { host: link(0), guest: link(1), flush, cut, inject: (to: Seat, m: Message | Raw) => ends[to]!.on!.message(m), sent: (to: Seat) => ends[to]!.inbox.map((x) => JSON.parse(x) as Raw) };
}

function spy() {
  const log: string[] = [];
  const on: CoopEvents = { start: () => log.push('start'), step: (_s, ev) => log.push(`step:${ev[0]!.type}`), info: () => {}, refuse: (t) => log.push(`no:${t}`), lost: () => log.push('lost'), broken: () => log.push('broken') };
  return { log, on };
}

function pair(seed = 7, share = ['veyr', 'sera']) {
  const a = spy(), b = spy(), w = wire();
  const host = new CoopGame(a.on, { seed, guest: share }), guest = new CoopGame(b.on);
  host.attach(w.host);
  guest.attach(w.guest);
  w.flush();
  return { host, guest, w, a: a.log, b: b.log };
}

const same = (x: CoopGame, y: CoopGame) => expect(checksum(x.state)).toBe(checksum(y.state));
/** Der erste spielbare Zug eines Platzes. */
const moveOf = (g: CoopGame, seat: Seat = g.seat) => actions(g.state).find((x): x is Action => 'skillId' in x && g.heroesOf(seat).includes(x.actorId))!;

describe('Zu zweit: ein Kampf auf zwei Geräten', () => {
  test('beide beginnen mit demselben Kampf und je zwei Helden', () => {
    const { host, guest, b } = pair();
    expect(b).toEqual(['start']);
    expect(host.mine).toEqual(['kael', 'nyra']);
    expect(guest.mine).toEqual(['veyr', 'sera']);
    same(host, guest);
  });

  test('ganze Kämpfe bleiben Zug für Zug gleich, mit Sieg und Niederlage', { timeout: 30_000 }, () => {
    const ends = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const { host, guest, w, a, b } = pair(seed, seed % 2 ? ['kael', 'sera'] : ['nyra', 'veyr']);
      let x = seed * 7919;
      const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
      for (let i = 0; host.state.phase === 'player' && i < 2000; i++) {
        const g = rnd() < 0.5 ? host : guest;
        const own = actions(g.state).filter((m): m is Action => 'skillId' in m && g.mine.includes(m.actorId));
        if (own.length && rnd() < 0.9) { const m = own[Math.floor(rnd() * own.length)]!; g.use(m.skillId, m.targetId); } else if (!g.ready(g.seat)) g.toggleReady();
        w.flush();
        same(host, guest);
      }
      ends.add(host.state.phase);
      expect([...a, ...b].filter((t) => /^(no|broken|lost)/.test(t))).toEqual([]);
    }
    expect([...ends].sort()).toEqual(['lost', 'won']);
  });

  test('die Runde endet erst, wenn beide fertig sind, und Fertig lässt sich zurücknehmen', () => {
    const { host, guest, w } = pair();
    host.toggleReady(); w.flush();
    expect([host.state.round, guest.ready(0), guest.ready(1)]).toEqual([1, true, false]);
    host.toggleReady(); w.flush();
    guest.toggleReady(); w.flush();
    expect([host.state.round, guest.ready(0), host.ready(1)]).toEqual([1, false, true]);
    host.toggleReady(); w.flush();
    expect([host.state.round, guest.state.round]).toEqual([2, 2]);
    expect([host.ready(0), host.ready(1), guest.ready(0), guest.ready(1)]).toEqual([false, false, false, false]);
  });

  test('wer noch einmal handelt, ist nicht mehr fertig', () => {
    const { host, guest, w } = pair();
    guest.toggleReady(); w.flush();
    const m = moveOf(guest);
    guest.use(m.skillId, m.targetId); w.flush();
    expect(host.ready(1)).toBe(false);
    expect(guest.ready(1)).toBe(false);
  });

  test('wessen Helden beide gefallen sind, der hält die Runde nicht auf', () => {
    const { host } = pair();
    for (const h of host.state.heroes) if (host.heroesOf(1).includes(h.uid)) h.hp = 0;
    host.toggleReady();
    expect(host.state.round).toBe(2);
  });

  test('überkreuzen sich zwei Züge, gilt der des Gastgebers und der Gast entscheidet neu', () => {
    const { host, guest, w, b } = pair();
    const m = moveOf(guest), n = moveOf(host);
    guest.use(m.skillId, m.targetId);
    host.use(n.skillId, n.targetId);
    w.flush();
    expect(b.at(-1)).toBe('no:Dein Mitspieler war schneller. Schau noch einmal.');
    expect(host.state.acted).toEqual([n.actorId]);
    same(host, guest);
    const again = moveOf(guest);
    guest.use(again.skillId, again.targetId); w.flush();
    expect(host.state.acted).toEqual([n.actorId, again.actorId]);
    same(host, guest);
  });

  test('fremde Helden lassen sich nicht führen, auch nicht mit einer gebastelten Nachricht', () => {
    const { host, w, a } = pair();
    const mine = moveOf(host), theirs = moveOf(host, 1), before = checksum(host.state);
    w.inject(0, { t: 'ask', rev: 0, skillId: mine.skillId, targetId: mine.targetId });
    expect(w.sent(1)).toEqual([{ t: 'no', text: 'Diesen Helden führt dein Mitspieler' }]);
    host.use(theirs.skillId, theirs.targetId);
    expect(a.at(-1)).toBe('no:Diesen Helden führt dein Mitspieler');
    w.inject(0, { t: 'move', move: { k: 'end' }, by: 1, sum: 0 });
    expect(checksum(host.state)).toBe(before);
  });

  test('nach einem Abbruch geht es an derselben Stelle weiter', () => {
    const { host, guest, w, a, b } = pair();
    for (const g of [host, guest]) { const m = moveOf(g); g.use(m.skillId, m.targetId); w.flush(); }
    host.toggleReady(); w.flush(); guest.toggleReady(); w.flush();
    host.toggleReady(); w.flush();
    w.cut();
    expect([a.at(-1), b.at(-1), host.connected, guest.connected]).toEqual(['lost', 'lost', false, false]);
    const w2 = wire(), late = spy(), fresh = new CoopGame(late.on);
    host.attach(w2.host);
    // Auch eine neu geladene Seite findet hinein.
    fresh.attach(w2.guest);
    w2.flush();
    expect(late.log).toEqual(['start']);
    expect([fresh.state.round, fresh.ready(0), fresh.mine]).toEqual([2, true, guest.mine]);
    same(host, fresh);
    const m = moveOf(fresh);
    fresh.use(m.skillId, m.targetId); w2.flush();
    same(host, fresh);
  });

  test('noch einmal beginnt für beide neu', () => {
    const { host, guest, w, b } = pair();
    const m = moveOf(host);
    host.use(m.skillId, m.targetId); w.flush();
    guest.again(5);
    host.again(99); w.flush();
    expect(b.at(-1)).toBe('start');
    expect([host.state.round, host.state.acted, host.setup.seed, guest.setup.seed]).toEqual([1, [], 99, 99]);
    same(host, guest);
  });

  test('verschiedene Versionen oder Ergebnisse fallen auf', () => {
    const one = pair();
    one.w.inject(1, { t: 'move', move: { k: 'end' }, by: 0, sum: 1 });
    expect(one.b.at(-1)).toBe('broken');
    const x = spy(), w = wire(), host = new CoopGame(x.on, { seed: 1, guest: ['kael', 'nyra'] });
    host.attach(w.host);
    w.inject(0, { t: 'hello', v: COOP_VERSION + 1 });
    expect(x.log).toEqual(['broken']);
  });

  test('kaputte Nachrichten werden übergangen', () => {
    for (const m of [null, 3, 'x', [], {}, { t: 'ask', rev: 0, skillId: '__proto__' }, { t: 'ask', rev: 0.5, skillId: 'kael_cover' }, { t: 'aim', skillId: 'constructor' }, { t: 'move', move: { k: 'skill' }, by: 0, sum: 1 },
      { t: 'start', v: 1, seed: 1, guest: ['kael', 'kael'], log: [], ready: [false, false], sum: 1 }, { t: 'start', v: 1, seed: 1, guest: ['kael', 'rask'], log: [], ready: [false, false], sum: 1 }]) expect(parseMessage(m)).toBeNull();
    expect(Object.keys(ownerOf)).toContain('kael_cover');
    expect(parseMessage({ t: 'ask', rev: 0, skillId: 'kael_cover' })).not.toBeNull();
  });

  test('der Testkampf braucht nichts, was der Prototyp nicht überträgt', () => {
    const d = enemyById[coopFoe]!;
    expect([d.flank, d.sluice]).toEqual([undefined, undefined]);
  });
});

describe('Einladungscode', () => {
  const sdp = 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n' + 'a=candidate:1 1 udp 1 192.0.2.7 5 typ host\r\n'.repeat(4);
  test('übersteht Umbrüche und Leerzeichen', async () => {
    const code = await encodeCode('offer', sdp);
    expect(code).toMatch(/^TSLAY1-[\w-]+$/);
    expect(await decodeCode('offer', `  ${code.slice(0, 30)}\n ${code.slice(30)}\n`)).toBe(sdp);
  });
  test('verwechselt Einladung und Antwort nicht und lehnt Unvollständiges ab', async () => {
    const code = await encodeCode('offer', sdp);
    expect(await decodeCode('answer', code)).toBeNull();
    expect(await decodeCode('offer', code.slice(0, -12))).toBeNull();
    expect(await decodeCode('offer', 'TSLAY1-%%%')).toBeNull();
    expect(await decodeCode('offer', 'hallo')).toBeNull();
  });
});
