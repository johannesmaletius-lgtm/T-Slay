import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { begin, goTo, report, solve, steps, type BattleStep, type Drill, type RunStep } from '../src/content/training';
import { endRound, forecast, setFacing, skillInfo, useSkill } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState } from '../src/core/types';
import { describeBattleSkill, nodeHelp } from '../src/ui/context-help';

const at = (id: string): Drill => goTo(begin(), steps.findIndex((s) => s.id === id));
const fight = (d: Drill) => d.state as BattleState;
const run = (d: Drill) => d.state as R.RunState;
const step = (d: Drill) => steps[d.i]!;
const use = (d: Drill, skillId: string, targetId?: string): Drill => {
  const r = useSkill(fight(d), { actorId: skillId.split('_')[0]!, skillId, targetId });
  if (!r.ok) throw new Error(`${skillId}: ${r.reason}`);
  return report(d, { state: r.state });
};
const end = (d: Drill) => report(d, { state: endRound(fight(d)).state });

describe('Einführung: der Weg', () => {
  test('dreizehn Schritte, jeder mit eigenem Namen und höchstens drei Sätzen', () => {
    expect(steps.map((s) => s.id)).toEqual(['absicht', 'schutz', 'marke', 'runde', 'hilfe', 'ladung', 'blick', 'karte', 'belohnung', 'fund', 'markt', 'lager', 'vertrag']);
    expect(new Set(steps.map((s) => s.title)).size).toBe(steps.length);
    for (const s of steps) {
      expect(s.title.length, s.id).toBeLessThanOrEqual(14);
      expect(s.text.length, s.id).toBeLessThanOrEqual(150);
      expect(s.text.match(/[.!?](\s|$)/g)!.length, s.id).toBeLessThanOrEqual(3);
    }
  });
  test('beginnt ungelöst und lässt sich mit den vorgesehenen Lösungen ganz durchspielen', () => {
    let d = begin();
    for (let i = 0; i < steps.length; i++) {
      expect(d.i).toBe(i);
      expect(d.done, step(d).id).toBe(false);
      d = solve(d);
      expect(d.done, step(d).id).toBe(true);
      expect(d.missed, step(d).id).toBe(false);
      expect(d.say.length, step(d).id).toBeGreaterThan(10);
      if (i < steps.length - 1) d = goTo(d, i + 1);
    }
  });
  test('jeder Schritt geht auch einzeln, nach Überspringen, Zurück und Neustart', () => {
    for (let i = 0; i < steps.length; i++) {
      const d = goTo(begin(), i);
      expect(solve(d).done, steps[i]!.id).toBe(true);
      const again = goTo(solve(d), i);
      expect(again, steps[i]!.id).toEqual(d);
    }
  });
  test('über den Rand hinaus passiert nichts', () => {
    expect(goTo(begin(), -1).i).toBe(0);
    expect(goTo(begin(), 99).i).toBe(steps.length - 1);
  });
  test('immer dieselbe Lage, und nie etwas, das der Spielstand nicht kennt', () => {
    expect(begin()).toEqual(begin());
    for (const [i, s] of steps.entries()) if (s.kind === 'run') { const r = run(goTo(begin(), i)); expect(loadRun(serializeRun(r)), s.id).toEqual(r); }
  });
});

describe('Einführung: Kampf', () => {
  test('Absicht lesen gelingt nur durch Hinsehen', () => {
    const d = at('absicht');
    expect(fight(d).enemies[0]!.intent).toMatchObject({ kind: 'attack', damage: 12, targetId: 'sera' });
    expect(report(d, { signal: 'help' }).done).toBe(false);
    expect(report(d, { signal: 'inspect' }).done).toBe(true);
  });
  test('12 Schaden auf Sera: Deckung allein reicht nicht, mit Störsignal schon', () => {
    let d = at('schutz');
    expect(forecast(fight(d))['sera']!.loss).toBe(12);
    d = use(d, 'kael_cover', 'sera');
    expect([forecast(fight(d))['sera']!.loss, d.done]).toEqual([4, false]);
    d = use(d, 'veyr_disrupt', 'e0');
    expect([forecast(fight(d))['sera']!.loss, d.done, fight(d).energy]).toEqual([0, true, 2]);
  });
  test('eine andere Lösung zählt genauso', () => {
    const d = use(use(at('schutz'), 'kael_cover', 'sera'), 'sera_clean', 'sera');
    expect(d.done).toBe(true);
  });
  test('wer eigene Wege geht, behält seinen Kampf, solange die nächste Aufgabe lösbar bleibt', () => {
    const own = use(use(at('schutz'), 'kael_cover', 'sera'), 'sera_clean', 'sera'), next = goTo(own, own.i + 1);
    expect(next.state).toBe(own.state);
    const spent = use(use(own, 'nyra_cut', 'e0'), 'veyr_fragment', 'e0');
    expect(fight(goTo(spent, spent.i + 1)).energy).toBe(2);
  });
  test('was Rovan sagt, stimmt auch nach eigenen Wegen und nach Überspringen', () => {
    // Ohne zu handeln weiter: Es sind noch 4 Energie da, der Text sagt 2.
    const idle = at('schutz');
    expect(fight(goTo(idle, idle.i + 1)).energy).toBe(2);
    const early = use(at('absicht'), 'nyra_cut', 'e0');
    expect(fight(goTo(early, early.i + 1)).energy).toBe(4);
    const half = at('marke');
    expect(fight(goTo(half, half.i + 1)).energy).toBe(0);
    // Deckung nie benutzt, also macht sie auch keine Pause.
    const other = end(at('runde')), s = structuredClone(fight(other));
    delete s.skills['kael_cover'];
    expect(skillInfo(fight(goTo(report(other, { state: s }), other.i + 1)), 'kael_cover').lockedRounds).toBe(1);
  });
  test('erst markieren, dann schlagen: genau 11 Schaden mit der letzten Energie', () => {
    let d = at('marke');
    const hp = fight(d).enemies[0]!.hp;
    d = use(use(d, 'nyra_trail', 'e0'), 'kael_breach', 'e0');
    expect([hp - fight(d).enemies[0]!.hp, fight(d).energy, d.done]).toEqual([11, 0, true]);
    expect(d.say).toMatch(/4 Schaden mehr/);
    const other = use(at('marke'), 'nyra_flurry', 'e0');
    expect(other.done).toBe(true);
    expect(other.say).not.toMatch(/war 4 Schaden/);
    const wrong = use(use(at('marke'), 'kael_breach', 'e0'), 'nyra_trail', 'e0');
    expect([wrong.done, wrong.missed]).toEqual([false, true]);
    expect(wrong.say).toMatch(/Kein Problem/);
  });
  test('die Runde endet ohne Verlust, und das Lob behauptet nichts Falsches', () => {
    const d = end(at('runde'));
    expect(fight(d).heroes.find((h) => h.uid === 'sera')).toMatchObject({ hp: 30 });
    expect([d.done, fight(d).round, fight(d).energy]).toEqual([true, 2, 4]);
    expect(d.say).toMatch(/nichts verloren/);
    const hurt = structuredClone(at('runde'));
    fight(hurt).heroes.forEach((h) => { h.block = 0; });
    expect(end(hurt).say).not.toMatch(/nichts verloren/);
  });
  test('nach der ersten Runde ist wirklich etwas gesperrt, das man erfragen kann', () => {
    const s = fight(at('hilfe'));
    expect(skillInfo(s, 'kael_cover').lockedRounds).toBe(1);
    expect(report(at('hilfe'), { signal: 'inspect' }).done).toBe(false);
    expect(report(at('hilfe'), { signal: 'help' }).done).toBe(true);
  });
  test('die Aufladung bricht nur durch LP, nicht durch Block', () => {
    let d = at('ladung');
    const e = fight(d).enemies[0]!;
    expect(e.intent).toMatchObject({ kind: 'charge', threshold: 10 });
    expect(e.block).toBeGreaterThan(0);
    d = use(d, 'kael_breach', 'e0');
    expect(d.done).toBe(false);
    d = use(d, 'nyra_flurry', 'e0');
    expect(d.done).toBe(true);
    expect(fight(d).enemies[0]!.intent!.kind).toBe('rest');
  });
  test('Blickrichtung: 4 Schaden weniger je Held und keine Energie', () => {
    const d = at('blick'), s = fight(d), before = forecast(s);
    const turned = setFacing(s, 'left');
    expect(turned.ok).toBe(true);
    expect(turned.state.energy).toBe(s.energy);
    for (const u of s.heroes) expect(before[u.uid]!.loss - forecast(turned.state)[u.uid]!.loss, u.uid).toBe(4);
    expect(report(d, { state: s }).done).toBe(false);
    expect(report(d, { state: turned.state }).done).toBe(true);
    expect(end(d).missed).toBe(true);
  });
  test('verfehlt, wenn die Energie weg oder die Runde vorbei ist', () => {
    expect(end(at('schutz')).missed).toBe(true);
    expect(end(at('ladung')).missed).toBe(true);
    const idle = use(use(at('ladung'), 'kael_bastion'), 'kael_cover', 'sera');
    expect(idle.missed).toBe(false);
    expect(use(idle, 'sera_pulse', 'e0').missed).toBe(true);
  });
  test('ein gewonnener Kampf ist nie ein Fehler', () => {
    const d = at('schutz'), s = structuredClone(fight(d));
    s.enemies[0]!.hp = 1;
    const r = useSkill(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'e0' });
    expect(report(d, { state: r.state })).toMatchObject({ done: true, missed: false });
  });
  test('Gelöstes bleibt gelöst', () => {
    const d = solve(at('schutz'));
    expect(end(d)).toMatchObject({ done: true, missed: false });
  });
});

describe('Einführung: Reise', () => {
  const go = (d: Drill, next: R.RunState) => report(d, { state: next });
  test('Karte: ein Schritt genügt, die Karte bleibt stehen', () => {
    const d = at('karte'), n = R.availableNodes(run(d))[0]!, next = go(d, R.enterNode(run(d), n));
    expect(next).toMatchObject({ i: d.i, done: true });
    expect(run(next)).toMatchObject({ screen: 'map', pos: n, path: [n], battle: null });
  });
  test('Belohnung: Verbesserung und Tausch liegen nebeneinander', () => {
    const d = at('belohnung');
    expect(run(d).reward!.boons.map((b) => b.kind).sort()).toEqual(['skill', 'upgrade', 'upgrade']);
    for (let i = 0; i < 3; i++) expect(go(d, R.takeBoon(run(d), i)).done, String(i)).toBe(true);
  });
  test('Ablehnen führt einfach weiter', () => {
    const d = at('belohnung');
    expect(go(d, R.leaveReward(run(d))).i).toBe(d.i + 1);
    const m = at('markt');
    expect(go(m, R.leaveShop(run(m))).i).toBe(m.i + 1);
    const l = at('lager');
    expect(go(l, R.leaveRest(run(l))).i).toBe(l.i + 1);
  });
  test('Fundstück und Gravur: erst nach beidem fertig', () => {
    let d = at('fund');
    d = go(d, R.takeRelic(run(d), 0));
    expect(d.done).toBe(false);
    d = go(d, R.takeMod(run(d), 0));
    expect(d.done).toBe(true);
  });
  test('Markt: etwas ist bezahlbar, nicht alles', () => {
    const d = at('markt'), r = run(d), prices = r.shop!.map((x) => x.price);
    expect(prices.some((p) => p <= r.water) && prices.reduce((a, b) => a + b, 0) > r.water).toBe(true);
    expect(go(d, R.buy(r, prices.findIndex((p) => p <= r.water))).done).toBe(true);
  });
  test('Lager: Heilen heilt sichtbar und bleibt am Feuer, Üben führt über die Auswahl weiter', () => {
    const d = at('lager'), hp = (x: Drill) => Object.values(run(x).hp).reduce((a, b) => a + b, 0), healed = go(d, R.restHeal(run(d)));
    expect(healed).toMatchObject({ i: d.i, done: true });
    expect(run(healed).screen).toBe('rest');
    expect(hp(healed)).toBeGreaterThan(hp(d));
    // Eine Aktion heißt eine Aktion: Danach ist keine mehr frei.
    expect(run(healed).restUsed.sort()).toEqual(['heal', 'learn', 'train']);
    expect(go(healed, R.leaveRest(run(healed))).i).toBe(d.i + 1);
    let t = go(d, R.restTrain(run(d)));
    expect(run(t).screen).toBe('reward');
    t = go(t, R.takeBoon(run(t), 0));
    expect(go(t, R.leaveReward(run(t))).i).toBe(d.i + 1);
  });
  test('Segnung: annehmen und ablehnen sind beide richtig', () => {
    const d = at('vertrag');
    for (const id of [run(d).offers![0]!, null]) expect(go(d, R.chooseContract(run(d), id))).toMatchObject({ i: d.i, done: true });
  });
  test('hinter dem letzten Schritt ist die Einführung zu Ende', () => {
    const d = at('vertrag'), done = go(d, R.chooseContract(run(d), null));
    expect(done.over).toBe(false);
    const n = R.availableNodes(run(done))[0]!;
    expect(go(done, R.enterNode(run(done), n)).over).toBe(true);
  });
});

describe('Einführung: Worte und Zahlen passen zusammen', () => {
  const text = (id: string) => steps.find((s) => s.id === id)!.text;
  test('jede genannte Zahl stimmt mit der Übung überein', () => {
    expect(text('absicht')).toContain(`${(fight(at('absicht')).enemies[0]!.intent as { damage: number }).damage} Schaden`);
    expect(text('schutz')).toContain(`${fight(at('schutz')).energy} Energie`);
    expect(text('marke')).toContain(`${fight(at('marke')).energy} Energie`);
    expect(text('ladung')).toContain(`${(fight(at('ladung')).enemies[0]!.intent as { threshold: number }).threshold} LP`);
  });
  test('ein Tausch wird nicht als Verbesserung verkauft', () => {
    expect(text('belohnung')).toMatch(/Tausch/);
    expect(text('belohnung')).toMatch(/nicht immer/);
  });
});

describe('Erklärmodus', () => {
  test('jede Ortsart hat eine Erklärung', () => {
    for (const mode of ['kurz', 'expedition'] as const) for (const n of R.newRun({ seed: 'orte', mode }).map.nodes) expect(nodeHelp[n.type].length).toBeGreaterThan(30);
  });
  test('eine gesperrte Fähigkeit nennt den Grund', () => {
    const s = fight(at('hilfe')), i = skillInfo(s, 'kael_cover');
    expect(describeBattleSkill(i, s.energy, 'Wieder bereit in 1 Runde')).toMatch(/Noch 1 Runde Pause.*Nicht einsetzbar: Wieder bereit in 1 Runde\./s);
  });
});

describe('Rovan', () => {
  test('sein Bild liegt im Spiel und ist als Figur, nicht als Gegner geführt', () => {
    expect((manifest as Record<string, { path: string }>)['guide/rovan/figure']).toMatchObject({ path: 'guide/rovan/figure.webp' });
  });
});

/** Nur für die Typen: beide Arten von Schritten kommen vor. */
const kinds: [BattleStep['kind'], RunStep['kind']] = ['battle', 'run'];
test('beide Arten von Schritten kommen vor', () => { expect(new Set(steps.map((s) => s.kind))).toEqual(new Set(kinds)); });
