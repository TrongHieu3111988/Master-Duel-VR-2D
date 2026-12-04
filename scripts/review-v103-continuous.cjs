const fs=require('node:fs/promises');
const path=require('node:path');
const {launch,open,build}=require('./qa-v94-browser.cjs');

async function review(){
 const camera=process.env.MDVR_REVIEW_CAMERA==='b'?'b':'a';
 const directory=path.resolve(process.env.MDVR_REVIEW_BUILD||build);
 const target=path.resolve(process.argv[2]||'review-v103-live');
 const checkpoint=process.env.MDVR_REVIEW_CHECKPOINT||null;
 const startAt=Number(process.env.MDVR_REVIEW_FROM)||0;
 const interval=Number(process.env.MDVR_REVIEW_INTERVAL)||2500;
 await fs.mkdir(target,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors}=await open(browser,{episode:1,camera,t:startAt,capture:1,quality:'low'},{width:640,height:360},directory);
  const duration=await page.evaluate(()=>MDVRGolden.episode.duration);
  await page.locator('#play').click();
  const started=Date.now(),samples=[];
  let previous=startAt;
  while(Date.now()-started<((duration-startAt)*1000+43000)){
   const current=await page.evaluate(()=>{
    const frame=MDVRGolden.renderedFrame();
    if(!frame)return null;
    const picture=document.getElementById('picture');
    window.reviewSurface??=Object.assign(document.createElement('canvas'),{width:640,height:360});
    const c=window.reviewSurface.getContext('2d');
    c.clearRect(0,0,640,360);
    if(document.getElementById('stage').dataset.hybrid==='true')c.drawImage(document.getElementById('highway'),0,0,640,360);
    c.drawImage(picture,0,0,640,360);
    return {frame,audio:MDVRGolden.audioSnapshot?.(),image:window.reviewSurface.toDataURL('image/jpeg',.78)};
   });
   if(current){
    const {frame,audio,image}=current;
    if(frame.t+1e-6<previous)throw Error('Playback timeline moved backward');
    previous=frame.t;
    const filename=String(samples.length).padStart(4,'0')+'.jpg';
    await fs.writeFile(path.join(target,filename),Buffer.from(image.split(',')[1],'base64'));
    samples.push({...frame,audio,elapsed:(Date.now()-started)/1000,filename});
    await fs.writeFile(path.join(target,'progress.json'),JSON.stringify({checkpoint,rate:1,from:startAt,samples,errors},null,2));
    if(frame.t>=duration)break;
   }
   await new Promise(resolve=>setTimeout(resolve,interval));
  }
  const result={checkpoint,camera,rate:1,from:startAt,to:previous,wallTime:(Date.now()-started)/1000,
   episodeDuration:duration,observedScenes:[...new Set(samples.map(frame=>frame.scene))],samples:samples.length,errors};
  await fs.writeFile(path.join(target,'result.json'),JSON.stringify(result,null,2));
  console.log(result);
  if(previous<duration||errors.length)process.exitCode=1;
 }finally{await browser.close();}
}

review().catch(error=>{console.error(error);process.exitCode=1;});
