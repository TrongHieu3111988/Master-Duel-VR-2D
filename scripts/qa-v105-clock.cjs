const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {launch,open,set,build}=require('./qa-v94-browser.cjs');

const anchors=[
 ['cold-open',0],['opening dialogue',51.74],['grid',95.7],['Regina',215.78],
 ['Chain and Ghost Ogre',224.85],['Synchro',272.3],['middle episode',475],
 ['mandatory draw',836.373],['Deck Out',842.325],['sunrise',887]
];
const config={episode:1,camera:'b',capture:1,quality:'low',t:51.1};
const viewport={width:960,height:540};
async function run(browser,version,base){
 const {page,errors}=await open(browser,config,viewport,base);
 const read=()=>page.evaluate(()=>{
  const frame=MDVRGolden.renderedFrame(),audio=MDVRGolden.audioSnapshot();
  return {shot:frame.shot,t:frame.t,camera:frame.camera,paused:audio.paused,
   source:audio.source,offset:audio.sourceTime-audio.expected,readyState:audio.readyState,
   stalled:audio.seeking,blocked:audio.blocked,pictureOffset:audio.pictureOffset};
 });
 const paused=[];
 for(const [tag,time] of anchors){
  await set(page,time,'b');
  if(version==='10.5'&&time>=36){
   await page.waitForFunction(()=>{const a=MDVRGolden.audioSnapshot();return a.readyState>=2&&!a.seeking;},null,{timeout:10000});
  }
  paused.push({tag,intended:time,...await read()});
 }
 await set(page,51.1,'a');
 const play=page.locator('#play');
 await play.click();
 await page.waitForFunction(()=>!MDVRGolden.audioSnapshot().paused&&MDVRGolden.renderedFrame().t>51.74);
 const samples=await page.evaluate(async ()=>{
  const sam=[];
  for(let i=0;i<12;i++){
   await new Promise(requestAnimationFrame);
   if(i===5){const stop=performance.now()+280;while(performance.now()<stop){}}
   if(i!==5){
    const a=MDVRGolden.audioSnapshot();
    sam.push({t:MDVRGolden.renderedFrame().t,offset:a.sourceTime-a.expected,
     rendererDelay:a.pictureOffset,source:a.source,afterStall:i===6});
   }
  }
  return sam;
 });
 await play.click();
 const stopped=await read();
 await page.waitForTimeout(500);
 const still=await read();
 assert.equal(still.t,stopped.t);
 assert.ok(still.paused);
 for(const target of [223.6,214.85,834.2]){
  await set(page,target,'a');
  await play.click();
  await page.waitForFunction(t=>MDVRGolden.renderedFrame().t>t+.35,target,{timeout:12000});
  await page.locator('#camera').selectOption('b');
  await page.waitForFunction(()=>MDVRGolden.renderedFrame().camera==='b');
  paused.push({tag:'play seek then switch',intended:target,...await read()});
  await play.click();
 }
 if(version==='10.5'){
  assert.ok(paused.filter(x=>x.intended>=36&&x.paused).every(x=>Math.abs(x.offset)<.040));
  assert.ok(samples.filter(x=>x.source==='media').length>=7);
  assert.ok(Math.abs(samples.find(x=>x.afterStall).offset)<.25);
  assert.ok(!paused.some(x=>x.blocked));
 }
 assert.deepEqual(errors,[]);
 await page.close();
 return {version,samples,paused,errors};
}
(async()=>{
 const browser=await launch(),runs=[];
 try{
  for(const [version,dir] of [['10.4',process.env.MDVR_BASELINE_BUILD],['10.5',build]])
   runs.push(await run(browser,version,dir));
  await fs.writeFile(process.argv[2],JSON.stringify({viewport,config,runs},null,2)+'\n');
  for(const r of runs)console.log(r.version, 'post-stall',r.samples.find(x=>x.afterStall),'measurements',r.paused.length);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
