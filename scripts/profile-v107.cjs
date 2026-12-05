const fs=require('node:fs/promises');
const {launch,open,build}=require('./qa-v94-browser.cjs');

const scenes=[
 ['Cold open',11,'a'],['Opening transition',53,'a'],['Starting Grid',83,'a'],
 ['Cornering',106,'a'],['Riding Duel',216,'b'],['Synchro',272,'a'],
 ['Deck Out',835,'b']
];

async function run(browser,root,scene,isolation,fixture=false){
 const [name,t,camera]=scene;
 const start=performance.now();
 const {page,errors}=await open(browser,{...(fixture?{bench:'battlefield'}:{episode:1}),capture:1,quality:'low',perf:1,t,camera},
  {width:640,height:360},root);
 const startup=performance.now()-start;
 try{
  const result=await page.evaluate(async ({t,isolation,camera})=>{
   const gl=document.querySelector('#highway').getContext('webgl2');
   const ctx=document.querySelector('#picture').getContext('2d');
   const counts={canvasDraws:0,canvasStrokes:0,webglDraws:0,uploadCalls:0,uploadBytes:0,compile:0};
   function wrap(obj,name,key,skip=false){
    if(!obj||!obj[name])return;
    const original=obj[name];
    obj[name]=function(...args){
     counts[key]++;
     if(key==='uploadCalls'){
      const array=args[2]?.BYTES_PER_ELEMENT?args[2]:args[1];
      counts.uploadBytes+=name==='bufferSubData'&&args[4]>0?args[4]*array.BYTES_PER_ELEMENT:array?.byteLength??0;
     }
     if(!skip)return original.apply(this,args);
    };
   }
   for(const name of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced'])
    wrap(gl,name,'webglDraws',isolation==='road-draw');
   for(const name of ['bufferData','bufferSubData','texImage2D','texSubImage2D'])wrap(gl,name,'uploadCalls');
   wrap(gl,'compileShader','compile');
   for(const [calls,key] of [[['drawImage','fill','fillRect','strokeRect','fillText'],'canvasDraws'],[['stroke'],'canvasStrokes']])
    for(const name of calls)wrap(ctx,name,key,isolation==='canvas-draw');
   if(isolation==='audio')document.querySelector('#mute').click();
   window.MDVRGolden.clearPerformance();
   const frames=[];
   const observer=new MutationObserver(()=>{
    const f=MDVRGolden.renderedFrame();
    if(frames.at(-1)?.completedAt!==f.completedAt)frames.push(f);
   });
   observer.observe(document.querySelector('#seek'),{attributeFilter:['aria-valuetext']});
   const start=performance.now();
   document.querySelector('#play').click();
   await new Promise(resolve=>setTimeout(resolve,8500));
   document.querySelector('#play').click();
   observer.disconnect();
   return {frames,stats:MDVRGolden.performanceSnapshot(),counts,wall:performance.now()-start,
    continuity:MDVRGolden.presentationSnapshot()};
  },{t,isolation,camera});
  return {name,t,camera,isolation,startup,errors,...result};
 }finally{await page.close();}
}

(async()=>{
 const [baseline,output,mode='matched']=process.argv.slice(2);
 const browser=await launch();
 const results=[];
 try{
  const jobs=mode==='isolate'?[
   ...[scenes[1],scenes[3],scenes[4]].flatMap(s=>['none','canvas-draw','road-draw','audio'].map(kind=>['V10.6',baseline,s,kind]))
  ]:[
   ...[...scenes,[ 'Six-monster fixture',108,'b']].flatMap((s,i)=>{
    const jobs=[['V10.6',baseline,s,'none'],['V10.7',build,s,'none']];
    return i%2?jobs.reverse():jobs;
   })
  ];
  for(const [version,root,scene,isolation] of jobs){
   const report=await run(browser,root,scene,isolation,scene[0]==='Six-monster fixture');
   results.push({version,...report});
   console.log(version,scene[0],isolation,report.stats.fps,report.stats.cpu,report.errors.length);
   await fs.writeFile(output,JSON.stringify(results));
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
