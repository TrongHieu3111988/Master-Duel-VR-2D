import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AssetRegistry} from '../build/hd2d/engine/registry.mjs';
import {createGameplayDemo,demoEpoch} from '../build/hd2d/engine/gameplay-demo.mjs';
import {completeHologramSequence,episodeHologramInventory,hologramClips,hologramPose,pilotIds} from '../build/hd2d/engine/hologram-clips.mjs';
import {resolveDirectionalSprite} from '../build/hd2d/engine/directional-sprites.mjs';

const load=name=>JSON.parse(readFileSync(new URL('../build/hd2d/data/'+name,import.meta.url)));
const episode=load('episode01.json'),before=JSON.stringify(episode),registry=new AssetRegistry(load('registry.json'));
const game=createGameplayDemo(episode,registry);
const unit=(cid,owner='y')=>game.snapshot().units.find(p=>p.cid===cid&&p.owner===owner);
const confirm=action=>{assert.equal(game.stage(action),true);assert.equal(game.confirm(),true);};
assert.equal(game.stage({type:'summon',cid:13868}),true);
game.cancel();
assert.equal(game.confirm(),false);
assert.equal(game.snapshot().pending,null);
assert.ok(game.snapshot().zones.hand.includes(13868));
confirm({type:'summon',cid:13868});
assert.ok(!game.snapshot().zones.field.includes(13868));
game.advance(demoEpoch+1.65);
assert.equal(game.snapshot().drawing.find(x=>x.cid===13868).motion.clip,'summon');
game.advance(demoEpoch+2.9);
assert.equal(game.snapshot().drawing.find(x=>x.cid===13868).motion.clip,'hero');
game.advance(demoEpoch+4.1);
assert.equal(game.snapshot().drawing.find(x=>x.cid===13868).motion.clip,'idle');
confirm({type:'effect',actor:unit(13868).id});
game.advance(demoEpoch+6.6);
confirm({type:'resolve'});
game.advance(demoEpoch+11);
assert.ok(unit(7687));
confirm({type:'attack',actor:unit(13868).id,target:unit(22523,'a').id});
game.advance(demoEpoch+12);
assert.equal(unit(13868).action.clip,'destroyed');
game.advance(demoEpoch+15);
assert.equal(game.snapshot().lp.y,7800);
assert.ok(!unit(13868));
assert.ok(game.snapshot().zones.graveyard.includes(13868));
game.reset('sandbox',demoEpoch);
assert.ok(game.prepareMaterials(16386));
assert.ok(game.stage({type:'summon',cid:16386,synchro:true}));
assert.equal(game.confirm(),false);
for(const cid of [22119,22116])game.toggleMaterial(unit(cid).id);
assert.ok(game.confirm());
game.advance(demoEpoch+5);
assert.ok(unit(16386));assert.ok(!unit(22119));assert.ok(!unit(22116));
assert.deepEqual(game.snapshot().zones.extra,[16386]);

game.reset('canonical',demoEpoch);
const start=game.snapshot().zones.deck;
assert.equal(game.stage({type:'summon',cid:16386}),false);
confirm({type:'effect',actor:unit(22523).id});
game.advance(demoEpoch+3);
assert.equal(game.stage({type:'resolve'}),false);
confirm({type:'response'});
game.advance(demoEpoch+6);
confirm({type:'resolve'});
game.advance(demoEpoch+14);
const {zones}=game.snapshot();
assert.ok(!unit(22523));assert.ok(unit(22116));
assert.ok(zones.graveyard.includes(22523));assert.ok(zones.graveyard.includes(11708));
assert.equal(zones.deck,start-game.canon.draws);
const order=zones.publicRows.map(x=>x.kind);
assert.ok(order.indexOf('Ghost Ogre resolves')<order.indexOf('Regina link resolves'));
assert.equal(JSON.stringify(episode),before);

const inventory=episodeHologramInventory(episode,registry);
assert.equal(inventory.length,25);
const clips=completeHologramSequence().map(p=>p.clip);
assert.deepEqual(clips,['summon','hero','idle','effect','idle','attack','idle','destroyed']);
for(const cid of pilotIds){
 for(const clip of Object.keys(hologramClips)){
  const start=hologramPose(cid,clip,0),mid=hologramPose(cid,clip,hologramClips[clip].duration*.52);
  assert.notDeepEqual(mid.left,start.left);
 }
 const loop=hologramClips.idle.duration;
 assert.ok(Math.abs(hologramPose(cid,'idle',0).left[1]-hologramPose(cid,'idle',loop).left[1])<1e-9);
}
for(const owner of ['y','a']){
 const plateKeys=Array.from({length:8},(_,i)=>resolveDirectionalSprite(owner,{azimuth:i*45})).map(x=>x.key+':'+x.index);
 assert.equal(new Set(plateKeys).size,8);
}
console.log('PASS sandbox actions, marker-driven state, Synchro, canonical chain, 25 holograms, pilot clips and independent rider directions');
