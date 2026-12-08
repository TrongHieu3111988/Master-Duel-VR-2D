const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {build,launch,open}=require('./qa-v94-browser.cjs');

const origin='http://mdvr-runtime.local';
const desktop={width:1366,height:768};
const phone={width:844,height:390};
const ready=page=>page.waitForFunction(()=>document.body.dataset.startup==='ready');
const button=(page,name)=>page.getByRole('button',{name,exact:true});

async function routeFiles(page,directory,intercept){
 await page.route(origin+'/**',route=>{
  const name=decodeURIComponent(new URL(route.request().url()).pathname);
  const file=path.join(directory,name);
  const send=()=>fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  return intercept(route,name,send)??send();
 });
 await page.goto(origin+'/hd2d/golden.html?demo=1',{waitUntil:'domcontentloaded'});
}

async function verifyBaseline(browser,directory){
 const page=await browser.newPage({viewport:desktop});
 try{
  await routeFiles(page,directory,(route,name)=>name.endsWith('/a-y-idle.webp')?Promise.resolve():undefined);
  await page.waitForRequest(request=>request.url().endsWith('/a-y-idle.webp')).catch(error=>{throw error;});
  assert.equal(await page.evaluate(()=>Boolean(window.MDVRGolden)),false);
  assert.match(await page.locator('#notice').innerText(),/Loading .*artwork/i);
 }finally{await page.close();}
}

async function delayedArtwork(browser){
 const page=await browser.newPage({viewport:phone,isMobile:true,hasTouch:true});
 let withheld,started;
 const requested=new Promise(resolve=>{started=resolve;});
 try{
  await routeFiles(page,build,(route,name,send)=>{
   if(name.endsWith('/facades.webp'))return Promise.resolve();
   if(name.endsWith('/a-y-idle.webp')&&!withheld){
    withheld=route;started();return Promise.resolve();
   }
  });
  await ready(page);
  await requested;
  assert.equal(await page.getByRole('navigation',{name:'Master Duel VR production'}).isVisible(),true);
  await button(page,'Baronne de Fleur').tap();
  await page.getByRole('heading',{name:'Baronne de Fleur',exact:true}).waitFor();
  await button(page,'Close Card Information').tap();
  await button(page,'Activate card / Summon').tap();
  await button(page,'Confirm').tap();
  await page.waitForFunction(()=>MDVRGolden.demoSnapshot().zones.publicRows.some(row=>row.kind==='Hero pose complete'));
  await withheld.fulfill({status:404});
  await page.waitForFunction(()=>MDVRGolden.diagnostics().failures.some(f=>f.key==='a-y-idle'));
  await page.locator('#asset-issues summary').click();
  await button(page,'Retry failed artwork').click();
  await page.waitForFunction(()=>!MDVRGolden.diagnostics().failures.some(f=>f.key==='a-y-idle')&&MDVRGolden.diagnostics().pending===0);
  assert.equal(await page.locator('#notice').isVisible(),false);
 }finally{await page.close();}
}

async function essentialArtwork(browser){
 const page=await browser.newPage({viewport:desktop});
 let missing=true;
 try{
  await routeFiles(page,build,(route,name)=>missing&&name.endsWith('/a-y.webp')?route.fulfill({status:404}):undefined);
  await page.waitForFunction(()=>document.body.dataset.startup==='failed');
  assert.match(await page.locator('#notice').innerText(),/Required artwork failed.*a-y.*404/);
  await page.getByRole('link',{name:'Character Animation Studio'}).waitFor();
  missing=false;
  await button(page,'Retry').click();
  await ready(page);
  await button(page,'Baronne de Fleur').waitFor();
 }finally{await page.close();}
}

async function remainingTabs(browser){
 const {page:ui,errors:uiErrors}=await open(browser,{demo:1,lab:'ui',renderer:'canvas'},desktop);
 try{
  await button(ui,'Baronne de Fleur').click();
  await ui.getByRole('heading',{name:'Baronne de Fleur',exact:true}).waitFor();
  assert.equal(uiErrors.length,0,uiErrors.join('\n'));
 }finally{await ui.close();}
 const {page:replay,errors:replayErrors}=await open(browser,{episode:1,renderer:'canvas'},desktop);
 try{
  const state=await replay.evaluate(()=>MDVRGolden.renderAt(134,'a'));
  assert.equal(state.camera,'a');
  assert.equal(state.t,134);
  const end=await replay.evaluate(()=>MDVRGolden.renderAt(921.2,'b'));
  assert.equal(end.camera,'b');
  assert.ok(end.failed);
  assert.equal(replayErrors.length,0,replayErrors.join('\n'));
 }finally{await replay.close();}
}

(async()=>{
 const browser=await launch();
 try{
  if(process.argv[2]){
   await verifyBaseline(browser,path.resolve(process.argv[2]));
   console.log('PASS baseline reproduces global loading with one withheld optional sprite');
  }
  await delayedArtwork(browser);
  console.log('PASS mobile touch gameplay and asset retry while the highway is withheld');
  await essentialArtwork(browser);
  console.log('PASS essential artwork error, visible navigation and successful restart');
  await remainingTabs(browser);
  console.log('PASS UI & Cut-In Studio and Replay routes');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
