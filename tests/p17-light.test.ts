import { existsSync } from 'node:fs';
import { afterEach, describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { arenaUrl, assetUrl, setArtWorld, type AssetEntry } from '../src/ui/art';

const all = Object.entries(manifest as Record<string, AssetEntry>);
const people = all.filter(([id]) => /^(hero|enemy|guide)\//.test(id) || /^boss\/[^/]+\/claw/.test(id));
afterEach(() => setArtWorld('title'));

describe('Planetenlicht', () => {
  test('jede Figur, jedes Porträt und jede Pose gibt es auch in Farbe', () => {
    expect(people.length).toBeGreaterThan(50);
    for (const [id, a] of people) for (const x of [a, ...(a.pose ? [a.pose] : [])]) {
      for (const [path, suffix] of [[x.dayPath, '-day.webp'], [x.inkPath, '-ink.webp']]) {
        expect(path, id).toBe(x.path.replace('.webp', suffix!));
        expect(existsSync(`public/assets/${path}`), `${id}: ${path}`).toBe(true);
      }
      if (x.colorPath) expect(existsSync(`public/assets/${x.colorPath}`), id).toBe(true);
    }
  });
  test('Orte und Ereignisse behalten ihr eines Bild', () => {
    for (const [id, a] of all) if (!people.some(([p]) => p === id)) expect(a).not.toHaveProperty('dayPath');
  });
  test('Mareen und Sahr verwenden Tageslicht, Noctum das Pixelraster, Titel bleibt unverändert', () => {
    const url = (world: Parameters<typeof setArtWorld>[0], id = 'hero/kael/portrait') => { setArtWorld(world); return assetUrl(id); };
    expect(url('title')).toBe('./assets/hero/kael/portrait.webp');
    expect(url('maren')).toBe('./assets/hero/kael/portrait-day.webp');
    expect(url('sahr')).toBe('./assets/hero/kael/portrait-day.webp');
    expect(url('noctum')).toBe('./assets/hero/kael/portrait-ink.webp');
    const arena = all.find(([id]) => /^boss\/[^/]+\/(arena|body)$/.test(id))![0];
    expect(url('maren', arena)).toBe(url('noctum', arena));
  });
});


test('neue P20 Bossfiguren haben jede Lichtfassung, aber fremde Sahr-Bosse keine Klauenkulisse', () => {
  for (const id of ['brutmeister','brutling','stimmweberin','glasstachel','eisenphoenix','druckorakel']) {
    const key = `enemy/${id}/idle-01`;
    for (const [world,suffix] of [['maren','-day'],['sahr','-day'],['noctum','-ink']] as const) {
      setArtWorld(world);
      expect(assetUrl(key)).toBe(`./assets/enemy/${id}/idle-01${suffix}.webp`);
      expect(existsSync(`public/assets/enemy/${id}/idle-01${suffix}.webp`)).toBe(true);
    }
  }
  expect(arenaUrl('sahr','stimmweberin')).toContain('boss/stimmweberin/arena');
  expect(arenaUrl('sahr','glasstachel')).toContain('boss/glasstachel/arena');
  expect(arenaUrl('sahr','wuestenschatten_linke_klaue')).toContain('boss/sahr/body.webp');
});
