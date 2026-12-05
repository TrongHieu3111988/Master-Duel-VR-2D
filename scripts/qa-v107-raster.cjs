const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,build}=require('./qa-v94-browser.cjs');

(async()=>{
 const [baseline,out]=process.argv.slice(2);
 const browser=await launch();
 const results=[];
 const times=[18.27,21.78,24.25,51.9,54.75,61.4,106,114,216,842.325];
 try{
  for(const [version,root] of [['V10.6',baseline],['V10.7',build]]){
   const {page,errors}=await open(browser,{episode:1,perf:1,capture:1,quality:'low',t:0,camera:'a'},
    {width:960,height:540},root);
   const data=await page.evaluate(times=>{
    const picture=document.querySelector('#picture');
    const poseBefore=MDVRGolden.performanceSnapshot().pose;
    for(let i=0;i<24;i++)MDVRGolden.renderAt(114+i/24,'a');
    const poseAfter=MDVRGolden.performanceSnapshot().pose;
    const samples=times.map(t=>{
     MDVRGolden.renderAt(t,'a');
     return [t,picture.toDataURL()];
    });
    return {poseBefore,poseAfter,samples,backend:MDVRGolden.performanceSnapshot().backend};
   },times);
   await page.close();
   assert.equal(data.backend,'WebGL2 + Canvas 2D');
   assert.equal(data.poseBefore.draws,data.poseAfter.draws);
   assert.equal(data.poseBefore.uploads,data.poseAfter.uploads);
   assert.deepEqual(errors,[]);
   for(const [t,image] of data.samples)await fs.writeFile(path.join(out,version+'-'+t+'.png'),Buffer.from(image.split(',')[1],'base64'));
   results.push({version,bankFrames:24,poseBefore:data.poseBefore,poseAfter:data.poseAfter,backend:data.backend,errors});
  }
  await fs.writeFile(path.join(out,'BANK.json'),JSON.stringify(results,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
