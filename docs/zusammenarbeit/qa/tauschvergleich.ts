/** Run against preview server:
 * PLAYWRIGHT_PATH=/path/to/playwright CHROMIUM_PATH=/path/to/chromium PORT=5199 SHOTS=/tmp npx vite-node docs/zusammenarbeit/qa/tauschvergleich.ts
 * Defaults to Playwright installation in project; CHROMIUM_PATH optional.
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
import { resolveSkill } from '../../../src/core/battle';
import { describeSkill } from '../../../src/ui/text';
import { altById } from '../../../src/content/alternatives';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox','--disable-dev-shm-usage'] } : {});
const url = `http://localhost:${process.env.PORT ?? '5199'}/`, shots = process.env.SHOTS ?? tmpdir();
const seed = R.newRun({ seed: 'vergleich-p20', mode: 'expedition' });
const built = { ...seed, water: 150, learned: ['kael_standhalten'], upgrades: { kael_standhalten: 'a' as const, nyra_flurry: 'a' as const }, mods: { kael_standhalten: 'rand', sera_pulse: 'leicht' } };
const offered = 'kael_schulter', old = resolveSkill('kael_standhalten', built.upgrades)!, next = resolveSkill(offered,{})!;
const reward = (r: R.RunState, id = offered): R.RunState => ({ ...r, screen:'reward', reward:{ title:'Beute', water:0, boons:[{kind:'skill',id},{kind:'upgrade',id:'nyra_cut_a'}], relics:[], boonTaken:false, relicTaken:false, boss:false } });
const shop: R.RunState = { ...built, screen:'shop', shop:[{ kind:'skill', id:offered, price:45, sold:false }, {kind:'skill',id:'kael_schildtausch', price:500, sold:false}, {kind:'relic',id:'bruchstein',price:100,sold:false}] };
const camp: R.RunState = { ...built, screen:'rest', restUsed:[] };
const problems:string[] = [];
await Promise.all([[1440,900],[390,664],[667,375]].map(async ([w,h]) => {
  const size = `${w}x${h}`, touch=w<900;
  const c=await b.newContext({viewport:{width:w,height:h},...(touch?{hasTouch:true,isMobile:true}:{})});
  const p=await c.newPage();
  const fail=(m:string)=>problems.push(size+': '+m);
  const is=(ok:boolean,m:string)=>{if(!ok) fail(m)};
  p.on('pageerror',(e:Error)=>fail('JS '+e.message)); p.on('response',(r:any)=>{if(r.status()>=400&&r.url().startsWith(url)) fail('HTTP '+r.url())});
  const press=async(sel:string)=>{const l=p.locator(sel).first(); if(touch) await l.tap(); else await l.click(); await p.waitForTimeout(330);};
  const get=()=>p.evaluate(()=>localStorage.getItem('tslay.run'));
  const load=async(r:R.RunState)=>{const text=serializeRun(r); if(!loadRun(text)) throw Error('Invalid fixture'); await p.goto(url); await p.evaluate((t:string)=>{ localStorage.setItem('tslay.run',t); localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true}));},text); await p.reload(); await press('text=Weiterspielen');};
  const modal='dialog.swap-dialog[open]';
  const inspect=async(tag:string,oldDef=old,nextDef=next,engraved=true)=>{
    const text=await p.locator(modal).innerText();
    is(text.includes('VORHER · Ausgerüstet')&&text.includes('NACHHER · Neue Technik'),'labels '+tag);
    is(text.includes(oldDef.name)&&text.includes(nextDef.name),'names '+tag);
    is(text.includes(describeSkill(oldDef))&&text.includes(describeSkill(nextDef)),'effects '+tag);
    for(const label of ['Kosten','Pause','Limit','Zielwahl']) is(text.includes(label),'row '+label+' '+tag);
    if(engraved) is(text.includes('Randschutz')&&text.includes('Beim Einsatz erhält der handelnde Held 2 Block.')&&text.includes('Geht verloren:'),'old engraving '+tag);
    const layout=await p.locator(modal).evaluate((d:HTMLDialogElement)=>{
      const r=d.getBoundingClientRect(), footer=d.querySelector('.swap-dialog-foot')!.getBoundingClientRect(), body=d.querySelector('.swap-dialog-body')!;
      return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&footer.bottom<=innerHeight+1&&body.scrollWidth<=body.clientWidth+1;
    });
    is(layout,'modal overflow ' + tag);
    await p.screenshot({path:`${shots}/swap-${size}-${tag}.png`});
  };

  // Reward: browsing/cancel never takes anything, confirm applies exact core outcome.
  const rew=reward(built);
  await load(rew); const saved=await get();
  const card=p.locator(`[data-skill-card=${offered}]`);
  is((await card.innerText()).includes(old.name)&&(await card.innerText()).includes(next.name),'card actual old/new');
  await press(`[data-skill-card=${offered}]`); is(await get()===saved,'reward preview consumed'); await inspect('reward');
  await press('.swap-cancel'); is(!await p.locator(modal).count()&&await get()===saved,'reward cancel changed save');
  await press(`[data-skill-card=${offered}]`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  is(!await p.locator(modal).count()&&await get()===saved,'Escape must close only preview');
  await press(`[data-skill-card=${offered}]`); await press('.swap-confirm');
  is(JSON.stringify(loadRun(await get()))===JSON.stringify(R.takeBoon(rew,0)),'reward wrong transaction');

  // Market: actual price and exact single spend; sold remains disabled.
  await load(shop); await press('[data-shelf=skills]'); const funds=await get();
  await press(`[data-skill-card=${offered}]`); await inspect('market');
  is((await p.locator('.swap-confirm').innerText()).includes('45 Wasser'),'market price missing');
  await press('.swap-cancel'); is(await get()===funds,'market cancel charged');
  await press(`[data-skill-card=${offered}]`); await press('.swap-confirm');
  const bought=loadRun(await get()); is(JSON.stringify(bought)===JSON.stringify(R.buy(shop,0))&&bought?.water===105,'market charge wrong');
  is(await p.locator(`[data-skill-card=${offered}]`).isDisabled(),'sold reenabled');

  // Camp: actual slot from previous swap, return to starting technique; cancel is free.
  await load(camp); await press('button.card:has-text("Umlernen")');
  await press('[data-hero=kael]'); await press('[data-slot="1"]'); const learning=await get();
  await press('[data-skill-card=kael_cover]'); await inspect('camp-back',old,resolveSkill('kael_cover',{})!);
  is((await p.locator('.swap-confirm').innerText()).includes('1 Lageraktion'),'camp cost missing');
  await press('.swap-cancel'); is(await get()===learning,'camp cancel took action');
  await press('[data-skill-card=kael_cover]'); await press('.swap-confirm');
  is(JSON.stringify(loadRun(await get()))===JSON.stringify(R.relearn(R.restRelearn(camp),'kael_standhalten')),'camp swap wrong');

  // No improvement or engraving: still must deliberately confirm (do not double-click).
  const plain=reward({ ...seed, water: 20 }, 'nyra_sandlaeuferin');
  await load(plain); const untouched=await get();
  await press('[data-skill-card=nyra_sandlaeuferin]');
  await inspect('plain',resolveSkill('nyra_cut',{})!,resolveSkill('nyra_sandlaeuferin',{})!,false);
  is(await get()===untouched,'plain preview auto-swapped');
  await press('.swap-confirm'); is(JSON.stringify(loadRun(await get()))===JSON.stringify(R.takeBoon(plain,0)),'plain confirm wrong');

  // Actual even normal Expedition victory: show two optional, distinct choices; skip no bonus and confirm exactly one.
  const entry = R.enterNode({ ...seed, wins: 1, screen: 'map', pos: null }, seed.map.nodes[0]!.id);
  const battle = structuredClone(entry.battle!); battle.phase = 'won'; battle.enemies.forEach(e => e.hp = 0);
  const practice = R.finishBattle({ ...entry, battle, battleTier: 'normal' });
  is(practice.reward!.practiceSwap === true && practice.reward!.boons.length === 2, 'practice missing 2 options');
  const practiceId = (practice.reward!.boons[0] as Extract<R.Boon,{kind:'skill'}>).id, oldId = R.swapPreview(practice, practiceId)!.off;
  is(altById[practiceId]!.hero !== altById[(practice.reward!.boons[1] as Extract<R.Boon,{kind:'skill'}>).id]!.hero, 'practice duplicated hero');
  await load(practice);
  is((await p.locator('.group h2').innerText()).includes('Neue Technik?'), 'practice title');
  is(!await p.getByText('Neu auslegen', {exact:false}).count(), 'practice reroll visible');
  const psaved = await get();
  await press(`[data-skill-card=${practiceId}]`); await inspect('practice',resolveSkill(oldId,practice.upgrades)!,resolveSkill(practiceId,{})!,false);
  await press('.swap-cancel'); is(await get()===psaved,'practice preview consumed');
  await press('text=Beibehalten'); is(JSON.stringify(loadRun(await get()))===JSON.stringify(R.leaveReward(practice)), 'practice skip incorrect');
  await load(practice); await press(`[data-skill-card=${practiceId}]`); await press('.swap-confirm');
  is(JSON.stringify(loadRun(await get()))===JSON.stringify(R.takeBoon(practice,0)), 'practice confirm incorrect');

  // Handbook: current technique is the reference before all alternatives.
  await load(camp); await press('[aria-label="Pause und Einstellungen"]'); await press('.sheet >> text=Handbuch'); await press('.book [role=tab]:has-text("Helden")');
  await press('.book [data-hero=kael]'); const rows=p.locator('.book .slots section').nth(1).locator('.sk');
  is((await rows.first().innerText()).includes(old.name)&&(await rows.first().innerText()).includes('VORHER · Ausgerüstet'),'handbook reference not first');
  is((await rows.nth(1).innerText()).includes('Ersetzt: '+old.name),'handbook alternatives lack direct reference');
  await c.close();
  console.log(size+' complete');
}));
await b.close();
console.log(problems.length?problems.join('\n'):'No problems.');
process.exitCode=problems.length?1:0;
