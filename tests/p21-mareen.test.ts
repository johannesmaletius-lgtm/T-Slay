import { describe, expect, test } from 'vitest';
import { alive, bonusOf, createBattle, endRound, forecast } from '../src/core/battle';
import { startTeam } from '../src/content/heroes';
import { enemyById } from '../src/content/enemies';
import { worlds } from '../src/content/worlds';
import { mareenNewEnemies, mareenNewFactions } from '../src/content/roster-mareen';
import type { BattleState } from '../src/core/types';
import { act } from './util';

const high = Object.fromEntries(startTeam.map(h => [h, 1000]));
const fight = (...ids: string[]) => createBattle({ seed: 42, team: startTeam, maxHp: high, enemies: ids.map(id => enemyById[id]!) }).state;
const next = (s: BattleState) => endRound(s).state;

describe('Mareen P21: reachable roles', () => {
  test('12 normale Gegner auch ohne H8; 5 benannte Eliten, keine Pseudoelite', () => {
    const w = worlds[0]!, x = w.expedition;
    const normal = new Set([...w.encounters.easy, ...w.encounters.normal, ...(x.early ?? []), ...x.mid, ...x.late].flat());
    const elite = new Set([...w.encounters.elite, ...x.elite].flat());
    expect([...normal].filter(id => enemyById[id]!.tier === 'normal')).toHaveLength(12);
    expect(elite.size).toBe(5);
    expect([...elite].every(id => enemyById[id]!.tier === 'elite')).toBe(true);
    expect(mareenNewEnemies.map(d => d.id)).toEqual(Object.keys(mareenNewFactions));
  });

  test('Kettenwart schützt Hafensender, dessen Partnerbonus fällt mit dem Wächter', () => {
    let s = fight('kettenwart', 'hafensender');
    expect(s.enemies[0]!.intent).toEqual({ kind: 'guard', amount: 8, targetId: 'e1' });
    expect(bonusOf(s, s.enemies[1]!)).toBe(4);
    s = next(s);
    expect(s.enemies[1]!.block).toBe(8);
    s = fight('kettenwart', 'hafensender');
    s.enemies[0]!.hp = 1; s.enemies[0]!.block = 0;
    s = act(s, 'nyra_cut', 'e0').state;
    expect(bonusOf(s, s.enemies[1]!)).toBe(0);
    expect(next(s).enemies[1]!.hp).toBe(s.enemies[1]!.hp);
  });

  test('Ebbejäger hat genau den sichtbaren Zuschlag auf verwundete Ziele', () => {
    const s = fight('nebellaeufer', 'ebbejaeger');
    const e = s.enemies[1]!, it = e.intent!;
    expect(it.kind).toBe('attack');
    if (it.kind !== 'attack') throw Error('attack');
    const target = s.heroes.find(h => h.uid === it.targetId)!;
    expect(bonusOf(s, e)).toBe(0);
    target.wound = 2;
    expect(bonusOf(s, e)).toBe(4);
  });

  test('Schanzmeister reagiert einmal auf denselben Angreifer und wechselt unter 45% die Haltung', () => {
    let s = fight('schanzmeister');
    expect(s.enemies[0]!.block).toBe(12);
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'attack', damage: 17 });
    s.enemies[0]!.block = 0; s.enemies[0]!.lastHitBy = 'nyra';
    const hit = act(s, 'nyra_cut', 'e0');
    expect(hit.events).toContainEqual({ type: 'reaction', actorId: 'e0', kind: 'phase', amount: 4 });
    expect(hit.state.enemies[0]!.block).toBe(4);
    s = fight('schanzmeister'); s.enemies[0]!.hp = 30;
    s = next(s);
    expect(s.enemies[0]!.phase).toBe(1);
    expect(s.enemies[0]!.intent).toMatchObject({ kind: 'attack', damage: 18 });
  });

  test('Kaimarschall ruft nur einen echten Kettenwart; wenn er fällt, zieht der Gerufene ab', () => {
    let s = fight('kaimarschall'); s.enemies[0]!.hp = 40;
    s = next(s);
    expect(s.enemies[0]!.intent).toEqual({ kind: 'summon', name: 'Kettenwart', hp: 24 });
    s = next(s);
    expect(alive(s.enemies).map(e => e.defId)).toEqual(['kaimarschall','kettenwart']);
    for (let i=0; i<5; i++) s = next(s);
    expect(alive(s.enemies).length).toBe(2);
    s.enemies[0]!.hp = 1; s.enemies[0]!.block = 0;
    s = act(s, 'nyra_cut', 'e0').state;
    expect(s.phase).toBe('won');
    expect(alive(s.enemies)).toHaveLength(0);
  });

  test('Tangsalberin lädt eine einmalige Selbstheilung sichtbar auf und heilt sich höchstens um 17', () => {
    let s = fight('tangsalberin'); s.enemies[0]!.hp=40;
    s = next(s);
    expect(s.enemies[0]!.intent).toMatchObject({kind:'charge',threshold:13,next:{kind:'mend',amount:17,self:true}});
    s = next(s);
    expect(s.enemies[0]!.intent).toMatchObject({kind:'mend',amount:17,targetId:'e0'});
    expect(forecast(s)['e0']!.hp).toBe(57);
    s = next(s);
    expect(s.enemies[0]!.hp).toBe(57);
    expect(s.enemies[0]!.mended).toBe(true);
    s.enemies[0]!.hp=35;
    for (let i=0; i<10; i++) { s = next(s); expect(s.enemies[0]!.intent?.kind).not.toBe('mend'); }
    expect(s.enemies[0]!.hp).toBe(35);
  });

  test('13 echter LP-Verlust bricht die Selbstheilung der Tangsalberin ab', () => {
    let s = fight('tangsalberin'); s.enemies[0]!.hp=55;
    s = next(s); s.enemies[0]!.block=0;
    s = act(s,'nyra_flurry','e0').state;
    if (s.enemies[0]!.intent?.kind === 'charge') s=act(s,'kael_breach','e0').state;
    expect(s.enemies[0]!.intent).toEqual({kind:'rest',broken:true});
    const hp=s.enemies[0]!.hp;
    s=next(s);
    expect(s.enemies[0]!.hp).toBe(hp);
    expect(s.enemies[0]!.intent?.kind).not.toBe('mend');
  });
});
