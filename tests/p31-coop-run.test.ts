import { describe, expect, test } from 'vitest';
import { CoopGame, checksum, everyone, firstDraft, isOver, tripRun, type Act, type CoopEvents, type CoopSave, type Link, type Seat } from '../src/core/coop';
import * as R from '../src/core/run';
import { enemyById } from '../src/content/enemies';
import { findOrder, lastUnlock } from '../src/content/unlocks';
import { worlds } from '../src/content/worlds';
import { openSluice, setFacing } from '../src/core/battle';
import { actions } from '../scripts/bot';
import { delivered, duel } from './coop-helpers';

/** Zwei Enden einer Leitung, wie in p29. Zugestellt wird erst mit `flush`. */
function wire() {
  const ends = [0, 1].map(() => ({ on: null as Parameters<Link['listen']>[0] | null, inbox: [] as string[] }));
  let open = true, largest = 0;
  const cut = () => { if (!open) return; open = false; for (const e of ends) e.on?.closed(); };
  const link = (i: Seat): Link => ({ send: (m) => { const text = delivered(m); largest = Math.max(largest, text.length); if (open) ends[1 - i]!.inbox.push(text); }, listen: (on) => { ends[i]!.on = on; }, close: () => { ends[i]!.on = null; cut(); } });
  const flush = () => { for (let any = true; any;) { any = false; for (const e of ends) { const m = e.inbox.shift(); if (m !== undefined) { any = true; e.on?.message(JSON.parse(m)); } } } };
  return { host: link(0), guest: link(1), flush, cut, largest: () => largest, inject: (to: Seat, m: unknown) => ends[to]!.on!.message(m) };
}
function spy() {
  const log: string[] = [];
  const on: CoopEvents = { start: () => log.push('start'), step: () => {}, info: () => {}, refuse: (t) => log.push(`no:${t}`), lost: () => log.push('lost'), broken: () => log.push('broken') };
  return { log, on };
}
function pair(setup: CoopSave) {
  const a = spy(), b = spy(), w = wire(), host = new CoopGame(a.on, setup), guest = new CoopGame(b.on);
  host.attach(w.host); guest.attach(w.guest); w.flush();
  return { host, guest, w, a: a.log, b: b.log };
}
const dice = (seed: number) => { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const agreeing = (x: CoopGame, y: CoopGame) => { expect(checksum(x.run!)).toBe(checksum(y.run!)); expect([x.step, x.guest]).toEqual([y.step, y.guest]); };
const trip = (run: R.RunState): CoopSave => ({ run, guest: run.team.slice(2), log: [] });
const fresh = (seed: string, more: Partial<Parameters<typeof R.newRun>[0]> = {}) => R.newRun({ seed, id: seed, coop: true, contracts: true, mode: 'kurz', known: lastUnlock, ...more });

/** Alle Folgestände, zwischen denen ein Spieler gerade wählen kann. */
function options(r: R.RunState): R.RunState[] {
  const all = (n: number, f: (i: number) => R.RunState) => Array.from({ length: n }, (_, i) => f(i));
  const out = ((): R.RunState[] => {
    switch (r.screen) {
      case 'map': return R.availableNodes(r).map((id) => R.enterNode(r, id));
      case 'reward': { const w = r.reward!; return [...all(w.relicTaken ? 0 : w.relics.length, (i) => R.takeRelic(r, i)), ...(w.item ? [R.takeItem(r, 0)] : []), ...all(w.mods?.length ?? 0, (i) => R.takeMod(r, i)), ...all(w.boonTaken ? 0 : w.boons.length, (i) => R.takeBoon(r, i)), R.reroll(r), R.leaveReward(r)]; }
      case 'rest': return [R.restHeal(r), R.restTrain(r), R.restRelearn(r), R.leaveRest(r)];
      case 'learn': return [...R.learnable(r).map((id) => R.relearn(r, id)), R.cancelLearn(r)];
      case 'contract': return [...r.offers!, null].map((id) => R.chooseContract(r, id));
      case 'shop': return [...all(r.shop!.length, (i) => R.buy(r, i)), ...r.relics.map((id) => R.sellRelic(r, id)), R.leaveShop(r)];
      case 'event': return r.eventChoice === null ? all(3, (i) => (R.canChoose(r, i) ? R.chooseEvent(r, i) : r)) : [R.leaveEvent(r)];
      case 'interlude': return [R.leaveInterlude(r)];
      default: return [];
    }
  })();
  return out.filter((x) => x !== r);
}

describe('Zu zweit: Heldenwahl', () => {
  const start = () => pair({ draft: firstDraft('expedition', 0) });
  const line = (g: CoopGame) => g.draft!.line.map((x) => `${x.id}${x.seat}`).join(' ');

  test('beide wählen aus allen zwölf und sehen dasselbe', () => {
    const { host, guest, w } = start();
    expect(everyone).toHaveLength(12);
    expect(line(guest)).toBe('kael0 nyra0 veyr1 sera1');
    guest.cast('take', 'orven'); w.flush();
    guest.cast('take', 'miren'); w.flush();
    host.cast('take', 'jarek'); w.flush();
    guest.cast('front', 'miren'); w.flush();
    expect(line(guest)).toBe(line(host));
    expect(host.heroesOf(1).sort()).toEqual(['miren', 'orven']);
    expect(host.draft!.line[0]!.id).toBe('miren');
    // Wer dazukommt, löst den älteren ab, nicht den gerade gewählten.
    host.cast('take', 'neris'); w.flush();
    expect(host.mine.sort()).toEqual(['jarek', 'neris']);
  });

  test('greifen beide nach demselben Helden, bekommt ihn der Gastgeber, und der Gast erfährt es', () => {
    const { host, guest, w, b } = start();
    guest.cast('take', 'rask'); host.cast('take', 'rask'); w.flush();
    expect(host.mine).toContain('rask');
    expect(b).toContain('no:Diesen Helden hat schon dein Mitspieler');
    expect(line(guest)).toBe(line(host));
    const before = line(host);
    guest.cast('front', 'rask'); w.flush();
    expect(line(host)).toBe(before);
  });

  test('ein „Fertig“ gilt nur für die Aufstellung, die zu sehen war', () => {
    const { host, guest, w } = start();
    guest.toggleReady(); host.cast('take', 'zahir'); w.flush();
    expect([host.ready(1), guest.ready(1)]).toEqual([false, false]);
    host.toggleReady(); w.flush();
    expect(guest.ready(0)).toBe(true);
    host.toggleReady(); w.flush();
    expect(guest.ready(0)).toBe(false);
  });

  test('sind beide fertig, beginnt für beide derselbe Run mit Segnungen und stärkeren Gegnern', () => {
    const { host, guest, w, b } = start();
    guest.cast('take', 'talia'); w.flush();
    guest.aimFor('kurz', 3); host.aimFor('kurz', 2); w.flush();
    host.toggleReady(); guest.toggleReady(); w.flush();
    agreeing(host, guest);
    expect(host.run).toMatchObject({ mode: 'kurz', difficulty: 2, coop: true, screen: 'contract', known: lastUnlock });
    expect(guest.mine).toContain('talia');
    expect([...guest.mine, ...host.mine].sort()).toEqual([...host.run!.team].sort());
    expect(b.filter((x) => x === 'start')).toHaveLength(2);
  });
});

describe('Zu zweit: gemeinsame Schritte', () => {
  test('weiter geht es erst, wenn beide dasselbe wollen', () => {
    const { host, guest, w } = pair(trip(fresh('schritt'))), before = checksum(host.run!), [x, y] = options(host.run!);
    guest.propose(x!, 'Erste Segnung', { by: 'data-contract', value: 'a' }); w.flush();
    expect(host.picks[1]).toMatchObject({ label: 'Erste Segnung', mark: { by: 'data-contract' } });
    host.propose(y!, 'Zweite Segnung'); w.flush();
    expect([checksum(host.run!), guest.picks[0]!.label, host.step]).toEqual([before, 'Zweite Segnung', 0]);
    guest.agree(guest.picks[0]!.sum); w.flush();
    expect(checksum(host.run!)).toBe(checksum(y!));
    expect([host.picks, guest.picks]).toEqual([[null, null], [null, null]]);
    agreeing(host, guest);
  });

  test('der Gastgeber kann einem Wunsch des Gasts zustimmen, und beide dürfen dasselbe antippen', () => {
    const { host, guest, w } = pair(trip(fresh('schritt')));
    let to = options(host.run!)[1]!;
    guest.propose(to, 'x'); w.flush(); host.agree(host.picks[1]!.sum); w.flush();
    expect(checksum(host.run!)).toBe(checksum(to));
    agreeing(host, guest);
    to = options(host.run!)[0]!;
    guest.propose(to, 'x'); host.propose(to, 'x'); w.flush();
    expect([host.step, guest.step]).toEqual([2, 2]);
    agreeing(host, guest);
  });

  test('stimmen beide gleichzeitig dem anderen zu, entscheidet der Gastgeber und niemand bleibt hängen', () => {
    const { host, guest, w } = pair(trip(fresh('kreuz'))), [x, y] = options(host.run!);
    host.propose(x!, 'x'); guest.propose(y!, 'y'); w.flush();
    host.agree(host.picks[1]!.sum); guest.agree(guest.picks[0]!.sum); w.flush();
    expect(host.step).toBe(1);
    expect(checksum(host.run!)).toBe(checksum(y!));
    agreeing(host, guest);
  });

  test('ein zurückgenommener oder überholter Wunsch gilt nicht', () => {
    const { host, guest, w } = pair(trip(fresh('zurueck'))), [x] = options(host.run!);
    host.propose(x!, 'x'); w.flush();
    const sum = guest.picks[0]!.sum;
    host.withdraw(); w.flush();
    expect(guest.picks[0]).toBeNull();
    guest.agree(sum); w.flush();
    expect(host.step).toBe(0);
  });

  test('einen fremden oder kaputten Folgestand nimmt der Gastgeber nicht an', () => {
    const { host, w } = pair(trip(fresh('echt'))), good = options(host.run!)[0]!;
    for (const next of [fresh('falsch'), { ...good, water: -5 }, { ...good, team: ['kael', 'nyra', 'veyr', 'rask'] }, { ...good, coop: undefined }, {}]) {
      w.inject(0, { t: 'pick', step: 0, pick: { sum: checksum(next as R.RunState), label: 'x' }, next });
      expect(host.picks[1]).toBeNull();
    }
    w.inject(0, { t: 'pick', step: 0, pick: { sum: 5, label: 'x' }, next: good });
    expect(host.picks[1]).toBeNull();
  });

  test('ein Wunsch übersteht, dass der Gast die Seite neu lädt', () => {
    const { host, w } = pair(trip(fresh('neu'))), [x, y] = options(host.run!);
    host.propose(x!, 'x'); w.flush(); w.cut();
    const w2 = wire(), late = new CoopGame(spy().on);
    host.attach(w2.host); late.attach(w2.guest); w2.flush();
    expect(late.picks[0]!.label).toBe('x');
    late.propose(y!, 'y'); w2.flush();
    host.agree(host.picks[1]!.sum); w2.flush();
    expect(checksum(late.run!)).toBe(checksum(y!));
  });
});

describe('Zu zweit: im Kampf', () => {
  const play = (setup: CoopSave, act: (s: NonNullable<CoopGame['state']>) => Act) => {
    const { host, guest, w, b } = pair(setup), before = checksum(host.state!);
    guest.use(act(guest.state!)); w.flush();
    expect(b.filter((x) => /^(no|broken)/.test(x))).toEqual([]);
    expect(checksum(host.state!)).not.toBe(before);
    expect(checksum(host.state!)).toBe(checksum(guest.state!));
    return { host, guest, w, b };
  };

  test('beide teilen sich den Beutel: Greifen beide zugleich hinein, gilt nur einer', () => {
    const { host, guest, w, b } = pair(duel(3, ['veyr', 'sera'], ['schildkommandant'], { items: ['item_kondensat', 'item_schildkapsel'], hp: { kael: 5, nyra: 5, veyr: 5, sera: 5 } }));
    const own = actions(guest.state!).find((x) => 'item' in x) as { item: number; targetId?: string } | undefined;
    expect(own).toBeDefined();
    const act: Act = { k: 'item', index: own!.item, ...(own!.targetId && { targetId: own!.targetId }) };
    host.use(act); guest.use(act); w.flush();
    expect(host.state!.items).toHaveLength(1);
    expect(b.filter((x) => x.startsWith('no'))).toHaveLength(1);
    expect(checksum(host.state!)).toBe(checksum(guest.state!));
  });

  test('Blick und Schleuse gehen auch vom Gerät des Gasts', () => {
    const flanked = Object.values(enemyById).filter((d) => d.flank), pairUp = worlds.flatMap((x) => x.encounters.boss).find((ids) => ids.some((id) => flanked.some((d) => d.id === id)))!;
    play(duel(4, ['veyr', 'sera'], pairUp), (s) => { const to = s.facing === 'left' ? 'right' : 'left'; expect(setFacing(s, to).ok).toBe(true); return { k: 'face', to }; });
    const lock = Object.values(enemyById).find((d) => d.sluice)!, { host, guest, w, b } = pair(duel(4, ['veyr', 'sera'], [lock.id]));
    for (let i = 0; i < 12 && !openSluice(host.state!).ok; i++) { host.toggleReady(); guest.toggleReady(); w.flush(); }
    expect(openSluice(host.state!).ok).toBe(true);
    const energy = host.state!.energy;
    guest.use({ k: 'sluice' }); w.flush();
    expect(host.state!.energy).toBeLessThan(energy);
    expect(b).not.toContain('broken');
  });
});

/** Spielt einen ganzen Run über die Leitung. Außerhalb der Kämpfe wählen beide zufällig, im Kampf zieht der Testspieler für den, dem der Held gehört. */
function whole(seed: number, mode: R.RunMode, team: string[]) {
  const rnd = dice(seed * 7919), p = pair(trip(fresh(`ganz-${seed}`, { mode, team })));
  let { host, guest, w } = p;
  const logs = [p.a, p.b], seen = new Set<string>();
  let largest = 0;
  for (let i = 0; !isOver(host.run!) && i < 6000; i++) {
    seen.add(host.run!.screen);
    if (host.fighting) {
      const g = rnd() < 0.5 ? host : guest;
      const own = actions(g.state!).filter((m) => !('skillId' in m) || g.mine.includes(m.actorId));
      if (own.length && rnd() < 0.93) {
        const m = own[Math.floor(rnd() * own.length)]!;
        g.use('sluice' in m ? { k: 'sluice' } : 'item' in m ? { k: 'item', index: m.item, ...(m.targetId && { targetId: m.targetId }) } : { k: 'skill', skillId: m.skillId, ...(m.targetId && { targetId: m.targetId }) });
      } else if (!g.ready(g.seat)) g.toggleReady();
      if (rnd() < 0.6) w.flush();
    } else {
      const list = options(host.run!), [a, b] = rnd() < 0.5 ? [host, guest] : [guest, host];
      a.propose(list[Math.floor(rnd() * list.length)]!, 'x');
      if (rnd() < 0.3) b.propose(list[Math.floor(rnd() * list.length)]!, 'y');
      if (rnd() < 0.8) w.flush();
      const wish = b.picks[a.seat];
      if (wish) b.agree(wish.sum);
      w.flush();
      if (host.fighting) {
        // Zufällig überlebt niemand lange. Damit der Run weit kommt, starten manche Kämpfe fast gewonnen.
        const save = host.save() as { run: R.RunState; guest: string[]; log: [] }, run = structuredClone(save.run);
        for (const e of run.battle!.enemies) e.hp = Math.min(e.hp, 4);
        for (const h of run.battle!.heroes) h.hp = h.maxHp;
        largest = Math.max(largest, w.largest());
        w.cut();
        const x = spy(), y = spy();
        logs.push(x.log, y.log);
        w = wire();
        host = new CoopGame(x.on, { ...save, run }); guest = new CoopGame(y.on);
        host.attach(w.host); guest.attach(w.guest); w.flush();
      }
    }
    if (rnd() < 0.02) {
      // Der Gast lädt neu, manchmal auch der Gastgeber.
      w.cut();
      const y = spy(), x = spy();
      logs.push(y.log, x.log);
      if (rnd() < 0.5) host = CoopGame.resume(x.on, JSON.parse(JSON.stringify(host.save()))) ?? host;
      w = wire(); guest = new CoopGame(y.on);
      host.attach(w.host); guest.attach(w.guest); w.flush();
    }
  }
  w.flush();
  agreeing(host, guest);
  expect(isOver(host.run!)).toBe(true);
  expect(logs.flat().filter((x) => x === 'broken')).toEqual([]);
  return { host, guest, w, seen, largest: Math.max(largest, w.largest()), wire: w };
}

describe('Zu zweit: ganze Runs', () => {
  test('beide Geräte bleiben durch alle Welten gleich, auch mit Neuladen und überkreuzten Wünschen', { timeout: 60_000 }, () => {
    const seen = new Set<string>(), ends = new Set<string>();
    const late = new Set<string>();
    let largest = 0, mastered = 0;
    for (let i = 1; i <= 10; i++) {
      const x = whole(i, i % 3 ? 'kurz' : 'expedition', [0, 3, 6, 9].map((k) => everyone[(i + k) % 12]!));
      x.seen.forEach((s) => seen.add(s));
      if (Object.values(x.host.run!.upgrades).some((g) => g.includes('+'))) mastered++;
      for (const id of x.host.run!.relics) if (findOrder.some((f) => f.id === id)) late.add(id);
      ends.add(x.host.run!.screen);
      largest = Math.max(largest, x.largest);
    }
    expect([...seen].sort()).toEqual(['battle', 'contract', 'event', 'interlude', 'learn', 'map', 'rest', 'reward', 'shop']);
    expect(ends.has('won')).toBe(true);
    // Meisterungen und die Funde, die allein erst mit späteren Siegen kommen, gehören dazu.
    expect(mastered).toBeGreaterThan(0);
    expect(late.size).toBeGreaterThan(0);
    // Mehr als 256 KB reicht der Dienst nicht weiter.
    expect(largest).toBeLessThan(120_000);
  });

  test('nach dem Ende geht es mit denselben Helden in die nächste Wahl, der Spielstand ist weg', { timeout: 30_000 }, () => {
    const { host, guest, w } = whole(1, 'kurz', ['rask', 'talia', 'orven', 'neris']);
    expect(host.save()).toBeNull();
    guest.again(); w.flush();
    expect(guest.draft).toBeNull();
    const mine = [...host.mine], theirs = [...host.guest];
    host.again(); w.flush();
    expect([host.mine, guest.mine]).toEqual([mine, theirs]);
    host.toggleReady(); guest.toggleReady(); w.flush();
    agreeing(host, guest);
    expect(host.run!.screen).toBe('contract');
  });
});

describe('Zu zweit: stärkere Gegner', () => {
  const foe = (coop: boolean) => { let r = R.newRun({ seed: 'stark', mode: 'expedition', coop }); r = R.enterNode(r, R.availableNodes(r)[0]!); return r.battle!; };
  test('mehr LP und Schaden als allein, im Einzelspiel bleibt alles beim Alten', () => {
    const solo = foe(false), duo = foe(true), hit = (b: typeof solo) => b.defs[b.enemies[0]!.uid]!.script.reduce((n, m) => n + (m.kind === 'attack' || m.kind === 'sweep' ? m.damage : 0), 0);
    expect(duo.enemies.map((e) => e.defId)).toEqual(solo.enemies.map((e) => e.defId));
    expect(duo.enemies[0]!.maxHp).toBeGreaterThan(solo.enemies[0]!.maxHp);
    expect(hit(duo)).toBeGreaterThan(hit(solo));
    expect(R.newRun({ seed: 'stark' })).not.toHaveProperty('coop');
    for (const x of Object.values(R.coopFoes).flat()) { expect(x.hp).toBeGreaterThan(1); expect(x.damage).toBeGreaterThan(0); }
  });

  test('ein Solo-Stand gilt nicht als gemeinsamer Run', () => {
    expect(tripRun(R.newRun({ seed: 'allein' }))).toBeNull();
    expect(tripRun(fresh('zwei'))).not.toBeNull();
  });
});
