const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {open,launch,set}=require('./qa-v94-browser.cjs');

const anchors=[
 ['Episode start',0],["Let's Duel",51.74],['Starting Grid',95.7],['Yukira activation',142.4],
 ['Regina and Ghost Ogre',224.85],['Synchro',272.3],['Mid-episode',475],
 ['Failed mandatory draw',836.373],['Deck Out',842.325],['Final line',871.2],['Sunrise',887]
];
const viewport={width:640,height:360};
const config={episode:1,capture:1,quality:'low',perf:1,t:0,camera:'a'};
const read=page=>page.evaluate(()=>({
 frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot(),
 actual:MDVRGolden.renderedFrame().t,
 backend:MDVRGolden.performanceSnapshot().device
}));
async function collect(page,count=6){
 return page.evaluate(async count=>{
  const rows=[];
  let last,start=performance.now();
  while(rows.length<count&&performance.now()-start<20000){
   await new Promise(requestAnimationFrame);
   const frame=MDVRGolden.renderedFrame(),a=MDVRGolden.audioSnapshot();
   if(frame.t===last)continue;
   rows.push({t:frame.t,scene:frame.scene,shot:frame.shot,offset:frame.audioOffset,source:a.source,paused:a.paused});
   last=frame.t;
  }
  return rows;
 },count);
}
(async()=>{
 const browser=await launch();
 const {page,errors}=await open(browser,config,viewport);
 const play=page.locator('#play'),records=[];
 try{
  for(const [label,at] of anchors){
   await set(page,Math.max(0,at-.20),'a');
   await play.click();
   await page.waitForFunction(at=>MDVRGolden.renderedFrame().t>=at,at,{timeout:30000});
   records.push({label,intended:at,samples:await collect(page),...await read(page)});
   await play.click();
   const paused=await read(page);
   await page.waitForTimeout(350);
   assert.equal((await read(page)).actual,paused.actual,'pause holds the complete frame');
   assert.equal((await read(page)).audio.paused,true);
  }
  await set(page,220,'a');
  await play.click();
  await page.waitForFunction(()=>MDVRGolden.renderedFrame().t>220.2);
  const beforeCamera=await read(page);
  await page.locator('#camera').selectOption('b');
  await page.waitForFunction(()=>MDVRGolden.renderedFrame().camera==='b');
  records.push({label:'Camera switch',intended:beforeCamera.actual,samples:await collect(page),...await read(page)});
  assert.ok((await read(page)).actual>=beforeCamera.actual);
  for(const hidden of [true,false]){
   await page.evaluate(hidden=>{
    if(hidden)Object.defineProperty(document,'hidden',{configurable:true,value:true});
    else delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
   },hidden);
   const before=await read(page);
   await page.waitForTimeout(450);
   const after=await read(page);
   if(hidden){
    assert.equal(before.actual,after.actual);
    assert.equal(after.audio.paused,true);
   }else await page.waitForFunction(t=>MDVRGolden.renderedFrame().t>t,after.actual,{timeout:30000});
   records.push({label:hidden?'Simulated hide':'Simulated foreground',intended:before.actual,...after});
  }
  await page.locator('#replay').click();
  await page.waitForFunction(()=>MDVRGolden.renderedFrame().t>0);
  const restarted=await read(page);
  assert.ok(restarted.actual<1,'restart returned to opening');
  records.push({label:'Restart',intended:0,...restarted});
  await play.click();
  assert.deepEqual(errors,[]);
  assert.ok(records.filter(x=>x.intended>=36&&x.samples).every(x=>x.samples.some(s=>s.source==='media')));
  assert.equal(records.find(x=>x.label==='Camera switch').frame.camera,'b');
  await fs.writeFile(process.argv[2],JSON.stringify({browser:browser.version(),config,viewport,errors,records},null,2)+'\n');
  console.log(records.map(x=>[x.label,x.actual,x.audio.source,x.audio.pictureOffset]));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
