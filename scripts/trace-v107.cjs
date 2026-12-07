const fs=require('node:fs/promises');
const {launch,open}=require('./qa-v94-browser.cjs');

function sampleScheduler(){
 const gaps=[];
 let last=performance.now();
 const timer=setInterval(()=>{
  const now=performance.now();
  if(now-last>=350)gaps.push({start:performance.timeOrigin+last,end:performance.timeOrigin+now,ms:now-last});
  last=now;
 },100);
 return {gaps,stop:()=>clearInterval(timer)};
}

(async()=>{
 const [output,directory,t='17.5',camera='a']=process.argv.slice(2);
 const browser=await launch();
 const session=await browser.newBrowserCDPSession();
 const end=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
 const nodeClock=sampleScheduler();
 try{
  await session.send('Tracing.start',{categories:'toplevel,devtools.timeline,blink.user_timing,v8,gpu',transferMode:'ReturnAsStream'});
  const config={episode:1,perf:1,t:Number(t),capture:1,quality:'low',camera};
  const viewport={width:640,height:360};
  const {page,errors}=await open(browser,config,viewport,directory);
  const opening=await page.evaluate(async ()=>{
   const url=URL.createObjectURL(new Blob([`
    let last=performance.now();
    setInterval(()=>{
     const now=performance.now();
     if(now-last>=350)postMessage({start:performance.timeOrigin+last,end:performance.timeOrigin+now,ms:now-last});
     last=now;
    },100);
    postMessage('ready');
   `],{type:'text/javascript'}));
   const worker=new Worker(url);
   const gaps=[];
   const ready=new Promise((resolve,reject)=>{
    worker.onmessage=({data})=>data==='ready'?resolve():gaps.push(data);
    worker.onerror=reject;
   });
   await ready;
   window.stopTraceWorker=()=>{
    worker.terminate();
    URL.revokeObjectURL(url);
    return gaps;
   };
   return {started:performance.now(),timeOrigin:performance.timeOrigin};
  });
  await page.locator('#play').click();
  await page.waitForTimeout(12000);
  const diagnostics=await page.evaluate(()=>{
   document.querySelector('#play').click();
   return {presentation:MDVRGolden.presentationSnapshot(),profile:MDVRGolden.performanceSnapshot(),workerGaps:window.stopTraceWorker()};
  });
  nodeClock.stop();
  await session.send('Tracing.end');
  const {stream}=await end;
  const parts=[];
  let chunk;
  do{
   chunk=await session.send('IO.read',{handle:stream});
   parts.push(chunk.base64Encoded?Buffer.from(chunk.data,'base64'):Buffer.from(chunk.data));
  }while(!chunk.eof);
  await session.send('IO.close',{handle:stream});
  const {traceEvents}=JSON.parse(Buffer.concat(parts).toString());
  const names=new Map(),longest=[];
  for(const x of traceEvents){
   if(x.ph!=='X'||!x.dur||!/Raster|GPU|Draw|Task|Image|Compile|GC|Layout|Animation|Composite|Paint|Decod|V8/.test(x.name))continue;
   const item=names.get(x.name)??{count:0,totalMs:0,maxMs:0};
   item.count++;item.totalMs+=x.dur/1000;item.maxMs=Math.max(item.maxMs,x.dur/1000);
   names.set(x.name,item);
   if(x.dur>=50000)longest.push({name:x.name,category:x.cat,ts:x.ts,ms:x.dur/1000,pid:x.pid,tid:x.tid});
  }
  longest.sort((a,b)=>b.ms-a.ms);
  await fs.writeFile(output,JSON.stringify({browser:browser.version(),config,viewport,opening,errors,diagnostics,nodeGaps:nodeClock.gaps,
   eventNames:Object.fromEntries(names),longest:longest.slice(0,150)},null,2)+'\n');
  console.log(longest.slice(0,8));
 }finally{nodeClock.stop();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
