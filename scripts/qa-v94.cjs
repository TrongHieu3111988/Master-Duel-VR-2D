const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {launch,open,set,projection,build}=require('./qa-v94-browser.cjs');
const out=path.resolve(process.env.MDVR_QA_OUTPUT??'build/hd2d/review/v94');
const at=(page,t)=>page.locator('#seek').evaluate((input,t)=>{input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}));},t);
const png=(page,name)=>page.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:90});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const closeEnough=(a,b,n=.001)=>Math.abs(a-b)<n;
async function archive(browser){
 const page=await browser.newPage({viewport:{width:1024,height:576}});
 await page.route('http://mdvr-episode.local/**',r=>{
  const pathname=new URL(r.request().url()).pathname;
  const file=path.join(build,pathname,pathname.endsWith('/')?'index.html':'');
  return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
 });
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://mdvr-episode.local/hd2d/?t=132');await page.waitForFunction(()=>!!window.MDVR,{},{timeout:45000});
 await page.evaluate(()=>{MDVR.clock.seek(132); if(!MDVR.clock.playing) document.querySelector('#play').click();});
 await page.waitForFunction(()=>MDVR.clock.time>137,{},{timeout:30000});
 const time=await page.evaluate(()=>MDVR.clock.time);
 assert.ok(time>137);
 assert.deepEqual(errors,[]);
 await page.close();
 return time;
}
async function performanceRun(browser,quality,baselineDirectory){
 const dims=quality==='high'?{width:1920,height:1080}:{width:1280,height:720};
 const {page}=await open(browser,{bench:'race',camera:'b',t:'105',quality},dims,baselineDirectory);
 await page.locator('#mute').evaluate(button=>button.click());
 const result=await page.evaluate(async()=>{
  const times=[],cpu=[],calls=[],app=document.querySelector('#stage');
  document.querySelector('#play').click();
  const start=performance.now();
  return new Promise(resolve=>{
   function sample(now){
    times.push(now);
    const s=MDVRGolden.renderStats?.();
    if(s){cpu.push(s.renderMs);calls.push(s.drawCalls);}
    if(now-start<5390)requestAnimationFrame(sample);
    else{
     document.querySelector('#play').click();
     const diffs=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
     const quantile=(values,p)=>values[Math.floor((values.length-1)*p)];
     const sorted=cpu.sort((a,b)=>a-b);
     const road=document.querySelector('#highway'),s=MDVRGolden.renderStats?.();
     resolve({renderer:s?.renderer??'Canvas 2D compatibility baseline',width:road?.width??app.clientWidth,
      height:road?.height??app.clientHeight,frames:times.length,meanFps:1000*(times.length-1)/(times.at(-1)-times[0]),
      medianFrameMs:quantile(diffs,.5),p95FrameMs:quantile(diffs,.95),medianSubmitMs:quantile(sorted,.5)??null,
      maxDrawCalls:s?Math.max(...calls):null,triangles:s?.triangles??null,
      textures:s?.textures??null,hybrid:app.dataset.hybrid==='true'});
    }
   }
   requestAnimationFrame(sample);
  });
 });
 assert.equal(result.hybrid,!baselineDirectory);
 await page.close();
 return result;
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const b=await launch();
 try{
  if(process.argv.includes('--performance')){
   const metrics=[];
   for(const q of ['high','low'])metrics.push(await performanceRun(b,q));
   const baseline=process.env.MDVR_V93_BUILD??(process.env.MDVR_V93_EVIDENCE?
    path.resolve(process.env.MDVR_V93_EVIDENCE,'../baseline/build'):null);
   if(baseline&&fs.existsSync(baseline))metrics.push(await performanceRun(b,'high',baseline));
   fs.writeFileSync(path.join(out,'performance.json'),JSON.stringify(metrics,null,2)+'\n');
   console.log(metrics);return;
  }
  const {page,errors}=await open(b,{camera:'a',t:'219.5',guides:'1'},{width:1920,height:1080});
  const info=page.locator('#card-info'),cut=page.locator('#cut-in'),card=page.locator('#hand button').first();
  assert.equal(await info.isVisible(),false);
  assert.equal(await page.locator('#inspection-time').inputValue(),'5');
  await card.click();await info.waitFor();
  await page.locator('#card-body').hover();
  await page.waitForTimeout(3000);
  await page.mouse.wheel(0,160);
  await page.waitForTimeout(2600);
  assert.equal(await info.isVisible(),true);
  await page.waitForTimeout(2800);
  assert.equal(await info.isVisible(),false);
  await card.click();await info.waitFor();
  await page.locator('#card-info header button').click();assert.equal(await info.isVisible(),false);
  await set(page,224.86,'b');assert.equal(await cut.isVisible(),true);
  assert.equal(await page.locator('#card-body').isVisible(),false);
  await png(page,'Camera-B-Ogre-reveal-guides');
  await set(page,219.5,'b');assert.equal(await info.isVisible(),false);
  await card.click();await info.waitFor();
  const before=await projection(page,219.5,'b');
  await page.locator('#transport [data-panel="history"]').evaluate(node=>node.click());
  assert.equal(await page.locator('#duel-history').isVisible(),false);
  assert.deepEqual((await projection(page,219.5,'b')).field,before.field);
  await page.locator('#transport [data-panel="history"]').evaluate(node=>node.click());
  assert.equal(await page.locator('#duel-history').isVisible(),true);
  await page.locator('#fullscreen').evaluate(node=>node.click());
  await page.waitForFunction(()=>document.fullscreenElement||document.querySelector('#stage').classList.contains('immersive'));
  await page.locator('#fullscreen').evaluate(node=>node.click());
  await page.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('#stage').classList.contains('immersive'));
  await set(page,228.2,'a');
  await at(page,216.30);
  await page.waitForFunction(()=>document.querySelector('#stage').dataset.state==='CARD_REVEAL');
  await png(page,'Camera-A-regina-reveal-guides');
  await at(page,233.48);
  await page.waitForFunction(()=>/Destroyed by Ghost Ogre/.test(document.querySelector('#log').textContent));
  await at(page,226);
  await page.waitForFunction(()=>!/Destroyed by Ghost Ogre/.test(document.querySelector('#log').textContent));
  await page.locator('#replay').click();
  await page.waitForFunction(()=>+document.querySelector('#seek').value>214.59);
  await page.locator('#play').click();
  const paused=await page.locator('#seek').inputValue();
  await page.waitForTimeout(240);assert.equal(await page.locator('#seek').inputValue(),paused);
  await page.locator('#play').click();
  await page.waitForFunction(t=>+document.querySelector('#seek').value>+t+.1,paused);
  await page.locator('#play').click();
  const ledger=await page.evaluate(()=>{
   const e=MDVRGolden.episode;
   return {shots:e.shots.length,draws:e.draws.length,summons:e.events.length,duration:e.duration,
    opening:e.openingHand,zero:e.events.at(-2),scrap:e.events.at(-1),failed:e.failureAt,defeat:e.resultAt};
  });
  assert.deepEqual(ledger.opening,[8770,20206,22523,13622,22159]);
  assert.equal(ledger.shots,126);assert.equal(ledger.draws,35);assert.equal(ledger.summons,17);
  assert.equal(ledger.zero.deck,0);assert.ok(ledger.scrap.at<ledger.failed&&ledger.failed<ledger.defeat);
  const evidence=await page.evaluate(()=>{
   const result={a:{maxProjectionError:0,missing:[],overlap:0,frames:0},b:{maxProjectionError:0,missing:[],overlap:0,frames:0}};
   for(const camera of ['a','b']){
    const q=result[camera],api=MDVRGolden;
    for(const range of Object.values(api.benchmarks)){
     if(range===api.benchmarks.scales)continue;
     for(let t=range.start;t<range.end;t+=.36){
      const p=api.projection(t,camera);
      q.maxProjectionError=Math.max(q.maxProjectionError,p.hybrid.error);
      for(const piece of p.roster)if(!p.field.some(x=>x.cid===piece.cid&&x.owner===piece.owner))q.missing.push({...piece,t});
      q.overlap=Math.max(q.overlap,...p.field.flatMap(x=>x.overlap),...p.revealOverlap);
      q.frames++;
     }
    }
    const p=api.projection(228.02,camera),race=api.projection(106,camera),art=p.reveal?.art;
    q.ogre=p.ogre.map(x=>x.pixels);
    q.reflows=p.reflows;
    q.formation=p.formation;
    q.projection=race.hybrid.worldFlow;
    q.assets=api.diagnostics();
    q.illustrationExample=api.projection(219.5,camera).field.map(x=>[x.cid,x.height,x.slot]);
    q.manifest=art&&p.manifestation;
   }
   return result;
  });
  for(const c of ['a','b']){
   const r=evidence[c],flow=r.projection;
   assert.ok(r.maxProjectionError<.001);
   assert.ok(r.overlap<.000001);
   assert.deepEqual(r.missing,[]);
   assert.deepEqual(r.assets.failures,[]);
   assert.ok(distance(flow.near,flow.nearAfter)>distance(flow.far,flow.farAfter));
   assert.ok(c==='a'?flow.nearAfter.depth>flow.near.depth:flow.nearAfter.depth<flow.near.depth);
   assert.ok(r.ogre.every((value,i)=>i===0||(c==='a'?value>r.ogre[i-1]:value<r.ogre[i-1])));
   assert.ok(r.formation.y.z>r.formation.a.z);
  }
  assert.equal(evidence.a.formation.y.z,evidence.b.formation.y.z);
  assert.deepEqual(evidence.a.reflows,evidence.b.reflows);
  const beforeReload=await projection(page,232,'b');
  await at(page,218);await at(page,231.95);
  assert.deepEqual(await projection(page,232,'b'),beforeReload);
  assert.deepEqual(errors,[]);
  await page.close();
  const simulated=[];
  for(const [label,viewport,touch] of [
   ['Galaxy-S22-Ultra',{width:960,height:432},true],['iPad-Pro-2018',{width:1366,height:1024},true]
  ]){
   const sample=await open(b,{t:'225.45',camera:'b',quality:'low'},viewport,undefined,{hasTouch:touch});
   const stage=await sample.page.locator('#stage').boundingBox();
   const player=await sample.page.locator('.player.agoni').boundingBox();
   assert.ok(stage.x+stage.width+.5>=player.x+player.width);
   assert.ok(closeEnough(stage.width/stage.height,16/9,.015));
   await sample.page.locator('#fullscreen').evaluate(node=>node.click());
   await sample.page.waitForFunction(()=>document.fullscreenElement||document.querySelector('#stage').classList.contains('immersive'));
   await png(sample.page,label+'-fullscreen');
   await sample.page.close();simulated.push({label,viewport,stage});
  }
  const result={ledger,evidence,simulated,archivePlaybackPassedTime:await archive(b)};
  fs.writeFileSync(path.join(out,'regression.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({ledger,simulated,reflows:evidence.a.reflows,archive:result.archivePlaybackPassedTime},null,2));
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
