import { alive,endRound,useSkill } from '../../../src/core/battle';
import { actions } from '../../../scripts/bot';
import * as R from '../../../src/core/run';
import type { Action,BattleState } from '../../../src/core/types';
function value(s:BattleState) {
 if(s.phase==='won')return 10000+s.heroes.reduce((a,h)=>a+(h.hp>0?h.hp:-20),0)-s.round*.5;
 if(s.phase==='lost')return -10000;
 let v=0;
 for(const h of s.heroes)v+=h.hp>0?h.hp+Math.min(8,h.hp)*.8-h.wound*2-(h.jam?2:0):-30;
 for(const e of alive(s.enemies))v-=e.hp*.75+e.block*.4+7+e.strength*3-(e.marked?3:0);
 if(s.skills.sera_reserve?.uses)v-=5*s.skills.sera_reserve.uses;
 return v;
}
const key=(s:BattleState)=>JSON.stringify([s.energy,s.heroes.map(h=>[h.hp,h.block,h.wound,h.jam]),s.enemies.map(e=>[e.hp,e.block,e.marked,e.intent]),s.skills]);
export function plan(s:BattleState):Action[]{
 let layer=[{s,seq:[] as Action[]}],best=[] as Action[],bestV=value(endRound(s).state);
 for(let depth=0;depth<8&&layer.length;depth++){
  const seen=new Map<string,{s:BattleState,seq:Action[],v:number}>();
  for(const cur of layer)for(const a of actions(cur.s)){
   const n=useSkill(cur.s,a).state,k=key(n);if(seen.has(k))continue;
   seen.set(k,{s:n,seq:[...cur.seq,a],v:value(n.phase==='player'?endRound(n).state:n)});
  }
  const list=[...seen.values()].sort((a,b)=>b.v-a.v).slice(0,7);
  if(list[0]&&list[0].v>bestV){best=list[0].seq;bestV=list[0].v;}
  layer=list.filter(x=>x.s.phase==='player');
 }
 return best;
}
export function node(r:R.RunState){
 const h=r.team.reduce((a,id)=>a+r.hp[id]!/r.maxHp[id]!,0)/r.team.length;
 const score=(t:string)=>({elite:h>.75?5:-5,event:3,rest:h<.6?6:2,shop:r.water>70?4:0,battle:2,boss:0})[t]??0;
 return R.availableNodes(r).map(id=>r.map.nodes.find(n=>n.id===id)!).sort((a,b)=>score(b.type)-score(a.type))[0]?.id;
}
