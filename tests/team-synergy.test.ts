import { describe, expect, test } from 'vitest';
import { createBattle, endRound, previewAction, useSkill, CORRODE, RALLY, SEED_HEAL, forecast } from '../src/core/battle';
import { ownerOf } from '../src/content/heroes';
import { enemyById } from '../src/content/enemies';
import type { BattleState, EnemyDef } from '../src/core/types';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
const probe: EnemyDef = { id:'probe',name:'Probe',maxHp:500,tier:'normal',script:[{kind:'rest'}],line:'' };
const battle=(team=['kael','nyra','veyr','sera'], learned:string[]=[], enemies=[probe])=>createBattle({seed:13,team,learned,enemies}).state;
function cast(s:BattleState,skillId:string,targetId?:string){
 const a={actorId:ownerOf[skillId]!,skillId,targetId},p=previewAction(s,a),r=useSkill(s,a);
 expect(r.ok,skillId).toBe(true);expect(p.after).toEqual(r.state);return r;
}
const combos=(r:ReturnType<typeof useSkill>)=>r.events.filter(e=>e.type==='energy'&&e.combo).length;
const h=(s:BattleState,id:string)=>s.heroes.find(x=>x.uid===id)!;
describe('Zusammenspiel: bewusst vorbereiten, dann auslösen',()=>{
 test('Marke eines anderen Helden zahlt 1 Energie; eigener Treffer oder Reliktmarke nicht',()=>{
  let s=battle();let a=cast(s,'nyra_trail','e0').state;expect(a.enemies[0]!.markedBy).toBe('nyra');
  const r=cast(a,'kael_breach','e0');expect(combos(r)).toBe(1);expect(r.state.energy).toBe(3);expect(r.state.enemies[0]!.markedBy).toBeUndefined();
  expect(combos(cast(r.state,'nyra_cut','e0'))).toBe(0);
  expect(combos(cast(a,'nyra_cut','e0'))).toBe(0);
  s.enemies[0]!.marked=true;
  expect(combos(cast(s,'kael_breach','e0'))).toBe(0);
 });
 test('Ketten zählen auch Schildkontakt; Fehlversuch gegen Flug und zwei Angriffe desselben Helden nicht',()=>{
  const s=battle();s.enemies[0]!.block=80;
  const a=cast(s,'kael_breach','e0').state;
  expect(a.enemies[0]!.hitBy).toContain('kael');
  const r=cast(a,'nyra_cut','e0');expect(combos(r)).toBe(1);
  expect(r.events).toContainEqual(expect.objectContaining({type:'damage',raw:7,amount:0,blocked:7}));
  const fly=battle();fly.enemies[0]!.airborne=true;
  const miss=cast(fly,'kael_breach','e0').state;
  expect(miss.enemies[0]!.hitBy).toBeUndefined();
  expect(combos(cast(cast(battle(),'nyra_trail','e0').state,'nyra_cut','e0'))).toBe(0);
 });
 test('Zwei Runden Pause für Energierückgabe, Kettenschaden bleibt; danach wieder bereit',()=>{
  let s=battle();s=cast(cast(s,'kael_breach','e0').state,'nyra_cut','e0').state;
  for(let i=2;i<=4;i++){
   s=endRound(s).state;const r=cast(cast(s,'kael_breach','e0').state,'nyra_cut','e0');
   expect(combos(r)).toBe(i===4?1:0);expect(r.events).toContainEqual(expect.objectContaining({type:'damage',raw:7}));s=r.state;
  }
 });
 test('Fremder Kampfbefehl trägt den Treffer, Selbstbefehl erzeugt keine Energie',()=>{
  const s=battle(['zahir','nyra','sera','kael']);
  const a=cast(s,'zahir_gegenbefehl','nyra').state;
  const r=cast(a,'nyra_cut','e0');expect(combos(r)).toBe(1);expect(r.events).toContainEqual(expect.objectContaining({type:'damage',raw:12}));expect(r.state.flags[RALLY+'nyra']).toBeUndefined();
  expect(combos(cast(cast(s,'zahir_gegenbefehl','zahir').state,'zahir_eidklinge','e0'))).toBe(0);
 });
 test('Ätzbruch tauscht begrenzte Ticks gegen unmittelbaren Schaden, kopiert sie nicht',()=>{
  let s=battle(['rask','nyra','zahir','sera'],['zahir_klonschlag']);s.flags[CORRODE+'e0']=5;s.energy=8;
  const r=cast(s,'nyra_flurry','e0');expect(r.state.flags[CORRODE+'e0']).toBe(3);expect(r.events).toContainEqual(expect.objectContaining({type:'damage',raw:15}));
  const q=cast(r.state,'zahir_klonschlag','e0');expect(q.state.flags[CORRODE+'e0']).toBe(3);expect(combos(q)).toBe(0);
 });
 test('Notkeim: nur nach überlebtem LP-Verlust, einmalig; kein Wiederbeleben',()=>{
  const foe={...probe,script:[{kind:'attack' as const,damage:12,pick:'lowest' as const}]};
  let s=battle(['talia','kael','nyra','sera'],[],[foe,foe]);s.enemies.forEach(e=>e.intent={kind:'attack',targetId:'nyra',damage:12});
  s=cast(s,'talia_wurzelmantel','nyra').state;expect(s.flags[SEED_HEAL+'nyra']).toBe(4);
  const a=endRound(s);expect(a.events.filter(e=>e.type==='healed'&&e.targetId==='nyra')).toHaveLength(1);
  expect(h(a.state,'nyra').hp).toBe(13);expect(a.state.flags[SEED_HEAL+'nyra']).toBeUndefined();expect(forecast(s).nyra!.loss).toBe(15);
  const fragile=structuredClone(s);h(fragile,'nyra').hp=1;expect(h(endRound(fragile).state,'nyra').hp).toBe(0);
 });
 test('Markenurheber und Kombinationspause bleiben im laufenden Spielstand erhalten',()=>{
  let r=R.newRun({seed:'kette',mode:'expedition'});r=R.enterNode(r,R.availableNodes(r)[0]!);
  const s=createBattle({seed:87,team:r.team,enemies:[enemyById.hofgardist!]}).state;s.enemies[0]!.hp=s.enemies[0]!.maxHp=100;
  const a=cast(s,'nyra_trail','e0').state;r.battle=a;let loaded=loadRun(serializeRun(r))!;
  expect(loaded.battle!.enemies[0]!.markedBy).toBe('nyra');
  r.battle=cast(loaded.battle!,'kael_breach','e0').state;loaded=loadRun(serializeRun(r))!;
  expect(loaded.battle!.flags.teamCombo).toBe(1);expect(combos(cast(loaded.battle!,'nyra_cut','e0'))).toBe(0);
 });
});
