import { describe, expect, test } from 'vitest';
import { icon } from '../src/ui/art/icons';
import { p7Icons } from '../src/ui/art/p7-icons';

describe('P7 Bildsprache', () => {
  test('alle 20 Symbole sind unterschiedlich und im echten Icon-Renderer verfügbar', () => {
    const ids = ['kael_standhalten','nyra_sandlaeuferin','veyr_vorahnung','sera_kondensat','item_kondensat','item_energiespeicher','item_schildkapsel','rel_schutzfuge','rel_tropfenfaenger','rel_aetzschluessel','rel_eidring','modifier','quest','rest_swap','shop_sell','shop_buy','mod_nachhall','mod_leicht','mod_rand','sluice'];
    expect(Object.keys(p7Icons).sort()).toEqual(ids.sort());
    expect(new Set(ids.map(id => icon(id))).size).toBe(20);
    for(const id of ids) {
      expect(icon(id)).toContain('viewBox="0 0 64 64"');
      expect(icon(id)).toContain('var(--acc, currentColor)');
      expect(icon(id)).not.toEqual(icon('unknown'));
    }
  });
});
