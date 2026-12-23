import {playRun, type BotKind} from './reroll-bot-aggressive'
const kind=(process.argv[2]||'mittel') as BotKind, n=Number(process.argv[3]||30)
let baseline:number[]=[]
for(const reroll of [true]){
 let rows=[] as any[], rollCount=0,rollSpend=0
 for(let i=0;i<n;i++){
  const r=playRun('sim-'+i,kind,0,undefined,undefined,reroll,c=>{rollCount++;rollSpend+=c})
  rows.push({won:Number(r.screen==='won'),act:r.act,water:r.water,hpLost:r.stats.hpLost,battles:r.stats.battles,upgrades:Object.keys(r.upgrades).length})
 }
 const sum=(key:string)=>rows.reduce((a,r)=>a+r[key],0)
 console.log(JSON.stringify({kind,n,reroll,won:sum('won'),gain:reroll?rows.filter((x,i)=>x.won&&!baseline[i]).length:0,loss:reroll?rows.filter((x,i)=>!x.won&&baseline[i]).length:0,rollCount,rollSpend,waterWinAvg:rows.filter(r=>r.won).reduce((a,r)=>a+r.water,0)/sum('won'),waterMax:Math.max(...rows.map(r=>r.water)),hpLossPerBattle:sum('hpLost')/sum('battles'),upgrades:sum('upgrades')/n}))
 if(!reroll)baseline=rows.map(r=>r.won)
}
