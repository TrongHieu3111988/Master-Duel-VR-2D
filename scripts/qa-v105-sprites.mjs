import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {ridingPerformanceCel} from '../build/hd2d/engine/riding-cels.mjs';
import {routeAt} from '../build/hd2d/engine/timeline.mjs';

const episode=JSON.parse(await fs.readFile(new URL('../build/hd2d/data/episode01.json',import.meta.url)));
const model=(t)=>({t,route:routeAt(episode,t),v105:true});
const kind=(t,owner)=>ridingPerformanceCel(model(t),owner,episode);
for(const owner of ['y','a']){
 assert.ok(kind(115,owner).cel<7);
 assert.ok(kind(417,owner).cel>=7);
 assert.equal(kind(225,owner),null);
}
assert.equal(kind(804,'a').phase,'Anxiety and braced grip');
assert.equal(kind(episode.failureAt+1,'a').phase,'Failed draw and realization');
assert.equal(kind(episode.resultAt+5,'a').phase,'Defeat and dropped shoulders');
assert.equal(kind(863,'y').phase,'Calm final line');
assert.equal(kind(884,'y'),null);
assert.equal(ridingPerformanceCel({...model(115),hands:{a:{weight:1}}},'a',episode),null);
console.log('PASS: both actors use distinct direction bands, contact gesture precedence, and ledger-bound reactions');
