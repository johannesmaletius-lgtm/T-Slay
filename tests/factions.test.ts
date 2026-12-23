import { describe, expect, test } from 'vitest';
import { enemies, enemyById } from '../src/content/enemies';
import { factionByEnemy, factionFor, factions } from '../src/content/factions';
describe('Fraktionsidentität', () => {
  test('alle normalen Gegner, Eliten, Bosse und Nachrücker sind eindeutig zugeordnet', () => {
    const ids = new Set(enemies.flatMap(e => [e.id, ...(e.summon ? [e.summon.unit.id] : []), ...(e.oath?.call ? [e.oath.call.id] : [])]));
    expect(Object.keys(factionByEnemy).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(factions[factionByEnemy[id]!]).toBeDefined();
    expect(factionFor('wachposten')?.name).toBe('Haus Collas');
    expect(factionFor('wasserdieb')?.name).toBe('Drakaren');
    expect(factionFor('nebellaeufer')?.name).toBe('Haus Varr');
    expect(factionFor('signaltraeger')?.name).toBe('Haus Ozai');
    expect(factionFor('wuestenschatten_linke_klaue')?.name).toBe('Wildnis');
    expect(factionFor('wuestenschatten_rechte_klaue')?.name).toBe('Wildnis');
  });
  test('zwei bestehende Attacken tragen die lesbaren Familien-Effekte', () => {
    expect(enemyById.staubreiter!.script.some(m => m.kind === 'attack' && m.rider === 'jam')).toBe(true);
    expect(enemyById.schichtlaeufer!.script.some(m => m.kind === 'attack' && m.rider === 'wound')).toBe(true);
  });
});
