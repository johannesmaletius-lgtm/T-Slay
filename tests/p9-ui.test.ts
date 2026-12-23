import { describe, expect, test } from 'vitest';
import { icon } from '../src/ui/art/icons';
import { contractById } from '../src/content/contracts';
import { mods } from '../src/content/mods';
import { items } from '../src/content/items';
import { bossTitle } from '../src/content/worlds';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { blessingPrice, bossRule } from '../src/ui/text';
import * as R from '../src/core/run';
import { firstShelf, shelfOf, shelves } from '../src/ui/shelves';

describe('Markt in Reitern', () => {
  const ware = (kind: string, price: number, sold = false) => ({ kind, id: 'x', price, sold, amount: 10 }) as R.ShopItem;
  const stock = [ware('relic', 75), ware('upgrade', 45), ware('skill', 50), ware('item', 32), ware('heal', 30)];

  test('jede Ware liegt in genau einem Regal', () => {
    expect(shelves.map((s) => s.name)).toEqual(['Fundstücke', 'Techniken', 'Versorgung']);
    expect(stock.map((x) => shelfOf(x).id)).toEqual(['finds', 'skills', 'skills', 'supplies', 'supplies']);
  });
  test('zuerst liegen Fundstücke offen, wenn ihr euch eins leisten könnt', () => expect(firstShelf(stock, 80)).toBe('finds'));
  test('sonst das Regal mit dem günstigsten Stück', () => {
    expect(firstShelf(stock, 60)).toBe('supplies');
    expect(firstShelf([ware('relic', 75), ware('upgrade', 20), ware('heal', 30)], 60)).toBe('skills');
  });
  test('Verkauftes zählt nicht, ein leerer Markt fängt vorne an', () => {
    expect(firstShelf([ware('relic', 75, true), ware('upgrade', 45), ware('heal', 30, true)], 500)).toBe('skills');
    expect(firstShelf(stock.map((x) => ({ ...x, sold: true })), 500)).toBe('finds');
  });
});

describe('Texte stimmen mit den Regeln überein', () => {
  test('Aurens Preis nennt die echten Prozentwerte jedes Härtegrads', () => {
    for (const mode of ['kurz', 'expedition'] as const) for (let difficulty = 0; difficulty <= R.maxDifficulty[mode]; difficulty++) {
      const r = R.newRun({ seed: 't', difficulty, mode });
      for (const contract of [null, 'ozai']) expect(blessingPrice(contractById['ozai']!, r)).toContain(`${Math.round(100 * R.restPercent({ ...r, contract }))} %`);
    }
  });
  test('Nahara sagt, dass Bosse gleich bleiben', () => expect(contractById['drakaren']!.price).toContain('Bosse unverändert'));
  test('jeder Gegenstand sagt, für wen er gilt', () => expect(items.map((x) => /Held|Runde/.test(x.text))).toEqual([true, true, true]));
  test('Nachhall sagt, dass der zweite Einsatz wieder Energie kostet', () => expect(mods.find((m) => m.id === 'nachhall')!.text).toMatch(/zweite Einsatz kostet/));
});

describe('Symbole und Namen', () => {
  test('jede Gravur und die Schleuse haben ein eigenes Zeichen', () => {
    const all = [...mods.map((m) => `mod_${m.id}`), 'sluice', 'modifier'].map((id) => icon(id));
    expect(new Set(all).size).toBe(5);
    for (const x of all) { expect(x).not.toEqual(icon('unknown')); expect(x).toContain('var(--acc, currentColor)'); }
  });
  test('jeder Boss hat eine kurze Regel, die auf die Karte passt', () => {
    const rules = worlds.flatMap((w) => w.encounters.boss).map((ids) => bossRule(ids.map((id) => enemyById[id]!)));
    expect(rules[1]).toMatch(/20 LP.*1 Energie/);
    for (const x of rules) { expect(x).not.toBe(''); expect(x.length).toBeLessThan(80); }
    expect(new Set(rules).size).toBe(rules.length);
  });
  test('Bosse haben auf der Karte einen Namen', () => {
    expect(bossTitle(['gezeitenrichter'])).toBe('Gezeitenrichter');
    expect(bossTitle(['wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue'])).toBe('Wüstenschatten');
    expect(bossTitle(['klammer', 'direktor'])).toBe('Klammer und Direktor');
  });
});
