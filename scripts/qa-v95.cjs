const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch,open,set,projection}=require('./qa-v94-browser.cjs');
const out=path.resolve('build/hd2d/review/v95');
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const capture=(page,name)=>page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:86});
const defaults={capture:'1',quality:'low'},viewport={width:1280,height:720};
const inspect=page=>page.locator('#card-info');
async function check(browser){
 const report={camera:{},workshop:{},viewports:[]};
 let {page,errors}=await open(browser,{...defaults,bench:'combo',t:'216.54',guides:'1'},viewport);
 for(const v of ['a','b']){
  const info={};
  for(const [owner,at] of [['y',215.9],['a',223.4]]){
   const release=await projection(page,at+.29,v),end=await projection(page,at+.85,v);
   assert.equal(release.acting.owner,owner);
   assert.equal(release.hand[owner].view,v);
   assert.ok(near(release.release,release.hand[owner].point)<.001);
   const f=release.reveal.face;
   assert.ok(near(release.release,{x:(f.x+f.w/2)*1600,y:(f.y+f.h/2)*900})<.001);
   assert.deepEqual(release.riders,end.riders);
   assert.deepEqual(end.revealOverlap,[0,0]);
   const before=await projection(page,at+.14,v);
   assert.ok(near(before.hand[owner].point,end.hand[owner].point)>2);
   assert.equal((await projection(page,at+2.8,v)).hand[owner],undefined);
   await set(page,at+.66,v);
   assert.equal(await inspect(page).isVisible(),false);
   assert.equal(await page.locator('#cut-in').count(),0);
   await capture(page,'Hand-'+v.toUpperCase()+'-'+owner.toUpperCase());
   info[owner]={palm:release.release,rightGrip:release.hand[owner].rightGrip,
    gripOccluded:release.hand[owner].rightOccluded,revealOverlap:end.revealOverlap};
  }
  const p=await projection(page,225.55,v),ghost=p.ogre.map(q=>+q.pixels.toFixed(2));
  assert.ok(p.manifestation&&p.manifestation.cid===11708&&near(p.manifestation,p.manifestation.origin)<.001);
  assert.ok(v==='a'?ghost.at(-1)>ghost[0]:ghost.at(-1)<ghost[0]);
  report.camera[v]={...info,ghost,artworkOrigin:p.manifestation.origin,maxWorldProjectionError:p.hybrid.error};
 }
 await set(page,233.3,'b');assert.match(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 await set(page,222,'b');assert.doesNotMatch(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
 await page.locator('#settings').click();
 assert.equal(await page.locator('#inspection-time').inputValue(),'5');
 await page.locator('#inspection-time').selectOption('3');await page.locator('#settings').click();
 await page.locator('#hand button').first().click();
 await inspect(page).waitFor({state:'visible'});
 const panel=await page.locator('#card-body').boundingBox();
 await page.mouse.move(panel.x+12,panel.y+23);await page.mouse.down();
 await page.waitForTimeout(3150);assert.equal(await inspect(page).isVisible(),true);
 await page.mouse.up();await inspect(page).waitFor({state:'hidden',timeout:4500});
 await page.locator('#hand button').first().click();
 for(const t of [222.91,223.74,226.95]){
  await set(page,t,'a');
  if(t>223.4)assert.equal(await inspect(page).isVisible(),false);
 }
 await page.locator('#home').click();assert.equal(await page.locator('#menu').isVisible(),true);
 await page.locator('#menu-replay').click();
 await page.waitForFunction(()=>+document.querySelector('#seek').value>209.12);
 await page.locator('#play').click();
 const paused=await page.locator('#seek').inputValue();
 await page.waitForTimeout(240);assert.equal(await page.locator('#seek').inputValue(),paused);
 await page.locator('#play').click();
 await page.waitForFunction(t=>+document.querySelector('#seek').value>+t+.15,paused);
 await page.locator('#play').click();
 report.ledger=await page.evaluate(()=>{
  const e=MDVRGolden.episode;
  return {shots:e.shots.length,duration:e.duration,summons:e.events.length,draws:e.draws.length,
   opening:e.openingHand,zero:e.events.at(-2),scrap:e.events.at(-1),failed:e.failureAt,defeat:e.resultAt};
 });
 const l=report.ledger;
 assert.deepEqual([l.shots,l.summons,l.draws,l.zero.deck],[126,17,35,0]);
 assert.ok(l.scrap.at<l.failed&&l.failed<l.defeat);
 assert.deepEqual(errors,[]);await page.close();
 ({page,errors}=await open(browser,{...defaults,bench:'battlefield',t:'108',guides:'1'},viewport));
 assert.equal(await page.locator('#duel-history').isVisible(),false);
 const ids=[16386,8732,21903,21904,22310,11384];
 const roster=m=>m.field.map(p=>[p.cid,p.owner,p.slot]);
 for(const t of [103,108,114.5,115.15,116.2,118.6,124,127]){
  const a=await projection(page,t,'a'),b=await projection(page,t,'b');
  assert.deepEqual(a.field.map(p=>p.cid),ids);
  assert.deepEqual(roster(a),roster(b));
  assert.deepEqual(a.formation,b.formation);
  assert.ok(a.hybrid.error<.001&&b.hybrid.error<.001);
 }
 const before=await projection(page,114.19,'a'),after=await projection(page,115.21,'a');
 const movement=after.field.map((p,i)=>[p.cid,Math.hypot(...p.slot.map((v,j)=>v-before.field[i].slot[j]))]);
 assert.deepEqual(movement.filter(([,d])=>d>0).map(([cid])=>cid),[21903]);
 const middle=await projection(page,114.55,'a');
 assert.equal(middle.field.find(x=>x.cid===21903).animation,'reflow');
 report.workshop.movement=movement;
 report.workshop.visibility=await page.evaluate(()=>{
  const cases={closed:{},history:{history:true},info:{info:true},both:{history:true,info:true}};
  return Object.fromEntries(['a','b'].map(v=>[v,Object.fromEntries(Object.entries(cases).map(([key,panels])=>[key,MDVRGolden.visibility(108,v,panels)]))]));
 });
 for(const camera of ['a','b']){
  const id='Battlefield-'+camera.toUpperCase();
  await set(page,108,camera);await capture(page,id+'-Guides');
  await page.locator('#transport [data-panel="history"]').evaluate(el=>el.click());await capture(page,id+'-History');
  await page.locator('#log [data-cid="16386"]').click();await inspect(page).waitFor({state:'visible'});
  await capture(page,id+'-Both');
  await page.locator('#transport [data-panel="history"]').evaluate(el=>el.click());await capture(page,id+'-Info');
  await page.locator('#card-info [data-panel="info"]').click();assert.equal(await inspect(page).isVisible(),false);
  await set(page,115.84,camera);await capture(page,id+'-Reflow');
 }
 await set(page,108,'a');
 const bounds=(await projection(page,108,'a')).field.find(x=>x.cid===21903).bounds;
 const frame=await page.locator('#picture').boundingBox();
 let hit=false;
 for(const dy of [.34,.50,.65])for(const dx of [.35,.5,.64]){
  if(hit)break;
  await page.mouse.click(frame.x+frame.width*(bounds.x+bounds.w*dx),frame.y+frame.height*(bounds.y+bounds.h*dy));
  hit=await inspect(page).isVisible();
 }
 assert.equal(hit,true);report.workshop.alphaInspection=hit;
 assert.deepEqual(errors,[]);await page.close();
 for(const d of [
  {name:'Desktop',width:1920,height:1080,mobile:false},
  {name:'S22',width:915,height:412,mobile:true},
  {name:'iPad',width:1366,height:1024,mobile:true}
 ]){
  const ctx=await open(browser,{...defaults,bench:'combo',t:'216.56'},{width:d.width,height:d.height},undefined,
   {isMobile:d.mobile,hasTouch:d.mobile});
  for(const camera of ['a','b']){
   await set(ctx.page,216.56,camera);
   const layout=await ctx.page.evaluate(()=>{
    const a=document.querySelector('#stage').getBoundingClientRect(),b=document.querySelector('#transport').getBoundingClientRect();
    const overflow=[...document.querySelectorAll('.player b,.player strong,.zones small,.zones b')].some(x=>x.scrollWidth>x.clientWidth+2);
    return {ratio:a.width/a.height,controlsContained:b.right<=innerWidth+1,textOverflow:overflow};
   });
   assert.ok(Math.abs(layout.ratio-16/9)<.01&&layout.controlsContained&&!layout.textOverflow);
   report.viewports.push({device:d.name,camera,...layout});
   if(d.mobile)await capture(ctx.page,d.name+'-'+camera.toUpperCase());
  }
  await ctx.page.locator('#fullscreen').click();
  await ctx.page.waitForFunction(()=>!!document.fullscreenElement||document.querySelector('#stage').classList.contains('immersive'),{}, {timeout:5000});
  report.viewports.at(-1).fullscreen=true;
  assert.deepEqual(ctx.errors,[]);await ctx.page.close();
 }
 return report;
}
async function measure(browser){
 const results=[];
 for(const width of [1920,1280])for(const bench of ['race','battlefield']){
  const height=width*9/16;
  const {page,errors}=await open(browser,{bench,quality:width===1920?'high':'low',camera:'b',t:'108'},{width,height});
  const data=await page.evaluate(async ()=>{
   const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
   const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL2';
   document.querySelector('#mute').click();document.querySelector('#play').click();
   const frames=[];
   await new Promise(resolve=>{
    let prev;
    const tick=t=>{if(prev)frames.push(t-prev);prev=t;if(frames.length<42)requestAnimationFrame(tick);else resolve();};
    requestAnimationFrame(tick);
   });
   document.querySelector('#play').click();
   const mean=frames.reduce((x,y)=>x+y,0)/frames.length;
   const p95=frames.sort((a,b)=>a-b)[39];
   return {renderer,fps:+(1000/mean).toFixed(2),meanMs:+mean.toFixed(2),p95Ms:+p95.toFixed(2),
    frames:frames.length,draw:MDVRGolden.renderStats()};
  });
  results.push({width,height,bench,...data});
  assert.deepEqual(errors,[]);await page.close();
 }
 return results;
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await launch(),perf=process.argv.includes('--performance');
 try{
  const data=await (perf?measure(b):check(b));
  fs.writeFileSync(path.join(out,perf?'performance.json':'regression.json'),JSON.stringify(data,null,2)+'\n');
  console.log(perf?data.map(x=>[x.width,x.bench,x.fps,x.p95Ms]):'V9.5 runtime regression complete');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
