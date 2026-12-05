const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,build}=require('./qa-v94-browser.cjs');

const viewport={width:640,height:360};
const windows=[
 ['City',11,'a'],['City fade tail',20.8,'a'],['Teleport',52.8,'a'],['Starting Grid',83,'a'],
 ['Race and cornering',105,'a'],['Regina and Ghost Ogre',217,'b'],
 ['Synchro',272,'a'],['Deck Out',835,'b']
];
const frames=24;
const config={capture:1,quality:'low',perf:1};
async function measure(browser,label,directory,window,fixture=false){
 const [scene,t,camera]=window;
 const {page,errors}=await open(browser,{...config,...(fixture?{bench:'battlefield'}:{episode:1}),camera,t},viewport,directory);
 try{
  const result=await page.evaluate(({t,camera,frames})=>{
   const sample=i=>MDVRGolden.renderAt(t+i*.15,camera);
   for(let i=0;i<8;i++)sample(i);
   MDVRGolden.clearPerformance();
   const started=performance.now();
   for(let i=0;i<frames;i++)sample(i);
   const submit=performance.now()-started;
   const composite=document.querySelector('#picture');
   const readbackStart=performance.now();
   const rgba=composite.getContext('2d').getImageData(0,0,composite.width,composite.height).data;
   const readback=performance.now()-readbackStart;
   let hash=0x811c9dc5;
   for(const pixel of rgba)hash=Math.imul(hash^pixel,16777619);
   return {submit,readback,hash:hash>>>0,stats:MDVRGolden.performanceSnapshot()};
  },{t,camera,frames});
  assert.deepEqual(errors,[]);
  assert.equal(result.stats.software,true);
  console.log(label,camera,scene,'submit ms/frame',result.stats.cpu.total.toFixed(2),'Canvas',result.stats.cpu.composite.toFixed(2),'readback ms',result.readback.toFixed(1));
  return {label,scene,t,camera,frames,errors,...result};
 }finally{await page.close();}
}
(async()=>{
 const [output,dir]=process.argv.slice(2);
 const browser=await launch(),results=[];
 try{
  const baseline=path.resolve(dir);
  const samples=[...windows.map(w=>[w,false]),[['Six-monster fixture',108,'b'],true]];
  for(const [i,[window,fixture]] of samples.entries()){
   const pairing=[['V10.6',baseline],['V10.7',build]];
   if(i%2)pairing.reverse();
   for(const [version,directory] of pairing){
    results.push(await measure(browser,version,directory,window,fixture));
    await fs.writeFile(output,JSON.stringify({viewport,config,browser:browser.version(),results},null,2)+'\n');
   }
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
