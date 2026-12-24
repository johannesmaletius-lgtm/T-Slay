/** Fully blocked hit and a second tap while feedback is playing. */
import { createRequire } from 'node:module';
import { enemyById } from '../../../src/content/enemies';
import { createBattle,useSkill } from '../../../src/core/battle';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH??'playwright');
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const team=['kael','nyra','veyr','sera'];
for (const [w,h] of [[1440,900],[390,664],[667,375]]) {
 const c=await b.newContext({viewport:{width:w!,height:h!},...(w!<900?{isMobile:true,hasTouch:true}:{})});
 const p=await c.newPage(); p.setDefaultTimeout(5000);
 const press=async(sel:string)=>{const a=p.locator(sel).first();if(w!<900)await a.tap();else await a.click();};
 const r=R.newRun({seed:'p20-feedback-skip',mode:'expedition',team});
 const battle=createBattle({seed:321,team,enemies:[{...enemyById['hafenbastion']!,maxHp:100,startBlock:20,script:[{kind:'rest'}],reacts:undefined}]}).state;
 const run:R.RunState={...r,screen:'battle',battleTier:'normal',battle};
 const save=serializeRun(run);if(!loadRun(save))throw Error('save invalid');
 await p.goto(`http://localhost:${process.env.PORT??'5199'}/`);
 await p.evaluate(s=>{localStorage.setItem('tslay.run',s); localStorage.setItem('tslay.meta',JSON.stringify({fast:false,motion:true,sound:false,tutorialDone:true}));},save);
 await p.reload();await press('text=Weiterspielen');await p.locator('.battle').waitFor();await p.waitForTimeout(380);
 await press('[data-key=held-nyra]');await press('[data-skill=nyra_cut]');const box=await p.locator('[data-key=held-kael]').boundingBox();if(!box)throw Error('missing target');await p.evaluate(()=>document.addEventListener('pointerdown',e=>{(window as any).__lastDown={busy:!!document.querySelector('.battle.busy'),fx:document.querySelectorAll('.combat-fx').length,target:(e.target as Element).closest('button')?.getAttribute('data-key')};},true));await press('[data-uid=e0]');await p.locator('[data-uid=e0] .fx-guard').waitFor();
 if(await p.locator('[data-uid=e0] .fx-hit').count())throw Error('fully blocked hit showed damage effect');
 if(!await p.locator('.battle.busy').count())throw Error('skip test not busy');
 if(w!<900)await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);else await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 const down=await p.evaluate(()=>(window as any).__lastDown);console.log('skip pointer',down);if(!down?.busy||!down?.fx)throw Error('skip tap not during active feedback');if(await p.locator('.combat-fx').count())throw Error('skip left FX behind');
 await p.waitForFunction(()=>!document.querySelector('.battle.busy'));
 const expected=useSkill(battle,{actorId:'nyra',skillId:'nyra_cut',targetId:'e0'}).state;
 const actual=loadRun(await p.evaluate(()=>localStorage.getItem('tslay.run')))!.battle;
 if(JSON.stringify(actual)!==JSON.stringify(expected)||actual!.enemies[0]!.hp!==100)throw Error('skip changed state');
 console.log(w+'x'+h+' blocked impact, second tap clears FX immediately, exact saved core state');
 await c.close();
}
await b.close();
