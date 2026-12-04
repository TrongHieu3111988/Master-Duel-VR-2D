const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {launch,open,set}=require('./qa-v94-browser.cjs');

const viewport={width:960,height:540};
const times=Array.from({length:42},(_,i)=>214.6+i*.21);
async function measure(browser,name,variant){
 const {page,errors}=await open(browser,{episode:1,capture:1,quality:'low',t:214.6,camera:'a',perf:1,...variant},viewport);
 try{
  const snapshot=()=>page.evaluate(()=>MDVRGolden.performanceSnapshot());
  for(const t of times.slice(0,8))await set(page,t,'a');
  const baseline=await snapshot();
  await page.evaluate(()=>MDVRGolden.clearPerformance());
  const start=performance.now();
  for(const t of times)await set(page,t,'a');
  const elapsed=performance.now()-start;
  const result=await snapshot();
  assert.deepEqual(errors,[]);
  const uploads=result.pose.uploads-baseline.pose.uploads;
  const bytes=result.pose.uploadedBytes-baseline.pose.uploadedBytes;
  return {name,frames:times.length,runtimeClock:'paused deterministic samples, not real-time FPS',
   elapsedMs:elapsed,snapshot:result,measuredPoseUploads:uploads,measuredPoseUploadBytes:bytes};
 }finally{await page.close();}
}
(async()=>{
 const browser=await launch();
 try{
  const results=[
   await measure(browser,'V10.2 compatible motion',{motion:'v102'}),
   await measure(browser,'V10.3 with one resident texture per pose surface',{'texture-cache':'single'}),
   await measure(browser,'V10.3 with bounded texture reuse',{})
  ];
  const a=results[1],b=results[2];
  assert.equal(a.frames,b.frames);
  assert.equal(a.snapshot.drawCalls,b.snapshot.drawCalls);
  assert.ok(b.measuredPoseUploads<a.measuredPoseUploads);
  const output={window:{from:times[0],to:times.at(-1),camera:'a',...viewport},results};
  if(process.env.MDVR_PROFILE_REPORT)await fs.writeFile(process.env.MDVR_PROFILE_REPORT,JSON.stringify(output,null,2));
  console.log(JSON.stringify(output,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
