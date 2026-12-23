import { describe, expect, test } from 'vitest';
import { createBattle, setFacing } from '../src/core/battle';
import { enemies, enemyById } from '../src/content/enemies';
import { startTeam } from '../src/content/heroes';
import { worlds } from '../src/content/worlds';
import { bookEntry, facedSentence, introduce, openingHint } from '../src/ui/text';

const bosses = enemies.filter((e) => e.tier === 'boss');
const groups = worlds.flatMap((w) => w.encounters.boss).map((ids) => ids.map((id) => enemyById[id]!));

describe('Bosse lernt man im Kampf kennen', () => {
  test('kein Hinweis verrät zu Beginn die Regel eines Bosses', () => {
    expect(groups.length).toBeGreaterThanOrEqual(4);
    for (const g of groups) {
      expect(openingHint(g), g[0]!.id).toBe('');
      expect(introduce(g, []), g[0]!.id).toBeNull();
    }
  });
  test('auch Begleiter im Bosskampf lösen keine Erklärung des Bosses aus', () => {
    const helper = enemies.find((e) => e.tier !== 'boss' && introduce([e], []))!;
    expect(introduce([bosses[0]!, helper], [])!.id).toBe(helper.id);
  });
  test('Elite und gewöhnliche Gegner werden weiter erklärt', () => {
    const caller = enemies.find((e) => e.tier === 'elite' && e.summon)!;
    expect(openingHint([caller])).toMatch(/Verstärkung/);
    expect(introduce([caller], [])).not.toBeNull();
  });
  test('das Handbuch zeigt vom Boss weder Muster noch Eigenschaften noch Andeutungen', () => {
    for (const b of bosses) expect(bookEntry(b), b.id).toBeNull();
    for (const e of enemies.filter((x) => x.tier !== 'boss')) {
      const entry = bookEntry(e)!;
      expect(entry.line, e.id).toBe(e.line);
      expect(entry.script.length, e.id).toBe(e.script.length);
    }
  });
  test('die Absicht nennt den Schaden, der mit dem jetzigen Blick wirklich ankommt', () => {
    const s = createBattle({ seed: 1, team: startTeam, enemies: groups.find((g) => g[0]!.flank)! }).state;
    const left = s.enemies.find((e) => s.defs[e.uid]!.flank === 'left' && e.intent && 'damage' in e.intent)!;
    const damage = (left.intent as { damage: number }).damage;
    const seen = (to: 'left' | 'right') => { const t = setFacing(s, to).state ?? s; return facedSentence(t, t.enemies.find((e) => e.uid === left.uid)!); };
    expect(seen('right')).toContain(`${damage} Schaden`);
    expect(seen('left')).toContain(`${damage - 4} Schaden`);
    expect(seen('left')).not.toMatch(/Blick|Rücken|weniger/);
  });
});
