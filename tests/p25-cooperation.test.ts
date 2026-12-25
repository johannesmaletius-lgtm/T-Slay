import {describe,expect,test} from 'vitest';
import {createBattle,endRound,useSkill,previewAction,legalTargets,skillInfo} from '../src/core/battle';
import {ownerOf} from '../src/content/heroes';
import {loadRun,serializeRun} from '../src/core/save';
import * as R from '../src/core/run';
import {enemyById} from '../src/content/enemies';
import type {BattleState,EnemyDef,Move} from '../src/core/types';
const probe=(script:Move[]=[{kind:'rest'}], tier:EnemyDef['tier']='normal'):EnemyDef=>({id:'probe',name:'Probe',maxHp:200,script,tier,line:''});
const start=(learned:string[], foes=[probe()],team=['kael','nyra','sera','zahir'])=>createBattle({team,seed:1,enemies:foes,learned,start:{energy:8}}).state;
const use=(s:BattleState,skillId:string,targetId:string)=>{const a={actorId:ownerOf[skillId]!,skillId,targetId};const r=useSkill(s,a);expect(r.ok,skillId).toBe(true);expect(previewAction(s,a).after).toEqual(r.state);return r.state};
describe('P25 teamwork',()=>{
 test('copy only a different hero’s same-round single-target attack, no recursion',()=>{
  let s=start(['zahir_klonschlag']);expect(legalTargets(s,'zahir_klonschlag')).toEqual([]);
  s=use(s,'nyra_cut','e0'); const before=s.enemies[0]!.hp;
  s=use(s,'zahir_klonschlag','e0');expect(before-s.enemies[0]!.hp).toBe(6);expect(s.heroes[3]!.lastStrike).toBeUndefined();
  s=endRound(s).state;expect(legalTargets(s,'zahir_klonschlag')).toEqual([]);
 });
 test('stun only through HP loss; sleep through shield, boss ward blocks repeated control',()=>{
  let s=start(['kael_betaeubung','nyra_schlafpfeil'],[probe([{kind:'attack',damage:15}],'boss')]);
  s.enemies[0]!.block=10;
  s=use(s,'kael_betaeubung','e0');expect(s.enemies[0]!.control).toBeUndefined();
  s=use(s,'nyra_schlafpfeil','e0');expect(s.enemies[0]!.control?.kind).toBe('sleep');
  expect(s.enemies[0]!.intent?.kind).toBe('rest');
  s=endRound(s).state; expect(s.heroes.reduce((a,h)=>a+h.hp,0)).toBe(s.heroes.reduce((a,h)=>a+h.maxHp,0));
  expect(s.enemies[0]!.control).toBeUndefined();expect(s.enemies[0]!.controlWard).toBe(3);
 });
 test('enemy stun skips one player round; the following phase is playable',()=>{
  let s=start([], [probe([{kind:'attack',damage:2,pick:'front',rider:'stun'}])]);
  s=endRound(s).state;expect(s.heroes[0]!.control?.round).toBe(2); expect(skillInfo(s,'kael_breach').ready).toBe(false);
  s=endRound(s).state;expect(s.heroes[0]!.control).toBeUndefined();expect(skillInfo(s,'kael_breach').ready).toBe(true);
 });
 test('zero net energy hit only once per round, delayed reserve once',()=>{
  let s=start(['sera_stromernte','sera_energiesaat']);const e=s.energy;
  s.mods={sera_stromernte:'nachhall'};s=use(s,'sera_stromernte','e0');expect(s.energy).toBe(e);expect(skillInfo(s,'sera_stromernte').ready).toBe(false);
  s=use(s,'sera_energiesaat','e0');expect(s.flags.bankEnergy).toBe(2);
  s=endRound(s).state;expect(s.energy).toBe(s.maxEnergy+2);expect(s.flags.bankEnergy).toBeUndefined();
 });
 test('LP transfer conserved and donor never dies',()=>{
  let s=start(['talia_lebensband'],[probe()],['kael','nyra','sera','talia']);
  s.heroes[0]!.hp-=9;s.heroes[3]!.hp=4;const total=s.heroes.reduce((a,h)=>a+h.hp,0);
  s=use(s,'talia_lebensband','kael');expect(s.heroes[3]!.hp).toBe(1);expect(s.heroes[0]!.hp).toBe(s.heroes[0]!.maxHp-6);expect(s.heroes.reduce((a,h)=>a+h.hp,0)).toBe(total);
 });
 test('enemy reserve charges and releases; ally receives conserved HP',()=>{
  let s=start([], [probe([{kind:'attack',damage:2,store:true},{kind:'attack',damage:4,release:true}]),probe([{kind:'rest'},{kind:'mend',amount:6,transfer:true}])]);
  s.enemies[0]!.hp-=10;s=endRound(s).state;expect(s.enemies[0]!.storedEnergy).toBe(3);expect(s.enemies[0]!.intent).toMatchObject({kind:'attack',damage:7});const hp=s.enemies.reduce((a,x)=>a+x.hp,0);
  s=endRound(s).state;expect(s.enemies[0]!.storedEnergy).toBeUndefined();expect(s.enemies.reduce((a,x)=>a+x.hp,0)).toBe(hp);
 });
 test('new and old saves survive, malformed control and reserve rejected',()=>{
  let r=R.newRun({seed:'p25-save',mode:'expedition',team:['kael','nyra','sera','zahir']});
  r=R.enterNode(r,R.availableNodes(r)[0]!);
  r.learned=['zahir_klonschlag','nyra_schlafpfeil','sera_energiesaat'];
  let s=start(r.learned,[enemyById.schildkommandant!]);s=use(s,'nyra_cut','e0');s=use(s,'nyra_schlafpfeil','e0');
  r.battle=s;
  expect(loadRun(serializeRun(r))?.battle).toEqual(s);
  s.flags.bankEnergy=4;expect(loadRun(serializeRun(r))).toBeNull();delete s.flags.bankEnergy;
  s.enemies[0]!.control={kind:'sleep',round:99};expect(loadRun(serializeRun(r))).toBeNull();
 });
 test('mechanics distributed, AoE boss unchanged',()=>{expect(enemyById.druckorakel!.script.filter(m=>m.kind==='attack')).toEqual([]);expect(enemyById.schildkommandant!.script.some(m=>m.kind==='attack'&&m.rider==='stun')).toBe(true);});
});
