import { describe, test, expect } from 'vitest';
import { alive, bonusOf, createBattle, endRound, previewAction, useSkill } from '../src/core/battle';
import { sahrNewEnemies } from '../src/content/roster-sahr';
import type { BattleState, EnemyDef } from '../src/core/types';

const byId = Object.fromEntries(sahrNewEnemies.map(d => [d.id,d])) as Record<string, EnemyDef>;
const team = ['kael','nyra','veyr','sera'];
const high = Object.fromEntries(team.map(id => [id, 1000]));
const fight=(...ids: string[]) => createBattle({ seed: 39, team, maxHp: high, enemies: ids.map(id=>byId[id]!) }).state;
const next=(s: BattleState)=>endRound(s).state;
const action=(s: BattleState, actorId:string, skillId:string, targetId:string) => {
 const a={actorId,skillId,targetId}, r=useSkill(s,a);
 expect(r.ok).toBe(true);
 expect(previewAction(s,a).after).toEqual(r.state);
 return r;
};

describe('P21 Sahr roster',()=>{
 test('three new normal and three elite IDs, all distinct',()=>{
  expect(new Set(sahrNewEnemies.map(d=>d.id)).size).toBe(6);
  expect(sahrNewEnemies.filter(d=>d.tier==='normal')).toHaveLength(3);
  expect(sahrNewEnemies.filter(d=>d.tier==='elite')).toHaveLength(3);
 });
 test('Wundschakal: damage bonus only on a wounded target',()=>{
  const s=fight('wundschakal'), it=s.enemies[0]!.intent!;
  if(it.kind!=='attack')throw Error('wrong first move');
  const h=s.heroes.find(x=>x.uid===it.targetId)!;
  expect(bonusOf(s,s.enemies[0]!)).toBe(0);
  h.wound=2;
  expect(bonusOf(s,s.enemies[0]!)).toBe(4);
  h.wound=0;
  expect(bonusOf(s,s.enemies[0]!)).toBe(0);
 });
 test('Spiegelspäher: exact nonstacking partner bonus disappears after the last living guard is defeated',()=>{
  let s=fight('spiegelspaeher','schleierwacht','schleierwacht');
  expect(bonusOf(s,s.enemies[0]!)).toBe(3);
  s.enemies[1]!.hp=1;s.enemies[1]!.block=0;
  s=action(s,'nyra','nyra_cut','e1').state;
  expect(bonusOf(s,s.enemies[0]!)).toBe(3);
  s.enemies[2]!.hp=1;s.enemies[2]!.block=0;
  s=action(s,'kael','kael_breach','e2').state;
  expect(bonusOf(s,s.enemies[0]!)).toBe(0);
 });
 test('Sandkamm: one ordinary ally at 60%, caller death removes it, no recursive wave',()=>{
  let s=fight('sandkamm');
  s.enemies[0]!.hp=Math.floor(s.enemies[0]!.maxHp*.6);
  s=next(s);
  expect(s.enemies[0]!.intent).toMatchObject({kind:'summon',name:'Wundschakal',hp:26});
  const summoned=endRound(s);
  expect(summoned.events.filter(e=>e.type==='spawned')).toHaveLength(1);
  s=summoned.state;
  const add=alive(s.enemies).find(e=>e.defId==='wundschakal')!;
  expect(add).toMatchObject({maxHp:26,hp:26,caller:'e0'});
  let again=structuredClone(s);
  const a=again.enemies.find(e=>e.uid===add.uid)!;a.hp=1; a.block=0;
  again=action(again,'nyra','nyra_cut',a.uid).state;
  for(let i=0;i<6;i++)again=next(again);
  expect(alive(again.enemies).filter(e=>e.defId==='wundschakal')).toHaveLength(0);
  s.enemies[0]!.hp=1;s.enemies[0]!.block=0;
  const killed=action(s,'nyra','nyra_cut','e0');
  expect(killed.state.phase).toBe('won');
  expect(alive(killed.state.enemies)).toHaveLength(0);
 });
 test('Durstvogt: loud bonus is visible and strength escalates on his third turn',()=>{
  let s=next(fight('durstvogt'));
  expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',damage:18,bonus:{when:'loud',amount:5}});
  expect(bonusOf(s,s.enemies[0]!)).toBe(0);
  s.turn!.loud=true;
  expect(bonusOf(s,s.enemies[0]!)).toBe(5);
  s=next(s);expect(s.enemies[0]!.intent).toMatchObject({kind:'buff',amount:2});
  s=next(s);expect(s.enemies[0]!.strength).toBe(2);
  expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',damage:25,bonus:{when:'open',amount:4}});
 });
 test('Spiegelrichterin: first repeated attacker is parried only once in the round',()=>{
  let s=fight('spiegelrichterin');s.enemies[0]!.block=0;
  // Two hits from the same hero; use two separate abilities to exercise persistent last-hit state.
  s=action(s,'nyra','nyra_cut','e0').state;
  const r=action(s,'nyra','nyra_flurry','e0');
  expect(r.events).toContainEqual(expect.objectContaining({type:'reaction',kind:'parry',amount:4}));
  expect(r.events.filter(e=>e.type==='reaction'&&e.kind==='parry')).toHaveLength(1);
 });
});
