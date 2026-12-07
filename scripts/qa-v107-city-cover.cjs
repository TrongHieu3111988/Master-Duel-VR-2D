const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const {PNG}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
 ?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'pngjs'):'pngjs');
const {build,launch,open}=require('./qa-v94-browser.cjs');

const viewport={width:640,height:360};
const times=[0,10.8,14.19,14.2,14.21,15.4,16.59,16.6,16.61,17.5,18.2712,20.74,20.75,21.4];

async function inspect(browser,root,quality,camera){
 const {page,errors}=await open(browser,{episode:1,perf:1,capture:1,quality,t:0,camera},viewport,root);
 try{
  const frames=await page.evaluate(({times,camera})=>{
   const picture=document.querySelector('#picture');
   const ctx=picture.getContext('2d');
   let draws=0;
   const draw=ctx.drawImage;
   ctx.drawImage=function(...args){draws++;return draw.apply(this,args);};
   return times.map(t=>{
    draws=0;
    MDVRGolden.renderAt(t,camera);
    return {t,draws,png:picture.toDataURL()};
   });
  },{times,camera});
  assert.equal(await page.evaluate(()=>MDVRGolden.performanceSnapshot().backend),'WebGL2 + Canvas 2D');
  assert.deepEqual(errors,[]);
  return frames.map(({png,...frame})=>({...frame,bytes:Buffer.from(png.split(',')[1],'base64')}));
 }finally{await page.close();}
}

function compare(before,after){
 const base=PNG.sync.read(before.bytes),patch=PNG.sync.read(after.bytes);
 assert.equal(patch.width,base.width);
 assert.equal(patch.height,base.height);
 let pixels=0,maxChannelDifference=0;
 for(let i=0;i<base.data.length;i+=4){
  let difference=0;
  for(let channel=0;channel<4;channel++){
   difference=Math.max(difference,Math.abs(base.data[i+channel]-patch.data[i+channel]));
  }
  if(difference)pixels++;
  maxChannelDifference=Math.max(maxChannelDifference,difference);
 }
 return {t:before.t,drawsBefore:before.draws,drawsAfter:after.draws,pixels,maxChannelDifference,
  size:[base.width,base.height],sha256:[base,patch].map(x=>createHash('sha256').update(x.data).digest('hex'))};
}

async function measure(browser,root,version){
 const {page,errors}=await open(browser,{episode:1,perf:1,capture:1,quality:'low',t:14.2,camera:'a'},viewport,root);
 try{
  const result=await page.evaluate(()=>{
   const picture=document.querySelector('#picture');
   const ctx=picture.getContext('2d');
   const samples=Array.from({length:48},(_,i)=>14.2+i*.05);
   for(const t of samples.slice(0,8))MDVRGolden.renderAt(t,'a');
   ctx.getImageData(0,0,picture.width,picture.height);
   MDVRGolden.clearPerformance();
   const start=performance.now();
   for(const t of samples)MDVRGolden.renderAt(t,'a');
   const submit=performance.now()-start;
   ctx.getImageData(0,0,picture.width,picture.height);
   const readback=performance.now()-start-submit;
   return {frames:samples.length,submit,readback,stats:MDVRGolden.performanceSnapshot()};
  });
  assert.equal(result.stats.software,true);
  assert.deepEqual(errors,[]);
  return {version,...result};
 }finally{await page.close();}
}

(async()=>{
 const [baseline,output]=process.argv.slice(2);
 const browser=await launch();
 const comparisons=[],batches=[];
 try{
  for(const [quality,camera] of [['low','a'],['high','b']]){
   const before=await inspect(browser,baseline,quality,camera);
   const after=await inspect(browser,build,quality,camera);
   const frames=before.map((frame,i)=>compare(frame,after[i]));
   for(const frame of frames){
    const context=`${quality} camera ${camera} at ${frame.t} (${frame.pixels} pixels, channel delta ${frame.maxChannelDifference})`;
    if(frame.t>=14.2&&frame.t<=16.6){
     assert.equal(frame.pixels,0,context);
     assert.ok(frame.drawsAfter<frame.drawsBefore,context);
    }else{
     // Separate Chromium contexts may round a handful of filtered edge pixels differently.
     assert.ok(frame.maxChannelDifference<=1&&frame.pixels<=20,context);
     assert.equal(frame.drawsAfter,frame.drawsBefore,context);
    }
   }
   comparisons.push({quality,camera,frames});
  }
  for(const [root,version] of [[baseline,'before'],[build,'after'],[build,'after'],[baseline,'before']]){
   batches.push(await measure(browser,root,version));
  }
  await fs.writeFile(output,JSON.stringify({browser:browser.version(),viewport,comparisons,batches},null,2)+'\n');
  console.log(`${comparisons.length*times.length} matched raster frames. ${batches.length} fixed-time batches.`);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
