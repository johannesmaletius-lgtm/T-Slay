import { describe, expect, test } from 'vitest';
import { skillById } from '../src/content/heroes';
import { upgrades } from '../src/content/upgrades';
import type { SkillDef } from '../src/core/types';
import { icons } from '../src/ui/art/icons';
import { describeSkill, skillBrief } from '../src/ui/text';

/** Alle achtzig Techniken, dazu jede mit beiden Verbesserungen. */
const every: SkillDef[] = [...Object.values(skillById), ...upgrades.map((u) => ({ ...skillById[u.skillId]!, ...u.patch, id: u.id }))];
const numbers = (text: string) => new Set(text.match(/\d+/g) ?? []);
const words = (d: SkillDef) => skillBrief(d).map((x) => x.text).join(' | ');

describe('Kurzform im ruhigen Kampfbildschirm', () => {
  test('jede Technik hat Zeichen und Text, auch verbessert', () => {
    expect(every).toHaveLength(264);
    for (const d of every) {
      expect(skillBrief(d).length, d.id).toBeGreaterThan(0);
      for (const x of skillBrief(d)) {
        expect(Object.hasOwn(icons, x.icon), `${d.id}: ${x.icon}`).toBe(true);
        expect(x.text, d.id).toBeTruthy();
      }
    }
  });
  test('verschweigt keine Zahl aus dem ganzen Satz', () => {
    for (const d of every) {
      const short = numbers(words(d));
      for (const n of numbers(describeSkill(d))) expect(short.has(n), `${d.id}: ${n} fehlt in „${words(d)}“, Satz: ${describeSkill(d)}`).toBe(true);
    }
  });
  test('sagt, wen es trifft, und nennt Energie für ein gefallenes Ziel', () => {
    const d = (effects: SkillDef['effects'], target: SkillDef['target'] = 'living-enemy'): SkillDef => ({ id: 'probe', name: 'Probe', cost: 1, cooldown: 0, target, effects });
    expect(words(d([{ type: 'damage', amount: 5, to: 'all-enemies' }]))).toBe('5 alle');
    expect(words(d([{ type: 'damage', amount: 9, killEnergy: 1 }]))).toBe('9 | +1 bei Fall');
    expect(words(d([{ type: 'block', amount: 4 }], 'all-living-allies'))).toBe('+4 alle');
    expect(words(d([{ type: 'block', amount: 4, to: 'self' }]))).toBe('+4 selbst');
    expect(words(d([{ type: 'damage', amount: 6, direct: false }]))).toBe('6 | bleibt');
    expect(words(d([{ type: 'damage', amount: 4, direct: false }, { type: 'status', statusId: 'marked' }]))).toBe('4 | Marke');
  });
});
