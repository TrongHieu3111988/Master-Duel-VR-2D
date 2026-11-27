const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
 ? path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const root=path.resolve(__dirname,'..'),build=path.join(root,'build');
const out=path.resolve(process.env.MDVR_QA_OUTPUT??path.join(root,'qa-v93-output'));
fs.mkdirSync(out,{recursive:true});
const executablePath=process.env.MDVR_CHROMIUM_BIN||undefined;
const base='http://mdvr-render.local/hd2d/golden.html';
async function startPage(browser,route,viewport={width:1536,height:864}){
 const page=await browser.newPage({viewport,deviceScaleFactor:1});
 await page.route('http://mdvr-render.local/**',router=>{
  const url=new URL(router.request().url()),p=decodeURIComponent(url.pathname);
  const file=path.join(build,p,p.endsWith('/')?'index.html':'');
  return fs.existsSync(file)?router.fulfill({path:file}):router.fulfill({status:404,body:'Not found'});
 });
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(route);
 try{await page.waitForFunction(()=>!!window.MDVRGolden,{},{timeout:30000});}
 catch(e){throw Error(await page.locator('#notice').textContent()+' / '+errors.join('; '));}
 return {page,errors};
}
async function set(page,t,v){return page.evaluate(([t,v])=>MDVRGolden.renderAt(t,v),[t,v]);}
const allZero=v=>v.every(n=>n<=1e-7);
const almost=(a,b)=>Math.abs(a-b)<.00001;
const shot=(page,stem)=>page.screenshot({path:path.join(out,stem+'.jpg'),type:'jpeg',quality:88});
const p=(page,t,v)=>page.evaluate(([t,c])=>MDVRGolden.projection(t,c),[t,v]);
async function main(){
 const b=await chromium.launch({headless:true,executablePath,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const {page,errors}=await startPage(b,base,{width:1920,height:1080});
 await page.locator('#start').click();
 await page.waitForFunction(()=>+document.querySelector('#seek').value>214.6);
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 const frozen=await page.locator('#seek').inputValue();
 await page.waitForTimeout(180);
 assert.equal(await page.locator('#seek').inputValue(),frozen);
 await page.getByRole('button',{name:'Resume',exact:true}).click();
 await page.waitForFunction(t=>+document.querySelector('#seek').value>+t+.06,frozen);
 await page.locator('#replay').click();
 assert.equal(await page.locator('#hud').isVisible(),true);
 await set(page,219.5,'a');
 const panel=page.locator('#card-info'),cut=page.locator('#cut-in'),body=page.locator('#card-body');
 const baseline=await panel.boundingBox();
 const inspection=await set(page,219.5,'a');
 await page.locator('#hand button').first().click();
 const selected=await set(page,219.5,'a');
 assert.equal(selected.history,inspection.history);
 assert.equal(selected.deck,inspection.deck);
 assert.equal(selected.state,'RIDING_IDLE');
 assert.equal(await cut.isVisible(),false);
 const selectedTitle=await body.locator('h3').innerText();
 await set(page,216.95,'a');
 assert.equal(await cut.isVisible(),true);
 assert.equal(await body.isVisible(),false);
 assert.deepEqual(await panel.boundingBox(),baseline);
 assert.equal(await page.locator('#cut-in-owner').innerText(),'YUKIRA FUZINSKI');
 await set(page,219.5,'a');
 assert.equal(await body.locator('h3').innerText(),selectedTitle);
 await page.locator('#transport [data-panel=info]').click();
 assert.equal(await panel.isVisible(),false);
 await set(page,224.8,'b');
 assert.equal(await cut.isVisible(),true);
 assert.equal(await body.isVisible(),false);
 assert.equal(await page.locator('#cut-in-owner').innerText(),'AGONI');
 assert.equal(await page.locator('#duel-history').isVisible(),true);
 await set(page,229.1,'b');
 assert.equal(await panel.isVisible(),false);
 const reference=await p(page,229.1,'b');
 await page.locator('#transport [data-panel=history]').click();
 assert.equal(await page.locator('#duel-history').isVisible(),false);
 const afterToggle=await p(page,229.1,'b');
 assert.deepEqual(afterToggle.field,reference.field);
 await page.locator('#transport [data-panel=history]').click();
 await page.locator('#transport [data-panel=info]').click();
 assert.equal(await panel.isVisible(),true);
 await page.locator('#fullscreen').click();
 await page.waitForFunction(()=>document.fullscreenElement||document.querySelector('#stage').classList.contains('immersive'));
 assert.equal(await page.locator('#hud').isVisible(),true);
 await page.locator('#fullscreen').click();
 await page.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('#stage').classList.contains('immersive'));
 await set(page,233.4,'a');
 assert.equal(await page.locator('#grave-count').innerText(),'2');
 assert.match(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 await set(page,228,'a');
 assert.equal(await page.locator('#grave-count').innerText(),'1');
 assert.doesNotMatch(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 const ledger=await page.evaluate(()=>{const e=MDVRGolden.episode;return {
  shots:e.shots.length,draws:e.draws.length,summons:e.events.length,duration:e.duration,opening:e.openingHand,
  zero:e.events.at(-2),scrap:e.events.at(-1),failure:e.failureAt,result:e.resultAt,ogre:e.ogreAt
 };});
 assert.equal(ledger.shots,126);assert.equal(ledger.draws,35);assert.equal(ledger.summons,17);
 assert.equal(ledger.zero.deck,0);assert.ok(ledger.scrap.at<ledger.failure&&ledger.failure<ledger.result);
 const frames=await page.evaluate(()=>{
  const api=MDVRGolden,frames={};
  for(const v of ['a','b']){
   frames[v]=[];
   for(const {start,end} of Object.values(api.benchmarks)){
    for(let t=start;t<=end;t+=.17)frames[v].push({t,...api.projection(t,v)});
   }
  }
  return frames;
 });
 const sampleA=await p(page,225.55,'a'),sampleB=await p(page,225.55,'b');
 for(const sample of [sampleA,sampleB]){
  assert.ok(sample.manifestation);
  const f=sample.reveal.art;
  assert.ok(almost(sample.manifestation.origin.x,(f.x+f.w/2)*1600));
  assert.ok(almost(sample.manifestation.origin.y,(f.y+f.h/2)*900));
  assert.ok(Math.abs(sample.manifestation.origin.y-(sample.reveal.face.y+sample.reveal.face.h/2)*900)>3);
 }
 assert.deepEqual(sampleA.formation,sampleB.formation);
 assert.deepEqual(sampleA.reflows,sampleB.reflows);
 await set(page,232.1,'b');
 await set(page,217.2,'a');
 assert.deepEqual(await p(page,225.55,'a'),sampleA);
 assert.ok(sampleA.reflows.length>=1,'verified summon reflow');
 for(const [view,list] of Object.entries(frames)){
  for(const frame of list){
   assert.ok(allZero(frame.revealOverlap),view+' reveal safe @ '+frame.t);
   assert.ok(frame.field.every(f=>allZero(f.overlap)),view+' field safe @ '+frame.t);
   assert.deepEqual(frame.riders,list[0].riders,'stationary registered geometry');
  }
  const flight=list[0].ogre.map(p=>p.pixels);
  assert.ok(flight.every((p,i)=>i===0||(view==='a'?p>flight[i-1]:p<flight[i-1])),'Ogre scale '+view);
  const race=list.find(f=>f.t>=106&&f.t<106.2).flow;
  const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  assert.ok(delta(race.near,race.nearAfter)>delta(race.far,race.farAfter)*4);
  assert.equal(Math.sign(race.nearAfter.y-race.near.y),view==='a'?-1:1);
  assert.ok(list.some(f=>f.t>302.1&&f.field.some(f=>f.cid===16386&&f.owner==='y')),'Baronne on field after Synchro');
 }
 for(const [name,vw,vh] of [['desktop',1920,1080],['s22-ultra-landscape',915,412],['ipad-pro-2018-landscape',1194,834],['s22-portrait',412,915]]){
  await page.setViewportSize({width:vw,height:vh});
  for(const v of ['a','b']){
   await set(page,224.8,v);
   const metrics=await page.evaluate(()=>{
    const stage=document.querySelector('#stage').getBoundingClientRect();
    const groups=[...document.querySelectorAll('.player b,.player strong,.zones small,.zones b,#turn b,#phase')];
    return {ratio:stage.width/stage.height,overflows:groups.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.textContent)};
   });
   assert.ok(Math.abs(metrics.ratio-16/9)<.012);
   assert.deepEqual(metrics.overflows,[],name+' viewport text');
   await shot(page,name+'-'+v);
  }
 }
 for(const [v,t,label,bench] of [['a',216.95,'Yukira-safe-zones','duel'],['b',224.8,'Agoni-safe-zones','duel'],
  ['a',232.02,'Ogre-flight-A','ogre'],['b',232.02,'Ogre-flight-B','ogre'],
  ['b',192.85,'Patron-reflow','formation'],['a',304,'Baronne-formation','synchro']]){
  const z=await startPage(b,base+`?bench=${bench}&guides=1&camera=${v}&t=${t}`,{width:1920,height:1080});
  await shot(z.page,label);
  assert.deepEqual(z.errors,[]);
  await z.page.close();
 }
 const archive=await b.newPage({viewport:{width:1280,height:720}});
 await archive.route('http://mdvr-render.local/**',router=>{
  const url=new URL(router.request().url()),p=url.pathname;
  return router.fulfill({path:path.join(build,p,p.endsWith('/')?'index.html':'')});
 });
 await archive.goto('http://mdvr-render.local/hd2d/?t=132');
 await archive.waitForFunction(()=>!!window.MDVR,{},{timeout:60000});
 await archive.locator('#play').click();
 await archive.waitForFunction(()=>MDVR.clock.time>137,{},{timeout:18000});
 await archive.close();
 assert.deepEqual(errors,[]);
 const observed={
  ledger,screenFrames:Object.values(frames).reduce((n,g)=>n+g.length,0),
  parts:{a:{flow:sampleA.flow,ogre:sampleA.ogre,cutIn:sampleA.cutIn,origin:sampleA.manifestation.origin},
   b:{flow:sampleB.flow,ogre:sampleB.ogre,cutIn:sampleB.cutIn,origin:sampleB.manifestation.origin}},
  reflows:sampleA.reflows,
  tests:['Selection is inspection only','Cut-In stays inside the left panel and replaces Card Information',
   'Hidden Card Information stays hidden after activation','Both panels are independent and preserve formation',
   'The printed artwork center is the first manifestation position','Depth differs by camera and along Ghost Ogre flight',
   'Projected reveal and persistent field avoid protected rider silhouettes','Reflow and seek are deterministic',
   'Baronne is present after Synchro','Road direction and depth gradients','Pause, resume, replay and fullscreen',
   'Simulated landscape desktop, S22 Ultra and iPad Pro 2018 plus portrait S22','Archive plays from 02:12 through 02:17'],
  errors,physicalDevicesTested:false
 };
 fs.writeFileSync(path.join(out,'runtime-validation.json'),JSON.stringify(observed,null,2)+'\n');
 console.log('PASS',JSON.stringify({samples:observed.screenFrames,reflows:observed.reflows,tests:observed.tests.length}));
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exit(1)});
