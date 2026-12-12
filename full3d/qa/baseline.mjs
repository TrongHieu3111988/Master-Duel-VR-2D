import assert from 'node:assert/strict';
import {cards,createLocalDuel,decks,replayLocalDuel,validateDeck} from '../dist/core/local-duel.mjs';

const move=(g,type,test=()=>true)=>{
 const p=g.prompt(),action=p.choices.find(a=>a.type===type&&test(a,g.view(p.player)));
 assert.ok(action,JSON.stringify({type,player:p.player,kind:p.kind,choices:p.choices.slice(0,5)}));
 assert.ok(g.submit(p.player,action.id,p.version));
 return action;
};
const advance=(g,next)=>move(g,'advance',a=>a.next===next);
function pass(g){
 let steps=0;
 while(g.prompt().kind==='response'){
  move(g,'pass');
  assert.ok(++steps<10);
 }
}
const fromHand=(key,zone)=>(a,v)=>v.hand.find(c=>c.id===a.source)?.key===key&&a.zone===zone;
const main=(g)=>{advance(g,'standby');pass(g);advance(g,'main1');pass(g);};
const end=(g)=>{
 advance(g,'end');pass(g);
 while(g.prompt().kind==='mandatory')move(g,'discard');
 advance(g,'turn');pass(g);
};
const create=(seed=112)=>createLocalDuel({testing:true,seed,first:'y'});

assert.ok(Object.values(decks).every(validateDeck));
assert.equal(validateDeck({...decks.highway,main:decks.highway.main.slice(1)}),false);
assert.equal(validateDeck({...decks.highway,extra:['baronne','baronne']}),false);
assert.equal(validateDeck({...decks.highway,main:['constructor',...decks.highway.main.slice(1)]}),false);
const game=create();
let v=game.view('y');
assert.equal(v.players.y.lp,8000);
assert.equal(v.players.a.lp,8000);
assert.equal(v.hand.length,5);
assert.equal(v.players.y.deck,35);
assert.equal(v.players.a.deck,35);
assert.equal(v.players.a.handCount,5);
assert.equal(v.players.a.hand,undefined);
assert.equal(game.events().filter(e=>e.type==='draw').length,0);
assert.equal(game.submit('a',0,0),false);
main(game);
assert.equal(game.prompt().choices.some(a=>a.next==='battle'),false);
const tune=move(game,'summon',fromHand('tune','M2'));
pass(game);
assert.equal(game.submit('y',tune.id,0),false);
assert.equal(game.prompt().choices.some(a=>a.type==='summon'),false);
move(game,'setSpell',fromHand('compulsory','S3'));pass(game);
const set=game.view('a').players.y.field.find(c=>c.zone==='S3');
assert.equal(set.key,null);
assert.equal(game.events().find(e=>e.type==='set').key,undefined);
console.log('PASS deck limits, setup, seat privacy, stale moves and first-turn restrictions');

end(game);
assert.equal(game.view('a').turnPlayer,'a');
assert.equal(game.view('a').hand.length,6);
assert.equal(game.events().filter(e=>e.type==='draw').length,1);
main(game);
const alex=move(game,'summon',fromHand('alexandrite','M3')).source;pass(game);
move(game,'activate',(a,v)=>fromHand('typhoon','S2')(a,v)&&a.target===set.id);
assert.equal(game.prompt().player,'y');
move(game,'activate',a=>a.source===set.id&&a.target===alex);
pass(game);
assert.deepEqual(game.events().filter(e=>e.type==='resolve').map(e=>e.key),['compulsory','typhoon']);
assert.equal(game.view('a').hand.find(c=>c.id===alex)?.key,'alexandrite');
assert.ok(game.events().some(e=>e.reason==='return'&&e.card===alex));
assert.ok(game.events().some(e=>e.reason==='destroy-effect'&&e.card===set.id));
advance(game,'battle');pass(game);
assert.equal(game.prompt().choices.some(a=>a.type==='attack'),false);
end(game);
assert.equal(game.view('y').players.y.deck,34);
main(game);
move(game,'summon',fromHand('luster','M4'));pass(game);
const synchro=move(game,'synchro',(a,v)=>v.extra.find(c=>c.id===a.source)?.key==='archfiend'&&a.zone==='E1');
assert.equal(synchro.materials.length,2);
pass(game);
assert.equal(game.view('y').players.y.field.find(c=>c.zone==='E1').key,'archfiend');
assert.equal(game.events().filter(e=>e.reason==='synchro-material').length,2);
advance(game,'battle');pass(game);
move(game,'attack',a=>a.source===synchro.source&&a.target===null);pass(game);
assert.equal(game.view('a').players.a.lp,5300);
assert.equal(game.prompt().choices.some(a=>a.type==='attack'),false);
console.log('PASS turn draw, response priority, two-link LIFO, Synchro, zones, direct attack and attack limit');

for(let i=0;i<6&&!game.view('y').result;i++){
 const player=game.view('y').turnPlayer;
 if(player==='y'){
  if(game.view('y').phase==='main1'){advance(game,'battle');pass(game);}
  if(game.prompt().choices.some(a=>a.type==='attack')){move(game,'attack',a=>a.target===null);pass(game);}
 }
 if(game.view('y').result)break;
 end(game);main(game);
}
assert.deepEqual(game.view('a').result,{winner:'y',reason:'lp-zero'});
const replay=replayLocalDuel(game.recording());
assert.deepEqual(replay.events(),game.events());
assert.deepEqual(replay.view('a'),game.view('a'));
assert.deepEqual(replayLocalDuel({...game.recording(),cardVersion:'local-card-scripts-1'}).events(),game.events());
console.log('PASS full local duel to zero LP, operation replay');

const timeout=create(617);
let discards=0,sawZero=false,turns=0;
while(!timeout.view('y').result&&turns++<75){
 main(timeout);
 advance(timeout,'end');pass(timeout);
 while(timeout.prompt().kind==='mandatory'){move(timeout,'discard');discards++;}
 if(!timeout.view('y').players.y.deck||!timeout.view('y').players.a.deck){
  sawZero=true;
  assert.equal(timeout.view('y').result,null);
 }
 advance(timeout,'turn');pass(timeout);
}
assert.ok(sawZero&&discards>0);
assert.equal(timeout.view('y').result.reason,'deck-out');
assert.equal(timeout.events().filter(e=>e.type==='draw').length,70);
assert.equal(cards.traphole.speed,2);
console.log('PASS mandatory End Phase hand limit and failed-draw Deck Out');

const workshop=(seed,first='y')=>createLocalDuel({testing:true,seed,first,deckY:'workshop'});
const fusion=workshop(0);
main(fusion);
move(fusion,'activate',(a,v)=>fromHand('splice','S2')(a,v));pass(fusion);
let prompt=fusion.prompt();
assert.equal(prompt.kind,'resolve-summon');
assert.deepEqual(fusion.view('a').prompt.choices,[]);
assert.deepEqual(fusion.view('a').chain.map(link=>link.key),['splice']);
assert.equal(fusion.events().filter(e=>e.type==='summon').length,0);
assert.equal(fusion.submit('a',0,prompt.version),false);
assert.ok(prompt.choices.every(a=>a.materials.length===2));
move(fusion,'resolveSummon',a=>a.zone==='E1');pass(fusion);
assert.equal(fusion.view('y').players.y.field.find(c=>c.zone==='E1').key,'twin');
assert.deepEqual(fusion.view('y').players.y.graveyard.map(c=>c.key),['courier','sentry','splice']);
assert.equal(fusion.view('y').chain.length,0);
assert.ok(fusion.prompt().choices.some(a=>a.type==='summon'));
assert.deepEqual(replayLocalDuel(fusion.recording()).events(),fusion.events());

const interrupted=workshop(77,'a');
main(interrupted);
const book=move(interrupted,'setSpell',fromHand('book','S2')).source;pass(interrupted);
end(interrupted);main(interrupted);
const courier=move(interrupted,'summon',fromHand('courier','M1')).source;pass(interrupted);
move(interrupted,'activate',a=>a.effect==='fusion'&&a.zone==='S2');
move(interrupted,'activate',a=>a.source===book&&a.target===courier);pass(interrupted);
assert.equal(interrupted.prompt().kind,'open');
assert.equal(interrupted.view('y').players.y.field.find(c=>c.id===courier).face,false);
assert.equal(interrupted.events().some(e=>e.kind==='fusion'),false);
assert.deepEqual(interrupted.events().filter(e=>e.type==='resolve').map(e=>e.key),['book','splice']);
console.log('PASS Fusion choice during resolution, seat scope, material costs and invalidation by a higher Chain Link');

const ritual=workshop(49);
main(ritual);
let handIds=new Map(ritual.view('y').hand.map(c=>[c.key,c.id]));
assert.ok(ritual.prompt().choices.every(a=>!['summon','setMonster'].includes(a.type)||a.source!==handIds.get('warden')));
const sentry=move(ritual,'summon',fromHand('sentry','M1')).source;pass(ritual);
move(ritual,'activate',a=>a.effect==='ritual'&&a.zone==='S3');pass(ritual);
prompt=ritual.prompt();
assert.equal(prompt.kind,'resolve-summon');
assert.ok(prompt.choices.every(a=>a.target===handIds.get('warden')&&!a.zone.startsWith('E')&&a.materials.length===2));
move(ritual,'resolveSummon',a=>a.zone==='M1');pass(ritual);
assert.equal(ritual.view('y').players.y.field.find(c=>c.zone==='M1').key,'warden');
assert.ok(ritual.events().some(e=>e.reason==='ritual-tribute'&&e.card===sentry));
assert.ok(ritual.events().some(e=>e.reason==='ritual-tribute'&&e.card===handIds.get('alexandrite')));
assert.deepEqual(replayLocalDuel(ritual.recording()).events(),ritual.events());
console.log('PASS Ritual summon-only monster, hand and field Tributes, and reuse of the vacated zone');

const xyz=workshop(0);
main(xyz);
const level4a=move(xyz,'summon',fromHand('courier','M1')).source;pass(xyz);
end(xyz);main(xyz);
const trap=move(xyz,'setSpell',fromHand('compulsory','S2')).source;pass(xyz);
end(xyz);main(xyz);
const level4b=move(xyz,'summon',fromHand('sentry','M3')).source;pass(xyz);
const rotor=move(xyz,'xyz',a=>a.zone==='M1').source;pass(xyz);
const overlay=xyz.view('a').players.y.field.find(c=>c.zone==='M1');
assert.equal(overlay.id,rotor);
assert.deepEqual(overlay.materials.map(c=>c.id),[level4a,level4b]);
assert.equal(xyz.view('y').players.y.graveyard.length,0);
move(xyz,'activate',a=>a.effect==='rotor-destroy'&&a.target===trap&&a.materials[0]===level4a);
assert.equal(xyz.view('a').players.y.field.find(c=>c.id===rotor).materials.length,1);
assert.ok(xyz.events().some(e=>e.card===level4a&&e.reason==='detach-material'));
move(xyz,'activate',a=>a.source===trap&&a.target===rotor);pass(xyz);
assert.ok(xyz.view('y').extra.some(c=>c.id===rotor));
assert.equal(xyz.view('y').players.y.field.length,0);
assert.ok(xyz.events().some(e=>e.card===level4b&&e.reason==='send-overlay-material'));
assert.deepEqual(replayLocalDuel(xyz.recording()).events(),xyz.events());
console.log('PASS Xyz occupied-zone replacement, public overlay, detach cost, Chain bounce and remaining material cleanup');
