/** Loaded final run states exercise the real app finish flow: thanks, newcomer, recap, next actions. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
import { runRecap } from '../../../src/ui/run-recap';
import { worlds } from '../../../src/content/worlds';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH??'playwright');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS??tmpdir();mkdirSync(shots,{recursive:true});
const url=`http://localhost:${process.env.PORT??5199}/`, problems:string[]=[];
let passed=0;
function fixture(kind:'won'|'lost'|'early'){
  const team=kind==='lost'?['ilyan','rask','talia','zahir']:['kael','nyra','veyr','sera'];
  const r=R.newRun({seed:'recap-'+kind,mode:'expedition',team});
  r.screen=kind==='won'?'won':'lost';r.act=kind==='won'?2:kind==='lost'?1:0;r.map=R.expeditionMap(r.seed,r.act);r.bossEncounter=worlds[r.act]!.encounters.boss[0]!;
  if(kind==='won'){
    r.stats={battles:20,rounds:93,waterEarned:340,hpLost:151,energyByHero:{kael:91,nyra:141,veyr:63,sera:81},damageByHero:{kael:142,nyra:594,veyr:239,sera:0},usesBySkill:{kael_cover:22,nyra_cut:33,nyra_sandlaeuferin:21,veyr_fragment:20,veyr_disrupt:20,sera_clean:24}};
    r.learned=['nyra_sandlaeuferin'];r.upgrades={kael_cover:'a',nyra_sandlaeuferin:'b',veyr_redirect:'a'};r.relics=['klingenoel'];
  }else if(kind==='lost'){
    r.stats={battles:11,rounds:53,waterEarned:144,hpLost:128,energyByHero:{ilyan:20,rask:50,talia:40,zahir:22},damageByHero:{ilyan:111,rask:251,talia:4,zahir:145},usesBySkill:{ilyan_rueckenwand:19,rask_rostmeissel:21,talia_wurzelmantel:18,zahir_siegelstoss:12}};
    r.learned=['ilyan_rueckenwand','rask_rostmeissel','zahir_siegelstoss'];
  }
  const save=serializeRun(r);if(!loadRun(save))throw Error('fixture rejected '+kind);
  return {r,save};
}
for(const [w,h] of [[1440,900],[390,664],[667,375]]){
  for(const kind of ['won','lost','early'] as const){
    const tag=`${w}x${h}-${kind}`;
    const c=await b.newContext({viewport:{width:w!,height:h!},...(w!<900?{isMobile:true,hasTouch:true}:{})});
    const p=await c.newPage();p.setDefaultTimeout(9000);
    p.on('pageerror',(e:Error)=>problems.push(tag+' JS '+e.message));
    p.on('response',(r:any)=>r.status()>=400&&problems.push(tag+' HTTP '+r.status()+' '+r.url()));
    const bad=(x:string)=>{throw Error(tag+' '+x)};
    const {r,save}=fixture(kind);
    const press=async(sel:string)=>{const a=p.locator(sel).first();if(w!<900)await a.tap();else await a.click();await p.waitForTimeout(500)};
    try{
      await c.addInitScript(({run,k})=>{
        localStorage.setItem('tslay.run',run);localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true,wins:k==='lost'?4:0,runs:6,unlocked:0}));
      },{run:save,k:kind});
      await p.goto(url);
      if(kind==='won'){
        await p.locator('.thanks').waitFor();
        await press('.thanks button.cta');
        await p.locator('.newcomer').waitFor();
        await press('.newcomer button.cta');
      }
      await p.locator('.end-screen').waitFor();await p.waitForTimeout(400);
      if(await p.locator('.run-recap').count()!==1)bad('recap missing');
      if(await p.locator('.recap-hero').count()!==4)bad('four cards missing');
      if((await p.locator('.end-screen').innerText()).includes('Lieblingsgriff'))bad('duplicate favorite');
      for(const row of runRecap(r)){
        const card=p.locator(`[data-recap-hero=${row.id}]`);
        const v=await card.innerText();
        if(!v.includes(row.damage.toLocaleString('de-DE')+' LP Schaden'))bad(row.id+' damage '+v);
        if(!v.includes(row.energyPercent===null?'Kein Energieeinsatz':row.energyPercent+' % Energie'))bad(row.id+' energy '+v);
        if(!v.includes(row.favorite?`${row.favorite.name} · ${row.favorite.uses.toLocaleString('de-DE')}×`:'Keine Einsätze'))bad(row.id+' favorite '+v);
        if(row.favorite?.tied&&!v.includes(row.favorite.tied+' weitere gleich oft'))bad(row.id+' tie missing');
        if(await card.locator('.recap-damage.leader').count()!==Number(row.leader))bad(row.id+' leader incorrect');
      }
      if(kind==='won'){
        const t=await p.locator('.end-unlocks').innerText();
        if(!t.includes('Ilyan ist frei')||!t.includes('Härtegrad 1 ist frei'))bad('unlock notice missing');
      }else if(await p.locator('.end-unlocks').count())bad('loss has unlock notice');
      const obj=await p.evaluate(()=>{
        const issues:string[]=[];
        const m=document.querySelector('main')!;
        if(m.scrollWidth>m.clientWidth+1)issues.push('horizontal overflow');
        const rect=(el:Element)=>el.getBoundingClientRect();
        for(const card of document.querySelectorAll('.recap-hero')){
          const a=rect(card);for(const child of card.querySelectorAll('h3,p,span,small,b,.recap-favorite,.portrait')){
            const z=rect(child);if(z.width&&z.height&&(z.left<a.left-1||z.right>a.right+1||z.top<a.top-1||z.bottom>a.bottom+1))issues.push('card content overflow '+child.textContent);
          }
        }
        const controls=rect(document.querySelector('.end-screen .actions')!);
        return {issues,scroll:m.scrollHeight-m.clientHeight,controlsBottom:Math.round(controls.bottom),height:innerHeight};
      });
      if(obj.issues.length)bad(obj.issues.join('; '));
      await p.screenshot({path:`${shots}/${tag}.png`});
      const meta=await p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.meta')!));
      if(meta.wins!==(kind==='won'?1:kind==='lost'?4:0))bad('incorrect win counting');
      if(await p.evaluate(()=>localStorage.getItem('tslay.run'))!==null)bad('finished save not cleared');
      if(kind==='lost'){
        await press('text=Noch ein Run');await p.locator('.welcome').waitFor();
      }else{
        await press('text=Zum Titel');await p.locator('.title-screen').waitFor();
      }
      console.log(tag+': all four metrics, ties and unlock, layout/CTA OK; scroll '+obj.scroll+'px, controls bottom '+obj.controlsBottom+'/'+obj.height);passed++;
    }catch(e){problems.push(String(e));}finally{await c.close();}
  }
}
await b.close();console.log('Run recap browser fixtures',passed,'/9');
if(problems.length){console.error(problems.join('\n'));process.exit(1);}
