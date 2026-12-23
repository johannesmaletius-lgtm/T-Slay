import { existsSync } from 'node:fs';
import { afterEach, describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { assetUrl, setArtWorld, type AssetEntry } from '../src/ui/art';

const all = Object.entries(manifest as Record<string, AssetEntry>);
const people = all.filter(([id]) => /^(hero|enemy|guide)\//.test(id));
afterEach(() => setArtWorld('title'));

describe('Planetenlicht', () => {
  test('jede Figur, jedes Porträt und jede Pose gibt es auch in Farbe', () => {
    expect(people.length).toBeGreaterThan(50);
    for (const [id, a] of people) for (const x of [a, ...(a.pose ? [a.pose] : [])]) {
      expect(x.colorPath, id).toBe(x.path.replace('.webp', '-color.webp'));
      expect(existsSync(`public/assets/${x.colorPath}`), `${id}: ${x.colorPath}`).toBe(true);
    }
  });
  test('Orte und Ereignisse behalten ihr eines Bild', () => {
    for (const [id, a] of all) if (!people.some(([p]) => p === id)) expect(a.colorPath, id).toBeUndefined();
  });
  test('Mareen und Sahr zeigen Farbe, Noctum und der Titel den Druck in Tinte und Knochen', () => {
    const url = (world: Parameters<typeof setArtWorld>[0], id = 'hero/kael/portrait') => { setArtWorld(world); return assetUrl(id); };
    expect(url('title')).toBe('./assets/hero/kael/portrait.webp');
    expect(url('maren')).toBe('./assets/hero/kael/portrait-color.webp');
    expect(url('sahr')).toBe('./assets/hero/kael/portrait-color.webp');
    expect(url('noctum')).toBe('./assets/hero/kael/portrait.webp');
    const arena = all.find(([id]) => id.startsWith('boss/'))![0];
    expect(url('maren', arena)).toBe(url('noctum', arena));
  });
});
