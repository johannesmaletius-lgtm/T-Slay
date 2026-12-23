import { describe, expect, test } from 'vitest';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';

const same = (r: R.RunState) => expect(loadRun(serializeRun(r))).toEqual(r);
const fresh = (more: Partial<R.RunState> = {}): R.RunState => ({ ...R.newRun({ seed: 'tausch', mode: 'expedition' }), ...more });
const learn = (r: R.RunState, id: string) => { const n = R.relearn({ ...r, screen: 'learn', restUsed: [] }, id); same(n); return n; };
const kael = (r: R.RunState) => R.skillsOfHero(r, 'kael').map((s) => s.id);
const reward = (boons: R.Boon[], more: Partial<R.RunState> = {}, w: Partial<R.Reward> = {}): R.RunState => fresh({ ...more, screen: 'reward', reward: { title: 'Test', water: 0, boons, relics: [], boonTaken: false, relicTaken: false, boss: false, ...w } });

describe('Ein Platz, sieben Möglichkeiten', () => {
  test('A, dann B, dann C, dann zurück: im Platz liegt immer genau eine Technik', () => {
    let r = learn(fresh(), 'kael_standhalten');
    expect(kael(r)).toEqual(['kael_breach', 'kael_standhalten', 'kael_bastion']);
    r = learn(r, 'kael_schulter');
    expect(r.learned).toEqual(['kael_schulter']);
    r = learn(r, 'kael_schildtausch');
    expect(kael(r)).toEqual(['kael_breach', 'kael_schildtausch', 'kael_bastion']);
    r = learn(r, 'kael_schildtausch');
    expect(r.learned).toEqual([]);
    expect(kael(r)).toEqual(['kael_breach', 'kael_cover', 'kael_bastion']);
  });
  test('andere Plätze und Helden bleiben unberührt', () => {
    let r = learn(learn(learn(fresh(), 'kael_ankerkreis'), 'nyra_windruf'), 'kael_schulter');
    r = learn(r, 'kael_standhalten');
    expect([...r.learned!].sort()).toEqual(['kael_ankerkreis', 'kael_standhalten', 'nyra_windruf']);
  });
  test('nur Verbesserung und Gravur der abgelegten Technik gehen verloren', () => {
    const r = learn({ ...learn(fresh(), 'kael_standhalten'), upgrades: { kael_standhalten: 'a', nyra_flurry: 'a' }, mods: { kael_standhalten: 'rand', sera_pulse: 'leicht' } }, 'kael_schulter');
    expect(r.upgrades).toEqual({ nyra_flurry: 'a' });
    expect(r.mods).toEqual({ sera_pulse: 'leicht' });
  });
  test('die Vorschau nennt, was wirklich im Platz liegt', () => {
    const r = learn(fresh(), 'kael_standhalten');
    expect(R.swapPreview(r, 'kael_schulter')).toEqual({ off: 'kael_standhalten', on: 'kael_schulter', back: false });
    expect(R.swapPreview(r, 'kael_standhalten')).toEqual({ off: 'kael_standhalten', on: 'kael_cover', back: true });
    expect(R.swapPreview(r, 'talia_balsam')).toBeNull();
    expect(R.swapPreview(r, 'quatsch')).toBeNull();
  });
});

describe('Beute und Markt nach einem Tausch', () => {
  test('angeboten wird nur, was nicht schon ausgerüstet ist', () => {
    const r = learn(fresh(), 'kael_schulter');
    expect(R.learnable(r)).toHaveLength(27);
    expect(R.learnable(r)).not.toContain('kael_schulter');
    expect(R.learnable(r)).toContain('kael_standhalten');
  });
  test('Ausgerüstetes, Fremdes und Unbekanntes kostet nichts und ändert nichts', () => {
    const boon = reward([{ kind: 'skill', id: 'kael_schulter' }, { kind: 'skill', id: 'talia_balsam' }], { learned: ['kael_schulter'] });
    expect(R.takeBoon(boon, 0)).toBe(boon);
    expect(R.takeBoon(boon, 1)).toBe(boon);
    const shop = fresh({ screen: 'shop', water: 150, learned: ['kael_schulter'], shop: [{ kind: 'skill', id: 'kael_schulter', sold: false, price: 50 }, { kind: 'skill', id: 'kael_schildtausch', sold: false, price: 50 }] });
    expect(R.buy(shop, 0)).toBe(shop);
    const n = R.buy(shop, 1);
    expect(n).toMatchObject({ water: 100, learned: ['kael_schildtausch'] });
    same(n);
    // Was vor dem Kauf im Platz lag, wäre jetzt wieder zu haben.
    expect(R.buy(n, 0)).toMatchObject({ water: 50, learned: ['kael_schulter'] });
  });
});

describe('Gravuren nur, wo sie wirken', () => {
  test('abgelegt, schon graviert oder ohne Wirkung wird abgelehnt', () => {
    const r = fresh({ learned: ['kael_schulter'], mods: { nyra_cut: 'rand' } });
    expect(R.canEngrave(r, { skillId: 'kael_cover', mod: 'rand' })).toBe(false);
    expect(R.canEngrave(r, { skillId: 'nyra_cut', mod: 'leicht' })).toBe(false);
    expect(R.canEngrave(r, { skillId: 'kael_schulter', mod: 'quatsch' })).toBe(false);
    // Nachhall auf einer Technik, die nur einmal je Kampf geht, täte nichts.
    expect(R.canEngrave(r, { skillId: 'sera_reserve', mod: 'nachhall' })).toBe(false);
    expect(R.canEngrave(r, { skillId: 'sera_reserve', mod: 'leicht' })).toBe(true);
    expect(R.canEngrave(r, { skillId: 'kael_schulter', mod: 'nachhall' })).toBe(true);
  });
  test('Beute und Nebenaufgabe halten sich daran', () => {
    const stale = { skillId: 'kael_cover', mod: 'rand' }, good = { skillId: 'kael_schulter', mod: 'rand' };
    const r = reward([], { learned: ['kael_schulter'] }, { mods: [stale, good] });
    expect(R.takeMod(r, 0)).toBe(r);
    const n = R.takeMod(r, 1);
    expect(n.mods).toEqual({ kael_schulter: 'rand' });
    const again = reward([{ kind: 'mod', ...good }], { learned: ['kael_schulter'], mods: { kael_schulter: 'leicht' } });
    expect(R.takeBoon(again, 0)).toBe(again);
  });
});
