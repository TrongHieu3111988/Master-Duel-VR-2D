import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createEpisodeReplay} from '../build/hd2d/engine/episode-replay.mjs';
import {createChoreography, benchmarkLimit} from '../build/hd2d/engine/duel-choreography.mjs';
import {buildTravelClock} from '../build/hd2d/engine/road-flow.mjs';
import {leftHandPose,leftHandRigs} from '../build/hd2d/engine/left-hand.mjs';
import {ridingPerformance} from '../build/hd2d/engine/character-performance.mjs';
import {Timeline,stateAt} from '../build/hd2d/engine/timeline.mjs';

const episode = JSON.parse(await readFile(new URL('../build/hd2d/data/episode01.json',import.meta.url)));
const {scenes,shots,events,draws,duration,failureAt,resultAt,ogreAt} = episode;
const replay = createEpisodeReplay(episode);
const full = createChoreography(episode,duration);
const qa = createChoreography(episode);
const travel = buildTravelClock(episode,duration);
const test=(name,run)=>{run();console.log('PASS '+name);};
const current=t=>replay.sample(t,'a');
test('Canonical editorial and duel totals',()=>{
 assert.deepEqual([new Set(shots.map(s=>s.act)).size,scenes.length,shots.length,duration,events.length,draws.length],
  [5,18,126,921.3,17,35]);
 assert.deepEqual(episode.openingHand,[8770,20206,22523,13622,22159]);
 assert.ok(replay.history.some(r=>r.kind==='Turn 1 · Yukira · Draw Phase (no draw)'));
 assert.ok(!replay.history.some(r=>r.owner==='y'&&r.kind.startsWith('Draw ·')));
 assert.ok(shots.every((s,i)=>i===0||Math.abs(shots[i-1].end-s.start)<.001));
});
test('Regina destruction and ordered Deck Out',()=>{
 assert.ok(stateAt(episode,ogreAt-.05).field.some(f=>f.cid===22523));
 assert.ok(!stateAt(episode,ogreAt+.05).field.some(f=>f.cid===22523));
 assert.ok(replay.history.some(r=>r.kind==='Destroyed by Ghost Ogre'&&r.cid===22523));
 const [junk,scrap]=events.slice(-2);
 assert.deepEqual([junk.cards[0],junk.deck,scrap.cards[0],scrap.draws],[22310,0,21904,0]);
 assert.ok(junk.at<scrap.at&&scrap.at<failureAt&&failureAt<resultAt);
 assert.equal(current(failureAt-.01).replay.zones.failed,false);
 assert.equal(current(failureAt+.01).replay.zones.failed,true);
 assert.equal(current(resultAt-.01).replay.zones.result,false);
 assert.equal(current(resultAt+.01).replay.zones.result,true);
});
test('Draw history and Deck zero use the same boundary',()=>{
 assert.equal(current(790.855).replay.zones.publicRows.filter(r=>r.kind.startsWith('Draw ·')).length,34);
 assert.equal(current(790.855).replay.zones.deck,1);
 assert.equal(current(790.87).replay.zones.publicRows.filter(r=>r.kind.startsWith('Draw ·')).length,35);
 assert.equal(current(790.87).replay.zones.deck,0);
});
test('Full choreography and travel continue beyond the old QA cap',()=>{
 assert.ok(full.tracks.length>qa.tracks.length);
 assert.ok(qa.tracks.every(t=>t.at<=benchmarkLimit));
 assert.ok(full.tracks.some(t=>t.cid===21904&&t.at>800));
 assert.ok(travel(830)>travel(500)&&travel(500)>travel(305.5));
});
test('Forward and reverse seeks retain canonical state across both cameras',()=>{
 const times=shots.flatMap(x=>[x.start,(x.start+x.end)/2]);
 const states=new Map(times.map(t=>[t,current(t).replay.zones]));
 for(const t of times.reverse()){
  assert.deepEqual(replay.sample(t,'b').replay.zones,states.get(t));
  assert.ok(states.get(t).publicRows.every(row=>row.at<=t));
 }
 const clock=new Timeline(episode);
 clock.seek(133);clock.play();clock.tick(0);clock.tick(2200);
 assert.ok(clock.time>135);
 clock.pause();clock.tick(4000);assert.equal(clock.time,135.2);
});
test('Left arm lengths and the registered grip are stable at 120 Hz throughout each action',()=>{
 let samples=0;
 for(const track of full.tracks){
  for(const camera of ['a','b']){
   const key=camera+'-'+track.owner, rig=leftHandRigs[key];
   const geometry={key,height:900,sprite:{height:900},left:0,top:0};
   for(let time=track.select;time<track.poseEnd;time+=1/120){
    const pose=leftHandPose({v10:true,v102:true,t:time,presentation:{track}},track.owner,geometry);
    const [s,e,w]=pose.local;
    assert.equal(pose.anatomicalHand,'left');
    assert.ok(Math.abs(Math.hypot(e[0]-s[0],e[1]-s[1])-pose.ik.upperLength)<1e-8);
    assert.ok(Math.abs(Math.hypot(w[0]-e[0],w[1]-e[1])-pose.ik.lowerLength)<1e-8);
    assert.deepEqual(pose.rightGrip,{x:rig.right[0],y:rig.right[1]});
    assert.ok(pose.body&&Math.hypot(...pose.body.shift)<19);
    samples++;
   }
  }
 }
 console.log('  '+samples+' samples. Rear Agoni grip is visually occluded.');
});
test('Ten continuous cycles at constant speed have no loop boundary jump',()=>{
 const model={t:0,state:{deck:35},route:{speed:38,curve:0},acceleration:0};
 for(const owner of ['y','a']){
  const start=ridingPerformance(model,owner);
  for(let i=1;i<=10;i++){
   const same=ridingPerformance({...model,t:i*4},owner);
   for(const key of Object.keys(start))assert.ok(Math.abs(start[key]-same[key])<1e-9);
  }
 }
});
