const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,set,build}=require('./qa-v94-browser.cjs');

const viewport={width:960,height:540};
const start=Number(process.env.MDVR_PROFILE_FROM??215.2),frames=48;
const until=start+15.85;
const times=Array.from({length:frames},(_,i)=>start+i*.15);
const target=path.resolve(process.argv[2]||'profile-v105.json');
const baseline=path.resolve(process.env.MDVR_BASELINE_BUILD||'dist');

async function pulse(browser,version,directory){
 const {page,errors}=await open(browser,{episode:1,capture:1,quality:'low',t:start,camera:'a',perf:1},viewport,directory);
 const metrics=()=>page.evaluate(()=>MDVRGolden.performanceSnapshot());
 try{
  for(const t of times.slice(0,8))await set(page,t,'a');
  await page.evaluate(()=>MDVRGolden.clearPerformance());
  const began=performance.now();
  for(const t of times)await set(page,t,'a');
  const elapsed=performance.now()-began;
  const step=await metrics();
  await set(page,start,'a');
  await page.evaluate(()=>MDVRGolden.clearPerformance());
  const live=await page.evaluate(async end=>{
   const play=document.querySelector('#play');
   play.click();
   const waitStarted=performance.now();
   while(MDVRGolden.renderedFrame().t<end&&performance.now()-waitStarted<26000)await new Promise(requestAnimationFrame);
   const frame=MDVRGolden.renderedFrame(),stats=MDVRGolden.performanceSnapshot(),audio=MDVRGolden.audioSnapshot();
   play.click();
   return {frame,stats,audio};
  },until);
  assert.deepEqual(errors,[]);
  return {version,frames,stepElapsedMs:elapsed,step,live,errors};
 }finally{await page.close();}
}

(async()=>{
 const browser=await launch(),runs=[];
 try{
  for(const [version,directory] of [['10.4',baseline],['10.5',build],['10.5',build],['10.4',baseline]])
   runs.push(await pulse(browser,version,directory));
  assert.ok(runs.every(run=>run.step.highway.join('x')==='960x540'&&run.step.software));
  await fs.writeFile(target,JSON.stringify({from:start,to:until,camera:'a',quality:'low',viewport,runs},null,2)+'\n');
  for(const run of runs)console.log(run.version,run.stepElapsedMs.toFixed(1),run.live.stats.fps?.toFixed(2),run.live.stats.p95Ms?.toFixed(1));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
