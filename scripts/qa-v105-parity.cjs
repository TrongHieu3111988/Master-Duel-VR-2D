const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {launch,open,set,projection}=require('./qa-v94-browser.cjs');
const {assertWebGL}=require('./qa-v961-browser.cjs');

const config={episode:1,t:104,quality:'low',capture:1};
const viewport={width:960,height:540};
(async()=>{
 const browser=await launch();
 try{
  const replay=await open(browser,config,viewport);
  const studio=await open(browser,{...config,studio:1},viewport);
  await assertWebGL(replay.page);
  await assertWebGL(studio.page);
  const parity=[];
  for(const view of ['a','b']){
   for(const t of [110.7,115,121,406,417,431,216.19,223.69,805,837.55,845.45,856,863.2]){
    const a=await projection(replay.page,t,view),b=await projection(studio.page,t,view);
    assert.deepEqual(a.cels,b.cels);
    assert.deepEqual(a.release,b.release);
    assert.deepEqual(a.hand,b.hand);
    assert.deepEqual(a.acting,b.acting);
    const frame=await set(replay.page,t,view);
    parity.push({time:t,shot:frame.shot,view,cels:a.cels,release:a.release,reaction:a.acting?.painted});
   }
  }
  for(const item of [replay,studio]){
   assert.deepEqual(item.errors,[]);
   await item.page.close();
  }

  const fixture=[];
  for(const dir of [process.env.MDVR_BASELINE_BUILD,undefined]){
   const {page,errors}=await open(browser,{bench:'battlefield',t:108,quality:'low',capture:1},viewport,dir);
   await assertWebGL(page);
   const stages=await page.evaluate(()=>{
    const samples=[];
    for(const view of ['a','b']){
     for(const t of [106,108,112,116,118.6,121.5]){
      const items=MDVRGolden.visibility(t,view,{history:false,info:false});
      samples.push({view,t,items});
     }
    }
    return samples;
   });
   fixture.push(stages);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  assert.deepEqual(fixture[0],fixture[1],'Workshop layout changed from V10.4');
  await fs.writeFile(process.argv[2],JSON.stringify({parity,fixture:fixture[1]},null,2)+'\n');
  console.log('PASS: 26 Studio/Replay parity samples and 12 unchanged both-camera six-monster formation samples');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
