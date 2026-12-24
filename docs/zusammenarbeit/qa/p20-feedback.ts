/** Real browser feedback and latency check against same-build pre-effect baseline. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { enemyById } from '../../../src/content/enemies';
import { worlds } from '../../../src/content/worlds';
import { createBattle, useSkill } from '../../../src/core/battle';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS; if(shots) mkdirSync(shots,{recursive:true});
const rootUrl=`http://localhost:${process.env.PORT??'5199'}/`;
const baselineUrl=process.env.BASELINE_PORT?`http://localhost:${process.env.BASELINE_PORT}/`:null;
const team=['kael','nyra','veyr','sera'];
const cases=[
 {actorId:'nyra',skillId:'nyra_cut',targetId:'e0',fx:['hit']},
 {actorId:'nyra',skillId:'nyra_flurry',targetId:'e0',fx:['heavy'],marked:true},
 {actorId:'kael',skillId:'kael_cover',targetId:'nyra',fx:['guard']},
 {actorId:'sera',skillId:'sera_reserve',targetId:'kael',fx:['heal']},
 {actorId:'nyra',skillId:'nyra_trail',targetId:'e0',fx:['hit','status']},
];
const issues:string[]=[];
let casesRun=0;
const times:Record<string,{save:number,settle:number}>={};
function fixture(act:number,marked=false) {
 const r=R.newRun({seed:'p20-feedback',mode:'expedition',team});
 r.act=act; r.map=R.expeditionMap(r.seed,act);r.bossEncounter=worlds[act]!.encounters.boss[0]!;
 const battle=createBattle({seed:321,team,enemies:[{...enemyById['hafenbastion']!,maxHp:100,startBlock:0,script:[{kind:'rest'}],reacts:undefined}]}).state;
 battle.heroes.find(h=>h.uid==='kael')!.hp=11;
 battle.enemies[0]!.marked=marked;
 const run:R.RunState={...r,screen:'battle',battleTier:'normal',battle};
 const save=serializeRun(run); if(!loadRun(save))throw Error('invalid fixture');
 return {save,battle};
}
for(const [act,[w,h]] of [[1440,900],[390,664],[667,375]].entries()){
 for(const mode of ['normal','fast','still'] as const){
  const c=await browser.newContext({viewport:{width:w!,height:h!},reducedMotion:mode==='still'?'reduce':'no-preference',...(w!<900?{isMobile:true,hasTouch:true}:{})});
  const p=await c.newPage();p.setDefaultTimeout(7500);
  p.on('pageerror',(e:Error)=>issues.push('JS '+e.message));p.on('response',(r:any)=>r.status()>=400&&issues.push('HTTP '+r.status()+': '+r.url()));
  const press=async(sel:string)=>{const a=p.locator(sel).first();if(w!<900)await a.tap();else await a.click();};
  for(const [kind,url] of ([['baseline',baselineUrl],['new',rootUrl]] as const)){
   if(!url)continue;
   for(const action of cases) {
    // All modes exhaustively on new build; baseline needs single matching timing sample per action on desktop.
    if(kind==='baseline'&&(act!==0||mode==='still'))continue;
    const label=`${kind} ${w}x${h} ${mode} ${action.skillId}`;
    const {save,battle}=fixture(act,action.marked);
    try{
     await p.goto(url);
     await p.evaluate(({save,mode})=>{localStorage.setItem('tslay.run',save);localStorage.setItem('tslay.meta',JSON.stringify({fast:mode==='fast',motion:mode!=='still',sound:false,tutorialDone:true,wins:4}));},{save,mode});
     await p.reload();await press('text=Weiterspielen');await p.locator('.battle').waitFor();
     await p.waitForTimeout(380);
     await press(`[data-key=held-${action.actorId}]`);await press(`[data-skill=${action.skillId}]`);
     await p.evaluate(()=>{
      const track={start:0,save:0,settle:0,fx:[] as {kind:string,ms:number,aria:string|null,pointer:string,overflow:boolean}[],duplicates:false};
      (window as any).__p20fx=track;
      const battle=document.querySelector('.battle')!;
      document.addEventListener('pointerdown',()=>{if(!track.start)track.start=performance.now();},{capture:true,once:true});
      const old=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){if(key==='tslay.run'&&track.start&&!track.save)track.save=performance.now();return old.call(this,key,value)};
      new MutationObserver(rs=>{for(const r of rs){
       if(r.type==='attributes'&&track.save&&!battle.classList.contains('busy')&&!track.settle)track.settle=performance.now();
       for(const n of r.addedNodes)if(n instanceof HTMLElement&&n.classList.contains('combat-fx')){
        const style=getComputedStyle(n), rect=n.getBoundingClientRect(), main=document.querySelector('main')!;
        track.fx.push({kind:[...n.classList].find(c=>c.startsWith('fx-'))!.slice(3),ms:parseFloat(style.animationDuration)*1000,aria:n.getAttribute('aria-hidden'),pointer:style.pointerEvents,overflow:rect.width>innerWidth||main.scrollWidth>main.clientWidth+2||rect.height>innerHeight});
        if(n.parentElement!.querySelectorAll('.combat-fx').length>1)track.duplicates=true;
       }
      }}).observe(battle,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
     });
     const result=useSkill(battle,{actorId:action.actorId,skillId:action.skillId,targetId:action.targetId});
     if(!result.ok)throw Error('bad core fixture');
     await press(`[data-uid=${action.targetId}]`);
     if(shots&&kind==='new'&&mode==='normal'&&((act===0&&action.skillId==='nyra_cut')||(act===1&&action.skillId==='kael_cover')||(act===2&&action.skillId==='sera_reserve'))){
       await p.locator('.combat-fx').first().waitFor();
       await p.screenshot({path:`${shots}/${w}x${h}-${action.fx[0]}.png`});
     }
     await p.waitForFunction(()=>{const t=(window as any).__p20fx;return t?.settle>0});
     const tracker=await p.evaluate(()=>(window as any).__p20fx);
     const state=loadRun(await p.evaluate(()=>localStorage.getItem('tslay.run')))!.battle;
     if(JSON.stringify(state)!==JSON.stringify(result.state))throw Error('save differs from core action');
     const expected=kind==='new'&&mode!=='still'?action.fx:[];
     if(JSON.stringify(tracker.fx.map((x:any)=>x.kind))!==JSON.stringify(expected))throw Error('effect kinds '+JSON.stringify(tracker.fx)+' expected '+expected);
     if(tracker.duplicates||tracker.fx.some((x:any)=>x.aria!=='true'||x.pointer!=='none'||x.overflow))throw Error('effect overlay accessibility/layout');
     if(expected.length&&tracker.fx.some((x:any)=>x.ms<(mode==='fast'?100:260)||x.ms>(mode==='fast'?210:450)))throw Error('effect duration out of range');
     await p.waitForFunction(()=>!document.querySelector('.combat-fx'));
     const timing={save:Math.round(tracker.save-tracker.start),settle:Math.round(tracker.settle-tracker.start)};
     times[label]=timing;casesRun++;
     console.log(label, 'save',timing.save,'ms, settles',timing.settle,'ms, effects',expected.join('+')||'none');
    }catch(e){issues.push(label+' '+String(e));}
   }
  }
  await c.close();
 }
}
await browser.close();
const paired=Object.entries(times).filter(([k])=>k.startsWith('baseline')).map(([k,b])=>{const n=times[k.replace('baseline','new')];return n?{action:k,saveDelta:n.save-b.save,settleDelta:n.settle-b.settle}:null;}).filter(x=>x!==null);
console.log('PAIRED LATENCY',JSON.stringify(paired));
console.log('Passed cases:',casesRun,'issues',issues.length);
if(issues.length){console.error(issues.join('\n'));process.exit(1);}
