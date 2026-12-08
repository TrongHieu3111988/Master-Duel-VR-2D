import assert from 'node:assert/strict';
import {cards,createLocalDuel,decks,replayLocalDuel,validateDeck} from '../build/hd2d/engine/local-duel.mjs';
import {createLocalPresentation,visualId} from '../build/hd2d/engine/local-duel-presentation.mjs';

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

assert.ok(validateDeck(decks.highway)&&validateDeck(decks.interceptor));
assert.equal(validateDeck({...decks.highway,main:decks.highway.main.slice(1)}),false);
assert.equal(validateDeck({...decks.highway,extra:['baronne','baronne']}),false);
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
const presentation=createLocalPresentation(()=>{});
presentation.consume(game,196);
const drawn=presentation.snapshot(game,'y');
assert.ok(drawn.units.some(p=>p.cid===visualId('archfiend')));
assert.ok(drawn.handover);
console.log('PASS full local duel to zero LP, operation replay and engine-event presentation');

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
