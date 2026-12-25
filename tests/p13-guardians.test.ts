import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { contractById, contracts, thanksFrom } from '../src/content/contracts';
import { steps } from '../src/content/training';
import { worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { blessingPrice } from '../src/ui/text';

const run = (mode: R.RunMode, difficulty: number, contract: string | null = null): R.RunState => ({ ...R.newRun({ seed: 'h', mode, difficulty }), contract });

describe('Vier Hüter statt Hausverträge', () => {
  test('die IDs und ihre Reihenfolge bleiben, sonst zögen alte Seeds andere Angebote', () => {
    expect(contracts.map((c) => [c.id, c.name, c.title])).toEqual([
      ['ozai', 'Auren', 'Hüter der Morgenflamme'], ['drakaren', 'Nahara', 'Hüterin der Quellen'],
      ['collas', 'Tavren', 'Hüter der Schwelle'], ['varr', 'Vesha', 'Hüterin des Wandels'],
    ]);
  });
  test('jeder hat ein Bild, einen Satz, einen Vorteil und einen Preis', () => {
    for (const c of contracts) {
      expect(manifest, c.name).toHaveProperty([`guide/${c.guide}/figure`]);
      expect(c.line.length, c.name).toBeGreaterThan(60);
      expect(c.line.length, c.name).toBeLessThan(120);
      expect(c.gain, c.name).toMatch(/\.$/);
      expect(blessingPrice(c, null), c.name).toMatch(/\.$/);
    }
    expect(new Set(contracts.map((c) => c.line)).size).toBe(4);
  });
  test('die Einführung spricht von Segnungen, nicht mehr von Verträgen', () => {
    const last = steps.at(-1)!;
    expect(last.title).toBe('Segnung');
    expect(steps.map((s) => `${s.title} ${s.text}`).join(' ')).not.toMatch(/Vertr[aä]g/);
  });
});

describe('Aurens Preis nennt die Werte, die gerade gelten', () => {
  const auren = contractById['ozai']!;
  test.each([
    ['kurz', 0, 35, 30], ['kurz', 2, 25, 20], ['kurz', 5, 25, 20],
    ['expedition', 0, 35, 30], ['expedition', 2, 30, 25], ['expedition', 5, 30, 25], ['expedition', 8, 30, 25], ['expedition', 9, 27, 22], ['expedition', 10, 27, 22],
  ] as const)('%s, Härtegrad %i: %i %% → %i %%', (mode, d, from, to) => {
    const text = `Ruhen heilt ${to} % statt ${from} %.`;
    expect(blessingPrice(auren, run(mode, d))).toBe(text);
    // Auch mit laufender Segnung zählt der Wert ohne sie als Ausgangspunkt.
    expect(blessingPrice(auren, run(mode, d, 'ozai'))).toBe(text);
    expect(blessingPrice(auren, run(mode, d, 'varr'))).toBe(text);
  });
  test('ohne Run nennt er nur den Unterschied', () => expect(blessingPrice(auren, null)).toBe('Ruhen heilt 5 Prozentpunkte weniger.'));
  test('die anderen Preise sind in jedem Run gleich', () => {
    for (const c of contracts.slice(1)) expect(blessingPrice(c, run('expedition', 9))).toBe(blessingPrice(c, null));
  });
});

describe('Dank nach dem Weltboss', () => {
  const says = (act: number, contract: string | null) => { const t = thanksFrom(worlds[act]!, contract); return [t.guardian.name, t.text] as const; };
  test('es dankt, wer die Welt begleitet hat', () => {
    for (const [act] of worlds.entries()) for (const c of contracts) expect(says(act, c.id)[0]).toBe(c.name);
  });
  test('ohne Segnung kommt je Welt ein fester Hüter, immer derselbe', () => {
    const names = worlds.map((_, act) => says(act, null)[0]);
    expect(new Set(names).size).toBe(3);
    expect(worlds.map((_, act) => says(act, null)[0])).toEqual(names);
  });
  test('jede Welt hat ihren eigenen Dank', () => {
    expect(worlds.map((_, act) => says(act, null)[1])).toEqual([
      'Ich habe die Menschen an den Wasserstationen gesehen. Ihr habt ihnen heute mehr gegeben als einen Sieg: Mit diesen Aufzeichnungen können sie endlich nachweisen, was ihnen vorenthalten wurde. Folgt der Spur nach Sahr.',
      'Die Karawanen können an die Brunnen zurückkehren, doch die Siedlungen werden Zeit brauchen, bis ihre Vorräte wieder reichen. Ihr habt den Abfluss an dieser Station gestoppt. Findet auf Noctum heraus, wer diese Lieferungen angeordnet hat.',
      'Die Menschen auf Mareen, Sahr und Noctum haben nun die Möglichkeit, selbst über ihre Quellen zu entscheiden. Ihr habt ihnen die Beweise und den Zugang zurückgegeben. Was sie daraus machen, liegt in ihrer Hand.',
    ]);
  });
});
