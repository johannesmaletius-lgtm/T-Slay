import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { enemies, enemyById } from '../src/content/enemies';
import { factionId } from '../src/content/factions';
import { worldFoes, worlds } from '../src/content/worlds';
import { endRound } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import type { BattleState } from '../src/core/types';
import { figureSize, silhouetteId } from '../src/ui/art';
import { intentSentence, traits } from '../src/ui/text';
import { bestRound } from '../scripts/bot';
import { act, battle } from './util';

const elites = ['flutlotsin', 'vordenker', 'wurzelmutter'];
const names = (id: string) => traits(enemyById[id]!).map((t) => t.name);
const next = (s: BattleState) => { const r = endRound(s).state; r.heroes.forEach((h) => { h.hp = h.maxHp; }); return r; };
/** Betritt einen Elitekampf direkt, ohne den Weg dorthin zu spielen. */
const maps = worlds.map((_, a) => R.expeditionMap(`karte-${a}`, a));
const fight = (seed: string, a: number, layer: number, more: Partial<R.RunState> = {}) => {
  const r: R.RunState = { ...R.newRun({ seed, mode: 'expedition' }), act: a, map: structuredClone(maps[a]!), ...more };
  const node = r.map.nodes.find((n) => n.layer === layer)!, before = r.map.nodes.find((n) => n.layer === layer - 1)!;
  node.type = 'elite'; before.next = [node.id]; r.pos = before.id; r.path = [before.id];
  return R.enterNode(r, node.id);
};
const ids = (r: R.RunState) => r.battle!.enemies.map((e) => e.defId);
const from = (a: number, section: number) => worlds[a]!.expedition.sections.slice(0, section).reduce((x, n) => x + n + 1, 0);

describe('Drei neue Eliten', () => {
  test('je Welt eine, aus Fraktionen, die noch keine hatten', () => {
    expect(elites.map((id) => [enemyById[id]?.tier, factionId(id)])).toEqual([['elite', 'drakaren'], ['elite', 'mutanten'], ['elite', 'kraeuterfrauen']]);
    for (const [a,w] of worlds.entries()) expect(w.expedition.elite).toContainEqual([elites[a]!]);
  });
  test('jede erklärt ihre eine Regel', () => {
    expect(names('flutlotsin')).toEqual(['Staubresonanz']);
    expect(names('vordenker')).toEqual(['Messwerk']);
    expect(names('wurzelmutter')).toEqual(['Verstärkung']);
    expect(names('bluetenmotte')).toEqual(['Flug','Samenkorn']);
  });
  test('der kurze Run bleibt ohne sie', () => {
    for (const w of worlds) expect(Object.values(w.encounters).flat(2).filter((id) => elites.includes(id))).toEqual([]);
  });
  test('erst ab dem zweiten Abschnitt, dann neben den alten', () => {
    for (const [a, w] of worlds.entries()) {
      const early = new Set<string>(), later = new Set<string>();
      for (let i = 0; i < 60; i++) { early.add(ids(fight(`e${i}`, a, 2)).join()); later.add(ids(fight(`e${i}`, a, from(a, 1 + (i % 2)))).join()); }
      expect([...early].sort(), w.name).toEqual(w.encounters.elite.map((x) => x.join()).sort());
      expect([...later].sort(), w.name).toEqual([...w.encounters.elite, ...w.expedition.elite].map((x) => x.join()).sort());
    }
  });
  test('ab Härtegrad 7 beginnen auch sie mit 2 Block mehr', () => {
    const at = (difficulty: number) => { for (let i = 0; i < 60; i++) { const r = fight(`b${i}`, 1, from(1, 1), { difficulty }); if (ids(r)[0] === 'vordenker') return r.battle!.enemies[0]!.block; } return NaN; };
    expect(at(7) - at(6)).toBe(2);
  });
  test('jeder Kampf lässt sich zu Ende spielen und in jeder Runde speichern', () => {
    let r = R.newRun({ seed: 'elite' });
    r = R.enterNode(r, r.map.nodes.find((n) => n.layer === 0)!.id);
    for (const id of elites) {
      let s = battle([enemyById[id]!]);
      for (let i = 0; i < 60 && s.phase === 'player'; i++) {
        s = bestRound(s, 1).end;
        expect(loadRun(serializeRun({ ...r, battle: s })), id).toEqual({ ...r, battle: s });
        if (s.phase === 'player') s.heroes.forEach((h) => { h.hp = h.maxHp; });
      }
      expect(s.phase, id).toBe('won');
    }
  });
});

describe('Wurzelmutter: Hilfe, die man aufhalten kann', () => {
  /** Kurz unter der ersten Schwelle, der Helfer steht schon da. */
  const called = () => { let s = battle([enemyById['wurzelmutter']!]); s.enemies[0]!.hp = Math.floor(s.enemies[0]!.maxHp * 0.69); for (let i = 0; i < 4 && s.enemies.length < 2; i++) s = next(s); return s; };
  test('die Motte heilt sie, wenn niemand eingreift', () => {
    let s = called();
    expect(s.enemies.map((e) => e.defId)).toEqual(['wurzelmutter', 'bluetenmotte']);
    const before = s.enemies[0]!.hp;
    expect(s.enemies[1]!.intent).toMatchObject({ kind: 'charge', next: { kind: 'mend' } });
    s = next(next(s));
    expect(s.enemies[0]!.hp).toBe(before + 14);
  });
  test('genug Schaden an der Motte verhindert es', () => {
    let s = called();
    for (const k of ['nyra_cut', 'kael_breach']) if (s.enemies[1]!.hp > 0 && s.enemies[1]!.intent!.kind === 'charge') s = act(s, k, 'e1').state;
    expect(s.enemies[1]!.hp <= 0 || s.enemies[1]!.intent!.kind === 'rest').toBe(true);
  });
  test('fällt die Mutter, ist der Kampf vorbei', () => {
    const s = called();
    Object.assign(s.enemies[0]!, { hp: 1, block: 0 });
    expect(act(s, 'nyra_cut', 'e0').state.phase).toBe('won');
  });
});

describe('Vordenker: er schlägt, wer am meisten Energie ausgibt', () => {
  test('der schwere Schlag folgt der Energie', () => {
    let s = battle([{ ...enemyById['vordenker']!, maxHp: 400 }]);
    for (let i = 0; i < 6 && !(s.enemies[0]!.intent!.kind === 'attack' && (s.enemies[0]!.intent as { heavy?: boolean }).heavy); i++) s = next(s);
    s = act(s, 'nyra_flurry', 'e0').state;
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'attack', heavy: true, targetId: 'nyra' });
    expect(intentSentence(s, s.enemies[0]!.intent!)).toMatch(/Nyra/);
  });
});

describe('Geliehene Figuren', () => {
  const own = manifest as Record<string, unknown>;
  test('eine Elite ohne eigenes Bild steht größer da als das Vorbild', () => {
    for (const id of elites) if (!own[`enemy/${id}/idle-01`]) expect(figureSize(id).h, id).toBeGreaterThan(figureSize(enemyById[id]!.look!).h);
  });
  test('das Vorbild gehört zur selben Fraktion, die Motte sieht anders aus als die Mutter', () => {
    for (const id of elites) expect(factionId(enemyById[id]!.look!)).toBe(factionId(id));
    expect(enemyById['bluetenmotte']!.look).not.toBe(enemyById['wurzelmutter']!.look);
  });
  test('auch ein Umriss lässt sich über zwei Ecken leihen', () => {
    for (const e of enemies) expect(silhouetteId(e.id), e.name).not.toBeNull();
  });
  test('vorgeladen wird jeder, der in dieser Welt auftreten kann', () => {
    expect(worldFoes(2, 'expedition')).toEqual(expect.arrayContaining(['wurzelmutter', 'bluetenmotte', 'arenachampion', 'vollstreckerin', 'musterleser', 'direktor']));
    expect(worldFoes(0, 'kurz')).toContain('wachposten');
    expect(worldFoes(0, 'kurz').some((id) => ['flutlotsin', 'hafenbastion'].includes(id))).toBe(false);
    for (const [a, w] of worlds.entries()) expect(worldFoes(a, 'expedition')).toEqual(expect.arrayContaining(w.expedition.hard.flat()));
  });
});
