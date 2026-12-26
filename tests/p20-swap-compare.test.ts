import { describe, expect, test } from 'vitest';
import { alternatives } from '../src/content/alternatives';
import { heroes } from '../src/content/heroes';
import { resolveSkill } from '../src/core/battle';
import * as R from '../src/core/run';
import { comparisonRows, swapComparison, swapHelp, swapLoss } from '../src/ui/skill-compare';
import { describeSkill } from '../src/ui/text';

describe('Vorher/Nachher für den tatsächlich ausgerüsteten Platz', () => {
  test('alle 56 neuen Techniken, von Anfangstechnik und jeder anderen Alternative', () => {
    let n = 0;
    for (const a of alternatives) {
      const team = [a.hero, ...heroes.filter((h) => h.id !== a.hero).slice(0, 3).map((h) => h.id)];
      const start = R.newRun({ seed: 'vergleich', mode: 'expedition', team });
      const others = alternatives.filter((x) => x.replaces === a.replaces).map((x) => x.id);
      for (const old of [a.replaces, ...others]) {
        const r = { ...start, screen: 'learn' as const, learned: old === a.replaces ? [] : [old], upgrades: { [old]: 'a' as const }, mods: { [old]: 'rand' } };
        const before = JSON.stringify(r);
        const x = swapComparison(r, a.id)!;
        expect(x.old).toEqual(resolveSkill(old, r.upgrades));
        expect(x.next).toEqual(resolveSkill(a.id === old ? a.replaces : a.id, {}));
        expect(x.back).toBe(a.id === old);
        expect(x.slot).toBe(heroes.find((h) => h.id === a.hero)!.skills.findIndex((s) => s.id === a.replaces) + 1);
        expect(x.improved).toBe(true);
        expect(swapLoss(x)).toContain('Randschutz');
        expect(swapHelp(x)).toContain(describeSkill(x.old));
        expect(swapHelp(x)).toContain(describeSkill(x.next));
        expect(swapHelp(x)).toContain('Beim Einsatz erhält der handelnde Held 2 Block.');
        expect(comparisonRows(x.old, x.next).map((row) => row.label)).toEqual(['Kosten','Pause','Limit','Zielwahl']);
        expect(JSON.stringify(r)).toBe(before);
        n++;
      }
    }
    expect(n).toBeGreaterThan(180);
  });

  test('Kosten, keine Abklingzeit, unbeschränkte Einsätze und beschränkte Einsätze sind ausdrücklich benannt', () => {
    const r = R.newRun({ seed: 'vergleich' });
    const x = swapComparison(r, 'sera_kondensat')!;
    const rows = comparisonRows(x.old, x.next);
    expect(rows[0]!.before).toContain('Energie');
    expect(rows[0]!.after).toContain('Energie');
    expect(rows[2]!.before).toBe('2× je Kampf');
    expect(rows[2]!.after).toBe('2× je Kampf');
    const y = swapComparison(r, 'nyra_sandlaeuferin')!;
    expect(comparisonRows(y.old, y.next)[1]).toEqual({ label:'Pause', before:'Keine Pause', after:'Keine Pause' });
    expect(comparisonRows(y.old, y.next)[2]!.before).toBe('Unbegrenzt');
  });
});
