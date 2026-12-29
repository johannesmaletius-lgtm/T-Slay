import { describe, expect, test } from 'vitest';
import { COOP_VERSION, CoopGame, checksum as sumOf, holds, outcome, parseMessage, type Act, type CoopEvents, type Link, type Message, type Seat } from '../src/core/coop';
import { delivered, duel } from './coop-helpers';
import { ownerOf } from '../src/content/heroes';
import type { Action } from '../src/core/types';
import { useSkill } from '../src/core/battle';
import { cardOf, pack, sdpOf, unpack } from '../src/ui/rtc';
import { actions } from '../scripts/bot';

const checksum = (s: CoopGame['state']): number => sumOf(s!);
type Raw = { t: string } & Record<string, unknown>;

/** Zwei Enden einer Leitung. Nachrichten warten, bis `flush` sie zustellt, damit sich Züge überkreuzen können. */
function wire() {
  const ends = [0, 1].map(() => ({ on: null as Parameters<Link['listen']>[0] | null, inbox: [] as string[] }));
  let open = true;
  const cut = () => { if (!open) return; open = false; for (const e of ends) e.on?.closed(); };
  const link = (i: Seat): Link => ({
    send: (m) => { if (open) ends[1 - i]!.inbox.push(delivered(m)); },
    listen: (on) => { ends[i]!.on = on; },
    close: () => { ends[i]!.on = null; cut(); },
  });
  const flush = () => { for (let any = true; any;) { any = false; for (const e of ends) { const m = e.inbox.shift(); if (m !== undefined) { any = true; e.on?.message(JSON.parse(m)); } } } };
  return { host: link(0), guest: link(1), flush, cut, inject: (to: Seat, m: Message | Raw) => ends[to]!.on!.message(m), sent: (to: Seat) => ends[to]!.inbox.map((x) => JSON.parse(x) as Raw) };
}

function spy() {
  const log: string[] = [];
  const on: CoopEvents = { start: () => log.push('start'), step: (_s, ev) => log.push(`step:${ev[0]?.type ?? 'still'}`), info: () => {}, refuse: (t) => log.push(`no:${t}`), lost: () => log.push('lost'), broken: () => log.push('broken') };
  return { log, on };
}

function pair(seed = 7, share = ['veyr', 'sera']) {
  const a = spy(), b = spy(), w = wire();
  const host = new CoopGame(a.on, duel(seed, share)), guest = new CoopGame(b.on);
  host.attach(w.host);
  guest.attach(w.guest);
  w.flush();
  return { host, guest, w, a: a.log, b: b.log };
}

const same = (x: CoopGame, y: CoopGame) => expect(checksum(x.state)).toBe(checksum(y.state));
/** Der erste spielbare Zug eines Platzes. */
const act = (m: { skillId: string; targetId?: string }): Act => ({ k: 'skill', skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) });
const moveOf = (g: CoopGame, seat: Seat = g.seat) => actions(g.state!).find((x): x is Action => 'skillId' in x && g.heroesOf(seat).includes(x.actorId))!;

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
      for (let i = 0; host.state!.phase === 'player' && i < 2000; i++) {
        const g = rnd() < 0.5 ? host : guest;
        const own = actions(g.state!).filter((m): m is Action => 'skillId' in m && g.mine.includes(m.actorId));
        if (own.length && rnd() < 0.9) { const m = own[Math.floor(rnd() * own.length)]!; g.use(act(m)); } else if (!g.ready(g.seat)) g.toggleReady();
        w.flush();
        same(host, guest);
      }
      ends.add(host.state!.phase);
      expect([...a, ...b].filter((t) => /^(no|broken|lost)/.test(t))).toEqual([]);
    }
    expect([...ends].sort()).toEqual(['lost', 'won']);
  });

  test('die Runde endet erst, wenn beide fertig sind, und Fertig lässt sich zurücknehmen', () => {
    const { host, guest, w } = pair();
    host.toggleReady(); w.flush();
    expect([host.state!.round, guest.ready(0), guest.ready(1)]).toEqual([1, true, false]);
    host.toggleReady(); w.flush();
    guest.toggleReady(); w.flush();
    expect([host.state!.round, guest.ready(0), host.ready(1)]).toEqual([1, false, true]);
    host.toggleReady(); w.flush();
    expect([host.state!.round, guest.state!.round]).toEqual([2, 2]);
    expect([host.ready(0), host.ready(1), guest.ready(0), guest.ready(1)]).toEqual([false, false, false, false]);
  });

  test('wer noch einmal handelt, ist nicht mehr fertig', () => {
    const { host, guest, w } = pair();
    guest.toggleReady(); w.flush();
    const m = moveOf(guest);
    guest.use(act(m)); w.flush();
    expect(host.ready(1)).toBe(false);
    expect(guest.ready(1)).toBe(false);
  });

  test('wessen Helden beide gefallen sind, der hält die Runde nicht auf', () => {
    const { host } = pair();
    for (const h of host.state!.heroes) if (host.heroesOf(1).includes(h.uid)) h.hp = 0;
    host.toggleReady();
    expect(host.state!.round).toBe(2);
  });

  test('der Gast sieht seinen Zug sofort, ohne auf das Netz zu warten', () => {
    const { host, guest, w, b } = pair();
    const m = moveOf(guest);
    guest.use(act(m));
    expect(b.at(-1)).toBe('step:skillUsed');
    expect([guest.state!.acted, host.state!.acted]).toEqual([[m.actorId], []]);
    const n = b.length;
    w.flush();
    // Die Bestätigung ändert nichts mehr am Bild.
    expect(b.length).toBe(n);
    same(host, guest);
  });

  test('überkreuzen sich zwei Züge, gelten beide, wenn sie sich nicht stören', () => {
    const { host, guest, w, b } = pair();
    guest.use(act({ skillId: 'sera_pulse', targetId: 'e0' }));
    host.use(act({ skillId: 'nyra_cut', targetId: 'e0' }));
    w.flush();
    expect(b.filter((x) => x.startsWith('no'))).toEqual([]);
    expect(host.state!.acted).toEqual(['nyra', 'sera']);
    same(host, guest);
  });

  test('reicht die Energie nur noch für einen, gewinnt der Gastgeber und der Gast bekommt Bescheid', () => {
    const { host, guest, w, b } = pair();
    for (const [g, id, t] of [[host, 'nyra_cut', 'e0'], [guest, 'sera_pulse', 'e0'], [host, 'kael_breach', 'e0']] as const) { g.use(act({ skillId: id, targetId: t })); w.flush(); }
    expect(host.state!.energy).toBe(1);
    guest.use(act({ skillId: 'veyr_fragment', targetId: 'e0' }));
    expect(guest.state!.energy).toBe(0);
    host.use(act({ skillId: 'nyra_trail', targetId: 'e0' }));
    w.flush();
    expect(b.at(-1)).toBe('no:Dein Mitspieler war schneller. Schau noch einmal.');
    expect(guest.state!.acted).not.toContain('veyr');
    same(host, guest);
  });

  test('brächte der Zug jetzt weniger als in der Vorschau, gilt er nicht', () => {
    expect(holds([5, 0, 0, 0, 0, 0], [5, 0, 0, 0, 0, 0])).toBe(true);
    expect(holds([7, 0, 0, 0, 1, 0], [5, 0, 0, 0, 1, 0])).toBe(true);
    expect(holds([4, 0, 0, 0, 0, 0], [5, 0, 0, 0, 0, 0])).toBe(false);
    expect(holds([0, 0, 2, 0, 0, 0], [0, 0, 7, 0, 0, 0])).toBe(false);
    // Der Gegner fällt schon mit weniger.
    expect(holds([3, 1, 0, 0, 0, 0], [5, 0, 0, 0, 1, 0])).toBe(true);
    expect(holds([3, 1, 0, 0, 0, 0], [5, 0, 0, 4, 0, 0])).toBe(false);
    const { host } = pair(), r = useSkill(host.state!, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'e0' });
    expect(outcome(r.events)[0]! + r.events.reduce((n, x) => n + (x.type === 'damage' ? x.blocked : 0), 0)).toBeGreaterThan(0);
  });

  test('nach einem abgelehnten Zug gilt der Gast nicht mehr als fertig', () => {
    const { host, guest, w } = pair();
    for (const [g, id] of [[host, 'nyra_cut'], [guest, 'sera_pulse'], [host, 'kael_breach']] as const) { g.use(act({ skillId: id, targetId: 'e0' })); w.flush(); }
    guest.toggleReady(); w.flush();
    expect(host.ready(1)).toBe(true);
    guest.use(act({ skillId: 'veyr_fragment', targetId: 'e0' }));
    host.use(act({ skillId: 'nyra_trail', targetId: 'e0' }));
    w.flush();
    expect([host.ready(1), guest.ready(1)]).toEqual([false, false]);
    host.toggleReady();
    expect(host.state!.round).toBe(1);
  });

  test('überkreuzt sich ein Zug mit dem Rundenende, wird er zurückgenommen', () => {
    const { host, guest, w, b } = pair();
    guest.toggleReady(); w.flush();
    const m = moveOf(guest);
    guest.use(act(m));
    host.toggleReady();
    w.flush();
    expect(b.at(-1)).toBe('no:Die Runde war schon zu Ende.');
    expect([host.state!.round, guest.state!.round, guest.ready(1)]).toEqual([2, 2, false]);
    same(host, guest);
  });

  test('auch mit ständig überkreuzten Zügen enden beide beim selben Stand', { timeout: 30_000 }, () => {
    let refused = 0, moves = 0;
    for (let seed = 1; seed <= 15; seed++) {
      const { host, guest, w, a, b } = pair(seed);
      let x = seed * 104729;
      const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
      for (let i = 0; host.state!.phase === 'player' && i < 1500; i++) {
        for (const g of rnd() < 0.5 ? [host, guest] : [guest, host]) for (let k = Math.floor(rnd() * 3); k > 0; k--) {
          const own = actions(g.state!).filter((m): m is Action => 'skillId' in m && g.mine.includes(m.actorId));
          if (own.length && rnd() < 0.85) { const m = own[Math.floor(rnd() * own.length)]!; g.use(act(m)); moves++; } else if (!g.ready(g.seat) || rnd() < 0.1) g.toggleReady();
        }
        // Mal kommt alles an, mal nur ein Teil.
        if (rnd() < 0.6) { w.flush(); same(host, guest); if (host.state!.phase === 'player') expect([guest.ready(0), guest.ready(1)]).toEqual([host.ready(0), host.ready(1)]); }
      }
      w.flush();
      same(host, guest);
      expect(host.state!.phase).not.toBe('player');
      expect([...a, ...b].filter((t) => /^(broken|lost)/.test(t))).toEqual([]);
      // Nach dem letzten Schlag kommt keine Ablehnung mehr.
      const end = b.map((t) => t.startsWith('step')).lastIndexOf(true);
      expect(b.slice(end + 1)).toEqual([]);
      refused += b.filter((t) => t.startsWith('no')).length;
    }
    expect(refused).toBeGreaterThan(0);
    expect(refused / moves).toBeLessThan(0.2);
  });

  test('fremde Helden lassen sich nicht führen, auch nicht mit einer gebastelten Nachricht', () => {
    const { host, w, a } = pair();
    const mine = moveOf(host), theirs = moveOf(host, 1), before = checksum(host.state);
    w.inject(0, { t: 'ask', step: 0, round: 1, act: act(mine), saw: [0, 0, 0, 0, 0, 0] });
    expect(w.sent(1)[0]).toEqual({ t: 'no', text: 'Diesen Helden führt dein Mitspieler' });
    host.use(act(theirs));
    expect(a.at(-1)).toBe('no:Diesen Helden führt dein Mitspieler');
    w.inject(0, { t: 'move', move: { k: 'end' }, by: 1, sum: 0 });
    expect(checksum(host.state)).toBe(before);
  });

  test('nach einem Abbruch geht es an derselben Stelle weiter', () => {
    const { host, guest, w, a, b } = pair();
    for (const g of [host, guest]) { const m = moveOf(g); g.use(act(m)); w.flush(); }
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
    expect([fresh.state!.round, fresh.ready(0), fresh.mine]).toEqual([2, true, guest.mine]);
    same(host, fresh);
    const m = moveOf(fresh);
    fresh.use(act(m)); w2.flush();
    same(host, fresh);
  });

  test('verschiedene Versionen oder Ergebnisse fallen auf', () => {
    const one = pair();
    one.w.inject(1, { t: 'move', move: { k: 'end' }, by: 0, sum: 1 });
    expect(one.b.at(-1)).toBe('broken');
    const x = spy(), w = wire(), host = new CoopGame(x.on, duel(1, ['kael', 'nyra']));
    host.attach(w.host);
    w.inject(0, { t: 'hello', v: COOP_VERSION + 1 });
    expect(x.log).toEqual(['broken']);
  });

  test('kaputte Nachrichten werden übergangen', () => {
    const saw = [0, 0, 0, 0, 0, 0], ask = (x: object, more = {}) => ({ t: 'ask', step: 0, round: 1, act: x, saw, ...more }), cover = { k: 'skill', skillId: 'kael_cover' };
    const line = ['kael', 'nyra', 'veyr', 'sera'].map((id, i) => ({ id, seat: i < 2 ? 0 : 1 })), draft = (x: object) => ({ t: 'draft', v: 3, step: 0, ready: [false, false], draft: { line, mode: 'kurz', difficulty: 0, ...x } });
    for (const m of [null, 3, 'x', [], {}, ask({ k: 'skill', skillId: '__proto__' }), ask(cover, { round: 0.5 }), ask(cover, { saw: [0] }), ask({ k: 'item', index: 'x' }), ask({ k: 'face', to: 'oben' }), ask({ k: 'end' }), { t: 'aim', skillId: 'constructor' }, { t: 'move', move: { k: 'skill' }, by: 0, sum: 1 },
      draft({ line: line.slice(1) }), draft({ line: [line[0], line[0], line[2], line[3]] }), draft({ line: line.map((x) => ({ ...x, seat: 0 })) }), draft({ difficulty: 6 }), draft({ mode: 'x' }), { t: 'cast', step: 0, act: 'take', id: 'toString' },
      { t: 'pick', step: 0, pick: { sum: 1, label: 'x'.repeat(200) } }, { t: 'pick', step: 0, pick: { sum: 1, label: 'x', mark: { by: 'onclick', value: '' } } }, { t: 'pick', step: 0, pick: { sum: 1, label: 'x', mark: { by: 'data-a]', value: '' } } }]) expect(parseMessage(m)).toBeNull();
    expect(Object.keys(ownerOf)).toContain('kael_cover');
    for (const m of [ask(cover), ask({ k: 'item', index: 0 }), ask({ k: 'sluice' }), ask({ k: 'face', to: 'left' }), draft({}), { t: 'pick', step: 0, pick: { sum: 1, label: 'Lager', mark: { by: 'data-node', value: 'n1' } } }]) expect(parseMessage(m)).not.toBeNull();
  });

  test('ein gemerkter Kampf geht nach dem Neuladen weiter, ein kaputter nicht', () => {
    const { host, guest, w } = pair();
    const m = moveOf(host);
    host.use(act(m)); w.flush();
    host.toggleReady(); guest.toggleReady(); w.flush();
    const text = JSON.stringify(host.save()), again = CoopGame.resume(spy().on, JSON.parse(text))!;
    same(host, again);
    expect(again.mine).toEqual(host.mine);
    for (const x of [null, {}, { ...JSON.parse(text), log: 3 }, { ...JSON.parse(text), run: { ...JSON.parse(text).run, coop: undefined } }, { ...JSON.parse(text), guest: ['kael'] }]) expect(CoopGame.resume(spy().on, x)).toBeNull();
  });

  test('passt ein Zug nach einem Update nicht mehr, geht der Kampf ab dort weiter', () => {
    const { host } = pair(), m = moveOf(host);
    host.use(act(m));
    const save = JSON.parse(JSON.stringify(host.save())), again = CoopGame.resume(spy().on, { ...save, log: [...save.log, { k: 'skill', skillId: 'kael_cover', targetId: 'e9' }, { k: 'end' }] })!;
    same(host, again);
  });
});

describe('Einladungscode', () => {
  const print = Array.from({ length: 32 }, (_, i) => (i * 37) % 256), hex = print.map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(':');
  const ways = ['192.168.178.23 53211', 'fd00:0:0:12::7 53212', '4f1c2d3e-aaaa-4bbb-8ccc-0123456789ab.local 53213'];
  const sdp = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', ...ways.map((x, i) => `a=candidate:${i} 1 udp 21139 ${x} typ host generation 0`), 'a=candidate:9 1 tcp 15183 192.168.178.23 9 typ host tcptype active',
    'a=ice-ufrag:aB+/', 'a=ice-pwd:0123456789abcdefghij+/XY', 'a=ice-options:trickle', `a=fingerprint:sha-256 ${hex}`, 'a=setup:actpass', 'a=mid:0', ''].join('\r\n');
  const code = pack(cardOf('offer', sdp, 0));

  test('ist kurz und behält alles, was zählt', () => {
    expect(code).toMatch(/^[\w-]{80,200}$/);
    const c = unpack(code)!;
    expect(c).toMatchObject({ kind: 'offer', ufrag: 'aB+/', pwd: '0123456789abcdefghij+/XY', print });
    expect(c.ways.map((x) => `${x.ip} ${x.port}`)).toEqual(['192.168.178.23 53211', 'fd00:0:0:12:0:0:0:7 53212', ways[2]]);
    const back = sdpOf(c);
    expect(back).toContain(`a=fingerprint:sha-256 ${hex}\r\n`);
    expect(cardOf('offer', back, 0)).toEqual(c);
    // Der Gast darf nicht anfangen, sonst verfällt seine Antwort nach wenigen Minuten.
    expect(back).toContain('a=setup:active\r\n');
    expect(sdpOf({ ...c, kind: 'answer' })).toContain('a=setup:passive\r\n');
  });

  test('wird auch im Link, in einer Nachricht und mit Umbrüchen gefunden', () => {
    for (const t of [code, ` ${code.slice(0, 40)}\n${code.slice(40)} `, `https://example.org/arcade/t-slay/#koop=${code}`, `Komm spielen: https://example.org/#koop=${code}\nBis gleich`]) expect(unpack(t)?.ufrag).toBe('aB+/');
  });

  test('lehnt Unvollständiges und Untergeschobenes ab', () => {
    for (const t of ['', 'hallo', code.slice(0, -7), code.slice(4), 'A'.repeat(130), 'x'.repeat(5000)]) expect(unpack(t)).toBeNull();
    const evil = pack({ ...unpack(code)!, ufrag: 'ab\r\na=x' });
    expect(unpack(evil)).toBeNull();
  });
});
