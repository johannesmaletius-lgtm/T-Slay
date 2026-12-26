import { describe, expect, test } from 'vitest';
import manifest from '../src/content/asset-manifest.json';
import { altById, alternatives } from '../src/content/alternatives';
import { factionId } from '../src/content/factions';
import { heroById, heroes, loadout, ownerOf, skillById } from '../src/content/heroes';
import { upgradeById, upgrades } from '../src/content/upgrades';
import { createBattle, endRound, legalTargets, previewAction, resolveSkill, useSkill } from '../src/core/battle';
import type { BattleState, EnemyDef } from '../src/core/types';
import { icon } from '../src/ui/art/icons';
import { describeSkill, skillChanges } from '../src/ui/text';

const ids = heroes.map((h) => h.id);
const foes: EnemyDef[] = [
  { id: 'probe1', name: 'Probe 1', maxHp: 1000, startBlock: 6, tier: 'normal', script: [{ kind: 'attack', damage: 15, rider: 'wound' }], line: '' },
  { id: 'probe2', name: 'Probe 2', maxHp: 1000, startBlock: 1, tier: 'normal', script: [{ kind: 'sweep', damage: 11, rider: 'jam' }], line: '' },
];
const fight = (team: string[], learned: string[] = [], upgraded: Record<string, 'a' | 'b'> = {}): BattleState => createBattle({ seed: 321, team, enemies: foes, learned, upgrades: upgraded }).state;
const withOwner = (skillId: string) => { const owner = ownerOf[skillId]!; return [owner, ...ids.filter((x) => x !== owner).slice(0, 3)]; };
const play = (s: BattleState, skillId: string, targetId: string) => { const r = useSkill(s, { actorId: ownerOf[skillId]!, skillId, targetId }); if (!r.ok) throw new Error(`${skillId}: ${r.reason}`); return r; };
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;

describe('Zwölf Helden, 112 Techniken', () => {
  test('je Held drei Starttechniken und eigene zum Umlernen', () => {
    expect(ids).toEqual(['kael', 'nyra', 'veyr', 'sera', 'ilyan', 'rask', 'talia', 'zahir', 'orven', 'jarek', 'miren', 'neris']);
    for (const h of heroes) {
      expect(h.skills, h.id).toHaveLength(3);
      const own = alternatives.filter((a) => a.hero === h.id);
      expect(own, h.id).toHaveLength(({kael:8,nyra:9,veyr:8,sera:9,ilyan:7,rask:7,talia:8,zahir:8,orven:3,jarek:3,miren:3,neris:3} as Record<string,number>)[h.id]!);
      // Jeder Platz hat eine Wahl, sonst wäre er für immer gleich.
      expect(new Set(own.map((a) => a.replaces)), h.id).toEqual(new Set(h.skills.map((s) => s.id)));
    }
    expect(Object.keys(skillById)).toHaveLength(112);
    expect(upgrades).toHaveLength(224);
    expect(new Set(upgrades.map((u) => u.id)).size).toBe(224);
    expect(new Set(Object.values(skillById).map((s) => s.name)).size).toBe(112);
  });
  test('jede Technik nennt ihren Helden und hat zwei Verbesserungen', () => {
    for (const id of Object.keys(skillById)) {
      expect(id.startsWith(`${ownerOf[id]}_`), id).toBe(true);
      expect(upgradeById[`${id}_a`] && upgradeById[`${id}_b`], id).toBeTruthy();
    }
  });
  test('die vier ersten behalten ihre Werte', () => {
    expect(['kael', 'nyra', 'veyr', 'sera'].map((id) => heroById[id]!.maxHp)).toEqual([38, 28, 25, 30]);
    expect(alternatives.slice(0, 4).map((a) => a.id)).toEqual(['kael_standhalten', 'nyra_sandlaeuferin', 'veyr_vorahnung', 'sera_kondensat']);
  });
  test('Bild, Porträt, Fraktion und ein eigenes Zeichen für jede Technik', () => {
    for (const id of ids) for (const part of ['idle-01', 'portrait']) expect(manifest).toHaveProperty([`hero/${id}/${part}`]);
    expect(ids.map((id) => factionId(id))).toEqual(['collas', 'drakaren', 'mutanten', 'drakaren', 'collas', 'varr', 'kraeuterfrauen', 'ozai', 'collas', 'varr', 'wildnis', 'drakaren']);
    for (const id of Object.keys(skillById)) expect(icon(id), id).not.toBe(icon('unbekannt'));
  });
  test('alle 336 Fassungen lassen sich einsetzen, die Vorschau stimmt', () => {
    for (const id of Object.keys(skillById)) for (const variant of [null, 'a', 'b'] as const) {
      const learned = altById[id] ? [id] : [], s = fight(withOwner(id), learned, variant ? { [id]: variant } : {});
      expect(loadout(ownerOf[id]!, learned).map((x) => x.id)).toContain(id);
      s.heroes.forEach((h) => { h.hp = h.maxHp - 10; h.wound = 2; });
      if(id==="zahir_klonschlag"){s.heroes.find(h=>h.uid==="nyra")!.lastStrike={round:s.round,skillId:"nyra_cut",order:1};}
      const targets = legalTargets(s, id);
      expect(targets.length, id).toBeGreaterThan(0);
      for (const targetId of targets) {
        const a = { actorId: ownerOf[id]!, skillId: id, targetId }, r = useSkill(s, a);
        expect(r.ok, `${id} ${variant}`).toBe(true);
        expect(previewAction(s, a).after, id).toEqual(r.state);
        expect(endRound(r.state).state.heroes.every((h) => Number.isInteger(h.hp) && h.hp >= 0), id).toBe(true);
      }
    }
  });
  test('keine neue Verbesserung hat einen Nachteil, außer den bewusst anderen B-Fassungen aus P27', () => {
    const trade = ['orven_rad_b', 'jarek_salve_b', 'jarek_streu_b', 'neris_kond_b', 'neris_druck_b', 'neris_ventil_b'];
    for (const u of upgrades.slice(32).filter((x) => !trade.includes(x.id))) {
      const c = skillChanges(skillById[u.skillId]!, resolveSkill(u.skillId, { [u.skillId]: u.variant })!);
      expect(c.length, u.id).toBeGreaterThan(0);
      expect(c.filter((x) => !x.good), u.id).toEqual([]);
    }
  });
});

describe('Texte zu den neuen Techniken', () => {
  test('beim Konter steht, wer zurückschlägt', () => {
    expect(describeSkill(skillById['kael_standhalten']!)).toBe('6 Block. Bricht ein Angriff ihn, trifft Kael danach einmal mit +7.');
    expect(describeSkill(skillById['ilyan_schutzgewebe']!)).toBe('Verschiebt bis zu 4 eigenen Block auf einen anderen Helden. 5 Block. Nächste Runde noch einmal 2 Block.');
  });
  test('indirekter Schaden sagt, was mit der Marke passiert', () => {
    expect(describeSkill(skillById['rask_schlacke']!)).toBe('3 Schaden an allen Gegnern. Indirekt: Eine Marke wirkt nicht und bleibt. +1 Ätzung an allen Gegnern. Am Rundenende so viel LP-Verlust, dann eine Stufe weniger (maximal fünf).');
    // Und genau das tut er auch.
    const s = fight(['rask', 'nyra', 'zahir', 'talia']);
    s.enemies.forEach((e) => { e.marked = true; e.block = 0; });
    const r = play(s, 'rask_schlacke', 'e0');
    expect(r.state.enemies.map((e) => [e.maxHp - e.hp, e.marked])).toEqual([[3, true], [3, true]]);
  });
  test('eigener Block und Block für den Schwächsten werden unterschieden', () => {
    const c = (id: string, v: 'a' | 'b') => skillChanges(skillById[id]!, resolveSkill(id, { [id]: v })!).map((x) => x.text);
    expect(c('kael_schulter', 'b')).toEqual(['+2 eigener Block']);
    expect(c('veyr_abschirmung', 'a')).toEqual(['+2 Block für den Schwächsten']);
  });
  test('ein Tausch zwischen direkt und indirekt nennt beide Seiten', () => {
    const c = skillChanges(skillById['rask_aetzkeil']!, skillById['rask_nietenstoss']!);
    expect(c.filter((x) => x.good).map((x) => x.text)).toContain('Marke wirkt');
    expect(c.filter((x) => !x.good).map((x) => x.text)).toContain('Verbraucht die Marke');
  });
});

describe('Balance der vier Neuen', () => {
  test('der Schlackefächer kostet eine Energie, sonst kommt Rask gegen Gruppen nicht hinterher', () => {
    expect(skillById['rask_schlacke']!.cost).toBe(1);
    expect(play(fight(['rask', 'nyra', 'zahir', 'talia']), 'rask_schlacke', 'e0').state.energy).toBe(3);
  });
  test('Rasks indirekter Schaden wiegt auf, dass keine Marke ihn verstärkt', () => {
    const s = fight(['rask', 'nyra', 'zahir', 'talia']); s.enemies[0]!.block = 3;
    expect(play(s, 'rask_aetzkeil', 'e0').state.enemies[0]).toMatchObject({ hp: 996, block: 0 });
    expect(play(play(s, 'rask_aetzkeil', 'e0').state, 'rask_aetzspur', 'e0').state.enemies[0]).toMatchObject({ hp: 993, marked: true });
  });
  test('keine Alternative ist in allem schlechter als die Technik, die sie ersetzt', () => {
    const flat = (id: string) => Object.fromEntries(skillById[id]!.effects.flatMap((e) => Object.entries(e).filter(([, v]) => typeof v === 'number').map(([k, v]) => [`${e.type}/${'to' in e ? e.to : ''}/${k}`, v as number])));
    const kinds = (id: string) => JSON.stringify(skillById[id]!.effects.map((e) => ({ ...e, ...Object.fromEntries(Object.entries(e).filter(([, v]) => typeof v === 'number').map(([k]) => [k, 0])) })).map((e) => { const x: Record<string, unknown> = { ...e }; for (const k in x) if (x[k] === 0) delete x[k]; return x; }));
    const worse = alternatives.filter((a) => {
      const x = skillById[a.id]!, base = skillById[a.replaces]!, n = flat(a.id), o = flat(a.replaces);
      return kinds(a.id) === kinds(a.replaces) && x.cost >= base.cost && x.cooldown >= base.cooldown && (x.maxUsesPerBattle ?? 99) <= (base.maxUsesPerBattle ?? 99) && Object.keys(n).every((k) => n[k]! <= (o[k] ?? 0));
    });
    expect(worse.map((a) => a.id)).toEqual([]);
  });
});

describe('Zusammenspiel über Fraktionen hinweg', () => {
  test('Ätzspur markiert, Dünenschnitt nutzt die Marke, Eidklinge setzt nach', () => {
    let s = fight(['rask', 'nyra', 'zahir', 'talia']);
    s.enemies[0]!.block = 0;
    s = play(s, 'rask_aetzspur', 'e0').state;
    expect(s.enemies[0]!.marked).toBe(true);
    const cut = play(s, 'nyra_cut', 'e0');
    expect(cut.events).toContainEqual(expect.objectContaining({ type: 'damage', raw: 11, marked: true }));
    expect(play(cut.state, 'zahir_eidklinge', 'e0').events).toContainEqual(expect.objectContaining({ type: 'damage', raw: 8 }));
  });
  test('Deckung legt den Schild, Formation lenkt den Angriff dorthin', () => {
    let s = fight(['kael', 'ilyan', 'veyr', 'talia'], ['ilyan_formation']);
    s = play(play(s, 'kael_cover', 'talia').state, 'ilyan_formation', 'e0').state;
    expect(hero(s, 'talia').block).toBe(12);
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'attack', targetId: 'talia' });
  });
  test('Heilkranz und Klarwasser nehmen nacheinander beide Zustände', () => {
    let s = fight(['sera', 'talia', 'kael', 'nyra']);
    Object.assign(hero(s, 'nyra'), { hp: 18, wound: 2, jam: true });
    s = play(s, 'talia_heilkranz', 'nyra').state;
    expect(hero(s, 'nyra')).toMatchObject({ hp: 25, wound: 0, jam: true });
    expect(hero(play(s, 'sera_clean', 'nyra').state, 'nyra').jam).toBe(false);
  });
  test('Vorahnung gehört nur Veyr, das zeigt der Kampf auch nur bei Veyr an', () => {
    expect([...new Set(Object.values(skillById).filter((x) => x.effects.some((e) => e.type === 'foresee')).map((x) => ownerOf[x.id]))]).toEqual(['veyr']);
  });
});
