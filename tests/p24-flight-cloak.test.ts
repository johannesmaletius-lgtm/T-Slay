import {describe,expect,test} from 'vitest';
import {createBattle,endRound,forecast,previewAction,useSkill,skillInfo,legalTargets,RALLY} from '../src/core/battle';
import {ownerOf} from '../src/content/heroes';
import {enemyById} from '../src/content/enemies';
import {loadRun,serializeRun} from '../src/core/save';
import * as R from '../src/core/run';
import type {BattleState,EnemyDef,Move} from '../src/core/types';
const probe = (script: Move[]=[{kind:'rest'}], flight=false): EnemyDef => ({id:'probe',name:'Probe',tier:'normal',maxHp:200,script,line:'',...(flight&&{flight:true})});
const flight='nyra_duenengleiter', cloak='veyr_camouflage';
const fight=(foes:EnemyDef[]=[probe()], upgrades:Record<string,'a'|'b'>={}, learned=[flight,cloak])=>createBattle({seed:17,team:['kael','nyra','veyr','sera'],enemies:foes,upgrades,learned}).state;
const h=(s:BattleState,id:string)=>s.heroes.find(x=>x.uid===id)!;
const action=(s:BattleState,skillId:string,targetId:string)=>{
 const a={actorId:ownerOf[skillId]!,skillId,targetId}, r=useSkill(s,a);
 expect(r.ok,skillId).toBe(true);
 expect(previewAction(s,a).after).toEqual(r.state);
 return r;
};
describe('P24 Flug und Mantel',()=>{
 test('direkte Treffer verfehlen die Motte ohne Marke, Befehl oder Schild zu verbrauchen; Fläche landet sie',()=>{
  let s=fight([probe(undefined,true)],{veyr_fragment:'a'});
  s.enemies[0]!.marked=true; s.enemies[0]!.block=8; s.flags[RALLY+'nyra']=3;
  const r=action(s,'nyra_cut','e0');
  expect(r.state.enemies[0]).toMatchObject({airborne:true,marked:true,block:8,hp:200});
  expect(r.state.flags[RALLY+'nyra']).toBe(3);
  expect(r.events).toContainEqual({type:'damageEvaded',sourceId:'nyra',targetId:'e0',raw:6,reason:'flight'});
  s=action(r.state,'veyr_fragment','e0').state;
  expect(s.enemies[0]!.airborne).toBeUndefined();
  expect(action(s,'kael_breach','e0').state.enemies[0]!.hp).toBeLessThan(200);
 });
 test('ohne Flächenangriff ist jeder Gegner in geraden Runden verwundbar',()=>{
  const s=fight([probe(undefined,true)]);
  expect(s.enemies[0]!.airborne).toBe(true);
  const x=endRound(s).state;expect(x.enemies[0]!.airborne).toBeUndefined();
  expect(action(x,'nyra_cut','e0').state.enemies[0]!.hp).toBeLessThan(200);
  expect(endRound(x).state.enemies[0]!.airborne).toBe(true);
 });
 test('Dünengleiter nur auf Nyra, ein Zug; Fläche landet sie vor dem nächsten Einzelangriff',()=>{
  let s=fight([probe(),probe(),probe()]);
  s.enemies[0]!.intent={kind:'attack',targetId:'nyra',damage:7};
  s.enemies[1]!.intent={kind:'sweep',damage:3};
  s.enemies[2]!.intent={kind:'attack',targetId:'nyra',damage:4};
  expect(legalTargets(s,flight)).toEqual(['nyra']);
  s=action(s,flight,'nyra').state;
  expect(forecast(s).nyra!.loss).toBe(7);
  const r=endRound(s);
  expect(h(r.state,'nyra').hp).toBe(21);
  expect(h(r.state,'nyra').airborne).toBeUndefined();
  expect(r.events.some(x=>x.type==='damageEvaded'&&x.targetId==='nyra')).toBe(true);
  expect(skillInfo(r.state,flight).ready).toBe(false);
 });
 test('Mantel lenkt Einzelangriffe um, verhindert Wunde und Flächenschaden, dann endet er',()=>{
  let s=fight([probe(),probe()]);
  h(s,'veyr').wound=2;h(s,'nyra').hp=15;
  s.enemies[0]!.intent={kind:'attack',targetId:'veyr',damage:7,tracks:true};
  s.enemies[1]!.intent={kind:'sweep',damage:3};
  const r=action(s,cloak,'veyr');s=r.state;
  expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',targetId:'nyra'});
  expect(forecast(s).veyr!.loss).toBe(0);
  expect(forecast(s).nyra!.loss).toBe(10);
  const n=endRound(s).state;
  expect(h(n,'veyr')).toMatchObject({hp:25,wound:1});
  expect(h(n,'veyr').cloaked).toBeUndefined();
  expect(h(n,'nyra').hp).toBe(5);
  expect(skillInfo(n,cloak).usesLeft).toBe(0);
 });
 test('letzter Held verschwindet, Ziel entfällt; folgt nächste Runde wieder normalem Kampf',()=>{
  let s=fight([probe([{kind:'attack',damage:5}])]);
  s.heroes.filter(x=>x.uid!=='veyr').forEach(x=>x.hp=0);
  s.enemies[0]!.intent={kind:'attack',targetId:'veyr',damage:12};
  s=action(s,cloak,'veyr').state;
  expect(s.enemies[0]!.intent).toEqual({kind:'rest',hidden:true});
  s=endRound(s).state;expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',targetId:'veyr'});
  expect(h(s,'veyr').hp).toBe(25);
  expect(h(endRound(s).state,'veyr').hp).toBe(20);
 });
 test('Status speichert mitten im Zug, alter Save bleibt ladbar',()=>{
  let r=R.newRun({seed:'p24',mode:'expedition'});
  r=R.enterNode(r,R.availableNodes(r)[0]!);
  const s=fight([enemyById.sandglasmotte!]);
  r.learned=[flight,cloak];r.battle=action(action(s,flight,'nyra').state,cloak,'veyr').state;
  const loaded=loadRun(serializeRun(r));
  expect(loaded?.battle).toEqual(r.battle);
  expect(loadRun(serializeRun({...r,battle:{...r.battle,heroes:r.battle.heroes.map(x=>({...x,airborne:undefined,cloaked:undefined}))}}))).toBeTruthy();
 });
});
