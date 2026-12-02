const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {launch,open,set,projection,build}=require('./qa-v94-browser.cjs');
const viewport={width:960,height:540};
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pilot={pilot:'layered',capture:'1',quality:'low'};

async function golden(browser,bench,t,camera='a',size=viewport,extra={}){
 return open(browser,{...pilot,bench,t,camera},size,build,extra);
}

async function archive(browser,t,layered=true,directory=build){
 const context=await open(browser,{...pilot,bench:'race',t:108},viewport,directory);
 const query=new URLSearchParams({t});
 if(layered)query.set('pilot','layered');
 await context.page.goto('http://mdvr-runtime.local/hd2d/?'+query);
 await context.page.waitForFunction(()=>!!window.MDVR);
 return context;
}

async function assertWebGL(page){
 assert.match(await page.locator('#render-status').textContent(),/WebGL2/);
 return await page.evaluate(()=>{
  const gl=document.querySelector('#highway').getContext('webgl2');
  if(!gl)throw Error('Missing active WebGL2 context');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  return {version:gl.getParameter(gl.VERSION),device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
   contextLost:gl.isContextLost(),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]};
 });
}

async function run(browser,out){
 const report={backend:null,idle:{},hands:[],field:{},archive:{},viewports:[]};
 let context=await golden(browser,'idle-loop',104);
 let {page}=context;
 report.backend=await assertWebGL(page);
 assert.equal(report.backend.contextLost,false);
 for(const camera of ['a','b']){
  const p=await projection(page,104,camera);
  const compare=await projection(page,105,camera);
  const values=[];
  for(const owner of ['y','a']){
   assert.notDeepEqual(compare.layers[owner].idle,p.layers[owner].idle);
   for(let cycle=0;cycle<5;cycle++){
    const from=104+4*cycle,to=from+4;
    const first=await projection(page,from,camera),last=await projection(page,to,camera);
    assert.deepEqual(first.layers[owner],last.layers[owner]);
    const start=await projection(page,from+.01,camera),end=await projection(page,to-.01,camera);
    assert.ok(Math.abs(start.layers[owner].idle.headX-end.layers[owner].idle.headX)<.15);
    assert.deepEqual(first.riders[owner].front,last.riders[owner].front);
    assert.deepEqual(first.riders[owner].rear,last.riders[owner].rear);
   }
   values.push({owner,cycles:5,seconds:20,anchor:p.layers[owner].pelvis,foot:p.layers[owner].feet[0]});
  }
  await set(page,106,camera);
  await page.screenshot({path:path.join(out,'Idle-'+camera.toUpperCase()+'.jpg')});
  report.idle[camera]=values;
 }
 assert.deepEqual(context.errors,[]);await page.close();

 context=await golden(browser,'combo',216.19);page=context.page;
 for(const camera of ['a','b'])for(const [owner,at] of [['y',215.9],['a',223.4]]){
  const t=at+.29, p=await projection(page,t,camera),end=await projection(page,at+.85,camera);
  assert.ok(p.hybrid.error<.001);
  const hand=p.hand[owner];
  assert.equal(hand.phase,'card-reveal');
  assert.ok(near(hand.point,p.release)<.001);
  const f=p.reveal.face;
  assert.ok(near(p.release,{x:(f.x+f.w/2)*1600,y:(f.y+f.h/2)*900})<.001);
  assert.deepEqual(end.revealOverlap,[0,0]);
  assert.deepEqual(hand.rightGrip,end.hand[owner].rightGrip);
  await set(page,at+.7,camera);
  const after=await projection(page,t,camera);
  assert.deepEqual(p.hand,after.hand);
  assert.deepEqual(p.reveal,after.reveal);
  await page.screenshot({path:path.join(out,'Activation-'+camera+'-'+owner+'.jpg')});
  report.hands.push({owner,camera,palm:hand.point,cardRelease:p.release,rightGrip:hand.rightGrip,
   rightOccluded:hand.rightOccluded,parkedRevealOverlap:end.revealOverlap,roadProjectionError:p.hybrid.error});
 }
 await set(page,222,'b');
 assert.doesNotMatch(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 await page.locator('#hand button').first().click();
 await page.locator('#card-info').waitFor({state:'visible'});
 await set(page,224.06,'b');
 assert.equal(await page.locator('#card-info').isVisible(),false);
 assert.equal(await page.locator('#cut-in').count(),0);
 await set(page,233.3,'b');
 assert.match(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 const ghost=await projection(page,225.55,'b');
 assert.equal(ghost.manifestation.cid,11708);
 assert.ok(near(ghost.manifestation,ghost.manifestation.origin)<.001);
 assert.deepEqual(context.errors,[]);await page.close();

 context=await golden(browser,'battlefield',108);page=context.page;
 for(const camera of ['a','b']){
  const f=await projection(page,108,camera);
  assert.ok(f.hybrid.error<.001);
  report.field[camera]=f.field.map(p=>[p.cid,p.owner,p.slot]);
  await set(page,108,camera);
  await page.screenshot({path:path.join(out,'Field-'+camera.toUpperCase()+'.jpg')});
 }
 assert.deepEqual(report.field.a,report.field.b);
 assert.deepEqual(report.field.a.map(x=>x[0]),[16386,8732,21903,21904,22310,11384]);
 assert.deepEqual(context.errors,[]);await page.close();

 context=await archive(browser,132);page=context.page;
 report.archive=await page.evaluate(async ()=>{
  const e=MDVR.episode;
  MDVR.renderAt(132);
  document.getElementById('mute').click();
  document.getElementById('play').click();
  const start=performance.now();
  while(MDVR.clock.time<136&&performance.now()-start<12000)await new Promise(r=>setTimeout(r,100));
  const through=MDVR.clock.time;document.getElementById('play').click();
  return {shots:e.shots.length,duration:e.duration,summons:e.events.length,draws:e.draws.length,opening:e.openingHand,
   through,lastTwo:e.events.slice(-2),failure:e.failureAt,
   beforeFailure:MDVR.renderAt(e.failureAt-.1).failed,afterFailure:MDVR.renderAt(e.failureAt+.1).failed,
   result:MDVR.renderAt(e.resultAt+.1).result};
 });
 assert.ok(report.archive.through>=136);
 assert.deepEqual([report.archive.shots,report.archive.duration,report.archive.summons,report.archive.draws],[126,921.3,17,35]);
 assert.deepEqual(report.archive.lastTwo.flatMap(x=>x.cards),[22310,21904]);
 assert.equal(report.archive.lastTwo[0].deck,0);
 assert.ok(!report.archive.beforeFailure&&report.archive.afterFailure&&report.archive.result);
 assert.deepEqual(context.errors,[]);await page.close();

 for(const [name,width,height,mobile] of [['Desktop',1920,1080,false],['S22 viewport',915,412,true],['iPad viewport',1366,1024,true]]){
  context=await golden(browser,'race',106,'a',{width,height},{isMobile:mobile,hasTouch:mobile});
  page=context.page;
  const gl=await assertWebGL(page);
  const sample=await page.evaluate(async ()=>{
   const stage=document.getElementById('stage');
   document.getElementById('play').click();
   const deltas=await new Promise(resolve=>{
    let previous;const data=[];
    const tick=t=>{if(previous!=null)data.push(t-previous);previous=t;
     if(data.length===50)resolve(data);else requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
   });
   document.getElementById('play').click();
   const mean=deltas.reduce((a,b)=>a+b,0)/deltas.length;
   const sorted=deltas.sort((a,b)=>a-b),hud=document.getElementById('transport').getBoundingClientRect();
   return {samples:deltas.length,meanMs:mean,fps:1000/mean,p95Ms:sorted[47],ratio:stage.clientWidth/stage.clientHeight,
    controlsFit:hud.right<=innerWidth+1,renderStats:MDVRGolden.renderStats()};
  });
  assert.ok(sample.controlsFit);
  assert.ok(Math.abs(sample.ratio-16/9)<.025);
  report.viewports.push({name,width,height,mobile,gl,...sample});
  assert.deepEqual(context.errors,[]);await page.close();
 }
 fs.writeFileSync(path.join(out,'runtime-qa.json'),JSON.stringify(report,null,2)+'\n');
 return report;
}

module.exports={archive,assertWebGL,golden,viewport};
if(require.main===module)(async()=>{
 const out=path.resolve(process.argv[2]??'../v961-work/evidence');fs.mkdirSync(out,{recursive:true});
 const browser=await launch();
 try {
  const r=await run(browser,out);
  console.log(JSON.stringify({backend:r.backend,viewports:r.viewports.map(v=>[v.name,v.fps,v.p95Ms])},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
