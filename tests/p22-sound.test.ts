import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, test, vi } from 'vitest';
import manifest from '../src/content/audio-manifest.json';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { sceneFor, strikeOf, titleScene } from '../src/ui/sound-scenes';
import { loadMeta } from '../src/ui/meta';

const dir = 'public/assets/audio';
const loops = manifest.loops as Record<string, { start: number; end: number }>;
const takes = manifest.sfx as Record<string, number>;
const screens = ['map', 'battle', 'reward', 'contract', 'learn', 'rest', 'shop', 'event', 'interlude'];

describe('Klang', () => {
  test('jede Szene hat eine Musik und eine Kulisse mit Datei und Schleife', () => {
    const all = [titleScene, ...worlds.flatMap((w) => [...screens.map((s) => sceneFor(s, w.id)), sceneFor('battle', w.id, 'elite'), sceneFor('battle', w.id, 'boss')])];
    for (const s of all) for (const path of [`music/${s.music}`, ...(s.ambience ? [`ambience/${s.ambience}`] : [])]) {
      expect(existsSync(`${dir}/${path}.mp3`), path).toBe(true);
      expect(loops[path]!.end - loops[path]!.start, path).toBeGreaterThan(10);
    }
  });

  test('jede Welt und jeder ihrer Bosse klingt eigen, rund eine Minute lang', () => {
    const songs = worlds.flatMap((w) => [sceneFor('map', w.id).music, sceneFor('battle', w.id, 'boss').music]);
    expect(new Set(songs).size).toBe(worlds.length * 2);
    for (const s of songs) expect(loops[`music/${s}`]!.end).toBeGreaterThan(50);
    expect(sceneFor('battle', 'sahr', 'normal').music).toBe('sahr');
    expect(sceneFor('battle', 'sahr', null).music).toBe('sahr');
  });

  test('Verzeichnis und Dateien stimmen überein, Schluss und Niederlage eingeschlossen', () => {
    const named = Object.entries(takes).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}-${i + 1}.mp3`));
    expect(readdirSync(`${dir}/sfx`).sort()).toEqual(named.sort());
    const long = [...Object.keys(loops), 'music/won', 'music/lost'].map((p) => `${p}.mp3`).sort();
    expect(['ambience', 'music'].flatMap((d) => readdirSync(`${dir}/${d}`).map((f) => `${d}/${f}`)).sort()).toEqual(long);
  });

  test('jedes Geräusch im Code hat eine Aufnahme', () => {
    const code = readFileSync('src/ui/sound.ts', 'utf8');
    const used = [...code.matchAll(/(?:play|entrance)\('([a-z-]+)'/g), ...code.match(/arm: \(\) => warm\((.*)\)/)![1]!.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(40);
    const named = new Set([...used, ...worlds.flatMap((w) => [`step-${w.id}`, `boss-${w.id}`])]);
    expect([...named].sort()).toEqual(Object.keys(takes).sort());
  });

  test('Tiere, Maschinen und Kämpfer schlagen hörbar verschieden zu', () => {
    const ids = new Set(Object.keys(enemyById));
    const source = readFileSync('src/ui/sound-scenes.ts', 'utf8');
    const named = [...source.matchAll(/new Set\(\[(.*)\]\)/g)].flatMap((m) => [...m[1]!.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!));
    expect(named.filter((id) => !ids.has(id))).toEqual([]);
    expect([strikeOf('wundschakal'), strikeOf('konvoidrohne'), strikeOf('staubreiter')]).toEqual(['beast', 'machine', 'swing']);
  });

  test('die Tonspur bleibt klein genug für das Handy', () => {
    const size = ['music', 'ambience', 'sfx'].flatMap((d) => readdirSync(`${dir}/${d}`).map((f) => statSync(`${dir}/${d}/${f}`).size)).reduce((a, b) => a + b, 0);
    expect(size / 1e6).toBeLessThan(12);
  });

  describe('Schalter', () => {
    afterEach(() => vi.unstubAllGlobals());
    test('Musik ist getrennt schaltbar und auch in alten Ständen zuerst an', () => {
      const store = (saved: object | null) => { vi.stubGlobal('matchMedia', () => ({ matches: false })); vi.stubGlobal('localStorage', { getItem: () => (saved ? JSON.stringify(saved) : null) }); return loadMeta(); };
      expect(store(null)).toMatchObject({ sound: true, music: true });
      expect(store({ sound: false, runs: 3 })).toMatchObject({ sound: false, music: true, runs: 3 });
      expect(store({ sound: true, music: false })).toMatchObject({ sound: true, music: false });
    });
  });
});
