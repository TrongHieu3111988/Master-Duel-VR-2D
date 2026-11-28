const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {launch,open,set}=require('./qa-v94-browser.cjs');
const out=path.resolve(process.env.MDVR_QA_OUTPUT??'build/hd2d/review/v94');
const fps=24,viewport={width:960,height:540};
const jobs=[
 {name:'A',bench:'race',camera:'a',from:103,to:111.5},
 {name:'B',bench:'race',camera:'b',from:103,to:111.5},
 {name:'C',bench:'roadstudy',camera:'b',segments:[[104.5,107],[109.8,112.3],[123,125]]},
 {name:'D',bench:'activation',camera:'b',from:204,to:212},
 {name:'E',bench:'duel',camera:'a',from:219.5,to:228.4,inspection:true},
 {name:'F',bench:'scales',camera:'a',from:219.5,to:225.5},
 {name:'G',bench:'synchro',camera:'a',from:293.25,to:304.25},
 {name:'H',bench:'formation',camera:'a',from:205.4,to:212.6},
 {name:'I-A',bench:'ogre',camera:'a',from:223.2,to:234.4},
 {name:'I-B',bench:'ogre',camera:'b',from:223.2,to:234.4},
 {name:'J',bench:'synchro',camera:'b',from:283.25,to:303.6},
];
const list=(process.argv[2]??'').split(',').filter(Boolean);
function times(job){
 const segments=job.segments??[[job.from,job.to]];
 return segments.flatMap(([a,b])=>Array.from({length:Math.round((b-a)*fps)},(_,i)=>a+i/fps));
}
function encoder(file,job,baseline){
 const args=['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-'];
 const audio=path.resolve('build/assets/episode-v27-sfx.m4a');
 if(!job.segments&&!job.inspection&&job.name!=='F'&&fs.existsSync(audio)){
  args.push('-ss',String(Math.max(0,job.from-26.5)),'-i',audio,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','80k','-shortest');
 }else args.push('-an');
 args.push('-c:v','libx264','-threads','2','-preset','veryfast','-crf',baseline?'27':'25',
  '-pix_fmt','yuv420p','-movflags','+faststart',file);
 const ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
 const done=once(ff,'exit').then(([code])=>{if(code!==0)throw Error(file+' encoding failed');});
 return {async send(buffer){if(!ff.stdin.write(buffer))await once(ff.stdin,'drain');},async close(){ff.stdin.end();await done;}};
}
async function capture(browser,job,baseline=false){
 const root=baseline?process.env.MDVR_V93_BUILD:undefined;
 const {page,errors}=await open(browser,{camera:job.camera,bench:job.bench,quality:'low',capture:'1',t:String(job.from??job.segments[0][0])},viewport,root);
 const cdp=await page.context().newCDPSession(page),name=baseline?'V93-'+job.name:'Benchmark-'+job.name;
 const enc=encoder(path.join(out,name+'.mp4'),job,baseline);
 let frame=0,previousTime=-1,previousPanel='none',still;
 try{
  const captureTimes=job.inspection?[
   ...Array(26).fill(219.5),...Array(146).fill(219.5),
   ...Array(24).fill(219.5),...times(job)
  ]:times(job);
  if(job.inspection)await page.evaluate(()=>{
   window.qaWall=performance.now();
   Object.defineProperty(performance,'now',{value:()=>window.qaWall});
   document.querySelector('#stage').dataset.controls='true';
  });
  for(const t of captureTimes){
   let tag='playing';
   if(job.inspection){
    const status=await page.evaluate(frame=>{
     window.qaWall+=1000/24;
     if(frame===26||frame===190)document.querySelector('#hand button')?.click();
     return document.querySelector('#card-info').hidden?'hidden':'visible';
    },frame);
    tag=status;
   }
   if(t!==previousTime||tag!==previousPanel||!still||frame===146||frame===147){
    await set(page,t,job.camera);
    const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:87,fromSurface:true,captureBeyondViewport:false});
    still=Buffer.from(shot.data,'base64');
   }
   await enc.send(still);
   previousTime=t;previousPanel=tag;frame++;
  }
 }finally{await enc.close();await page.close();}
 if(errors.length)throw Error(name+' '+errors.join(' / '));
 console.log(name,frame,'frames');
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 const browser=await launch();
 try{
  const selection=jobs.filter(job=>!list.length||list.includes(job.name));
  if(process.env.MDVR_CAPTURE_BASELINE==='1'){
   for(const job of selection)await capture(browser,job,true);
  }else for(const job of selection)await capture(browser,job);
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
