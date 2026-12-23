const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[],missing=[],trace=[],count=0,finished=false;
 p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)missing.push([r.status(),r.url()])});
 const url=process.env.TSLAY_URL || 'http://127.0.0.1:4180/';
 await p.goto(url);await p.evaluate(()=>{localStorage.setItem('tslay.meta',JSON.stringify({fast:true,motion:false,sound:false,tutorialDone:true}));});
 await p.reload();await p.getByRole('button',{name:'Aufbrechen'}).click();await p.getByRole('button',{name:'Weiter'}).click();
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')||'null'));
 const click=async selector=>{let ok=await p.evaluate(s=>{let e=document.querySelector(s);if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return false;e.click();return true;},selector);if(!ok)throw Error('Missing/disabled '+selector);count++;};
 const ready=async()=>{await p.evaluate(()=>document.querySelector('.battle.busy')?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));await p.waitForFunction(()=>!document.querySelector('.battle.busy'),undefined,{timeout:10000});};
 for(let i=0;i<500;i++){
  if(errors.length)throw Error(errors.join('; '));let r=await saved();
  if(!r){const end=await p.locator('main').innerText();console.log('end UI',end);finished=true;await p.screenshot({path:'/tmp/tslay-full-end.png'});break;}
  if(r.screen!=='battle') {trace.push({act:r.act,screen:r.screen,pos:r.pos,lp:Object.values(r.hp).reduce((a,v)=>a+v,0)});console.log(i,r.act,r.screen,r.pos);}
  switch(r.screen){
   case 'map':{let id=await p.evaluate(async()=>{let m=await import('/docs/design/qa/james-ui-planner.ts');return m.node(JSON.parse(localStorage.getItem('tslay.run')));});await click('.node[data-node="'+id+'"]');break;}
   case 'battle':{
    await ready();let seq=await p.evaluate(async()=>{let m=await import('/docs/design/qa/james-ui-planner.ts');return m.plan(JSON.parse(localStorage.getItem('tslay.run')).battle);});
    for(const a of seq){
      if((await saved())?.screen!=='battle')break;
      await click('.unit[data-uid="'+a.actorId+'"]');await click('.skill[data-skill="'+a.skillId+'"]');
      const target=a.targetId?'.unit.legal[data-uid="'+a.targetId+'"]':'.unit.legal';
      await click(target);await ready();
    }
    if((await saved())?.screen==='battle'){await click('.end button');await ready();}
    break;
   }
   case 'reward': if(await p.locator('.reward .card:not(:disabled)').count())await click('.reward .card:not(:disabled)');else await click('.reward .actions button');break;
   case 'rest': {let hp=r.team.reduce((a,id)=>a+r.hp[id]/r.maxHp[id],0)/r.team.length;let target=hp<.7?'.rest .card:first-child:not(:disabled)':'.rest .card:nth-child(2):not(:disabled)';if(await p.locator(target).count())await click(target);else await click('.rest .actions button');break;}
   case 'shop': {let hp=r.team.reduce((a,id)=>a+r.hp[id]/r.maxHp[id],0)/r.team.length;let sel='.shop .card:not(:disabled)';let cards=await p.locator(sel).all();let found=false;for(let j=0;j<cards.length;j++){if(hp>=.6&&(await cards[j].innerText()).includes('Warme Mahlzeit'))continue;await cards[j].click();count++;found=true;break;}if(!found)await click('.shop .actions button');break;}
   case 'event':if(await p.locator('.choice:not(:disabled)').count()) await click('.choice:not(:disabled)');else await click('.event .actions button');break;
   case 'interlude':await p.screenshot({path:'/tmp/tslay-world-'+r.act+'.png'});await click('.interlude button');break;
   default: throw Error('unhandled '+r.screen);
  }
  await p.waitForTimeout(20);
 }
 console.log(JSON.stringify({finished,clicks:count,trace,errors,missing},null,2));await b.close();if(!finished || errors.length || missing.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
