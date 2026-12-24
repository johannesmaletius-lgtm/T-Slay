/** Render every named elite and new normal sprite, then remove a real partner in all three planet palettes. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { enemyById } from '../../../src/content/enemies';
import { worlds } from '../../../src/content/worlds';
import { bonusOf, createBattle } from '../../../src/core/battle';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH??'playwright');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS; if(shots)mkdirSync(shots,{recursive:true});
const bad:string[]=[];let rendered=0,pairs=0;
const normals=[['hafensender','kettenwart','ebbejaeger'],['spiegelspaeher','schleierwacht','wundschakal'],['nahtknacker','leitungsdrohne','aetzwerfer']];
function fixture(act:number,ids:string[],tier:'normal'|'elite',partner=false){
 const r=R.newRun({seed:'p21-browser',mode:'expedition'});
 r.act=act;r.map=R.expeditionMap(r.seed,act);r.bossEncounter=worlds[act]!.encounters.boss[0]!;
 const node=r.map.nodes.find(n=>n.layer===0)!;node.type=tier==='elite'?'elite':'battle';r.screen='battle';r.pos=node.id;r.path=[node.id];r.battleTier=tier;
 const cfg=ids.map(id=>enemyById[id]!);
 const battle=createBattle({seed:321,team:r.team,enemies:cfg,hazard:worlds[act]!.hazard}).state;
 if(partner){battle.enemies[1]!.hp=1;battle.enemies[1]!.block=0}
 r.battle=battle;return r;
}
await Promise.all([[1440,900],[390,664],[667,375]].map(async([w,h])=>{
 const tag=w+'x'+h,c=await b.newContext({viewport:{width:w!,height:h!},...(w!<900?{isMobile:true,hasTouch:true}:{})}),p=await c.newPage();
 p.setDefaultTimeout(10000);p.on('pageerror',(e:Error)=>bad.push(tag+' JS '+e.message));p.on('response',(r:any)=>{if(r.status()>=400)bad.push(tag+' HTTP '+r.url())});
 const url='http://localhost:'+(process.env.PORT??'5199')+'/';
 await p.goto(url);await p.evaluate(()=>localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true,wins:4})));
 const press=async(sel:string)=>{const a=p.locator(sel).first();if(w!<900)await a.tap();else await a.click();};
 const load=async(r:R.RunState)=>{const s=serializeRun(r);if(!loadRun(s))throw Error('Rejected fixture');await p.evaluate((v:string)=>localStorage.setItem('tslay.run',v),s);await p.reload();await press('text=Weiterspielen');await p.locator('.battle').waitFor();await p.waitForTimeout(475);};
 const inspect=async(ids:string[],act:number,key:string)=>{
  for (const id of ids){
    const u=p.locator('.unit[data-def="'+id+'"]').first(), img=u.locator('img').first();
    if(!(await u.isVisible()))bad.push(tag+' '+key+' '+id+' not visible');
    if(await img.count()){
      const ok=await img.evaluate(async(el:HTMLImageElement)=>{try{await el.decode()}catch{}return el.complete&&el.naturalWidth>0});
      if(!ok)bad.push(tag+' '+key+' '+id+' bitmap unloaded');
      const src=await img.getAttribute('src'); if(id===normals[act]![0]||id===normals[act]![1]||id===normals[act]![2]||!['klippenwaechter','flutlotsin','erntekoloss','vordenker','arenachampion','wurzelmutter'].includes(id)){
      if(!src?.includes(id))bad.push(tag+' '+id+' actual art missing');
      if(act===0&&!src?.includes('-day.webp')||act===1&&!src?.includes('-day.webp')||act===2&&!src?.includes('-ink.webp'))bad.push(tag+' '+id+' wrong variant');
      }
    }else bad.push(tag+' '+id+' image absent');
  }
  const layout=await p.locator('main').evaluate((m:HTMLElement)=>m.scrollWidth<=m.clientWidth+2&&m.scrollHeight<=m.clientHeight+2);
  if(!layout)bad.push(tag+' '+key+' overflow');
  if(shots&&w===1440)await p.screenshot({path:shots+'/'+key+'-'+tag+'.png'});
  rendered++;
 };
 for(let a=0;a<3;a++){
   const ns=normals[a]!;
   await load(fixture(a,ns,'normal'));await inspect(ns,a,'normal-'+a);
   for(const e of [...worlds[a]!.encounters.elite,...worlds[a]!.expedition.elite].flat()){
    await load(fixture(a,[e],'elite'));await inspect([e],a,e);
   }
   const partner=fixture(a,ns.slice(0,2),'normal',true);let before=bonusOf(partner.battle!,partner.battle!.enemies[0]!);
   if(before<=0)bad.push(tag+' '+ns[0]+' partner inactive at start');
   await load(partner);
   const main='.unit[data-uid=e0] .tag .main b';
   const raw0=Number(await p.locator(main).innerText());
   await press('[data-key=held-nyra]');await press('[data-skill=nyra_cut]');await press('[data-uid=e1]');
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('tslay.run')!).battle.enemies[1].hp===0);
   const saved=loadRun(await p.evaluate(()=>localStorage.getItem('tslay.run')))!;
   if(bonusOf(saved.battle!,saved.battle!.enemies[0]!)!==0)bad.push(tag+' '+ns[0]+' partner bonus survives death');
   await p.waitForTimeout(500);const raw1=Number(await p.locator(main).innerText());
   if(raw0-raw1!==before)bad.push(tag+' '+ns[0]+' wrong visible delta '+raw0+'/'+raw1);
   pairs++;
 }
 await c.close();
}));
await b.close();console.log('P21 fixture starts',rendered,'actual partner kills',pairs,bad.length?'\n'+bad.join('\n'):'no layout/JS/HTTP/errors');process.exitCode=bad.length?1:0;
