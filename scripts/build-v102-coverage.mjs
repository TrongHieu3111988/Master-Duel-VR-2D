import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createEpisodeReplay} from '../build/hd2d/engine/episode-replay.mjs';
import {createChoreography} from '../build/hd2d/engine/duel-choreography.mjs';
import {activationKeys} from '../build/hd2d/engine/character-performance.mjs';
import {standingRigs} from '../build/hd2d/engine/standing-poses.mjs';
import {voicePoses} from '../build/hd2d/engine/voice-poses.mjs';

const [out='docs/v102',qaFile,sceneFile]=process.argv.slice(2);
const bytes=await readFile(new URL('../build/hd2d/data/episode01.json',import.meta.url));
const episode=JSON.parse(bytes),sha256=createHash('sha256').update(bytes).digest('hex');
const replay=createEpisodeReplay(episode);
const tracks=createChoreography(episode,episode.duration).tracks;
const qa=qaFile?JSON.parse(await readFile(qaFile)):null;
const joins=sceneFile?JSON.parse(await readFile(sceneFile)).joins:[];
const dialogue=episode.lines.map((line,i)=>{
 const track=voicePoses.get(Math.round(line.at*1000));
 const opening=line.speaker==='YUKIRA'&&line.text==="Let's Duel.";
 return {id:'line-'+String(i+1).padStart(3,'0'),...line,
  shots:episode.shots.filter(shot=>line.at<shot.end&&shot.start<line.end).map(shot=>shot.id),
  timing:opening?'Recovered opening onset at 51.735 seconds':track?'Registered recovered voice track':'Matching recorded take or verified alignment unresolved',
  lipSync:opening?'Concealed-face viseme path':track?'Mouth cues available on active portrait paths':'Caption or inherited fallback',
  phonemeCount:track?.length??null,visuallyApproved:false,
  verifiedIsolatedTake:false,registered:opening||!!track
 };
});
const shots=episode.shots.map(shot=>{
 const t=(shot.start+shot.end)/2,frame=replay.sample(t,'a');
 const animation=tracks.filter(track=>track.poseEnd>shot.start&&track.select<shot.end).map(track=>({
  id:track.id,actor:track.owner==='y'?'Yukira':'Agoni',animation:'activation-'+track.owner,
  from:track.select,release:track.sequence?.reveal??track.revealAt,to:track.poseEnd
 }));
 return {id:shot.id,scene:shot.scene,start:shot.start,end:shot.end,camera:shot.camera,
  views:frame.replay.narrative?['authored narrative']:['A','B'],animation,
  version:frame.replay.narrative?'Retained archival composition':animation.length?'10.2 activation':'Retained 10.0 riding layers',
  dialogues:dialogue.filter(line=>line.shots.includes(shot.id)).map(line=>line.id),eventIds:shot.eventIds,
  runtimeVerification:qa?.episode?.shotSamples===252?'Both views sampled':'Source evaluated',
  firstShotAtNormalSpeed:joins.some(join=>join.first.shot===shot.id),artisticApproval:'Pending'
 };
});
const manifest={version:'10.2',clock:'Episode 01',activationKeys,standing:Object.fromEntries(
 Object.entries(standingRigs).map(([name,{file,duration,joints,footprints,keys,blinks}])=>[name,{
  file,duration,joints,footprints,keys,blinks,rig:'standing-poses + pose-mesh',approval:'Candidate'
 }])
)};
await mkdir(out,{recursive:true});
async function write(name,data){await writeFile(resolve(out,name),JSON.stringify(data,null,2)+'\n');}
await Promise.all([
 write('animation-manifest.json',manifest),
 write('shot-animation-coverage.json',{sha256,duration:episode.duration,shots}),
 write('dialogue-coverage.json',{sha256,total:dialogue.length,registered:dialogue.filter(line=>line.registered).length,dialogue})
]);
