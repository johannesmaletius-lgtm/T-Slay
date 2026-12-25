/** Narrative QA in the real built app, actual event choice clicks and all world transitions. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import * as R from '../../../src/core/run';
import { serializeRun, loadRun } from '../../../src/core/save';
import { worlds } from '../../../src/content/worlds';
import { events } from '../../../src/content/events';
import { heroes } from '../../../src/content/heroes';
import { tell } from '../../../src/ui/text';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH??'playwright');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const url=`http://localhost:${process.env.PORT??5199}/`;
const shots=process.env.SHOTS; if(shots)mkdirSync(shots,{recursive:true});
const issues:string[]=[];let interludes=0, choices=0, biographies=0, gentle=0;
const meta={fast:true,motion:false,sound:false,tutorialDone:true,wins:4,unlocked:0};
const alt=['ilyan','rask','talia','zahir'];
const fixture=(act:number,team:string[]=alt)=>{ const r=R.newRun({seed:'p22-text-qa',mode:'expedition',team});r.act=act;r.map=R.expeditionMap(r.seed,act);r.bossEncounter=worlds[act]!.encounters.boss[0]!;r.water=150;return r; };
await Promise.all([[1440,900],[390,664],[667,375]].map(async([w,h])=>{
 const tag=w+'x'+h,c=await b.newContext({viewport:{width:w!,height:h!},...(w!<900?{isMobile:true,hasTouch:true}:{})}),p=await c.newPage();
 p.setDefaultTimeout(12000);
 p.on('pageerror',(e:Error)=>issues.push(tag+' JS '+e.message));p.on('response',(r:any)=>{if(r.status()>=400)issues.push(tag+' HTTP '+r.url())});
 const press=async(sel:string)=>{const a=p.locator(sel).first();await a.scrollIntoViewIfNeeded();if(w!<900)await a.tap();else await a.click();};
 const check=async(sel:string,expected:string)=>{const el=p.locator(sel).first();await el.waitFor();const t=(await el.innerText()).replace(/\s+/g,' ');if(!t.includes(expected.replace(/\s+/g,' ')))throw Error(tag+' wrong text '+sel+' : '+t.slice(0,160));const ok=await p.locator('main').evaluate((m:HTMLElement)=>m.scrollWidth<=m.clientWidth+2);if(!ok)throw Error(tag+' horizontal overflow '+sel);};
 const save=async(r:R.RunState)=>{const s=serializeRun(r);if(!loadRun(s))throw Error('Rejected '+r.screen+' act'+r.act);await p.evaluate(({s,meta})=>{localStorage.setItem('tslay.run',s);localStorage.setItem('tslay.meta',JSON.stringify(meta))},{s,meta});await p.reload();await press('text=Weiterspielen');};
 const dismiss=async()=>{await p.evaluate((m)=>{localStorage.removeItem('tslay.run');localStorage.setItem('tslay.meta',JSON.stringify(m))},meta);await p.reload();};
 try {
  await p.goto(url);await dismiss();
  await press('text=Aufbrechen');await check('.welcome .story','Mein Name ist Rovan.');gentle++;
  await press('text=Direkt aufbrechen');await p.locator('.team-screen').waitFor();await press('.team-screen footer .cta.main');
  await check('.interlude .story',tell(worlds[0]!.intro,['kael','nyra','veyr','sera']));interludes++;
  if(await p.locator('.interlude .cta.main').evaluate((e:HTMLElement)=>e.getBoundingClientRect().bottom>innerHeight+2))throw Error(tag+' intro CTA clipped');
  await p.locator('.interlude img.art').evaluate(async(img:HTMLImageElement)=>{await img.decode();if(!img.naturalWidth)throw Error('art missing')});if(shots)await p.screenshot({path:shots+'/mareen-'+tag+'.png',fullPage:false});
  await press('.interlude .cta.main');await p.locator('main .contract,main .map').first().waitFor();
  for(let act=1;act<3;act++){
   const r=fixture(act);r.screen='interlude';await save(r);await check('.thanks .story',worlds[act-1]!.thanks.text);gentle++;
   await press('.thanks .cta.main');await check('.interlude .story',tell(worlds[act]!.intro,alt));interludes++;
   if(await p.locator('.interlude .cta.main').evaluate((e:HTMLElement)=>e.getBoundingClientRect().bottom>innerHeight+2))throw Error(tag+' transition CTA clipped');
   await p.locator('.interlude img.art').evaluate(async(img:HTMLImageElement)=>{await img.decode();if(!img.naturalWidth)throw Error('art missing')});if(shots)await p.screenshot({path:shots+'/'+worlds[act]!.name+'-'+tag+'.png',fullPage:false});
   await press('.interlude .cta.main');await p.locator('main .contract,main .map').first().waitFor();
  }
  for(const event of events) for(let i=0;i<2;i++){
   const act=event.world?worlds.findIndex(w=>w.id===event.world):0,r=fixture(act);r.screen='event';r.eventId=event.id;r.eventChoice=null;const n=r.map.nodes.find(n=>n.layer===0)!;n.type='event';r.pos=n.id;r.path=[n.id];await save(r);
   await check('.event .story',tell(event.text,alt));
   if(shots&&event.id==='hafenmeisterin'&&i===0)await p.screenshot({path:shots+'/event-'+tag+'.png',fullPage:false});
   await press('.event .choice:nth-child('+(i+1)+')');
   await check('.event .story',tell(event.choices[i]!.after,alt));
   const changed=loadRun(await p.evaluate(()=>localStorage.getItem('tslay.run')));if(changed?.eventChoice!==i)throw Error('wrong event choice state');
   if(!(await p.locator('.event .cta.main').isEnabled()))throw Error('continue disabled');
   await p.locator('.event .cta.main').scrollIntoViewIfNeeded();choices++;
  }
  await dismiss();await press('text=Handbuch');await press('.book header .tabs button:nth-child(2)');
  for(const hero of heroes){await press('.face-tab[data-hero="'+hero.id+'"]');const d=p.locator('.hero-page .hero-background summary');await d.scrollIntoViewIfNeeded();await d.click();if((await p.locator('.hero-page .hero-background p').innerText()).split(' ').length<30)throw Error('bio missing');if(await p.locator('main').evaluate((m:HTMLElement)=>m.scrollWidth>m.clientWidth+2))throw Error('hero page overflow');biographies++;}
 }catch(e){issues.push(tag+' '+String(e)+' | screen '+(await p.locator('main').innerText()).slice(0,240));if(shots)await p.screenshot({path:shots+'/failure-'+tag+'.png'})}finally{await c.close()}
}));
await b.close();console.log({interludes,choices,biographies,gentle,issues});process.exitCode=issues.length?1:0;
