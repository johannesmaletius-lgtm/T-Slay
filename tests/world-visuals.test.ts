import { describe, expect, test } from 'vitest';
import { worlds } from '../src/content/worlds';
import { stationArtId, worldVisuals } from '../src/ui/art/world-visuals';
import { assetUrl } from '../src/ui/art';

describe('Planeten-Visuals', () => {
  test('jede Welt hat sechs einzigartige beziehungsweise sechs eindeutige eigene Stations-IDs', () => {
    const ids = worlds.flatMap(w => (['rest','shop'] as const).map(kind => {
      const id = stationArtId(kind,w.id);
      expect(id).toBe(`screen/${kind}/${w.id}`);
      expect(assetUrl(id)).toBe(`./assets/${id}.webp`);
      return id;
    }));
    expect(new Set(ids).size).toBe(6);
    expect(assetUrl('screen/rest/art')).toBeTruthy();
    expect(assetUrl('screen/shop/art')).toBeTruthy();
    expect(new Set(worlds.map(w=>worldVisuals[w.id].rest.title)).size).toBe(3);
    expect(new Set(worlds.map(w=>worldVisuals[w.id].shop.title)).size).toBe(3);
  });
});
