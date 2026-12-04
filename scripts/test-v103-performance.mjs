import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createChoreography} from '../build/hd2d/engine/duel-choreography.mjs';
import {bodyPerformance,createEmotionClock,ridingStates,ridingTransitions} from '../build/hd2d/engine/rider-performance.mjs';
import {leftHandPose,leftHandRigs} from '../build/hd2d/engine/left-hand.mjs';
import {sampleSpeech,speechTrack} from '../build/hd2d/engine/speech-performance.mjs';
import {routeAt} from '../build/hd2d/engine/timeline.mjs';

const episode=JSON.parse(await readFile(new URL('../build/hd2d/data/episode01.json',import.meta.url)));
const tempo=createChoreography(episode,episode.duration),emotion=createEmotionClock(episode);
let poses=0;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(const track of tempo.tracks){
 for(const camera of ['a','b']){
  const key=camera+'-'+track.owner,rig=leftHandRigs[key];
  const g={key,height:1,sprite:{height:1},left:0,top:0};
  const sample=time=>leftHandPose({t:time,v10:true,v102:true,v103:true,presentation:{track},emotion:emotion(time)},track.owner,g);
  const released=sample(track.sequence?.reveal??track.revealAt);
  if(released){
   assert.equal(released.anatomicalHand,'left');
   assert.deepEqual(released.fingers.palm,released.local[3]);
   assert.deepEqual(released.rightGrip,{x:rig.right[0],y:rig.right[1]});
  }
  for(let time=track.select;time<track.poseEnd;time+=1/60){
   const h=sample(time),[a,b,w,p]=h.local;
   assert.ok(Math.abs(distance(a,b)-h.ik.upperLength)<1e-8);
   assert.ok(Math.abs(distance(b,w)-h.ik.lowerLength)<1e-8);
   assert.deepEqual(h.fingers.wrist,w);
   assert.deepEqual(h.fingers.palm,p);
   assert.equal(h.fingers.digits.length,5);
   for(const {local,world} of h.fingers.digits)for(let i=1;i<world.length;i++){
    assert.ok(Math.abs(distance(world[i],world[i-1])-h.fingers.scale*distance(local[i],local[i-1]))<1e-8);
   }
   poses++;
  }
 }
}
for(const [from,to] of ridingTransitions){
 assert.ok(ridingStates[from]&&ridingStates[to]);
}
const phases=new Set();
for(let t=0;t<=episode.duration;t+=.2){
 const route=routeAt(episode,t),value=emotion(t);
 const state=bodyPerformance({t,route,progress:.5,emotion:value,
  acceleration:(routeAt(episode,t+.08).speed-routeAt(episode,t-.08).speed)/.16},'a');
 phases.add(state.state);
 assert.ok(Object.values(state).every(v=>typeof v==='string'||Number.isFinite(v)));
}
assert.ok(phases.has('corner-left')&&phases.has('corner-right')&&phases.has('braking'));
assert.equal(emotion(0).name,'arrogance');
assert.equal(emotion(episode.duration).name,'defeat');
assert.equal(sampleSpeech(speechTrack(null,true),51.75).phoneme,'l');
const aligned=episode.lines.filter(line=>speechTrack(line)).length;
assert.equal(aligned,59);
console.log(`PASS ${poses} authored left-arm/finger samples | 91 lines, ${aligned} registered tracks plus opener | ${phases.size} sampled riding states`);
