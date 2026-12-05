const fs=require('node:fs/promises');
const {launch,open}=require('./qa-v94-browser.cjs');

(async()=>{
 const browser=await launch();
 const session=await browser.newBrowserCDPSession();
 const end=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
 try{
  await session.send('Tracing.start',{categories:'toplevel,devtools.timeline,blink.user_timing,v8,gpu',transferMode:'ReturnAsStream'});
  const {page,errors}=await open(browser,{episode:1,perf:1,t:17.5,capture:1,quality:'low',camera:'a'},
   {width:640,height:360});
  const opening=await page.evaluate(()=>performance.now());
  await page.locator('#play').click();
  await page.waitForTimeout(12000);
  const diagnostics=await page.evaluate(()=>({presentation:MDVRGolden.presentationSnapshot(),profile:MDVRGolden.performanceSnapshot()}));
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
  await fs.writeFile(process.argv[2],JSON.stringify({browser:browser.version(),opening,errors,diagnostics,
   eventNames:Object.fromEntries(names),longest:longest.slice(0,150)},null,2)+'\n');
  console.log(longest.slice(0,8));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
