const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const worlds=['maren','sahr','noctum'];
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});let errors=[],missing=[];
 for(const [width,height,touch] of [[1440,900,false],[390,664,true],[844,390,true]]) {
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:touch,hasTouch:touch}), url='http://127.0.0.1:4186/'; p.on('pageerror',e=>errors.push(String(e)));p.on('response',x=>{if(x.status()>=400)missing.push(x.url())});const press=async loc=>touch?loc.tap():loc.click();
 for(let act=0;act<3;act++) for(const kind of ['rest','shop']) {
 await p.goto(url); const seed=await p.evaluate(async ({kind,act})=>{const [R,S,M,W]=await Promise.all([import('/src/core/run.ts'),import('/src/core/save.ts'),import('/src/core/map.ts'),import('/src/content/worlds.ts')]);let r;for(let i=0;i<200;i++){r=R.newRun({seed:'planet-'+act+'-'+i});r.act=act;r.map=M.generateMap(r,W.worlds[act].layers);let n=r.map.nodes.find(n=>n.type===kind);if(!n)continue;const prev=r.map.nodes.find(x=>x.next.includes(n.id));r.pos=prev?.id??null;r.path=prev?[prev.id]:[];if(!R.availableNodes(r).includes(n.id))continue;r.hp.kael=10;r.water=200;r=R.enterNode(r,n.id);if(r.screen!==kind)continue;const serialized=S.serializeRun(r);if(!S.loadRun(serialized))throw Error('invalid fixture');localStorage.setItem('tslay.run',serialized);return r.seed}throw Error('no node');},{kind,act});
 await p.reload();await press(p.getByRole('button',{name:/Weiterspielen/}));await p.waitForTimeout(430);let check=await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth);assert(check,'horizontal overflow');
 const section=p.locator('section.screen.'+kind);assert.equal(await section.getAttribute('data-world'),worlds[act]);
 const src=await section.locator('img.art').getAttribute('src');assert(src.endsWith('/screen/'+kind+'/'+worlds[act]+'.webp'),src);
 await section.locator('img.art').evaluate(img=>img.decode());assert(await section.locator('img.art').evaluate(img=>img.naturalWidth>0));
 await p.screenshot({path:'/tmp/p8-'+worlds[act]+'-'+kind+'-'+width+'.png'});
 if(kind==='rest'){
 assert.match(await p.locator('.station-count').innerText(),/1 Aktion/);await press(p.getByRole('button',{name:/Ruhen/}));const r=await p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')));assert.equal(r.hp.kael,24);assert.equal(r.screen,'map');assert.equal(r.act,act);console.log(width,worlds[act],kind,seed,'heal 10→24, map');
 }else{
 const shelf=p.locator('.station-shelf[aria-label="Fundstücke"]');assert.equal(await shelf.locator('button.card').count(),2);assert.equal(await p.locator('.station-shelf').count(),3);
 const old=await p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')));let index=old.shop.findIndex(x=>x.kind==='relic');await press(shelf.locator('button.card').first());const r=await p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')));assert.equal(r.water,old.water-old.shop[index].price);assert.equal(r.shop[index].sold,true);assert.equal(await shelf.locator('button.card').first().isDisabled(),true);await press(p.getByRole('button',{name:'Weiterziehen'}));assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('tslay.run')).screen),'map');console.log(width,worlds[act],kind,seed,'purchase',old.water,'→',r.water,'map');
 }
 }
 await p.close();
 }console.log('errors',errors,'missing',missing);await b.close();assert(!errors.length&&!missing.length);})().catch(e=>{console.error(e);process.exit(1)});
