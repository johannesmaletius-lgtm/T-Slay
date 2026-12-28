import { describe, expect, test } from 'vitest';
import { enemies, enemyById } from '../src/content/enemies';
import { factionId } from '../src/content/factions';
import { worlds } from '../src/content/worlds';
import { mareenNewEnemies } from '../src/content/roster-mareen';
import { sahrNewEnemies } from '../src/content/roster-sahr';
import { noctumNewEnemies } from '../src/content/roster-noctum';
import { createBattle } from '../src/core/battle';
import * as R from '../src/core/run';
import { loadRun, serializeRun } from '../src/core/save';
import manifest from '../src/content/asset-manifest.json';
import { bestRound } from '../scripts/bot';
const additions=[mareenNewEnemies,sahrNewEnemies,noctumNewEnemies];
const uniq=(xs:string[][])=>new Set(xs.flat());
const normal=(w:(typeof worlds)[number],hard=false)=>uniq([...w.encounters.easy,...(w.expedition.early??w.encounters.normal),...w.expedition.mid,...(hard?w.expedition.hard:w.expedition.late)]);
const elite=(w:(typeof worlds)[number])=>uniq([...w.encounters.elite,...w.expedition.elite]);
describe('P21: ein vollständiger neuer Gegnerroster',()=>{
 test('12 echte normale Gegner und 5 benannte Eliten pro Planet ohne Boss-/Beschwörungszählung',()=>{
  const normals=new Set<string>(),elites=new Set<string>();
  for (const [a,w] of worlds.entries()){
   const n=normal(w),h=normal(w,true),e=elite(w);expect(n.size,w.name).toBe(12);expect(h,w.name).toEqual(n);
   expect(e.size,w.name).toBe(5);expect(w.encounters.elite).toHaveLength(2);expect(w.expedition.elite).toHaveLength(3);
   expect([...n].every(id=>enemyById[id]?.tier==='normal')).toBe(true);
   expect([...e].every(id=>enemyById[id]?.tier==='elite')).toBe(true);
   for(const id of n)normals.add(id);for(const id of e)elites.add(id);
   for(const d of additions[a]!)expect((d.tier==='normal'?n:e).has(d.id)).toBe(true);
   expect(w.encounters.boss).toHaveLength(3);
  }
  expect(normals.size).toBe(33);expect(elites.size).toBe(15);
  expect(new Set(enemies.map(e=>e.id)).size).toBe(enemies.length);
 });
 test('alle 18 neuen Gegner mit richtiger Fraktion, eigenem Sprite, sichtbarem Look für 3 Welten',()=>{
   const all=additions.flat(), m=manifest as Record<string,{path:string;dayPath?:string;inkPath?:string}>;
   expect(all).toHaveLength(18);
   for(const d of all){
     expect(factionId(d.id),d.id).toBeDefined();
     const a=m['enemy/'+d.id+'/idle-01'];expect(a,d.id).toBeDefined();
     expect(a!.path).toContain(d.id);expect(a!.dayPath).toContain('-day.webp');expect(a!.inkPath).toContain('-ink.webp');
   }
 });
 test('jede neue Taktik kommt aus vorhandenem regulär erreichbaren Gegnerpool; 80 echte Mapseeds je Welt und Härte',{timeout:30_000},()=>{
    for(const act of [0,1,2]) for(const difficulty of [0,8]){
      const normalSeen=new Set<string>(),eliteSeen=new Set<string>();
      for(let i=0;i<80;i++){
        const seed='p21-roster-'+i, w=worlds[act]!, base=R.newRun({seed,mode:'expedition',difficulty});
        base.act=act;base.map=R.expeditionMap(seed,act);base.bossEncounter=w.encounters.boss[0]!;
        for(let layer=0;layer<base.map.layers;layer++){
          for(const tier of ['battle','elite'] as const){
            const r=structuredClone(base),node=r.map.nodes.find(n=>n.layer===layer);
            if(!node)continue;
            node.type=tier;
            if(layer===0){r.pos=null;r.path=[];r.fights=i%2?0:3;}
            else{const before=r.map.nodes.find(n=>n.layer===layer-1)!;before.next=[node.id];r.pos=before.id;r.path=[before.id];r.fights=3;}
            const b=R.enterNode(r,node.id).battle;
            expect(b).toBeTruthy();
            for(const e of b!.enemies) (tier==='elite'?eliteSeen:normalSeen).add(e.defId);
          }
        }
      }
      expect(normalSeen,worlds[act]!.name+' D'+difficulty).toEqual(normal(worlds[act]!,difficulty>=8));
      expect(eliteSeen,worlds[act]!.name+' D'+difficulty).toEqual(elite(worlds[act]!));
    }
 });
 test('alle 15 Eliten sind tatsächlich besiegbar und überstehen laufenden Save/Load',()=>{
   for (let a=0;a<3;a++)for(const id of elite(worlds[a]!)){
     let r=R.newRun({seed:'p21-elite-'+id,mode:'expedition'});r.act=a;r.map=R.expeditionMap(r.seed,a);r.bossEncounter=worlds[a]!.encounters.boss[0]!;
     let s=createBattle({seed:321,team:r.team,enemies:[enemyById[id]!],hp: Object.fromEntries(r.team.map(h=>[h,1000])),maxHp:Object.fromEntries(r.team.map(h=>[h,1000]))}).state;
     const n=r.map.nodes.find(n=>n.layer===0)!;n.type='elite';r.screen='battle';r.pos=n.id;r.path=[n.id];r.battleTier='elite';r.battle=s;
     for(let round=0;round<45&&s.phase==='player';round++){
       const after=bestRound(s,1).end;s=after;r.battle=s;
       expect(loadRun(serializeRun(r)),id+' round '+round).toEqual(r);
     }
     expect(s.phase,id).toBe('won');
   }
 });
});
