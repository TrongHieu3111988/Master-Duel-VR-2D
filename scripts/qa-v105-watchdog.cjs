const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {launch,open}=require('./qa-v94-browser.cjs');

(async()=>{
 const browser=await launch();
 try{
  const {page,errors}=await open(browser,{episode:1,t:51,quality:'low',capture:1},{width:640,height:360});
  await page.locator('#play').click();
  await page.waitForFunction(()=>MDVRGolden.audioSnapshot().source==='media');
  const samples=await page.evaluate(async ()=>{
   const native=requestAnimationFrame;
   let pending=null;
   window.requestAnimationFrame=fn=>{pending=fn;return 0;};
   const measurements=[];
   try{
    for(let i=0;i<6;i++){
     await new Promise(resolve=>setTimeout(resolve,290));
     const {sourceTime,pictureOffset,recoveryFrames}=MDVRGolden.audioSnapshot();
     measurements.push({frame:MDVRGolden.renderedFrame().t,sourceTime,pictureOffset,recoveryFrames});
    }
   }finally{
    window.requestAnimationFrame=native;
    if(pending)native(pending);
   }
   return measurements;
  });
  await page.locator('#play').click();
  assert.ok(samples.at(-1).recoveryFrames-samples[0].recoveryFrames>=3,samples);
  assert.ok(samples.at(-1).frame-samples[0].frame>.8,samples);
  assert.deepEqual(errors,[]);
  await fs.writeFile(process.argv[2],JSON.stringify({simulated:'Browser withheld requestAnimationFrame callbacks',samples,errors},null,2)+'\n');
  console.log('PASS: Replay submitted recovery frames from the audio clock while animation callbacks were withheld.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
