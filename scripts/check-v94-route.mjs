import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {goldenView} from '../build/hd2d/engine/golden-space.mjs';
import {highwayFrame} from '../build/hd2d/engine/highway-route.mjs';
import {buildTravelClock} from '../build/hd2d/engine/road-flow.mjs';

const episode=JSON.parse(readFileSync(new URL('../build/hd2d/data/episode01.json',import.meta.url)));
const distance=buildTravelClock(episode,305.5),views=['a','b'].map(goldenView);
const shapes=new Set();
let steps=0;
for(let time=94;time<305.5;time+=.17){
 const frame=highwayFrame(views[0],distance(time));
 const other=highwayFrame(views[1],distance(time));
 shapes.add(frame.routeShape);
 for(let offset=-237;offset<=240;offset+=3){
  const current=frame.pointAt(0,offset),previous=frame.pointAt(0,offset-3);
  assert.ok(current[2]-previous[2]>1.4,'Route folds at '+time+' / '+offset);
  assert.ok(Math.hypot(...current.map((p,i)=>p-previous[i]))<5.5);
  assert.deepEqual(current,other.pointAt(0,offset));
  steps++;
 }
}
assert.equal(shapes.size,3);
console.log(steps+' sampled road intervals stayed continuous across both views: '+[...shapes].join(', '));
