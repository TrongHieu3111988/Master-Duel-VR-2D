// Meridian-local-4. All fixtures shuffle legal decks and use public actions.
// Empty-deck, Fusion, Ritual and Xyz paths are also covered in baseline.mjs.
import assert from 'node:assert/strict'
import {cards,decks,createLocalDuel,validateDeck,replayLocalDuel} from '../dist/core/local-duel.mjs'
import {choose,all,exportDeck,importDeck} from '../dist/core/brain.mjs'

const counts={}
function test(category,label,run){
 try{run();counts[category]=(counts[category]||0)+1;console.log('PASS',category,label)}
 catch(error){console.error('FAIL',category,label,error);process.exitCode=1}
}
function table(seed,deckA='aurora',deckY='aurora',first='y'){
 const g=createLocalDuel({seed,deckY,deckA,first,testing:true})
 const p=()=>g.prompt(),v=()=>g.view(p().player)
 const has=(type,check=()=>true)=>p().choices.some(a=>a.type===type&&check(a))
 function doIt(type,check=()=>true){
  const f=p(),a=f.choices.find(o=>o.type===type&&check(o))
  assert(a,JSON.stringify([f.kind,f.player,type,f.choices.slice(0,2)]))
  assert(g.submit(f.player,a.id,f.version))
  return a
 }
 function settle(){
  let n=0
  while(p().kind==='response'&&!has('activate',a=>a.effect==='stardust-return')){
   doIt('pass');assert(++n<20)
  }
 }
 const next=key=>{doIt('advance',a=>a.next===key);settle()}
 const main=()=>{next('standby');next('main1')}
 const end=()=>{next('end');while(p().kind==='mandatory')doIt('discard');next('turn')}
 const key=id=>all(v()).find(c=>c.id===id)?.key
 const select=(type,name,zone)=>{
  const a=doIt(type,x=>key(x.source)===name&&(!zone||x.zone===zone))
  settle();return a
 }
 const activate=(effect,filter=()=>true)=>doIt('activate',a=>a.effect===effect&&filter(a))
 const star=()=>{select('summon','dusk','M1');select('boost','jet','M4');return select('synchro','stardust','E1')}
 const check=()=>assert.deepEqual(replayLocalDuel(g.recording()).events(),g.events())
 return {g,p,v,doIt,has,select,key,activate,settle,next,main,end,star,check}
}

test('unit','Deck validation, old JSON and current export',()=>{
 const d=decks.aurora
 assert(validateDeck(d));assert.equal(d.main.length,40)
 assert(!validateDeck({...d,main:[...d.main,'dai']}))
 assert(!validateDeck({...d,extra:[['stardust']]}))
 assert.deepEqual(importDeck(exportDeck(d)),d)
 assert.deepEqual(importDeck(JSON.stringify({...d,format:'meridian-3'})),d)
 assert.equal(cards.stardust.cid,7734);assert.equal(cards.called.cid,13619);assert.equal(cards.dai.cid,11740)
})

test('integration','Hand privacy and mutable input isolation',()=>{
 const d=structuredClone(decks.aurora),t=table(50,'aurora',d)
 d.main.length=0
 assert.equal(t.g.recording().settings.deckY.main.length,40)
 assert.equal(t.g.view('a').players.y.hand,undefined)
 assert(t.g.events().filter(e=>e.reason==='opening-hand').every(e=>e.key===null&&e.card===null))
 t.main();t.select('setMonster','jet','M2')
 assert.equal(t.g.view('a').players.y.field[0].key,null)
 assert(t.g.events().filter(e=>e.reason==='set'||e.type==='set').every(e=>!e.key))
 t.check()
})

test('interaction','Synchro 4 + 4, preserved locations, choice isolation, once per turn',()=>{
 const t=table(51);t.main();t.select('summon','dusk','M2');t.select('boost','jet','M4')
 assert(!t.has('boost',a=>t.key(a.source)==='jet'))
 const p=t.p(),a=p.choices.find(a=>a.type==='synchro'&&t.key(a.source)==='stardust')
 const ids=[...a.materials];a.materials.length=0
 assert(!t.g.submit('a',a.id,p.version))
 assert(!t.g.submit('y',p.choices.length,p.version))
 assert(t.g.submit('y',a.id,p.version))
 assert(!t.g.submit('y',a.id,p.version))
 const e=t.g.events().find(e=>e.type==='summon'&&e.key==='stardust')
 assert.deepEqual(e.materials.map(m=>m.uid),ids)
 assert.deepEqual(e.materials.map(m=>[m.zone,m.level,m.tuner]),[['M2',4,true],['M4',4,false]])
 assert(t.g.view('a').players.y.faceUpExtra.some(c=>c.key==='dusk'));t.check()
})

test('interaction','Synchro 1 + 3 + 4 and exclusion of wrong level or missing tuner',()=>{
 const t=table(44);t.main();t.select('summon','soldier');t.select('boost','jet')
 assert(!t.has('synchro'))
 t.activate('charge',a=>t.key(a.target)==='water');t.settle()
 const choices=t.p().choices.filter(a=>a.type==='synchro'&&t.key(a.source)==='stardust')
 assert(choices.length&&choices.every(a=>a.materials.length===3))
 t.select('synchro','stardust')
 const data=t.g.events().find(e=>e.type==='summon'&&e.key==='stardust').materials
 assert.deepEqual(data.map(c=>c.level).sort(),[1,3,4]);t.check()
})

test('interaction','Synchro 3 + 5 from a tribute and Special Summon',()=>{
 const t=table(2);t.main();t.activate('dai');t.settle()
 t.doIt('resolveSummon',a=>a.find==='alexandrite');t.settle()
 t.select('summon','luna');t.select('boost','velocity');t.select('synchro','stardust')
 assert.deepEqual(t.g.events().find(e=>e.type==='summon'&&e.key==='stardust').materials.map(m=>m.level).sort(),[3,5])
 t.check()
})

test('effect','Unexpected Dai offers private Normal options at resolution and preserves the Normal Summon',()=>{
 const t=table(81);t.main();t.activate('dai');t.settle()
 assert.equal(t.p().kind,'resolve-summon')
 assert.equal(t.g.view('a').prompt.choices.length,0)
 assert(t.p().choices.every(a=>cards[a.find].level<=4&&cards[a.find].normalMonster&&a.zone.startsWith('M')))
 t.doIt('resolveSummon',a=>a.find==='alexandrite'&&a.position==='defense'&&a.zone==='M2');t.settle()
 assert.equal(t.v().players.y.field[0].position,'defense')
 assert.equal(t.v().players.y.deck,34)
 t.select('summon','dusk');t.select('synchro','stardust');t.check()
})

test('effect','Unexpected Dai blocked with a monster already present',()=>{
 const t=table(81);t.main();t.select('setMonster','soldier')
 assert(!t.has('activate',a=>a.effect==='dai'))
})

test('effect','Stardust tribute, negated activation and optional return during opponent End Phase',()=>{
 const t=table(50);t.main();const hero=t.star().source;t.end();t.main()
 t.activate('hole')
 assert.equal(choose(t.v(),3).effect,'stardust-negate')
 t.activate('stardust-negate')
 assert(t.g.view('y').players.y.graveyard.some(c=>c.id===hero))
 t.settle()
 const events=t.g.events()
 assert(events.some(e=>e.reason==='tribute-cost'&&e.card===hero))
 assert(events.some(e=>e.type==='resolve'&&e.key==='hole'&&e.activationNegated))
 assert(events.some(e=>e.key==='hole'&&e.reason==='destroy-effect'))
 t.next('end');assert.equal(t.p().player,'y')
 assert(t.p().choices.every(a=>a.type==='pass'||a.zone.startsWith('M')))
 t.activate('stardust-return',a=>a.position==='defense'&&a.zone==='M3');t.settle()
 assert(t.g.view('y').players.y.field.some(c=>c.id===hero&&c.position==='defense'&&c.zone==='M3'))
 assert.equal(t.g.events().filter(e=>e.type==='summon'&&e.key==='stardust'&&e.kind==='synchro').length,1)
 t.check()
})

test('effect','Stardust optional return can be declined',()=>{
 const t=table(131);t.main();t.star();t.activate('hole')
 t.activate('stardust-negate');t.settle();t.next('end');t.doIt('pass')
 assert(!t.has('activate',a=>a.effect==='stardust-return'))
 assert(t.v().players.y.graveyard.some(c=>c.key==='stardust'));t.check()
})

test('interaction','Called by the Grave interrupts the tribute and expires after the following turn',()=>{
 const t=table(50);t.main();t.star();t.end();t.main()
 t.activate('hole');t.activate('stardust-negate')
 assert.equal(choose(t.v(),3).effect,'called')
 t.activate('called',a=>t.key(a.target)==='stardust');t.settle()
 const events=t.g.events()
 assert.deepEqual(events.filter(e=>e.type==='resolve').map(e=>e.key),['called','stardust','hole'])
 assert(events.some(e=>e.type==='resolve'&&e.key==='stardust'&&e.negated&&!e.activationNegated))
 assert(events.some(e=>e.type==='resolve'&&e.key==='hole'&&!e.negated))
 assert(t.v().players.y.banished.some(c=>c.key==='stardust'))
 assert.equal(t.v().suppressed.stardust,3)
 t.end();assert.equal(t.v().turn,3);assert.equal(t.v().suppressed.stardust,3)
 t.main();t.end();assert.equal(t.v().suppressed.stardust,undefined);t.check()
})

test('interaction','Negated tribute effect cannot revive on End Phase',()=>{
 const t=table(395,'horizon');t.main();t.star()
 t.activate('hole');t.activate('stardust-negate');t.activate('silence');t.settle()
 t.next('end');assert(!t.has('activate',a=>a.effect==='stardust-return'))
 assert(t.v().players.y.graveyard.some(c=>c.key==='stardust'));t.check()
})

test('interaction','A banish effect is outside the destruction response window',()=>{
 const t=table(50,'horizon');t.main();t.star();t.end();t.main()
 t.activate('banish');assert(!t.has('activate',a=>a.effect==='stardust-negate'));t.settle()
 assert(t.v().players.y.banished.some(c=>c.key==='stardust'));t.check()
})

test('interaction','Counter Trap rejects Synchro before any successful reveal',()=>{
 const t=table(50,'horizon','aurora','a')
 t.main();t.select('setSpell','nullgate');t.end();t.main()
 t.select('summon','dusk');t.select('boost','jet')
 const a=t.doIt('synchro',a=>t.key(a.source)==='stardust')
 assert(t.has('activate',a=>a.effect==='nullgate'));t.activate('nullgate');t.settle()
 assert.equal(t.v().players.a.lp,7000)
 assert(t.g.events().some(e=>e.type==='negate-summon'&&e.card===a.source))
 assert(!t.g.events().some(e=>e.type==='summon'&&e.card===a.source))
 assert.equal(t.g.events().filter(e=>e.reason==='synchro-material').length,2);t.check()
})

test('interaction','Link markers point to active Main Monster Zones and stop when consumed',()=>{
 const t=table(12,'aurora','horizon');t.main()
 t.select('summon','ember');t.select('boost','jet');t.select('link','rail','E1')
 assert.deepEqual(t.v().players.y.linked,['M1','M3'])
 t.select('boost','velocity')
 assert(t.p().choices.filter(a=>a.type==='link').every(a=>a.zone.startsWith('E')))
 t.select('link','vector','E2')
 assert.deepEqual(t.v().players.y.linked,['M3','M4','M5']);t.check()
})

test('interaction','Pendulum Scales strictly exclude the endpoints',()=>{
 const t=table(96);t.main();t.select('scale','dawn','S1');t.select('scale','dusk','S5')
 assert(t.v().hand.some(c=>cards[c.key].level===1))
 const choices=t.p().choices.filter(a=>a.type==='pendulum')
 assert(choices.length&&choices.every(a=>a.units.every(id=>cards[t.key(id)].level>1&&cards[t.key(id)].level<9)))
 t.doIt('pendulum',a=>a.units.length===2);t.settle()
 assert(!t.has('pendulum'));t.check()
})

test('interaction','Same-name suppression across simultaneous Ember triggers',()=>{
 const t=table(1338,'aurora','horizon','a')
 t.main();t.select('setSpell','called');t.end();t.main();t.select('summon','ember')
 t.activate('charge',a=>t.key(a.target)==='ember');t.settle()
 t.doIt('link',a=>t.key(a.source)==='rail')
 assert.deepEqual(t.v().chain.map(l=>l.key),['ember','ember'])
 t.activate('called',a=>t.key(a.target)==='ember');t.settle()
 assert.equal(t.v().players.a.lp,8000)
 assert.deepEqual(t.g.events().filter(e=>e.type==='resolve'&&e.key==='ember'&&e.negated).map(e=>e.chain),[2,1])
 t.check()
})

test('integration','Tactical AI chooses legal actions across four difficulties and distinct visible states',()=>{
 let differences=0
 for(let seed=0;seed<12;seed++){
  const t=table(seed);t.main()
  const options=[0,1,2,3].map(level=>choose(t.v(),level))
  assert(options.every(a=>t.p().choices.some(o=>o.id===a.id)))
  if(new Set(options.map(a=>a.id)).size>1)differences++
 }
 assert(differences>0)
})

console.log('V2 local scenario counts',counts)
