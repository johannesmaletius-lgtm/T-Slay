// Run from repo root with node_modules/.bin/vite-node docs/zusammenarbeit/qa/p27-roles.ts
import assert from 'node:assert/strict'
import data from '../../gameplay/p27-roles.json'
import {heroes,heroById,skillById,ownerOf,startTeam,unlockOrder} from '../../../src/content/heroes'
import {alternatives,altById} from '../../../src/content/alternatives'
import {upgrades,upgradeById} from '../../../src/content/upgrades'
import {createBattle,useSkill,legalTargets} from '../../../src/core/battle'
import {enemyById} from '../../../src/content/enemies'

const ids=data.heroes.map(h=>h.id)
assert.deepEqual(data.startTeam,startTeam)
assert.deepEqual(data.unlockOrder.slice(0,4),unlockOrder.slice(0,4))
assert.deepEqual([...data.startTeam,...data.unlockOrder],ids)
assert.equal(new Set(ids).size,12)
const skills=data.heroes.flatMap(h=>h.skills).concat(data.alternatives as any)
const unique=(xs:{id:string}[],n:number)=>{assert.equal(xs.length,n);assert.equal(new Set(xs.map(x=>x.id)).size,n)}
unique(skills,128);unique(data.upgrades,256)
for(const role of ['tank','damage','support','healer'])assert.equal(data.heroes.filter(h=>h.roleId===role).length,3)
const integrated=heroes.length===12
if(!integrated){
  assert.equal(Object.keys(skillById).length,88)
  assert.equal(upgrades.length,176)
  const legacy=(obj:any)=>JSON.parse(JSON.stringify(obj,(k,v)=>Array.isArray(v)?v.filter(e=>!['groupBloom','routeBlock'].includes(e.type)):k==='text'?undefined:v))
  for(const s of Object.values(skillById))assert.deepEqual(legacy(skills.find(x=>x.id===s.id)),legacy(s))
  for(const u of upgrades)assert.deepEqual(legacy(data.upgrades.find(x=>x.id===u.id)),legacy(u))
}
for(const h of data.heroes){
  assert.equal(h.skills.length,3)
  assert.deepEqual([...h.displayOrder].sort(),h.skills.map(s=>s.id).sort())
  const alts=data.alternatives.filter(s=>s.hero===h.id)
  assert(alts.length>=7)
  for(const s of alts)assert(h.skills.some(x=>x.id===s.replaces))
  if(!integrated){
    if(!heroById[h.id])heroes.push(h as any)
    heroById[h.id]=h as any
    for(const s of [...h.skills,...alts]){
      skillById[s.id]=s as any;ownerOf[s.id]=h.id
      if('replaces' in s){if(!altById[s.id])alternatives.push(s as any);altById[s.id]=s as any}
    }
  }else for(const s of [...h.skills,...alts]){
    assert.equal(ownerOf[s.id],h.id);assert.deepEqual(skillById[s.id],s)
  }
}
for(const s of skills)for(const variant of ['a','b']){
  const u=data.upgrades.find(x=>x.id===s.id+'_'+variant)!
  assert.equal(u.skillId,s.id);assert.equal(u.variant,variant)
  if(!integrated){if(!upgradeById[u.id])upgrades.push(u as any);upgradeById[u.id]=u as any}
  else assert.deepEqual(upgradeById[u.id],u)
}
const shapes:Record<string,number>={}
for(const [i,a] of ids.entries())for(const [j,b] of ids.entries())if(j>i)
for(const [k,c] of ids.entries())if(k>j)for(const d of ids.slice(k+1)){
  const team=[a,b,c,d]
  const counts=['tank','damage','support','healer'].map(role=>team.filter(id=>data.heroes.find(h=>h.id===id)!.roleId===role).length)
  const shape=counts.sort().reverse().join('')
  shapes[shape]=(shapes[shape]??0)+1
  const s=createBattle({team,seed:1530,enemies:[enemyById.hofgardist!]}).state
  assert.equal(s.energy,4)
  assert(team.some(actorId=>heroById[actorId]!.skills.some(skill=>{
    if(!skill.effects.some(e=>e.type==='damage')||skill.cost>2)return false
    return legalTargets(s,skill.id).some(targetId=>{
      const r=useSkill(s,{actorId,targetId,skillId:skill.id})
      if(!r.ok)return false
      const x=s.enemies[0]!,y=r.state.enemies[0]!
      return r.state.energy<s.energy && y.hp+y.block<x.hp+x.block
    })
  })),team.join())
}
assert.deepEqual(shapes,{'1111':81,'2110':324,'2200':54,'3100':36})
console.log(integrated?'Integrated':'P26 projection only',shapes)
if(process.argv[2]==='pilot'){
  process.argv.splice(2,1)
  await import('../../../scripts/simulate')
}
