#!/usr/bin/env node
const fs = require('node:fs/promises');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {launch, open, set, build} = require('./qa-v94-browser.cjs');
const {assertWebGL} = require('./qa-v961-browser.cjs');

const showcase = [
 ['Starting Grid',90,103,'a'],
 ['Acceleration and corner',103,118,'b'],
 ['Checkpoint and Duel HUD',128,144,'a'],
 ['Welcome Home and Fuwalos',151,163,'b'],
 ['Regina and Ghost Ogre',214,234,'b'],
 ['Baronne Synchro',279,296,'a'],
 ['Late field and final draws',787,800,'b'],
 ['Scrap Synchron and Deck Out',829,852,'a'],
 ['Sunrise',881,890,'a']
];
const acting = [
 ['Yukira standing idle study',0,4,'a',10],
 ['Agoni standing idle study',0,4,'a',11],
 ["Let's Duel",51.34,52.67,'a'],
 ['Riding idle A',104,112,'a'],['Riding idle B',104,112,'b'],
 ['Yukira reaches from the grip',214.9,219,'a'],
 ['Agoni responds',222.5,229,'b'],
 ['Fear',801,807,'b'],['Defeat',840,846,'a']
];
const sample = [
 ["Let's Duel",51.34,52.67,'a'],['Starting Grid',95,100,'a'],
 ['Corner',109,115,'b'],['Ghost Ogre',222.5,226.5,'b'],
 ['Baronne',282,287,'a'],['Critical draw',834,842,'b']
];
const poses=[
 ['Yukira standing idle',0,4.8,'a',10],['Agoni standing idle',0,5.6,'a',11],
 ["Let's Duel",51.34,52.74,'a'],
 ['Yukira anatomical left-hand activation',215.3,218.4,'a'],
 ['Agoni anatomical left-hand activation',222.95,226.25,'b'],
 ['Agoni realization',803.8,806.2,'b'],
 ['Yukira final dialogue',861.3,867.3,'a']
];
const sequence=[
 ['Launch and riding',94,107,'a'],
 ['Checkpoint',125,136,'b'],
 ['Regina to Ghost Ogre',214.9,234.1,'b'],
 ['Baronne and recovery',288,299,'a'],
 ['Deck Out',829,845,'b']
];
const v103=[
 ['Starting Grid, launch and load on the pegs',91.3,107.3,'a'],
 ['Cornering and Checkpoint braking',112,133,'a'],
 ['Yukira selects and presents her left palm',214.5,219,'a'],
 ['Agoni responds with Ghost Ogre',221.7,234.2,'b'],
 ['Synchro Baronne and field recovery',284,297,'a'],
 ['Physical right bank under active holograms',406,417,'b'],
 ['Agoni realizes the Deck is empty',803,816,'b'],
 ['Scrap Synchron and Deck Out',829,851,'b'],
 ['Seated ending',880,886,'a']
];
const v104=[
 ['Concealed-face declaration',51.3,53.8,'a'],
 ['Starting Grid, load, and release onto pegs',90.8,103.8,'a'],
 ['Acceleration and traffic merge',104,114.5,'b'],
 ['Corner and braking',117.2,135.2,'a'],
 ['Yukira left hand and Card Reveal',214.8,218.8,'a'],
 ['Regina to Ghost Ogre, continuous camera B',214.8,235.8,'b'],
 ['Baronne Synchro and field arrival',286.6,302.6,'a'],
 ['Cornering with established holograms',410,421,'b'],
 ['Agoni fear and realization',801.6,809.6,'b'],
 ['Draw attempt and Deck Out',828.5,851.5,'b'],
 ['Seated sunrise',880.2,887.2,'a']
];
const v105=[
 ['Starting Grid and takeoff',90.8,106.8,'a'],
 ['Progressive left bank and exit',107.6,129.6,'a'],
 ['Yukira activation and Regina to Ghost Ogre',214.8,235.8,'b'],
 ['Baronne Synchro and battlefield',286.6,302.6,'a'],
 ['Progressive right bank and hologram motion',404.2,422.2,'b'],
 ['Realization, draw attempt and Deck Out',828.5,858.5,'b'],
 ['Yukira final line and sunrise',861.8,868,'a'],
 ['Seated sunrise and outro',880.3,888.3,'a']
];
const v105Comparison=[
 ['Left bank, both riders',110.5,115,'a'],
 ['Right bank, both riders',410.5,414.5,'b'],
 ['Yukira wrist at Regina',215.3,218.3,'a'],
 ['Agoni wrist at Ghost Ogre',222.9,225.9,'b'],
 ['Failed draw and realization',835.6,839.6,'b'],
 ['Deck Out and defeat',842.45,847.45,'b'],
 ['Yukira final composure',861.3,865.3,'a']
];
const artworkCompare=[
 ['Starting Grid through takeoff',94.25,98.75,'a'],
 ['Yukira HUD selection and release',215.17,218.17,'a'],
 ['Agoni HUD selection and release',222.85,225.85,'b'],
 ["Let's Duel",51.47,52.64,'a'],
 ['Agoni fear and loss of composure',803.2,806.7,'b']
];
const directory = path.resolve(process.env.MDVR_CAPTURE_BUILD || build);
const fps = Number(process.env.MDVR_CAPTURE_FPS || 12);

async function ffmpeg(args){
 await new Promise((resolve,reject)=>{
  const child=spawn('ffmpeg',['-loglevel','error','-y',...args],{stdio:['ignore','ignore','inherit']});
  child.on('error',reject);
  child.on('exit',code=>code===0?resolve():reject(Error('ffmpeg exited '+code)));
 });
}

async function render(browser, name, segments, out) {
 const studio=segments.some(segment=>segment.length>4);
 const params={episode:1,capture:1,quality:'low',t:104,[studio?'studio':'showcase']:1,
  ...(process.env.MDVR_CAPTURE_ART?{art:process.env.MDVR_CAPTURE_ART}:{})};
 const {page,errors}=await open(browser,params,{width:960,height:540},directory);
 const episode=await page.evaluate(()=>MDVRGolden.episode);
 const backend=await assertWebGL(page);
 const records=[];
 try{
  if(studio)await page.addStyleTag({content:'body[data-studio="true"] #stage{width:960px;flex:none}'});
  if(process.env.MDVR_CAPTURE_HISTORY==='1'){
   await page.locator('#transport [data-panel="history"]').evaluate(button=>button.click());
  }
  for(const [label,start,end,camera,standing] of segments){
   if(studio)await page.locator('#animation-studio select').first().selectOption(String(standing??0));
   const id=String(records.length).padStart(2,'0');
   const frames=Math.round((end-start)*fps);
   const clipFolder=path.join(out,'frames-'+id);
   const clipFile=id+'.mp4';
   await fs.mkdir(clipFolder,{recursive:true});
   for(let i=0;i<frames;i++){
    const frame=start+i/fps;
    await set(page,frame,camera);
    const options={path:path.join(clipFolder,String(i).padStart(5,'0')+'.jpg'),type:'jpeg',quality:84,animations:'disabled'};
    if(studio)await page.locator('#stage').screenshot(options);
    else await page.screenshot(options);
   }
   const audio=standing!==undefined
    ? ['-f','lavfi','-i','anullsrc=r=48000:cl=stereo']
    : ['-ss',String(start-episode.audio.shift),'-i',path.resolve(directory,'hd2d',episode.audio.path)];
   const dur=frames/fps;
   await ffmpeg(['-framerate',String(fps),'-i',path.join(clipFolder,'%05d.jpg'),
    ...audio,
    '-t',dur.toFixed(6),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf',process.env.MDVR_CAPTURE_CRF||'19',
    '-threads','3','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','2','-af','apad','-movflags','+faststart',path.join(out,clipFile)]);
   const evidence=path.join(out,id+'.jpg');
   await fs.copyFile(path.join(clipFolder,String(Math.floor(frames/2)).padStart(5,'0')+'.jpg'),evidence);
   await fs.rm(clipFolder,{recursive:true});
   records.push({label,start,end:start+dur,camera,frames,clipFile,evidence:id+'.jpg',...(standing!==undefined&&{standing})});
   await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify({name,fps,backend,records,errors},null,2)+'\n');
   console.log(label,frames,clipFile);
  }
 }finally{await page.close();}
 if(errors.length)throw Error('Runtime errors: '+errors.join(' | '));
 const list=path.join(out,'concat.txt');
 await fs.writeFile(list,records.map(r=>"file '"+r.clipFile+"'").join('\n')+'\n');
 await ffmpeg(['-f','concat','-safe','0','-i',list,'-c','copy','-movflags','+faststart',path.join(out,name+'.mp4')]);
}

(async()=>{
 const [mode,outPath]=process.argv.slice(2);
 const out=path.resolve(outPath||'../v10-runtime-evidence');
 await fs.mkdir(out,{recursive:true});
 const sets={showcase:['MDVR_V10_Gameplay_Showcase',showcase],acting:['MDVR_V10_Animation_Review',acting],
  baseline:['MDVR_V10_Baseline_Runtime',sample],compare:['MDVR_V10_Candidate_Runtime',sample],
  poses:['MDVR_V102_Pose_Review',poses],sequence:['MDVR_V102_Gameplay',sequence],v103:['MDVR_V103_Gameplay',v103],
  v104:['MDVR_V104_Gameplay',v104],v105:['MDVR_V105_Gameplay',v105],v105compare:['MDVR_V105_Cels',v105Comparison],artwork:['MDVR_Art_Comparison',artworkCompare]};
 if(!sets[mode]||!Number.isInteger(fps)||fps<8||fps>60)throw Error('Choose a capture mode at 8–60 fps.');
 const [name,segments]=sets[mode];
 const selected=process.env.MDVR_CAPTURE_CLIPS?process.env.MDVR_CAPTURE_CLIPS.split(',').map(i=>segments[Number(i)]):segments;
 if(selected.some(segment=>!segment))throw Error('Select valid zero-based clip indices.');
 const browser=await launch();
 try {await render(browser,name,selected,out);}
 finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
