const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,set,projection,build}=require('./qa-v94-browser.cjs');
const {assertWebGL}=require('./qa-v961-browser.cjs');

const scenes=[
 ['left-entry',108,'a'],['left-peak',115,'a'],['left-peak',115,'b'],
 ['left-exit',121,'a'],['right-entry',405,'a'],['right-peak',417,'a'],['right-peak',417,'b'],
 ['right-exit',431,'b'],['regina',216.19,'a'],['regina',216.19,'b'],
 ['ghost-ogre',223.69,'a'],['ghost-ogre',223.69,'b'],
 ['fear',805,'b'],['failed-draw',837.55,'b'],['realization',839,'a'],
 ['result',842.4,'b'],['defeat',845.45,'b'],['defeat',855.5,'a'],
 ['yukira-final',863.2,'a'],['yukira-final',863.2,'b'],
 ['opening',51.91,'a'],['sunrise',884,'a']
];
async function sample(page,out,version){
 const observations=[];
 for(const [name,t,view] of scenes){
  const state=await set(page,t,view);
  const model=await projection(page,t,view);
  const file=version+'-'+name+'-'+view+'.jpg';
  const {cels,armGuards,hand,release,acting,emotion}=model;
  observations.push({name,t,view,state,cels,armGuards,hand,release,acting,emotion,file});
  await page.screenshot({path:path.join(out,file),type:'jpeg',quality:91,animations:'disabled'});
 }
 return observations;
}
(async()=>{
 const out=path.resolve(process.argv[2]);
 await fs.mkdir(out,{recursive:true});
 const browser=await launch();
 const runs=[];
 try{
  for(const [v,root] of [['v104',process.env.MDVR_BASELINE_BUILD],['v105',build]]){
   const {page,errors}=await open(browser,{episode:1,quality:'low',capture:1,t:104},{width:960,height:540},root);
   await assertWebGL(page);
   runs.push(await sample(page,out,v));
   assert.deepEqual(errors,[]);
   await page.close();
  }
  for(const [i,scene] of runs[1].entries()){
   const prev=runs[0][i];
   assert.deepEqual(scene.state,prev.state);
   if(/peak/.test(scene.name))assert.ok(scene.cels.y?.kind==='banks'&&scene.cels.a?.kind==='banks');
   if(scene.name==='defeat')assert.ok(scene.cels.a?.kind==='ending'&&scene.state.result);
   if(scene.name==='failed-draw')assert.ok(scene.state.failed&&!scene.state.result);
   if(scene.hand){
    for(const owner of ['y','a']){
     assert.deepEqual(scene.hand[owner]?.rightGrip,prev.hand[owner]?.rightGrip);
     assert.deepEqual(scene.hand[owner]?.point,prev.hand[owner]?.point);
    }
    assert.deepEqual(scene.release,prev.release);
   }
  }
  await fs.writeFile(path.join(out,'MATCHED_ART.json'),JSON.stringify({scenes,runs},null,2)+'\n');
  console.log('PASS: 44 matched WebGL2 frames, confirmed bank and late acting cels, unchanged gameplay and hand registration');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
