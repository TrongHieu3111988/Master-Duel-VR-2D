const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,set,projection}=require('./qa-v94-browser.cjs');
const {assertWebGL}=require('./qa-v961-browser.cjs');

const viewport={width:960,height:540};
const common={capture:1,quality:'low'};
const surface=(page,accessor)=>page.evaluate(name=>MDVRGolden[name](),accessor);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

async function checkEpisode(browser){
 const {page,errors}=await open(browser,{...common,episode:1,t:104},viewport);
 try{
  const backend=await assertWebGL(page);
  assert.equal(backend.contextLost,false);
  const episode=await page.evaluate(()=>MDVRGolden.episode);
  const states=new Map();
  for(const shot of episode.shots){
   const t=(shot.start+shot.end)/2;
   const frame=await set(page,t,'a');
   assert.equal(frame.shot,shot.id);
   states.set(t,frame);
  }
  for(const [t,{camera,...expected}] of [...states].reverse()){
   const {camera:switched,...actual}=await set(page,t,'b');
   assert.equal(switched,'b');
   assert.deepEqual(actual,expected);
  }
  await set(page,132,'b');
  await page.locator('#play').click();
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>136,{},{timeout:22000});
  await page.locator('#play').click();
  const through=Number(await page.locator('#seek').inputValue());
  await set(page,222,'b');
  assert.doesNotMatch(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);
  assert.equal(await page.locator('#card-info').isVisible(),false);
  await page.locator('#hand button').first().click();
  await page.locator('#card-info').waitFor({state:'visible'});
  await page.locator('#card-info').waitFor({state:'hidden',timeout:8500});
  await page.locator('#hand button').first().click();
  await page.locator('#card-info').waitFor({state:'visible'});
  await set(page,223.85,'b');
  assert.equal(await page.locator('#card-info').isVisible(),false);
  await set(page,233.3,'b');
  assert.match(await page.locator('#log').innerText(),/Destroyed by Ghost Ogre/);

  const strokes=[];
  for(const camera of ['a','b']){
   for(const [t,owner] of [[216.19,'y'],[223.69,'a']]){
    const p=await projection(page,t,camera);
    const palm=p.hand[owner].point;
    assert.ok(distance(palm,p.release)<.001);
    assert.ok(p.hybrid.error<.001);
    strokes.push({t,camera,owner,palm,rightOccluded:p.hand[owner].rightOccluded});
   }
   const p=await projection(page,225.55,camera);
   assert.equal(p.manifestation.cid,11708);
   assert.ok(distance(p.manifestation,p.manifestation.origin)<.001);
   assert.equal(p.ogre.at(-1).pixels>p.ogre[0].pixels,camera==='a');
  }
  const hero=[];
  for(const t of [51.76,51.82,51.88,51.93,51.97,52,52.1,52.14,52.2,52.23,52.28,52.39]){
   await set(page,t,'a');
   const face=await surface(page,'facePose');
   assert.equal(face?.backend,'WebGL2');
   assert.equal(face.mode,'opening');
   hero.push(face);
  }
  assert.ok(new Set(hero.map(frame=>frame.viseme)).size>=5);
  const mood=[];
  for(const [t,mode] of [[804.46,'fear'],[841.15,'defeat']]){
   await set(page,t,'b');
   const face=await surface(page,'facePose');
   assert.equal(face?.backend,'WebGL2');
   assert.equal(face.mode,mode);
   mood.push(face);
  }
  assert.equal((await set(page,episode.failureAt-.01,'a')).failed,false);
  assert.equal((await set(page,episode.failureAt+.01,'a')).failed,true);
  assert.equal((await set(page,episode.resultAt+.01,'a')).result,true);
  assert.deepEqual(errors,[]);
  return {backend,shotSamples:states.size*2,scenes:episode.scenes.length,through,strokes,hero,mood,errors};
 }finally{await page.close();}
}

async function checkStudio(browser){
 const {page,errors}=await open(browser,{...common,episode:1,studio:1},viewport);
 try{
  const standing=[];
  for(const [name,option] of [['Yukira','10'],['Agoni','11']]){
   await page.locator('#animation-studio select').selectOption(option);
   const inspect=async time=>{
    await set(page,time,'a');
    const value=await surface(page,'standingPose');
    assert.equal(value?.name,name);
    assert.equal(value.backend,'WebGL2');
    return value.pose;
   };
   const start=await inspect(0);
   const middle=await inspect(1.25);
   assert.notDeepEqual(start,middle);
   for(let i=1;i<=10;i++)assert.deepEqual(await inspect(i*4),start);
   const before=await inspect(3.999),after=await inspect(.001);
   assert.ok(Math.abs(before.move[1]-after.move[1])<.00003);
   standing.push({name,start,middle,loops:10});
  }
  assert.deepEqual(errors,[]);
  return standing;
 }finally{await page.close();}
}

async function checkField(browser){
 const {page,errors}=await open(browser,{...common,bench:'battlefield',t:108},viewport);
 try{
  const a=await projection(page,108,'a');
  const b=await projection(page,108,'b');
  assert.deepEqual(a.roster,b.roster);
  assert.equal(a.roster.length,6);
  assert.ok(a.roster.every(item=>item.owner==='y'));
  assert.deepEqual(errors,[]);
  return a.roster;
 }finally{await page.close();}
}

async function profile(browser){
 const measurements=[];
 for(const [label,width,height,quality] of [
  ['Desktop viewport',1920,1080,'high'],
  ['Galaxy S22 Ultra landscape simulation',1280,720,'low'],
  ['iPad Pro 2018 landscape simulation',1194,834,'low']
 ]){
  const {page,errors}=await open(browser,{capture:1,episode:1,quality,t:218},{width,height});
  try{
   const backend=await assertWebGL(page);
   await page.locator('#play').click();
   const timings=await page.evaluate(async()=>{
    const samples=[];
    for(let i=0;i<30;i++)samples.push(await new Promise(requestAnimationFrame));
    return samples.slice(1).map((now,i)=>now-samples[i]).sort((a,b)=>a-b);
   });
   await page.locator('#play').click();
   const scene=await surface(page,'renderStats');
   assert.deepEqual(errors,[]);
   const average=timings.reduce((sum,ms)=>sum+ms,0)/timings.length;
   measurements.push({label,width,height,backend,scene,fps:1000/average,medianMs:timings[14],p95Ms:timings[27],samples:timings.length});
  }finally{await page.close();}
 }
 return measurements;
}

(async()=>{
 const browser=await launch();
 try{
  const report=process.argv.includes('--performance')?{performance:await profile(browser)}:{
   episode:await checkEpisode(browser),standing:await checkStudio(browser),field:await checkField(browser)
  };
  const json=JSON.stringify(report,null,2)+'\n';
  if(process.env.MDVR_QA_REPORT)await fs.writeFile(path.resolve(process.env.MDVR_QA_REPORT),json);
  console.log(json);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
