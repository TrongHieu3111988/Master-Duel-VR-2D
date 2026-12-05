const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,build}=require('./qa-v94-browser.cjs');

const viewport={width:640,height:360};
const config={episode:1,capture:1,quality:'low'};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const read=page=>page.evaluate(()=>({
 frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot(),
 backend:document.querySelector('#render-status').textContent,visibility:document.visibilityState
}));
const browserArgs=process.env.MDVR_CHROMIUM_BIN||'Playwright default binary';
async function opening(browser,label,base,inject){
 const {page,errors}=await open(browser,{...config,camera:'a',t:44,perf:1},viewport,base);
 try{
  await page.locator('#play').click();
  await page.waitForFunction(()=>MDVRGolden.renderedFrame().t>=53.03,null,{timeout:85000});
  const result=await page.evaluate(async ({inject})=>{
   const frames=[], seen=new Set();
   const read=()=>({frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot(),wall:performance.now()});
   const observed=()=>{const row=read();if(!seen.has(row.frame.t)){frames.push(row);seen.add(row.frame.t);}};
   const observer=new MutationObserver(observed);
   observer.observe(document.querySelector('#seek'),{attributes:true,attributeFilter:['aria-valuetext']});
   const before=read();
   if(inject){
    const end=performance.now()+28212;
    while(performance.now()<end){}
   }
   const after=read();
   await new Promise(resolve=>{
    const timer=setInterval(()=>{
     if(MDVRGolden.renderedFrame().t>=61.2||performance.now()-after.wall>95000){clearInterval(timer);resolve();}
    },85);
   });
   observer.disconnect();
   return {before,after,frames,presentation:MDVRGolden.presentationSnapshot?.(),profile:MDVRGolden.performanceSnapshot?.()};
  },{inject});
  const times=[result.before.frame.t,...result.frames.map(x=>x.frame.t)];
  const maxTimelineGap=Math.max(0,...times.slice(1).map((t,i)=>t-times[i]));
  const state=await read(page);
  return {label,inject,viewport,config,browser:browser.version(),launch:browserArgs,maxTimelineGap,state,errors,...result};
 }finally{await page.close();}
}

async function full(browser,camera,directory,output){
 const {page,errors}=await open(browser,{...config,camera,t:0},viewport,directory);
 try{
  await page.locator('#play').click();
  const started=Date.now();
  let result;
  do{
   await sleep(15000);
   result=await page.evaluate(()=>({
    frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot(),
    presentation:MDVRGolden.presentationSnapshot(),
    backend:document.querySelector('#render-status').textContent,
    finish:MDVRGolden.renderedFrame().t>=MDVRGolden.episode.duration,
    outcome:document.querySelector('#stage')?.dataset.result,
    expected:{shots:MDVRGolden.episode.shots.map(s=>s.id),scenes:MDVRGolden.episode.scenes.map(s=>s.id)}
   }));
   const {scenes,shots}=result.presentation.coverage[camera];
   result.missing={scenes:result.expected.scenes.filter(id=>!scenes.includes(id)),shots:result.expected.shots.filter(id=>!shots.includes(id))};
   await fs.writeFile(output,JSON.stringify({camera,viewport,config,browser:browser.version(),wallMs:Date.now()-started,errors,...result},null,2)+'\n');
   console.log(camera,result.frame.t.toFixed(3),scenes.length,shots.length,'recoveries',result.presentation.recoveries);
  }while(!result.finish&&Date.now()-started<32*60*1000);
  assert.ok(result.finish,'canonical end');
  assert.deepEqual(result.missing,{scenes:[],shots:[]});
  assert.ok(result.presentation.largestTimelineStep<=.301,'ordinary playback bounded');
  assert.equal(result.audio.paused,true);
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
}

(async()=>{
 const [kind,output,baseline]=process.argv.slice(2);
 const browser=await launch();
 try{
  if(kind==='a'||kind==='b')return await full(browser,kind,build,output);
  const comparison=[];
  if(kind==='compare')comparison.push(await opening(browser,'V10.5',path.resolve(baseline),true));
  comparison.push(await opening(browser,kind==='inject'?'V10.7':'V10.6',build,['compare','inject'].includes(kind)));
  await fs.writeFile(output,JSON.stringify(comparison,null,2)+'\n');
  for(const x of comparison)console.log(x.label,x.maxTimelineGap,x.state.frame.t,x.state.audio.gate,x.errors);
  const candidate=comparison.at(-1);
  assert.ok(candidate.state.frame.t>=61.2);
  assert.ok(candidate.maxTimelineGap<.301);
  assert.deepEqual(candidate.errors,[]);
  if(kind==='compare'){
   assert.ok(comparison[0].maxTimelineGap>15,'V10.5 skips the interval under the induced stall');
  }
  if(['compare','inject'].includes(kind)){
   assert.ok(candidate.presentation.events.some(e=>e.kind==='recovery'&&e.shot==='V4-007'&&e.elapsed>27000));
   assert.ok(candidate.presentation.coverage.a.shots.includes('V4-008'));
   assert.equal(candidate.state.audio.gate,'running');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
