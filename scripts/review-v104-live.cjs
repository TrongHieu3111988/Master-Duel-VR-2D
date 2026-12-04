const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {launch,open,set,build}=require('./qa-v94-browser.cjs');

const output=path.resolve(process.argv[2]||'review-v104-live');
const from=Number(process.env.MDVR_REVIEW_FROM)||0;
const until=Number(process.env.MDVR_REVIEW_TO)||Infinity;

async function review(browser,camera){
 const directory=path.join(output,camera);
 await fs.mkdir(directory,{recursive:true});
 const {page,errors}=await open(browser,{episode:1,camera,t:from,capture:1,quality:'low'},{width:640,height:360},build,
  {recordVideo:{dir:directory,size:{width:640,height:360}}});
 const video=page.video();
 const result={camera,from,to:from,rate:1,samples:[],errors};
 let started;
 try{
  // Initialize the same WebGL poses before the single timed pass. Video includes this pre-roll.
  for(const sample of [106,216.19,223.69,51.91,from])await set(page,sample,camera);
  started=Date.now();
  const end=await page.evaluate(max=>Math.min(max,MDVRGolden.episode.duration),Number.isFinite(until)?until:10000);
  await page.locator('#play').click();
  while(Date.now()-started<(end-from+63)*1000){
   const sample=await page.evaluate(()=>({frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot()}));
   assert.ok(sample.frame.t>=result.to,'Replay clock unexpectedly moved backward');
   result.to=sample.frame.t;
   result.samples.push({...sample,elapsed:(Date.now()-started)/1000});
   if(result.to>=end)break;
   if(result.samples.length%10===0)await fs.writeFile(path.join(directory,'progress.json'),JSON.stringify(result));
   await new Promise(resolve=>setTimeout(resolve,1500));
  }
  result.completed=result.to>=end;
  result.wallTime=(Date.now()-started)/1000;
 }finally{
  await page.close();
  const recorded=await video.path();
  await fs.rename(recorded,path.join(directory,'live.webm'));
  await fs.writeFile(path.join(directory,'clock.json'),JSON.stringify(result,null,2)+'\n');
 }
 return {camera,from,to:result.to,seconds:result.wallTime,samples:result.samples.length,
  scenes:[...new Set(result.samples.map(x=>x.frame.scene))],completed:result.completed,errors};
}

(async()=>{
 const b=await launch();
 try{
  const result=await Promise.allSettled((process.env.MDVR_REVIEW_CAMERAS||'a,b').split(',').map(view=>review(b,view)));
  console.log(JSON.stringify(result,null,2));
  if(result.some(row=>row.status==='rejected'||!row.value.completed||row.value.errors.length))process.exitCode=1;
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
