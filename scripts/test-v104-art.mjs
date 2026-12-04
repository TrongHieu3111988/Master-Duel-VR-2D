import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {firstLaunchInsert,gridKeyTimes,startingGridCel} from '../build/hd2d/engine/starting-grid-cels.mjs';
import {leftHandPose,leftHandRigs} from '../build/hd2d/engine/left-hand.mjs';
import {createChoreography} from '../build/hd2d/engine/duel-choreography.mjs';

const read=async name=>JSON.parse(await readFile(new URL('../build/hd2d/data/'+name,import.meta.url)));
const episode=await read('episode01.json');
const launch=episode.shots[13].start;
assert.equal(firstLaunchInsert(episode,launch-.001),false);
assert.equal(firstLaunchInsert(episode,launch),true);
assert.equal(firstLaunchInsert(episode,launch+1.06),false);
for(const owner of ['y','a']){
 assert.equal(startingGridCel(episode,launch+.05,owner),'v104-grid-load');
 assert.equal(startingGridCel(episode,launch+.28,owner),'v104-grid-lift');
 assert.equal(startingGridCel(episode,launch+.78,owner),'v104-grid-peg');
 assert.equal(startingGridCel(episode,launch+1.06,owner),null);
}
const keys=gridKeyTimes(episode);
assert.deepEqual(keys,[...new Set(keys)].sort((a,b)=>a-b));
const [first,second]=await Promise.all([read('v95-battlefield.json'),read('v104-battlefield.json')]);
assert.deepEqual(first.cards.map(({slot,...card})=>card),second.cards.map(({slot,...card})=>card));
assert.deepEqual(first.reflow,second.reflow);

const choreography=createChoreography(episode,episode.duration);
let count=0;
for(const track of choreography.tracks){
 for(const camera of ['a','b']){
  const {owner}=track,key=camera+'-'+owner;
  const geometry={key,height:1,sprite:{height:1},left:0,top:0};
  const t=track.sequence?.reveal??track.revealAt;
  const model={t,v10:true,v102:true,v103:true,presentation:{track}};
  const before=leftHandPose(model,owner,geometry);
  const after=leftHandPose({...model,v104:true},owner,geometry);
  if(!before)continue;
  assert.deepEqual(after.point,before.point);
  assert.deepEqual(after.arm,before.arm);
  assert.deepEqual(after.rightGrip,{x:leftHandRigs[key].right[0],y:leftHandRigs[key].right[1]});
  assert.equal(after.anatomicalHand,'left');
  if(after.fingers.cel)assert.equal(after.fingers.cel.row,camera==='a'?0:1);
  count++;
 }
}
console.log('PASS launch cel timing, six physical slots and '+count+' identical reveal anchors');
