import { playRun } from './bot';
const difficulty=Number(process.argv[2]??0),start=Number(process.argv[3]??0),n=Number(process.argv[4]??100);
for(let i=start;i<start+n;i++){
 const seed='james-p20-final-v1-'+i;
 const bosses:any[]=[],elites:any[]=[],groups:any[]=[];
 const t=Date.now();
 try {
  const r=playRun(seed,'klug',difficulty,(run,end)=>{
   const row={act:run.act,foes:[...new Set(end.enemies.map(e=>e.defId))].join('+'),won:end.phase==='won',rounds:end.round,hpLost:end.stats.hpLost,fallen:end.heroes.filter(h=>h.hp<=0).length};
   if(run.battleTier==='boss')bosses.push({...row,boss:run.bossEncounter?.join('+')??row.foes});
   else if(run.battleTier==='elite')elites.push({...row,elite:end.enemies[0]!.defId});
   else groups.push(row);
  },undefined,true,'expedition');
  console.log(JSON.stringify({seed,difficulty,won:r.screen==='won',screen:r.screen,act:r.act,bosses,elites,groups,ms:Date.now()-t}));
 }catch(e){console.log(JSON.stringify({seed,difficulty,error:String(e),bosses,elites,groups,ms:Date.now()-t}));}
}
