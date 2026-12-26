import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { alternatives } from '../src/content/alternatives';
import { enemies, enemyById } from '../src/content/enemies';
import { skillById } from '../src/content/heroes';
import { upgrades } from '../src/content/upgrades';
import { resolveSkill } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { silhouetteId } from '../src/ui/art';
import { describeSkill, skillChanges, skillMeta } from '../src/ui/text';

const changes = (id: string) => { const u = upgrades.find((x) => x.id === id)!; return skillChanges(resolveSkill(u.skillId, {})!, resolveSkill(u.skillId, { [u.skillId]: u.variant })!); };
const good = (id: string) => changes(id).filter((c) => c.good).map((c) => c.text);
const bad = (id: string) => changes(id).filter((c) => !c.good).map((c) => c.text);

describe('Vorher und Nachher in Worten', () => {
  test('Zahlen stehen mit Vorzeichen da', () => {
    expect(good('nyra_cut_a')).toEqual(['+3 Schaden']);
    expect(good('kael_cover_a')).toEqual(['+4 Block']);
    expect(good('kael_bastion_b')).toEqual([expect.stringMatching(/^\+\d Block für alle$/)]);
    expect(good('sera_reserve_a')).toEqual(['+5 Heilung']);
    expect(good('kael_standhalten_b')).toEqual(['+5 Konter']);
  });
  test('Preis, Pause und Einsätze zählen mit', () => {
    expect(good('veyr_redirect_a')).toEqual(['−1 Energie']);
    expect(good('veyr_vorahnung_a')).toEqual(['Jede Runde bereit']);
    expect(good('sera_reserve_b')).toEqual(['−1 Runde Pause', '3× statt 2× je Kampf']);
  });
  test('neue Wirkungen und größere Ziele werden genannt', () => {
    expect(good('nyra_cut_b')).toEqual(['Neu: Selbst 4 Block']);
    expect(good('nyra_trail_b')).toEqual(['Markiert alle Gegner']);
    expect(good('veyr_fragment_b')).toContain('+1 Schaden');
    expect(good('nyra_flurry_b')).toContain('+2 Energie, wenn das Ziel fällt');
    expect(good('nyra_sandlaeuferin_a')).toEqual(['+4 Schaden durch Kette']);
  });
  test('Nachteile verschwinden nicht im Text', () => {
    expect(bad('kael_cover_b')).toEqual(['−1 Block']);
    expect(bad('kael_bastion_a')).toEqual(['−1 Block für alle']);
    expect(bad('veyr_fragment_a')).toEqual(['−1 Schaden']);
    expect(bad('veyr_redirect_b')).toEqual(['Entfällt: Umlenken auf den stärksten Block', '+2 Energie']);
  });
  test('jede der 224 Verbesserungen verbessert etwas, Nachteile haben nur diese', () => {
    expect(upgrades).toHaveLength(224);
    for (const u of upgrades) expect(good(u.id).length, u.id).toBeGreaterThan(0);
    expect(upgrades.filter((u) => bad(u.id).length).map((u) => u.id).sort()).toEqual(['jarek_salve_b', 'jarek_streu_b', 'kael_bastion_a', 'kael_cover_b', 'neris_druck_b', 'neris_kond_b', 'neris_ventil_b', 'orven_rad_b', 'veyr_fragment_a', 'veyr_redirect_b']);
  });
  test('jeder Punkt bleibt kurz genug für eine Karte, auch beim Tausch', () => {
    const swaps = alternatives.flatMap((a) => [skillChanges(skillById[a.replaces]!, skillById[a.id]!), skillChanges(skillById[a.id]!, skillById[a.replaces]!)]).flat();
    for (const c of [...upgrades.flatMap((u) => changes(u.id)), ...swaps]) expect(c.text.length, c.text).toBeLessThanOrEqual(46);
    expect(swaps.map((c) => c.text)).toContain('+2 Runden Pause');
  });
  test('gleiche Fähigkeit, keine Änderung', () => {
    for (const s of Object.values(skillById)) expect(skillChanges(s, s)).toEqual([]);
  });
  test('rückwärts gelesen wird aus jedem Vorteil ein Nachteil', () => {
    for (const u of upgrades) {
      const a = resolveSkill(u.skillId, {})!, b = resolveSkill(u.skillId, { [u.skillId]: u.variant })!;
      const there = skillChanges(a, b), back = skillChanges(b, a);
      expect(back.filter((c) => !c.good).length, u.id).toBe(there.filter((c) => c.good).length);
      expect(back.filter((c) => c.good).length, u.id).toBe(there.filter((c) => !c.good).length);
    }
  });
  test('ohne Pause steht das ausdrücklich da, außer die Einsätze sind begrenzt', () => {
    expect(skillMeta(skillById['nyra_cut']!)).toBe('1 Energie · jede Runde');
    expect(skillMeta(skillById['kael_cover']!)).toBe('1 Energie · 1 Runde Pause');
    const free = { ...skillById['nyra_cut']!, maxUsesPerBattle: 1 };
    expect(skillMeta(free)).toBe('1 Energie · 1× je Kampf');
  });
  test('beim Tausch sind beide Fähigkeiten vollständig beschrieben', () => {
    for (const a of alternatives) for (const id of [a.id, a.replaces]) expect(describeSkill(resolveSkill(id, {})!).length, id).toBeGreaterThan(5);
  });
});

describe('Nur wirksame Verbesserungen lassen sich nehmen', () => {
  const reward = (more: Partial<R.RunState>, boons: R.Boon[]): R.RunState => ({ ...R.newRun({ seed: 'besitz' }), screen: 'reward', reward: { title: 'Sieg', water: 0, boons, relics: [], boonTaken: false, relicTaken: false, boss: false }, ...more });
  test('eine schon genommene Verbesserung verbraucht die Beute nicht noch einmal, auch nach dem Laden', () => {
    const r = reward({ upgrades: { kael_cover: 'a' } }, [{ kind: 'upgrade', id: 'kael_cover_a' }, { kind: 'upgrade', id: 'nyra_cut_a' }]);
    for (const x of [r, loadRun(serializeRun(r))!]) {
      expect(R.canUpgrade(x, 'kael_cover_a')).toBe(false);
      expect(R.takeBoon(x, 0)).toBe(x);
      expect(R.takeBoon(x, 1).upgrades).toEqual({ kael_cover: 'a', nyra_cut: 'a' });
    }
  });
  test('auch die andere Variante überschreibt die eigene nicht, im Markt fließt kein Wasser', () => {
    const r: R.RunState = { ...R.newRun({ seed: 'besitz' }), screen: 'shop', water: 200, upgrades: { kael_cover: 'b' }, shop: [{ kind: 'upgrade', id: 'kael_cover_a', price: 45, sold: false }] };
    expect(R.buy(r, 0)).toBe(r);
  });
});

describe('Neu auslegen kostet nur bei wirklich neuer Beute', () => {
  test('liegt am Ende dasselbe da, bleibt das Wasser', () => {
    const base = R.newRun({ seed: 'auslegen' }), rest = upgrades.filter((u) => u.variant === 'a' && u.skillId !== 'nyra_cut').map((u) => [u.skillId, 'a'] as const);
    const r: R.RunState = { ...base, screen: 'reward', water: 100, upgrades: Object.fromEntries(rest), reward: { title: 'Sieg', water: 0, boons: [{ kind: 'upgrade', id: 'nyra_cut_a' }], relics: [], boonTaken: false, relicTaken: false, boss: false } };
    let same = 0;
    for (let rng = 1; rng <= 30000; rng++) {
      const a = R.reroll({ ...r, rng });
      if (JSON.stringify(a.reward!.boons) !== JSON.stringify(r.reward!.boons)) continue;
      same++;
      expect(a.water).toBe(100);
    }
    expect(same).toBeGreaterThan(0);
    // 30.000 Versuche brauchen auf einem beschäftigten Rechner länger als die üblichen fünf Sekunden.
  }, 20_000);
});

describe('Bilder der elf neuen Gegner', () => {
  const own = manifest as Record<string, unknown>, fresh = ['hafenbastion', 'nebelschleuser', 'siegelwache', 'samenhueterin', 'duenenlaeufer', 'salzsammler', 'sandglasmotte', 'musterleser', 'druckmeister', 'vollstreckerin', 'relaiswaechter'];
  test('jeder hat sein eigenes Bild', () => {
    for (const id of fresh) expect(own[`enemy/${id}/idle-01`], id).toBeTruthy();
  });
  test('ohne illustrierte Figuren bleibt ein gezeichneter Umriss', () => {
    for (const e of enemies) expect(silhouetteId(e.id), e.name).not.toBeNull();
    for (const id of fresh) expect(silhouetteId(id), id).toBe(enemyById[id]!.look);
    expect(silhouetteId('hafenbastion')).toBe(enemyById['hafenbastion']!.look);
    expect(silhouetteId('pikenier')).toBe('pikenier');
  });
});
