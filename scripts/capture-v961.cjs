const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {launch,set,build}=require('./qa-v94-browser.cjs');
const {archive,golden,assertWebGL}=require('./qa-v961-browser.cjs');

const benchmarks={
 A:[['idle-loop','a',104,124]],
 B:[['idle-loop','b',104,124]],
 C:[['idle-loop','b',104,108],['combo','b',222.45,226.15]],
 D:[['combo','a',214.91,218.70],['combo','b',214.91,218.70],['combo','a',222.45,225.90]],
 E:[['archive',null,51.34,52.65]],
 F:[['archive',null,803.72,806.16],['archive',null,840.49,844.22]],
 G:[['combo','b',222.45,227.23],['synchro','a',282.98,286.70]],
 H:[['battlefield','a',107.6,116],['battlefield','b',107.6,116]]
};
const fps=18;
const filterDraw="drawtext=fontcolor=white:fontsize=20:box=1:boxcolor=#17293d@0.86:boxborderw=8:x=16:y=h-th-31";

function encode(args){
 return new Promise((resolve,reject)=>{
  const p=spawn('ffmpeg',['-v','error','-y',...args],{stdio:['ignore','ignore','inherit']});
  p.on('error',reject);p.on('exit',code=>code?reject(Error('ffmpeg exited '+code)):resolve());
 });
}

async function capture(browser,id,out){
 const frames=path.join(out,'frames-'+id);
 await fs.mkdir(frames,{recursive:true});
 const segments=benchmarks[id];
 const jobs=[];
 let context,comparison,which,index=0;
 try{
  for(const [bench,camera,from,to] of segments){
   if(which!==bench){
    if(context)await context.page.close();
    context=bench==='archive'?await archive(browser,from):await golden(browser,bench,from,camera);
    if(bench!=='archive')await assertWebGL(context.page);
    if(id==='E'){
     comparison=await archive(browser,from,false,process.env.MDVR_BASELINE_BUILD??build);
    }
    which=bench;
   }
   const len=Math.round((to-from)*fps);
   jobs.push({bench,camera,start:from,frames:len});
   for(let i=0;i<len;i++,index++){
    const t=from+i/fps, {page}=context;
    if(bench==='archive')await page.evaluate(t=>MDVR.renderAt(t),t);
    else await set(page,t,camera);
    const label=String(index).padStart(5,'0');
    await page.screenshot({path:path.join(frames,'pilot-'+label+'.jpg'),quality:83,type:'jpeg',animations:'disabled'});
    if(comparison){
     await comparison.page.evaluate(t=>MDVR.renderAt(t),t);
     await comparison.page.screenshot({path:path.join(frames,'baseline-'+label+'.jpg'),quality:83,type:'jpeg',animations:'disabled'});
    }
   }
   assert.deepEqual(context.errors,[]);
   if(comparison)assert.deepEqual(comparison.errors,[]);
  }
 }finally{
  if(context)await context.page.close();
  if(comparison)await comparison.page.close();
 }
 const pilot=path.join(frames,'pilot-%05d.jpg');
 const clip=path.join(out,'MDVR_V961_Benchmark_'+id+'.mp4');
 const input=['-framerate',String(fps),'-i',pilot];
 const labels={A:'A | Yukira idle Camera A | five 4 s cycles',B:'B | Yukira idle Camera B | five 4 s cycles',C:'C | Agoni idle and activation',
  D:'D | Anatomical left palm and Card Reveal',F:'F | Agoni fear and defeat | archive Canvas',G:'G | Frameless Cut-In',H:'H | Six-monster battlefield'};
 const ep=require('../build/hd2d/data/episode01.json');
 if(id==='E')input.push('-framerate',String(fps),'-i',path.join(frames,'baseline-%05d.jpg'));
 let filter, audio=[];
 if(['E','F'].includes(id)){
  input.push('-i',path.resolve(build,'hd2d',ep.audio.path));
  const i=id==='E'?2:1;
  const tracks=jobs.map(({start,frames},n)=>`[${i}:a]atrim=start=${start-ep.audio.shift}:duration=${frames/fps},asetpts=PTS-STARTPTS[a${n}]`);
  const mix=jobs.map((_,n)=>`[a${n}]`).join('')+`concat=n=${jobs.length}:v=0:a=1[voice]`;
  audio=['-map','[voice]','-c:a','aac','-b:a','96k'];
  if(id==='E'){
   filter=`[1:v]${filterDraw}:text='V9.5 | same archive timecode'[base];[0:v]${filterDraw}:text='V9.6.1 | local viseme curves'[new];[base][new]hstack,scale=1440:405,pad=1440:406:0:0[v];`+tracks.join(';')+';'+mix;
  }else filter=`[0:v]${filterDraw}:text='${labels.F}'[v];`+tracks.join(';')+';'+mix;
 }else filter=`[0:v]${filterDraw}:text='${labels[id]} | Hybrid WebGL2 software'[v]`;
 await encode([...input,'-filter_complex',filter,'-map','[v]',...audio,'-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',clip]);
 await fs.writeFile(path.join(out,'bench-'+id+'.json'),JSON.stringify({id,fps,segments:jobs,frames:index},null,2)+'\n');
 console.log(id,index,clip);
}

(async()=>{
 const out=path.resolve(process.argv[2]??'../v961-work/evidence');
 const ids=process.argv[3]?.split(',')??Object.keys(benchmarks);
 await fs.mkdir(out,{recursive:true});
 const browser=await launch();
 try{for(const id of ids)await capture(browser,id,out);}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
