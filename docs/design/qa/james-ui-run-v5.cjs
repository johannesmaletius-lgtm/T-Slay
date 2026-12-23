const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const [width,height]=(process.env.QA_SIZE||'1440x900').split('x').map(Number), touch=process.env.QA_TOUCH==='1';
 let p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'}),errors=[],missing=[],trace=[],count=0,finished=false,rerolled=false;
 p.setDefaultTimeout(5000);
 const press=async loc=>{if(touch){await loc.scrollIntoViewIfNeeded();await loc.tap();}else await loc.click();count++;};
 p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)missing.push([r.status(),r.url()])});
 const url=process.env.TSLAY_URL || 'http://127.0.0.1:4180/';
 if(process.env.QA_FIXED_RANDOM)await p.addInitScript(v=>{Math.random=()=>v;},Number(process.env.QA_FIXED_RANDOM));
 await p.goto(url);await p.evaluate(()=>{localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true}));});
 await p.reload();await press(p.getByRole('button',{name:'Aufbrechen'}));await press(p.getByRole('button',{name:'Weiter'}));
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')||'null'));
 const click=async selector=>{const loc=p.locator(selector).first();if(!await loc.count()||!await loc.isEnabled()||await loc.getAttribute('aria-disabled')==='true')throw Error('Missing/disabled '+selector);await press(loc);};
 const ready=async()=>{await p.evaluate(()=>document.querySelector('.battle.busy')?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));await p.waitForFunction(()=>!document.querySelector('.battle.busy'),undefined,{timeout:10000});};
 for(let i=0;i<500;i++){
  if(errors.length)throw Error(errors.join('; '));let r=await saved();
  if(!r){const end=await p.locator('main').innerText();console.log('end UI',end);finished=true;await p.screenshot({path:'/tmp/tslay-full-end-'+width+'x'+height+'.png'});break;}
  if(r.screen!=='battle') {trace.push({act:r.act,screen:r.screen,pos:r.pos,lp:Object.values(r.hp).reduce((a,v)=>a+v,0)});console.log(i,r.act,r.screen,r.pos);}
  switch(r.screen){
   case 'map':{let id=await p.evaluate(async()=>{let m=await import('/docs/design/qa/james-ui-planner.ts');return m.node(JSON.parse(localStorage.getItem('tslay.run')));});await click('.node[data-node="'+id+'"]');break;}
   case 'battle':{
    await ready();if(r.battleTier==='boss' && r.battle.round===1){console.log('BOSS',r.act,r.battle.enemies.map(e=>e.defId));await p.screenshot({path:'/tmp/tslay-v3-boss-'+width+'-'+r.act+'.png'});}
    let choice=await p.evaluate(async()=>{let m=await import('/scripts/bot.ts');let b=m.bestRound(JSON.parse(localStorage.getItem('tslay.run')).battle,7);return {plan:b.plan,turn:b.turn||null};});
    if(choice.turn)await click('.gaze button[data-to="'+choice.turn+'"]');let seq=choice.plan;
    for(const a of seq){
      if((await saved())?.screen!=='battle')break;
      const before=(await saved()).battle;
      if('item' in a){await click('.pick.bag');await click('.skill[data-item="'+a.item+'"]');if(a.targetId)await click('.unit.legal[data-uid="'+a.targetId+'"]');else await click('.skill[data-item="'+a.item+'"]');}
      else {await click('.unit[data-uid="'+a.actorId+'"]');if(await p.locator('.unit.selected').getAttribute('data-uid')!==a.actorId)throw Error('Hero selection did not reach '+a.actorId);await click('.skill[data-skill="'+a.skillId+'"]');const target=a.targetId?'.unit.legal[data-uid="'+a.targetId+'"]':'.unit.legal';await click(target);}await ready();const after=await saved();if(after?.screen==='battle' && JSON.stringify(after.battle)===JSON.stringify(before))throw Error('Skill input did not change game state: '+a.skillId);
    }
    if((await saved())?.screen==='battle'){await click('.end button');await ready();}
    break;
   }
   case 'reward': {
      const roll=p.getByRole('button',{name:/Neu auslegen/});
      if(!rerolled && await roll.count() && await roll.isEnabled()){
        const before=r.water; await press(roll); const after=await saved();
        if(after.water!==before-15 || after.reward.rerolls!==1)throw Error('Unexpected reroll result');
        console.log('reroll verified',before,after.water, 'next price',await p.getByRole('button',{name:/Neu auslegen/}).allTextContents());rerolled=true;
      }
      if(await p.locator('.reward .card:not(:disabled)').count()){let card=p.locator('.reward .card:not(:disabled)').first();if(await p.locator('.reward [data-skill-card]:not(:disabled)').count()) card=p.locator('.reward [data-skill-card]:not(:disabled)').first();await press(card);if(await card.count()&&await card.evaluate(e=>e.classList.contains('swap-sure')).catch(()=>false))await press(card);}
      else {const cont=p.locator('.reward .actions button').last();await press(cont);}
      break;
    }
   case 'rest': {let hp=r.team.reduce((a,id)=>a+r.hp[id]/r.maxHp[id],0)/r.team.length;let target=hp<.7?'.rest .card:first-child:not(:disabled)':'.rest .card:nth-child(2):not(:disabled)';if(await p.locator(target).count())await click(target);else await click('.rest .actions button');break;}
   case 'shop': {let hp=r.team.reduce((a,id)=>a+r.hp[id]/r.maxHp[id],0)/r.team.length;let sel='.shop .card:not(:disabled)';let cards=await p.locator(sel).all();let found=false;for(let j=0;j<cards.length;j++){if(hp>=.6&&await cards[j].getAttribute('data-shop-kind')==='heal')continue;await press(cards[j]);if(await cards[j].count()&&await cards[j].evaluate(e=>e.classList.contains('swap-sure')).catch(()=>false))await press(cards[j]);found=true;break;}if(!found)await click('.shop .actions button');break;}
   case 'contract': await click('.contract button[data-contract]');break;
   case 'learn': {let card=p.locator('.learn .card:not(:disabled)').first();await press(card);if(await card.count()&&await card.evaluate(e=>e.classList.contains('swap-sure')).catch(()=>false))await press(card);break;}
   case 'event':if(await p.locator('.choice:not(:disabled)').count()) await click('.choice:not(:disabled)');else await click('.event .actions button');break;
   case 'interlude':await p.screenshot({path:'/tmp/tslay-world-'+width+'x'+height+'-'+r.act+'.png'});await click('.interlude button');break;
   default: throw Error('unhandled '+r.screen);
  }
  await p.waitForTimeout(20);
 }
 console.log(JSON.stringify({finished,width,height,touch,rerolled,clicks:count,trace,errors,missing},null,2));await b.close();if(!finished || errors.length || missing.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
