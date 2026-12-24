/** Legacy reward labels are rendered from the current world name, not from stale saved UI text. */
import { createRequire } from 'node:module';
import legacy from '../../../tests/fixtures/saves-vor-p10.json';
import { loadRun } from '../../../src/core/save';
import * as R from '../../../src/core/run';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH??'playwright');
const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{});let count=0;
for(const [w,h] of [[1440,900],[390,664],[667,375]]){
 const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();
 await p.goto(`http://localhost:${process.env.PORT??'5199'}/`);
 for(const [key,fixture] of Object.entries(legacy).filter(([k])=>k.endsWith('bossbeute'))){
  const r=loadRun(JSON.stringify(fixture));if(!r||r.act!==0||!r.reward?.boss)throw Error('Legacy fixture '+key);
  if(r.reward.title!=='Maren liegt hinter euch'||R.rewardTitle(r)!=='Mareen liegt hinter euch')throw Error('Wrong old state/render label');
  await p.evaluate((v:string)=>{localStorage.setItem('tslay.run',v);localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true}));},JSON.stringify(fixture));
  await p.reload();await p.getByText('Weiterspielen: Mareen',{exact:false}).first().click();await p.locator('.screen.reward .head h1').waitFor();
  if((await p.locator('.screen.reward .head h1').innerText()).trim()!=='Mareen liegt hinter euch')throw Error('Incorrect label '+key);
  if((await p.locator('body').innerText()).match(/\bMaren\b/))throw Error('Legacy name visible '+key);
  count++;
 }
 await c.close();
}
await b.close();console.log('Mareen: '+count+' actual legacy reward screens, old saves intact.');
