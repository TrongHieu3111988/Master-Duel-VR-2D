const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,build}=require('./qa-v94-browser.cjs');
const {assertWebGL}=require('./qa-v961-browser.cjs');

async function playEpisode(camera,file){
 const browser=await launch();
 const samples=[];
 try{
  const {page,errors}=await open(browser,{episode:1,camera,t:0,capture:1,quality:'low'},
   {width:640,height:360},build);
  await assertWebGL(page);
  await page.locator('#play').click();
  let previous=0;
  const started=Date.now();
  while(Date.now()-started<990000){
   const next=await page.evaluate(()=>({frame:MDVRGolden.renderedFrame(),audio:MDVRGolden.audioSnapshot()}));
   assert.ok(next.frame.t>=previous,'Replay moved backward');
   previous=next.frame.t;
   samples.push({...next,wall:(Date.now()-started)/1000});
   if(samples.length%15===0||previous>=921.3){
    await fs.writeFile(file,JSON.stringify({camera,rate:1,samples,errors},null,2)+'\n');
   }
   if(previous>=921.3)break;
   await new Promise(resolve=>setTimeout(resolve,1200));
  }
  const offsets=samples.filter(x=>x.audio.source==='media'&&x.audio.pictureOffset!=null)
   .map(x=>Math.abs(x.audio.pictureOffset)).sort((a,b)=>a-b);
  const result={camera,to:previous,wall:(Date.now()-started)/1000,count:samples.length,
   scenes:[...new Set(samples.map(x=>x.frame.scene))],
   medianSeconds:offsets[Math.floor(offsets.length*.5)],
   p95Seconds:offsets[Math.floor(offsets.length*.95)],maxSeconds:offsets.at(-1),errors};
  await fs.writeFile(file.replace('.json','-summary.json'),JSON.stringify(result,null,2)+'\n');
  assert.equal(previous,921.3);
  assert.deepEqual(errors,[]);
  console.log(result);
 }finally{await browser.close();}
}
const target=path.resolve(process.argv[2]);
fs.mkdir(target,{recursive:true}).then(async()=>{
 const runs=await Promise.allSettled(['a','b'].map(a=>playEpisode(a,path.join(target,a+'.json'))));
 if(runs.some(r=>r.status==='rejected')){
  console.error(runs);
  process.exitCode=1;
 }
}).catch(error=>{console.error(error);process.exitCode=1});
