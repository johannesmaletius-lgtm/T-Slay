import { describe, expect, test } from 'vitest';
import { heroes, startTeam, unlockOrder } from '../src/content/heroes';
import { events } from '../src/content/events';
import { welcomeLines } from '../src/content/newcomers';
import { quests } from '../src/content/quests';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { openHeroes, placeHero, settle, winsMissing, type Standing } from '../src/core/unlocks';
import { tell } from '../src/ui/text';

const fresh: Standing = { wins: 0, unlocked: 0, best: 0 };
const ended = (screen: 'won' | 'lost', more: Partial<R.RunState> = {}): R.RunState => ({ ...R.newRun({ seed: 'ende', id: 'run-1' }), screen, ...more });

describe('Mit jedem gewonnenen Run kommt jemand dazu', () => {
  test('Ilyan, Rask, Talia, Zahir, dann die vier aus P27, dann niemand mehr', () => {
    let m = fresh;
    const came: (string | null)[] = [];
    for (let i = 0; i < 10; i++) { const s = settle(m, ended('won', { id: `run-${i}` })); m = s.meta; came.push(s.hero); }
    expect(came).toEqual(['ilyan', 'rask', 'talia', 'zahir', 'orven', 'jarek', 'miren', 'neris', null, null]);
    expect(openHeroes(m.wins)).toEqual(heroes.map((h) => h.id));
  });
  test('Länge und Härtegrad sind egal', () => {
    for (const mode of ['kurz', 'expedition'] as const) for (const difficulty of [0, R.maxDifficulty[mode]]) expect(settle(fresh, { ...R.newRun({ seed: 's', id: 'x', mode, difficulty }), screen: 'won' }).hero).toBe('ilyan');
  });
  test('verloren oder noch unterwegs: nichts ändert sich', () => {
    expect(settle(fresh, ended('lost'))).toEqual({ meta: fresh, grade: null, hero: null, find: null });
    expect(settle(fresh, R.newRun({ seed: 'los', id: 'y' }))).toEqual({ meta: fresh, grade: null, hero: null, find: null });
  });
  test('derselbe Sieg zählt nur einmal, auch nach dem Neuladen', () => {
    const won = ended('won'), once = settle(fresh, won).meta;
    expect(once).toEqual({ wins: 1, unlocked: 1, best: 0, lastWin: 'run-1' });
    const again = settle(once, loadRun(serializeRun(won))!);
    expect(again).toEqual({ meta: once, grade: null, hero: null, find: null });
  });
  test('wer schon früher gewonnen hat, bekommt die Helden sofort', () => {
    expect([0, 1, 3, 4, 90].map((n) => openHeroes(n).length)).toEqual([4, 5, 7, 8, 12]);
    expect(unlockOrder.map((id) => winsMissing(id, 1))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(winsMissing('kael', 0)).toBe(0);
  });
  test('Stände ohne Kennung bekommen eine feste, zwei verschiedene Runs nie dieselbe', () => {
    const old = { ...R.newRun({ seed: 'alt' }), screen: 'won' as const };
    expect(old.id).toBeUndefined();
    const m = settle(fresh, old).meta;
    expect(settle(m, structuredClone(old)).meta).toBe(m);
    expect(settle(m, { ...R.newRun({ seed: 'neu' }), screen: 'won' }).meta.wins).toBe(2);
  });
  test('Härtegrad und Bestwert zählen weiter wie bisher', () => {
    expect(settle({ wins: 5, unlocked: 3, best: 3 }, ended('won', { difficulty: 3 }))).toMatchObject({ grade: 4, meta: { wins: 6, unlocked: 4, best: 3 } });
    expect(settle({ wins: 5, unlocked: 3, best: 3 }, ended('won', { difficulty: 1 }))).toMatchObject({ grade: null, meta: { wins: 6, unlocked: 3, best: 3 } });
  });
  test('jeder Neue stellt sich mit höchstens drei Sätzen vor', () => {
    expect(Object.keys(welcomeLines).sort()).toEqual([...unlockOrder].sort());
    for (const text of Object.values(welcomeLines)) expect(text.split(/[.!?](?:\s|$)/).filter(Boolean).length, text).toBeLessThanOrEqual(3);
  });
});

describe('Vier verschiedene Helden', () => {
  test('zu wenige, doppelte, unbekannte oder gesperrte werden abgelehnt', () => {
    expect(R.isTeam(['zahir', 'kael', 'talia', 'nyra'])).toBe(true);
    for (const bad of [[], ['kael', 'nyra', 'veyr'], [...startTeam, 'ilyan'], ['kael', 'kael', 'veyr', 'sera'], ['kael', 'nyra', 'veyr', 'toString'], 'kael', undefined]) expect(R.isTeam(bad), String(bad)).toBe(false);
    expect(R.isTeam(['ilyan', 'nyra', 'veyr', 'sera'], openHeroes(0))).toBe(false);
    expect(R.isTeam(['ilyan', 'nyra', 'veyr', 'sera'], openHeroes(1))).toBe(true);
  });
  test('aufstellen ersetzt oder tauscht, das Team bleibt dabei immer vollständig', () => {
    expect(placeHero(startTeam, 0, 'ilyan')).toEqual(['ilyan', 'nyra', 'veyr', 'sera']);
    expect(placeHero(startTeam, 0, 'sera')).toEqual(['sera', 'nyra', 'veyr', 'kael']);
    expect(placeHero(startTeam, 2, 'veyr')).toEqual(startTeam);
    expect(startTeam).toEqual(['kael', 'nyra', 'veyr', 'sera']);
  });
  test('ein Run beginnt nur mit einem gültigen Team und behält dessen Reihenfolge', () => {
    expect(() => R.newRun({ seed: 'x', team: ['kael', 'kael', 'veyr', 'sera'] })).toThrow();
    const r = R.newRun({ seed: 'x', team: ['zahir', 'kael', 'talia', 'nyra'] });
    expect(r.team).toEqual(['zahir', 'kael', 'talia', 'nyra']);
    expect(loadRun(serializeRun(r))).toEqual(r);
  });
  test('ein gespeicherter Run mit doppelten Helden wird nicht geladen', () => {
    const r = R.newRun({ seed: 'x' });
    expect(loadRun(serializeRun({ ...r, team: ['kael', 'kael', 'veyr', 'sera'] }))).toBeNull();
    expect(loadRun(serializeRun({ ...r, id: 7 as unknown as string }))).toBeNull();
  });
  test('die Kennung ändert weder Karte noch Würfel', () => {
    const { id, ...rest } = R.newRun({ seed: 'gleich', id: 'abc' });
    expect(id).toBe('abc');
    expect(rest).toEqual(R.newRun({ seed: 'gleich' }));
  });
  test('alle 495 Teams können aufbrechen, speichern und kämpfen', () => {
    const ids = heroes.map((h) => h.id);
    let n = 0;
    ids.forEach((a, i) => ids.slice(i + 1).forEach((b, j) => ids.slice(i + j + 2).forEach((c, k) => ids.slice(i + j + k + 3).forEach((d) => {
      const team = [a, b, c, d];
      let r = R.newRun({ seed: `team-${team}`, team, mode: 'kurz' });
      r = R.enterNode(r, R.availableNodes(r)[0]!);
      expect(r.battle!.heroes.map((h) => h.uid)).toEqual(team);
      expect(loadRun(serializeRun(r))).toEqual(r);
      expect(R.learnable(r)).toHaveLength(team.reduce((n,id)=>n+({kael:8,nyra:9,veyr:8,sera:9,ilyan:7,rask:7,talia:8,zahir:8,orven:3,jarek:3,miren:3,neris:3} as Record<string,number>)[id]!,0));
      n++;
    }))));
    expect(n).toBe(495);
  });
});

describe('Nichts setzt mehr das Startteam voraus', () => {
  const texts = [...worlds.flatMap((w) => [w.intro, w.outro]), ...events.flatMap((e) => [e.title, e.text, ...e.choices.flatMap((c) => [c.label, c.after])])];
  test('fehlt jemand, nennt ihn die Geschichte nicht', () => {
    for (const t of texts) {
      const other = tell(t, ['ilyan', 'rask', 'talia', 'zahir']);
      expect(other).not.toMatch(/Kael|Nyra|Veyr|Sera\b|[[\]|?]\w*\||\[/);
      expect(tell(t, startTeam)).not.toMatch(/[[\]|]/);
    }
  });
  test('die Geschichte unterscheidet weiterhin Startteam und andere Aufstellungen', () => {
    const intro = tell(worlds[0]!.intro, startTeam), outro = tell(worlds[2]!.outro, startTeam);
    expect(intro).toContain('Kael kennt die Wachen, Nyra die Schmuggelwege.');
    expect(intro).toContain('Veyr kann die Siegel lesen und Sera weiß');
    expect(outro).toMatch(/^Sera übergibt das Quellbuch den Arbeitern im Werk\./);
    expect(outro).toContain('Nyra sieht, wie sie die ersten Tore öffnen.');
    expect(texts.filter((t) => tell(t, startTeam) !== tell(t, ['ilyan', 'rask', 'talia', 'zahir']))).toHaveLength(11);
  });
  test('„jeder Held macht Schaden“ kommt nur, wenn das jeder kann', () => {
    const r = R.newRun({ seed: 'q', team: ['talia', 'nyra', 'veyr', 'sera'] });
    expect(R.questPool(r)).toEqual(quests);
    // Vorahnung ersetzt Veyrs einzigen Angriff, Fernblick gibt ihm wieder einen.
    expect(R.questPool({ ...r, learned: ['veyr_vorahnung'] })).toEqual(quests.filter((q) => q.id !== 'alle_vier'));
    expect(R.questPool({ ...r, learned: ['veyr_vorahnung', 'veyr_fernblick'] })).toEqual(quests);
  });
});
