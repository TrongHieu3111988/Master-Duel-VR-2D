const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {launch,open,set}=require('./qa-v94-browser.cjs');
const output=path.resolve(process.env.MDVR_QA_OUTPUT??'build/hd2d/review/v95');
const viewport={width:768,height:432},fps=18;
const jobs={
 A:{bench:'combo',shots:[[215.57,219.35,'a']]},
 B:{bench:'combo',shots:[[223.02,227.11,'b']]},
 C:{bench:'combo',shots:[[215.35,219.08,'a'],[215.35,219.08,'b']]},
 D:{bench:'combo',shots:[[222.97,226.51,'a'],[222.97,226.51,'b']]},
 E:{bench:'activation',shots:[[208.22,213.3,'a']]},
 F:{bench:'battlefield',shots:[[103,127,'a']],panels:true},
 G:{bench:'battlefield',shots:[[103,127,'b']],panels:true},
 H:{bench:'battlefield',shots:[[105,107.4,'a'],[107.4,109.8,'b'],[109.8,112.2,'a'],[112.2,114.6,'b']]},
 I:{bench:'battlefield',shots:[[113.45,120.5,'a'],[113.45,120.5,'b']]},
 J:{bench:'combo',shots:[[209.15,213.1,'b'],[215.25,233.4,'b'],[242.85,248.75,'b']]},
 K:{bench:'combo',shots:[[223,233.15,'a'],[223,233.15,'b']]},
 L:{bench:'synchro',shots:[[283.6,304.05,'a']]},
};
async function record(browser,name,{bench,shots,panels}){
 const [[start,,view]]=shots;
 const {page,errors}=await open(browser,{bench,t:String(start),camera:view,capture:'1',quality:'low'},viewport);
 const cdp=await page.context().newCDPSession(page);
 const args=['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-'];
 if(bench!=='battlefield'&&shots.length===1){
  args.push('-ss',String(start-26.5),'-i','build/assets/episode-v27-sfx.m4a','-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','64k','-shortest');
 }
 const file=path.join(output,'Benchmark-'+name+'.mp4');
 args.push('-c:v','libx264','-threads','2','-preset','veryfast','-crf','29','-pix_fmt','yuv420p','-movflags','+faststart',file);
 const ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
 const end=once(ff,'exit');
 const toggles=[
  [108.75,'#transport [data-panel="history"]'],[109.90,'#log [data-cid="16386"]'],
  [111.25,'#transport [data-panel="history"]'],[112.35,'#card-info [data-panel="info"]']
 ];
 let captured=0;
 try{
  for(const [from,to,camera] of shots)for(let i=0;i<Math.round((to-from)*fps);i++){
   const now=from+i/fps;
   await set(page,now,camera);
   if(panels)while(toggles.length&&now>=toggles[0][0]){
    const [,selector]=toggles.shift();
    await page.locator(selector).evaluate(el=>el.click());
   }
   const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:83,fromSurface:true,captureBeyondViewport:false});
   if(!ff.stdin.write(Buffer.from(shot.data,'base64')))await once(ff.stdin,'drain');
   captured++;
  }
 }finally{ff.stdin.end();const [code]=await end;await page.close();if(code)throw Error('Encoding failed '+name);}
 if(errors.length)throw Error(errors.join(' / '));
 console.log(name,captured,'frames',Math.round(fs.statSync(file).size/1024),'KiB');
}
async function main(){
 fs.mkdirSync(output,{recursive:true});
 const browser=await launch();
 try{
  for(const name of process.argv[2]?.split(',')??Object.keys(jobs))await record(browser,name,jobs[name]);
  fs.writeFileSync(path.join(output,'capture-manifest.json'),JSON.stringify({renderer:'Browser Canvas + WebGL2',fps,viewport,jobs},null,2)+'\n');
 }finally{await browser.close();}
}
module.exports={jobs,fps,viewport};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
