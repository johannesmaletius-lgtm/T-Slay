import { describe, expect, test } from 'vitest';
import { CoopGame, checksum, type CoopEvents, type Seat, type Trip } from '../src/core/coop';
import { delivered, duel } from './coop-helpers';
import { RelayRoom, TIMES, parsePacket, type Packet } from '../src/core/relay';
import type { Action } from '../src/core/types';
import { newRoom, roomOf } from '../src/ui/online';
import { unpack } from '../src/ui/rtc';
import { actions } from '../scripts/bot';

/** Ein Dienst, der wie der echte nur weiterreicht: an alle anderen, die gerade verbunden sind. `lose` entscheidet, was unterwegs verloren geht. */
function service(lose: () => boolean = () => false) {
  let t = 1000, ids = 0;
  const windows: { room: RelayRoom; up: boolean }[] = [], air: { from: number; text: string }[] = [];
  const all: Packet[] = [];
  const open = (seat: Seat, who: string, game?: CoopGame) => {
    const i = windows.length, log: string[] = [];
    const room = new RelayRoom(seat, `f${ids++}`, who, (p) => { all.push(p); air.push({ from: i, text: delivered(p) }); }, { joined: (link) => { log.push('joined'); game?.attach(link); }, full: () => log.push('full'), moved: () => log.push('moved') }, () => t);
    const w = { room, up: false, log, line: (up: boolean) => { w.up = up; room.line(up); } };
    windows.push(w);
    w.line(true);
    return w;
  };
  const flush = () => { for (let n = 0; air.length; n++) { if (n > 20_000) throw new Error('Endlos'); const { from, text } = air.shift()!; windows.forEach((w, i) => { if (i !== from && w.up && !lose()) w.room.receive(JSON.parse(text)); }); } };
  const wait = (ms: number) => { for (let left = ms; left > 0; left -= 500) { t += 500; for (const w of windows) w.room.tick(); flush(); } };
  return { open, flush, wait, all };
}

function game(setup?: ConstructorParameters<typeof CoopGame>[1]) {
  const log: string[] = [];
  const on: CoopEvents = { start: () => log.push('start'), step: () => {}, info: () => {}, refuse: (x) => log.push(`no:${x}`), lost: () => log.push('lost'), broken: () => log.push('broken') };
  return { g: new CoopGame(on, setup), log };
}

const setup = (seed = 7) => duel(seed, ['veyr', 'sera']);
const own = (g: CoopGame) => actions(g.state!).filter((m): m is Action => 'skillId' in m && g.mine.includes(m.actorId));
const act = (g: CoopGame) => { const m = own(g)[0]!; g.use({ k: 'skill', skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) }); };
const same = (x: CoopGame, y: CoopGame) => expect(checksum(x.state!)).toBe(checksum(y.state!));

function pair(lose?: () => boolean) {
  const s = service(lose), a = game(setup()), b = game();
  const host = s.open(0, 'anna', a.g), guest = s.open(1, 'ben', b.g);
  s.flush();
  return { s, a, b, host, guest };
}

describe('Raum über den Vermittlungsdienst', () => {
  test('ein Link genügt: Der Gast kommt dazu, der Kampf beginnt', () => {
    const { a, b, host, guest } = pair();
    expect([host.log, guest.log, b.log]).toEqual([['joined'], ['joined'], ['start']]);
    same(a.g, b.g);
  });

  test('der Gast darf auch zuerst da sein', () => {
    const s = service(), a = game(setup()), b = game();
    s.open(1, 'ben', b.g);
    s.wait(60_000);
    s.open(0, 'anna', a.g);
    s.flush();
    expect(b.log).toEqual(['start']);
  });

  test('ganze Kämpfe bleiben gleich, auch wenn ein Drittel aller Pakete verloren geht', { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 6; seed++) {
      let x = seed * 7919;
      const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
      const s = service(() => rnd() < 0.33), a = game(setup(seed)), b = game();
      s.open(0, 'anna', a.g); s.open(1, 'ben', b.g);
      s.wait(60_000);
      expect(b.log[0]).toBe('start');
      for (let i = 0; a.g.state!.phase === 'player' && i < 2000; i++) {
        const { g } = rnd() < 0.5 ? a : b, list = own(g);
        if (list.length && rnd() < 0.85) { const m = list[Math.floor(rnd() * list.length)]!; g.use({ k: 'skill', skillId: m.skillId, ...(m.targetId !== undefined && { targetId: m.targetId }) }); } else if (!g.ready(g.seat)) g.toggleReady();
        s.wait(500);
      }
      s.wait(60_000);
      expect(a.g.state!.phase).not.toBe('player');
      same(a.g, b.g);
      expect([...a.log, ...b.log]).not.toContain('broken');
      expect([...a.log, ...b.log]).not.toContain('lost');
    }
  });

  test('ein Aussetzer kostet nichts: Züge beider Seiten kommen danach an, ohne neue Einladung', () => {
    const { s, a, b, guest, host } = pair();
    guest.line(false);
    act(a.g); act(b.g);
    s.wait(120_000);
    expect(a.g.stalled && b.g.stalled).toBe(true);
    expect(a.g.connected && b.g.connected).toBe(true);
    guest.line(true);
    s.wait(3000);
    same(a.g, b.g);
    expect((a.g.save() as Trip).log.length).toBeGreaterThan(0);
    expect(a.g.stalled || b.g.stalled).toBe(false);
    expect([host.log, guest.log]).toEqual([['joined'], ['joined']]);
  });

  test('der Gast lädt neu und bekommt seinen Platz sofort wieder', () => {
    const { s, a, guest } = pair();
    act(a.g); s.flush();
    guest.room.away(); guest.line(false);
    s.flush();
    expect(a.g.stalled).toBe(true);
    const again = game();
    s.open(1, 'ben', again.g);
    s.flush();
    expect(again.log).toEqual(['start']);
    expect(a.g.stalled).toBe(false);
    same(a.g, again.g);
  });

  test('der Gastgeber lädt neu und der Gast ist von selbst wieder dabei, mit und ohne Abschied', () => {
    for (const polite of [true, false]) {
      const { s, a, b, host } = pair();
      act(a.g); s.flush();
      if (polite) host.room.away();
      host.line(false);
      s.flush();
      const back = CoopGame.resume({ start() {}, step() {}, info() {}, refuse() {}, lost() {}, broken() {} }, JSON.parse(JSON.stringify(a.g.save())))!;
      s.open(0, 'anna', back);
      s.wait(polite ? 3000 : TIMES.silent + 6000);
      expect(b.log).toEqual(['start', 'start']);
      act(b.g); s.wait(1000);
      expect((back.save() as Trip).log.length).toBe(2);
      same(back, b.g);
    }
  });

  test('ein Dritter mit dem Link stört nicht', () => {
    const { s, a, b, guest } = pair(), c = game();
    const third = s.open(1, 'carl', c.g);
    s.wait(20_000);
    expect(third.log.every((x) => x === 'full') && third.log.length > 0).toBe(true);
    expect(guest.log).toEqual(['joined']);
    act(b.g); s.flush();
    same(a.g, b.g);
  });

  test('tippt der Gast den Link zweimal an, gilt das neuere Fenster und das alte gibt Ruhe', () => {
    const { s, a, b, host, guest } = pair(), c = game();
    s.open(1, 'ben', c.g);
    s.wait(90_000);
    expect(guest.log).toEqual(['joined', 'moved']);
    expect(host.log).toEqual(['joined', 'joined']);
    expect(b.log).toEqual(['start']);
    act(c.g); s.flush();
    same(a.g, c.g);
  });

  test('wer geht, wird gleich vermisst, und kann über denselben Link zurück', () => {
    const { s, a, guest } = pair();
    guest.room.close(); s.flush();
    expect(a.log).toEqual(['lost']);
    expect(a.g.connected).toBe(false);
    const again = game();
    s.open(1, 'ben', again.g); s.flush();
    expect(a.g.connected).toBe(true);
    same(a.g, again.g);
  });

  test('sparsam: Wer nur überlegt, schickt in zehn Minuten höchstens 300 Pakete', () => {
    const { s, a, b } = pair(), before = s.all.length;
    s.wait(600_000);
    expect(s.all.length - before).toBeLessThan(300);
    expect(a.g.stalled || b.g.stalled).toBe(false);
  });

  test('Unsinn aus dem Netz wird verworfen', () => {
    const { s, a, b, host } = pair();
    for (const x of [null, 5, 'a', {}, { v: 1 }, { v: 1, seat: 1, from: 'x', k: 'data', n: 1 }, { v: 1, seat: 1, from: 'x', k: 'constructor' }, { v: 2, seat: 1, from: 'x', k: 'ping' }]) { expect(parsePacket(x)).toBeNull(); host.room.receive(x); }
    act(b.g); s.flush();
    same(a.g, b.g);
  });
});

describe('Raum im Link', () => {
  test('steht im Link, in einer Nachricht oder allein, und wird nie mit einer WLAN-Einladung verwechselt', () => {
    const code = newRoom();
    expect(code).toMatch(/^r[\w-]{22}$/);
    expect(newRoom()).not.toBe(code);
    for (const text of [code, ` ${code} `, `https://a.de/t-slay/#koop=${code}`, `Komm! https://a.de/#koop=${code} bis gleich`]) expect(roomOf(text)).toBe(code);
    for (const text of ['', 'hallo', code.slice(0, 20), `${code}x`, `r${'A'.repeat(120)}`, `https://a.de/#koop=r${'A'.repeat(120)}`]) expect(roomOf(text)).toBeNull();
    expect(unpack(code)).toBeNull();
  });
});
