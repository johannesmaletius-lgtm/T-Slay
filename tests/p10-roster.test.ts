import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { endRound, forecast } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState, EnemyDef } from '../src/core/types';
import { enemies, enemyById } from '../src/content/enemies';
import { events } from '../src/content/events';
import { factionFor, factions } from '../src/content/factions';
import { quests } from '../src/content/quests';
import { relics } from '../src/content/relics';
import { worlds } from '../src/content/worlds';
import { icon } from '../src/ui/art/icons';
import { intentSentence, moveText, moveValue, traits } from '../src/ui/text';
import { bestRound } from '../scripts/bot';
import { act, battle, dummy } from './util';

const roster = {
  hafenbastion: 'Haus Collas', nebelschleuser: 'Drakaren', siegelwache: 'Haus Ozai', samenhueterin: 'Kräuterfrauen',
  duenenlaeufer: 'Drakaren', salzsammler: 'Haus Varr', sandglasmotte: 'Wildnis', musterleser: 'Mutanten',
  druckmeister: 'Haus Varr', vollstreckerin: 'Haus Ozai', relaiswaechter: 'Wildnis',
};
const fresh = Object.keys(roster);
const isNew = (id: string) => fresh.includes(id);
const next = (s: BattleState) => endRound(s).state;
const kinds = (s: BattleState, rounds: number, i = 0) => { const out: string[] = []; for (let n = 0; n < rounds && s.phase === 'player'; n++) { out.push(s.enemies[i]!.intent!.kind); s = next(s); s.heroes.forEach((h) => { h.hp = h.maxHp; }); } return out; };

describe('Mareen', () => {
  test('die Küstenwelt heißt Mareen, ihre ID bleibt', () => {
    expect(worlds[0]).toMatchObject({ id: 'maren', name: 'Mareen' });
  });
  test('kein Spieltext nennt noch den alten Namen', () => {
    expect(JSON.stringify([worlds, events, enemies, relics, quests, factions])).not.toMatch(/\bMaren/);
  });
});

describe('Neue Gegner', () => {
  test('elf Gegner mit ihrer Fraktion, darunter zwei neue Fraktionen', () => {
    expect(Object.fromEntries(fresh.map((id) => [id, enemyById[id] && factionFor(id)?.name]))).toEqual(roster);
    expect(Object.keys(factions)).toHaveLength(7);
  });
  test('wer eine neue Regel hat, erklärt sie', () => {
    const names = (id: string) => traits(enemyById[id]!).map((t) => t.name);
    expect(names('nebelschleuser')).toContain('Wasserpfand');
    expect(names('siegelwache')).toContain('Rufcode');
    expect(names('sandglasmotte')).toContain('Spröde Platte');
    expect(names('vollstreckerin')).toContain('Taktbefehl');
    expect(names('samenhueterin')).toContain('Samenkorn');
  });
  test('das Messwerk nennt nur dann einen schweren Schlag, wenn es einer ist', () => {
    const text = (id: string) => traits(enemyById[id]!).find((t) => t.name === 'Messwerk')!.text;
    expect(text('musterleser')).toMatch(/^Der schwere Schlag/);
    expect(text('relaiswaechter')).toMatch(/^Der Angriff/);
  });
  test('jeder Zug im Muster hat ein Symbol', () => {
    const moves = new Set(enemies.flatMap((d) => [...d.script, ...(d.script2 ?? []), ...(d.scriptAlone ?? []), ...(d.rebirth?.script ?? [])].map((m) => m.kind)));
    const unknown = icon('gibt-es-nicht');
    expect([...moves].filter((k) => icon(k) === unknown)).toEqual([]);
  });
  test('allein schützt niemand ins Leere', () => {
    for (const id of fresh) {
      const s = battle([{ ...enemyById[id]!, maxHp: 400 }]);
      expect(kinds(s, 8), id).not.toContain('guard');
    }
  });
});

describe('Samenkorn: eine Heilung, die man abbrechen kann', () => {
  const healer: EnemyDef = dummy({ maxHp: 60, script: [{ kind: 'charge', threshold: 10 }, { kind: 'mend', amount: 8 }, { kind: 'rest' }] });
  const hurt = (s: BattleState, i: number, by: number) => { s.enemies[i]!.hp -= by; return s; };

  test('kündigt an, zeigt dann ihr Ziel und heilt den am stärksten Verletzten', () => {
    let s = hurt(hurt(battle([healer, dummy(), dummy()]), 1, 5), 2, 20);
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'charge', next: { kind: 'mend', amount: 8 } });
    s = next(s);
    expect(s.enemies[0]!.intent).toEqual({ kind: 'mend', amount: 8, targetId: 'e2' });
    expect(forecast(s)['e2']!.hp).toBe(28);
    const r = endRound(s);
    expect(r.state.enemies.map((e) => e.hp)).toEqual([60, 35, 28]);
    expect(r.events).toContainEqual({ type: 'healed', targetId: 'e2', amount: 8, hp: 28 });
  });
  test('heilt nie über die vollen LP', () => {
    const s = next(next(hurt(battle([healer, dummy()]), 1, 3)));
    expect(s.enemies[1]!.hp).toBe(40);
  });
  test('sind zwei gleich verletzt, ist der vordere dran', () => {
    const s = next(hurt(hurt(battle([healer, dummy(), dummy()]), 1, 6), 2, 6));
    expect(s.enemies[0]!.intent).toMatchObject({ targetId: 'e1' });
  });
  test('ist niemand verletzt, wartet sie und darf es später noch einmal versuchen', () => {
    let s = next(battle([healer, dummy()]));
    expect(s.enemies[0]!.intent).toEqual({ kind: 'rest' });
    s = next(next(s));
    expect(s.enemies[0]!.intent!.kind).toBe('charge');
  });
  test('genug LP-Verlust bricht sie ab', () => {
    let s = hurt(battle([healer, dummy()]), 1, 20);
    for (const k of ['nyra_cut', 'kael_breach']) if (s.enemies[0]!.intent!.kind === 'charge') s = act(s, k, 'e0').state;
    expect(s.enemies[0]!.intent).toEqual({ kind: 'rest', broken: true });
    expect(next(s).enemies[1]!.hp).toBe(20);
  });
  test('gelingt höchstens einmal im Kampf, danach entfällt auch die Ankündigung', () => {
    let s = hurt(battle([healer, dummy({ maxHp: 200 })]), 1, 150);
    expect(kinds(s, 6)).toEqual(['charge', 'mend', 'rest', 'rest', 'rest', 'rest']);
    for (let i = 0; i < 8; i++) s = next(s);
    expect(s.enemies[1]!.hp).toBe(58);
  });
  test('fällt das Ziel vorher, heilt sie den nächsten Verletzten. Ist keiner da, wartet sie', () => {
    const start = () => { const s = next(hurt(hurt(battle([healer, dummy({ maxHp: 4 }), dummy()]), 1, 0), 2, 9)); return s; };
    let s = start();
    s.enemies[2]!.hp = 1; s.enemies[1]!.hp = 3;
    s = act(s, 'nyra_cut', 'e2').state;
    expect(s.enemies[2]!.hp).toBe(0);
    expect(s.enemies[0]!.intent).toEqual({ kind: 'mend', amount: 8, targetId: 'e1' });
    s = start();
    s.enemies[2]!.hp = 1;
    expect(act(s, 'nyra_cut', 'e2').state.enemies[0]!.intent).toEqual({ kind: 'rest' });
  });
  test('allein kündigt die Samenhüterin keine Heilung an', () => {
    expect(new Set(kinds(battle([{ ...enemyById.samenhueterin!, maxHp: 400 }]), 6))).toEqual(new Set(['block', 'attack']));
  });
  test('sie heilt nur andere, auch wenn sie selbst am stärksten verletzt ist', () => {
    const s = next(hurt(hurt(battle([healer, dummy()]), 0, 40), 1, 2));
    expect(s.enemies[0]!.intent).toMatchObject({ targetId: 'e1' });
  });
  test('Absicht und Muster sind in Worten lesbar', () => {
    const s = hurt(battle([healer, dummy({ id: 'partner', name: 'Pikenier' })]), 1, 9);
    expect(intentSentence(s, s.enemies[0]!.intent!)).toBe('kündigt eine Heilung um 8 LP an. 10 LP-Verlust in dieser Runde brechen das ab');
    expect(intentSentence(next(s), next(s).enemies[0]!.intent!)).toBe('heilt Pikenier um bis zu 8 LP');
    expect([moveText({ kind: 'mend', amount: 8 }), moveValue({ kind: 'mend', amount: 8 })]).toEqual(['Heilt Verbündeten 8', '8']);
  });
});

describe('Begegnungen der Expedition', () => {
  const sets = worlds.map((w) => ({ id: w.id, mid: w.expedition.mid, late: w.expedition.late }));
  const all = sets.flatMap((w) => [...w.mid, ...w.late]);

  test('jede Welt bekommt mindestens sechs neue Gruppen, jeder neue Gegner kommt vor', () => {
    for (const w of sets) expect([...w.mid, ...w.late].filter((x) => x.some(isNew)).length, w.id).toBeGreaterThanOrEqual(6);
    expect([...new Set(all.flat().filter(isNew))].sort()).toEqual([...fresh].sort());
  });
  test('im zweiten Abschnitt steht höchstens ein neuer Gegner je Kampf', () => {
    for (const w of sets) for (const x of w.mid) expect(x.filter(isNew).length, x.join('+')).toBeLessThanOrEqual(1);
  });
  test('höchstens drei Gegner, ein Dieb und ein Befehl, und niemand sieht aus wie ein anderer', () => {
    const own = manifest as Record<string, unknown>;
    const look = (id: string) => (own[`enemy/${id}/idle-01`] ? id : enemyById[id]!.look ?? id);
    for (const x of all) {
      const defs = x.map((id) => enemyById[id]!), name = x.join('+'), kindsOfFoe = new Set(x);
      expect(x.length, name).toBeLessThanOrEqual(3);
      expect(defs.filter((d) => d.bounty).length, name).toBeLessThanOrEqual(1);
      expect(defs.filter((d) => d.script.some((m) => m.kind === 'attack' && m.order)).length, name).toBeLessThanOrEqual(1);
      expect(new Set([...kindsOfFoe].map(look)).size, name).toBe(kindsOfFoe.size);
    }
  });
  test('jede Gruppe lässt sich zu Ende spielen und speichern', () => {
    let r = R.newRun({ seed: 'gruppen' });
    r = R.enterNode(r, r.map.nodes.find((n) => n.layer === 0)!.id);
    for (const x of all) {
      let s = battle(x.map((id) => enemyById[id]!));
      for (let i = 0; i < 40 && s.phase === 'player'; i++) {
        s = bestRound(s, 1).end;
        expect(loadRun(serializeRun({ ...r, battle: s })), x.join('+')).toEqual({ ...r, battle: s });
        if (s.phase === 'player') s.heroes.forEach((h) => { h.hp = h.maxHp; });
      }
      expect(s.phase, x.join('+')).toBe('won');
    }
  });

  const maps = new Map<string, R.RunState['map']>();
  const longMap = (seed: string, a: number) => { const k = `${seed}/${a}`; if (!maps.has(k)) maps.set(k, R.expeditionMap(seed, a)); return structuredClone(maps.get(k)!); };
  const starts: Record<string, R.RunState> = {};
  /** Betritt einen Kampfknoten direkt, ohne den Weg dorthin zu spielen. */
  const fight = (seed: string, actNo: number, layer: number, mode: R.RunMode = 'expedition') => {
    // Der Anfang hängt nur am Seed. Einmal gebaut reicht, sonst dauert das Zeichnen der ersten Karte länger als alles andere.
    const r = structuredClone((starts[`${seed}/${mode}`] ??= R.newRun({ seed, mode })));
    r.act = actNo;
    if (mode === 'expedition') r.map = longMap(seed, actNo);
    const node = r.map.nodes.find((n) => n.layer === layer)!, before = r.map.nodes.find((n) => n.layer === layer - 1);
    node.type = 'battle';
    if (before) { before.next = [node.id]; r.pos = before.id; }
    const out = R.enterNode(r, node.id);
    return { ids: out.battle!.enemies.map((e) => e.defId), tier: out.battleTier };
  };
  const spans = worlds.map((w) => { let from = 0; return w.expedition.sections.map((n) => { const at = Array.from({ length: n }, (_, i) => from + i); from += n + 1; return at; }); });

  test('neue Gegner erst ab dem zweiten Abschnitt, dann aus dessen Gruppen und ohne Wiederholung', () => {
    for (let seed = 0; seed < 25; seed++) for (const [a, w] of worlds.entries()) {
      for (const layer of spans[a]![0]!) expect(fight(`s${seed}`, a, layer).ids.some(isNew)).toBe(false);
      for (const [i, pool] of [w.expedition.mid, w.expedition.late].entries()) {
        const seen = spans[a]![i + 1]!.map((layer) => fight(`s${seed}`, a, layer));
        for (const x of seen) { expect(pool).toContainEqual(x.ids); expect(x.tier).toBe('normal'); }
        expect(new Set(seen.map((x) => x.ids.join())).size).toBe(seen.length);
      }
    }
  });
  test('zwei Lichtschneider warten nicht mehr am Eingang von Noctum, sondern in der Festung', () => {
    const pair = ['lichtschneider', 'lichtschneider'];
    expect(worlds[2]!.expedition.late).toContainEqual(pair);
    for (let i = 0; i < 60; i++) for (const layer of spans[2]![0]!) expect(fight(`n${i}`, 2, layer).ids).not.toEqual(pair);
  });
  test('derselbe Seed bringt dieselben Kämpfe, andere Seeds mischen', () => {
    const late = spans[2]![2]![0]!;
    expect(fight('gleich', 2, late)).toEqual(fight('gleich', 2, late));
    expect(new Set(Array.from({ length: 40 }, (_, i) => fight(`x${i}`, 2, late).ids.join())).size).toBe(worlds[2]!.expedition.late.length);
  });
  test('der kurze Run bleibt ohne neue Gegner', () => {
    for (const w of worlds) expect(Object.values(w.encounters).flat(2).filter(isNew)).toEqual([]);
    for (let i = 0; i < 30; i++) for (let layer = 0; layer < 6; layer++) expect(fight(`k${i}`, 0, layer, 'kurz').ids.some(isNew)).toBe(false);
  });
});
