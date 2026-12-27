import { describe, expect, test } from 'vitest';
import { alive, burstOf, endRound, forecast, previewAction, sluiceInfo, openSluice, woundsHeld } from '../src/core/battle';
import type { BattleConfig } from '../src/core/battle';
import type { BattleEvent, BattleState, EnemyUnit, Intent } from '../src/core/types';
import { enemies, enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { assetUrl } from '../src/ui/art';
import { bookEntry, glossary, intentSentence, statusInfo } from '../src/ui/text';
import { icon } from '../src/ui/art/icons';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import { bestRound } from '../scripts/bot';
import { act, battle } from './util';

const boss = (ids: string | string[], over: Partial<BattleConfig> = {}) => battle([ids].flat().map((id) => enemyById[id]!), over);
const heal = (s: BattleState) => { s.heroes.forEach((h) => { h.hp = h.maxHp; h.wound = 0; }); return s; };
const next = (s: BattleState) => endRound(s).state;
/** Eine Runde, in der niemand etwas verliert. */
const shut = (s: BattleState) => { s.heroes.forEach((h) => { h.block = 999; }); return heal(next(s)); };
const foe = (s: BattleState, uid = 'e0') => s.enemies.find((e) => e.uid === uid)!;
const hero = (s: BattleState, id: string) => s.heroes.find((h) => h.uid === id)!;
const until = (s: BattleState, ok: (e: EnemyUnit) => boolean, step = shut) => { for (let i = 0; i < 30 && !ok(foe(s)); i++) s = step(s); expect(ok(foe(s))).toBe(true); return s; };
const has = (ev: BattleEvent[], type: BattleEvent['type']) => ev.some((e) => e.type === type);
const dmg = (it: Intent | null) => (it && 'damage' in it ? it.damage : undefined);
const weak = (s: BattleState, hp: number, uid = 'e0') => { foe(s, uid).hp = hp; foe(s, uid).block = 0; return s; };
/** Speichert den Kampf als Teil eines Runs und lädt ihn wieder. */
const reload = (s: BattleState) => {
  const r: R.RunState = { ...R.newRun({ seed: 'p27', team: s.heroes.map((h) => h.defId) } as never), screen: 'battle', battleTier: 'boss', battle: s };
  expect(loadRun(serializeRun(r))?.battle).toEqual(s);
};

describe('Schildkommandant: Siegel', () => {
  const sealed = () => until(boss('schildkommandant'), (e) => e.intent?.kind === 'attack' && !!e.intent.seal);
  test('stellt beim Ankündigen den Block auf und schlägt zu, wenn er hält', () => {
    const s = sealed();
    expect(foe(s)).toMatchObject({ block: 14, intent: { kind: 'attack', damage: 18, seal: true } });
    expect(next(s).stats.hpLost).toBeGreaterThan(s.stats.hpLost);
  });
  test('ein gebrochenes Siegel nimmt den Konter und öffnet einen Riss für genau den nächsten Treffer', () => {
    const s = sealed();
    foe(s).block = 3;
    const cut = act(s, 'nyra_cut', 'e0'), e = foe(cut.state), lost = foe(s).hp - e.hp;
    expect(e).toMatchObject({ block: 0, cracked: s.round, intent: { kind: 'rest', broken: true } });
    const plain = structuredClone(cut.state);
    delete foe(plain).cracked;
    const skill = 'veyr_fragment';
    const after = act(cut.state, skill, 'e0').state, without = act(plain, skill, 'e0').state;
    expect(foe(without).hp - foe(after).hp).toBe(6);
    expect(foe(after).cracked).toBeUndefined();
    expect(lost).toBeGreaterThan(0);
    expect(foe(next(cut.state)).cracked).toBeUndefined();
    reload(cut.state);
  });
  test('Vorschau und Ausführung sind dieselbe Rechnung', () => {
    const s = sealed();
    foe(s).block = 3;
    expect(previewAction(s, { actorId: 'nyra', skillId: 'nyra_cut', targetId: 'e0' }).after).toEqual(act(s, 'nyra_cut', 'e0').state);
  });
});

describe('Gezeitenrichter: Pegel', () => {
  const tide = () => boss('gezeitenrichter');
  test('steigt durch verlorene LP und durch Block, der stehen bleibt, je Runde höchstens um eins', () => {
    let s = heal(next(tide()));
    expect(foe(s).gauge).toBe(1);
    s = shut(s);
    expect([foe(s).dam, foe(s).gauge]).toEqual([true, 1]);
    const open = structuredClone(s);
    foe(open).block = 0;
    expect(foe(shut(open)).gauge).toBe(1);
    expect(foe(shut(structuredClone(s))).gauge).toBe(2);
    expect(foe(heal(next(structuredClone(s)))).gauge).toBe(2);
  });
  test('zählt zwei Schaden je Stufe auf die Welle und ist danach leer', () => {
    let s = tide();
    while (foe(s).intent!.kind !== 'charge') s = heal(next(s));
    expect(foe(s).gauge).toBe(2);
    expect(sluiceInfo(s)).toMatchObject({ from: 18, to: 15 });
    reload(s);
    const hit = next(s);
    expect([dmg(foe(hit).intent), foe(hit).gauge]).toEqual([18, undefined]);
    expect(dmg(foe(next(openSluice(s).state)).intent)).toBe(15);
  });
  test('ein Abbruch leert ihn', () => {
    let s = tide();
    while (foe(s).intent!.kind !== 'charge') s = heal(next(s));
    foe(s).block = 0;
    foe(s).lostThisRound = 19;
    expect(foe(act(s, 'nyra_cut', 'e0').state).gauge).toBeUndefined();
  });
});

describe('Gezeitenbrüter: zweite Brut', () => {
  test('ruft ab der Hälfte einmal zwei neue, aber nur ohne lebende Brut', () => {
    const s = boss('brutmeister');
    alive(s.enemies).filter((e) => e.caller).forEach((e) => { e.hp = 0; e.intent = null; });
    weak(s, Math.floor(foe(s).maxHp / 2));
    const call = shut(s);
    expect(foe(call)).toMatchObject({ calls: 1, intent: { kind: 'multiply', count: 2, fresh: true } });
    reload(call);
    const here = shut(call);
    expect(alive(here.enemies).filter((e) => e.caller)).toHaveLength(2);
    here.enemies.filter((e) => e.caller).forEach((e) => { e.hp = 0; e.intent = null; });
    let later = here;
    for (let i = 0; i < 8; i++) { later = shut(later); expect(alive(later.enemies).filter((e) => e.caller)).toHaveLength(0); }
  });
  test('lebt noch Brut, ist die Gelegenheit vorbei', () => {
    const s = weak(boss('brutmeister'), 20), n = shut(s);
    expect(foe(n).calls).toBe(1);
    expect(foe(n).intent).not.toMatchObject({ fresh: true });
  });
});

describe('Wüstenschatten: ein Takt', () => {
  const pair = () => boss(['wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue']);
  const loading = (s: BattleState) => alive(s.enemies).filter((e) => e.intent?.kind === 'charge').length;
  test('nie laden beide zugleich, auch nicht nach einem Abbruch', () => {
    for (const cut of [false, true]) {
      let s = pair(), seen = 0;
      for (let i = 0; i < 18; i++) {
        expect(loading(s)).toBeLessThan(2);
        seen += loading(s);
        const e = s.enemies.find((x) => x.intent?.kind === 'charge');
        if (cut && e) { e.block = 0; e.lostThisRound = 30; s = act(s, 'nyra_cut', e.uid).state; expect(s.enemies.find((x) => x.uid === e.uid)!.pause).toBe(true); reload(s); }
        s = shut(s);
      }
      expect(seen).toBeGreaterThan(4);
    }
  });
  test('unter der Hälfte ihrer LP bricht die nächste Ladung erst zwei später', () => {
    const s = until(pair(), (e) => e.intent?.kind === 'charge');
    expect(foe(s).intent).toMatchObject({ threshold: 16 });
    const low = pair();
    foe(low).hp = 10;
    expect(foe(until(low, (e) => e.intent?.kind === 'charge')).intent).toMatchObject({ threshold: 18 });
  });
  test('fällt die Partnerin während der Ladung, kommt der Schlag, dann genau eine Pause, dann das neue Muster', () => {
    let s = until(pair(), (e) => e.intent?.kind === 'charge');
    weak(s, 1, 'e1');
    s = act(s, 'nyra_cut', 'e1').state;
    expect(foe(s).intent!.kind).toBe('charge');
    const seen = [];
    for (let i = 0; i < 4; i++) { s = shut(s); seen.push(foe(s).intent!.kind); }
    expect(seen).toEqual(['sweep', 'rest', 'sweep', 'attack']);
  });
});

describe('Stimmweberin: die kräftigste Stimme', () => {
  test('nimmt, wer die meisten LP hat', () => {
    const s = boss('stimmweberin');
    s.stats.energyByHero = { veyr: 9 };
    s.heroes.forEach((h) => { h.hp = 20; });
    hero(s, 'nyra').hp = 30;
    expect(foe(next(s)).intent).toMatchObject({ kind: 'hypnosis', targetId: 'nyra' });
  });
  test('in der zweiten Hälfte nie zweimal nacheinander denselben', () => {
    let s = weak(boss('stimmweberin'), 60);
    const seen: string[] = [];
    for (let i = 0; i < 14; i++) { const it = foe(s).intent!; if (it.kind === 'hypnosis') seen.push(it.targetId); if (i === 2) reload(s); s = shut(s); }
    expect(seen.length).toBeGreaterThan(2);
    seen.slice(1).forEach((id, i) => expect(id).not.toBe(seen[i]));
  });
});

describe('Glasstachel: Wundbruch', () => {
  const loading = () => until(boss('glasstachel'), (e) => e.intent?.kind === 'charge');
  test('Wunden ruhen, solange er lädt und bricht', () => {
    const s = loading();
    hero(s, 'kael').wound = 3;
    expect(woundsHeld(s)).toBe(true);
    s.heroes.forEach((h) => { h.block = 99; });
    const n = next(s);
    expect([hero(n, 'kael').wound, n.stats.hpLost]).toEqual([3, s.stats.hpLost]);
  });
  test('macht zwei Schaden je Runde Wunde, höchstens sechs, und nimmt sie mit, auch durch vollen Block', () => {
    let s = loading();
    hero(s, 'kael').wound = 2;
    s.heroes.forEach((h) => { h.block = 99; });
    s = next(s);
    s.heroes.forEach((h) => { h.block = 0; });
    hero(s, 'nyra').wound = 4;
    hero(s, 'nyra').block = 99;
    expect([burstOf(hero(s, 'kael')), burstOf(hero(s, 'nyra')), burstOf(hero(s, 'sera'))]).toEqual([4, 6, 0]);
    expect([forecast(s)['kael']!.loss, forecast(s)['sera']!.loss]).toEqual([12, 8]);
    const n = next(s);
    expect(n.heroes.map((h) => h.wound)).toEqual([0, 0, 0, 0]);
    expect(hero(s, 'kael').hp - hero(n, 'kael').hp).toBe(12);
  });
  test('nach einem Abbruch tickt die Wunde ganz normal', () => {
    const s = loading();
    hero(s, 'kael').wound = 2;
    weak(s, foe(s).hp).enemies[0]!.lostThisRound = 30;
    const cut = act(s, 'nyra_cut', 'e0').state;
    expect(woundsHeld(cut)).toBe(false);
    expect(hero(cut, 'kael').hp - hero(next(cut), 'kael').hp).toBe(2);
  });
});

describe('Direktor: Befehl', () => {
  const lone = () => {
    let s = boss(['klammer', 'direktor']);
    const uid = s.enemies.find((e) => e.defId === 'direktor')!.uid;
    s = act(s, 'nyra_cut', uid).state;
    for (let i = 0; i < 12 && foe(s, uid).intent!.kind !== 'command'; i++) s = shut(s);
    return { s, uid };
  };
  test('stärkt alle Gegner einmal, wenn ihr die genannte Fähigkeit einsetzt', () => {
    const { s, uid } = lone(), it = foe(s, uid).intent as Extract<Intent, { kind: 'command' }>;
    expect(it.kind).toBe('command');
    const before = alive(s.enemies).map((e) => [e.strength, e.block]);
    s.energy = 9;
    const target = it.skillId === 'nyra_cut' ? uid : undefined;
    expect(target).toBe(uid);
    const other = act(s, 'veyr_fragment', uid);
    expect(has(other.events, 'commanded')).toBe(false);
    const r = act(s, it.skillId, target);
    expect(has(r.events, 'commanded')).toBe(true);
    alive(r.state.enemies).forEach((e, i) => expect(e.strength).toBe(before[i]![0]! + 1));
    expect(foe(r.state, uid).intent!.kind).toBe('rest');
    reload(s);
  });
  test('ignoriert ihr ihn, passiert nichts', () => {
    const { s, uid } = lone(), n = shut(s);
    expect(foe(n, uid).strength).toBe(foe(s, uid).strength);
  });
});

describe('Eisenphönix: zwei Kerne', () => {
  const nested = () => { const s = act(weak(boss('eisenphoenix'), 1), 'nyra_cut', 'e0').state; return { fallen: s, s: shut(s) }; };
  const core = (s: BattleState, id: string) => s.enemies.find((e) => e.defId === `glutkern_${id}`)!;
  test('kommen erst in der Runde nach dem Fall, der Kraftkern zuerst', () => {
    const { fallen, s } = nested();
    expect(fallen.enemies).toHaveLength(1);
    expect(foe(fallen).cores).toBe('due');
    reload(fallen);
    expect(s.enemies.slice(1).map((e) => [e.defId, e.hp, e.intent])).toEqual([['glutkern_kraft', 16, { kind: 'rest', aura: 'power' }], ['glutkern_schild', 6, { kind: 'rest', aura: 'shield' }]]);
    expect(foe(s)).toMatchObject({ strength: 3, block: 6, intent: { kind: 'sweep', damage: 17 } });
    reload(s);
  });
  test('fällt der Schildkern, bleibt die Kraft und wächst um eins', () => {
    const { s } = nested(), r = act(weak(s, 1, core(s, 'schild').uid), 'nyra_cut', core(s, 'schild').uid);
    expect(r.events.find((e) => e.type === 'fused')).toMatchObject({ actorId: 'e0', core: 'power' });
    expect(alive(r.state.enemies).map((e) => e.uid)).toEqual(['e0']);
    expect(foe(r.state)).toMatchObject({ fused: 'power', strength: 4 });
    expect(r.events.filter((e) => e.type === 'defeated')).toHaveLength(1);
    reload(r.state);
    const n = shut(shut(r.state));
    expect(foe(n).block).not.toBe(6);
  });
  test('fällt der Kraftkern, sinkt der Schaden sofort und der Schild bleibt', () => {
    const { s } = nested(), r = act(weak(s, 1, core(s, 'kraft').uid), 'nyra_cut', core(s, 'kraft').uid);
    expect(foe(r.state)).toMatchObject({ fused: 'shield', strength: 0, intent: { kind: 'sweep', damage: 14 } });
    const n = shut(r.state);
    expect(foe(n)).toMatchObject({ block: 6, intent: { kind: 'attack', damage: 28 } });
  });
  test('stehen beide kurz vor dem Ende, verschmilzt nur einer', () => {
    const { s } = nested();
    weak(s, 1, core(s, 'kraft').uid); weak(s, 1, core(s, 'schild').uid);
    const one = act(s, 'nyra_cut', core(s, 'kraft').uid);
    expect(one.events.filter((e) => e.type === 'fused')).toHaveLength(1);
  });
  test('mit dem Boss verschwinden die Kerne, der Kampf ist gewonnen', () => {
    const { s } = nested(), r = act(weak(s, 1), 'nyra_cut', 'e0').state;
    expect([r.phase, alive(r.enemies).length]).toEqual(['won', 0]);
  });
  test('ihre LP bleiben auf jedem Grad gleich', () => {
    expect(R.scaleEnemy('eisenphoenix', 5).rebirth!.cores!.map((c) => c.maxHp)).toEqual([16, 6]);
  });
});

describe('Druckorakel: Druck', () => {
  test('steigt nur, wenn die Welle drei Helden LP kostet', () => {
    const s = boss('druckorakel');
    expect(foe(next(s)).gauge).toBe(1);
    const two = boss('druckorakel');
    two.heroes.slice(0, 2).forEach((h) => { h.block = 99; });
    expect(foe(next(two)).gauge).toBeUndefined();
  });
  test('geht mit zwei Schaden je Stufe in die Entladung', () => {
    const full = until(boss('druckorakel'), (e) => e.intent?.kind === 'charge', (s) => heal(next(s)));
    expect(foe(full).gauge).toBe(3);
    expect(dmg(foe(next(full)).intent)).toBe(16);
    const calm = until(boss('druckorakel'), (e) => e.intent?.kind === 'charge');
    expect(dmg(foe(next(calm)).intent)).toBe(10);
  });
});

describe('Alle Bosse', () => {
  const groups = worlds.flatMap((w) => w.encounters.boss);
  test('haben Bild, eigene Arena und verraten im Handbuch nichts', () => {
    for (const id of groups.flat()) expect(bookEntry(enemyById[id]!)).toBeNull();
    for (const id of ['schildkommandant', 'brutmeister', 'stimmweberin', 'glasstachel', 'eisenphoenix', 'druckorakel']) expect(assetUrl(`boss/${id}/arena`), id).toBeTruthy();
    for (const id of ['glutkern_kraft', 'glutkern_schild']) expect(assetUrl(`enemy/${id}/idle-01`), id).toBeTruthy();
    for (const id of ['gauge', 'cracked', 'power', 'shield', 'held']) { expect(statusInfo[id]!.secret).toBe(true); expect(icon(id)).toContain('<svg'); }
    expect(JSON.stringify(glossary())).not.toMatch(/Pegel|Kraftkern|Riss/);
    expect(icon('command')).toContain('<svg');
  });
  test('jede Absicht hat einen Satz, und jeder Kampf übersteht das Speichern in jeder Runde', () => {
    for (const ids of groups) {
      let s = boss(ids);
      for (let i = 0; i < 25 && s.phase === 'player'; i++) {
        for (const e of alive(s.enemies)) expect(intentSentence(s, e.intent!), `${e.defId} ${e.intent!.kind}`).not.toMatch(/undefined|NaN/);
        reload(s);
        s = bestRound(s, 1).end;
      }
    }
  });
  test('ein alter Kampf behält seine gespeicherten Regeln', () => {
    const { gauge: _g, ...old } = enemyById['gezeitenrichter']!;
    let s = battle([{ ...old, script: [{ kind: 'attack', damage: 20 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 14, heavy: true }] }]);
    reload(s);
    s = next(next(s));
    expect([dmg(foe(s).intent), foe(s).gauge]).toEqual([14, undefined]);
  });
  test('ab Grad 3 der Expedition schlagen die Bosse in Mareen härter zu, sonst nicht', () => {
    const first = (difficulty: number, mode: 'kurz' | 'expedition', act = 0, id = 'schildkommandant') => {
      const r = { ...R.newRun({ seed: 'x', mode, difficulty }), act, bossEncounter: [id] };
      if (act) r.map = R.expeditionMap(r.seed, act);
      return (R.enterNode({ ...r, screen: 'map', pos: r.map.nodes.find((n) => n.next.includes('boss'))!.id }, 'boss').battle!.defs['e0']!.script[0] as { damage: number }).damage;
    };
    const plain = 19 + R.expeditionFoes[0]!.boss.damage;
    expect(first(2, 'expedition')).toBe(plain);
    expect(first(3, 'expedition')).toBe(Math.round((plain + 1) * R.firstBoss.damage));
    expect(first(3, 'kurz')).toBe(20);
    expect(first(3, 'expedition', 1, 'stimmweberin')).toBe(21 + R.expeditionFoes[1]!.boss.damage + 1);
  });
  test('kein Gegner kennt Regeln, die nur zur Hälfte gesetzt sind', () => {
    for (const d of enemies) {
      const all = [...d.script, ...(d.script2 ?? []), ...(d.scriptAlone ?? [])];
      if (d.gauge === 'wave') expect(all.some((m) => m.kind === 'sweep' && m.builds)).toBe(true);
      if (d.hardens || d.paired) expect(d.scriptAlone, d.id).toBeDefined();
    }
  });
});
