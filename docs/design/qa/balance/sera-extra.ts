import { playRun, type BotKind } from '../../../../scripts/bot'
import { skillById } from '../../../../src/content/heroes'
import { upgradeById } from '../../../../src/content/upgrades'
const kind = (process.argv[2] || 'klug') as BotKind
const n = Number(process.argv[3] || 30), diff=Number(process.argv[4]||0)
const pulse = skillById.sera_pulse.effects[0] as {amount:number}
const reserve = skillById.sera_reserve.effects[0] as {amount:number}
const clean = skillById.sera_clean.effects[0] as {amount:number}
const cases = {
  control:()=>{pulse.amount=4;reserve.amount=7;clean.amount=6;skillById.sera_reserve.cost=2;skillById.sera_clean.cooldown=1; (upgradeById.sera_pulse_b.patch.effects![1] as any).amount=4},
  clean8:()=>{clean.amount=8},
  cleanCD0:()=>{skillById.sera_clean.cooldown=0},
  cycle6:()=>{(upgradeById.sera_pulse_b.patch.effects![1] as any).amount=6},
}
let baseline:number[]=[]
for(const [name,mutate] of Object.entries(cases)){
 cases.control();mutate()
 const rows=[] as any[]
 let allUses:Record<string,number>={},energy:Record<string,number>={}
 for(let i=0;i<n;i++){
  const r=playRun('sim-'+i,kind,diff)
  const {stats}=r
  rows.push({won:Number(r.screen==='won'),act:r.act,hpLost:stats.hpLost,battles:stats.battles,rounds:stats.rounds,water:r.water,energy:stats.energyByHero,uses:stats.usesBySkill})
  for(const [k,v] of Object.entries(stats.energyByHero))energy[k]=(energy[k]||0)+v
  for(const [k,v] of Object.entries(stats.usesBySkill))allUses[k]=(allUses[k]||0)+v
 }
 const sum=(key:string)=>rows.reduce((a,r)=>a+r[key],0)
 const totalEnergy=Object.values(energy).reduce((a,v)=>a+v,0)
 const totalUses=Object.values(allUses).reduce((a,v)=>a+v,0)
 const energyPct=Object.fromEntries(Object.entries(energy).map(([k,v])=>[k,(100*v/totalEnergy).toFixed(2)]))
 const seraShare=Object.fromEntries(Object.entries(allUses).filter(([k])=>k.startsWith('sera_')).map(([k,v])=>[k,[v,(100*v/totalUses).toFixed(2),(v/sum('battles')).toFixed(2)]]))
 const gain=rows.filter((x,i)=>x.won&&!baseline[i]).length,loss=rows.filter((x,i)=>!x.won&&baseline[i]).length
 console.log(JSON.stringify({kind,n,diff,name,won:sum('won'),gain:name==='control'?0:gain,loss:name==='control'?0:loss,noctum:rows.filter(r=>r.act===2).length,energyPct,seraShare,hpLossPerBattle:sum('hpLost')/sum('battles'),roundsPerBattle:sum('rounds')/sum('battles'),waterWinAvg:rows.filter(r=>r.won).reduce((a,r)=>a+r.water,0)/sum('won'),waterMax:Math.max(...rows.map(r=>r.water))}))
 if(name==='control')baseline=rows.map(r=>r.won)
}
