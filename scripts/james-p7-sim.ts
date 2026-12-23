import { playRun, type BotKind } from './bot';
const kinds=['klug','mittel'] as BotKind[];
for (const contracts of [false,true]) for (const kind of kinds) {
 let wins=0, stats={ hpLost:0,rounds:0,battles:0,altUses:0,contractSeen:0,questDone:0,itemsSeen:0 }, reach=[0,0,0];
 for(let i=0;i<30;i++){
  const steps=new Set<string>(); const r=playRun('sim-'+i,kind,0,undefined,run=>{if(run.contract) steps.add('contract');if(run.quest?.done)steps.add('quest');if(run.items?.length)steps.add('item')},contracts);
  if(r.screen==='won')wins++;for(let j=0;j<=r.act;j++)reach[j]++;stats.hpLost+=r.stats.hpLost;stats.rounds+=r.stats.rounds;stats.battles+=r.stats.battles;
  stats.altUses+=Object.entries(r.stats.usesBySkill).filter(([id])=>['kael_standhalten','nyra_sandlaeuferin','veyr_vorahnung','sera_kondensat'].includes(id)).reduce((n,[,v])=>n+v,0);stats.contractSeen+=Number(steps.has('contract'));stats.questDone+=Number(steps.has('quest'));stats.itemsSeen+=Number(steps.has('item'));
 }
 console.log(JSON.stringify({kind,contracts,wins,reach,...stats}));
}
