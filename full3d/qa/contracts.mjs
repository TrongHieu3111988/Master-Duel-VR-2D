import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createLocalDuel,cards,decks,validateDeck,other,replayLocalDuel} from '../dist/core/local-duel.mjs'
import {choose} from '../dist/core/brain.mjs'
import {queue,artIndex} from '../dist/core/display.mjs'
const report=JSON.parse(fs.readFileSync('qa/regression.json')),results=[]
function test(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,reason:e.message});process.exitCode=1}}
const run=(key,check)=>test(key,()=>{
 const opt=report.seeds[key],g=createLocalDuel(opt)
 for(let step=0;step<=opt.step;step++){
  const p=g.prompt(),v=g.view(p.player),a=choose(v,p.player==='a'?opt.seed%4:(opt.seed+1)%4),n=g.events().length
  assert(g.submit(p.player,a.id,p.version))
  if(step===opt.step)check({g,a,v,p,events:g.events(n),end:g.view(p.player)})
 }
})
run('linked',({v,a})=>{assert.equal(a.type,'link');assert(v.players[v.player].linked.includes(a.zone));assert(a.zone.startsWith('M'))})
run('negate-summon',({events})=>{const e=events.find(e=>e.type==='negate-summon');assert(!events.some(m=>m.type==='summon'&&m.card===e.card))})
run('multi',({events})=>{assert(events.filter(e=>e.type==='summon').length>=2);assert.equal(queue(events,{tempo:'Full'},new Set).filter(f=>f.event.type==='summon').length,1)})
run('fx.echo',({events})=>{assert(events.some(e=>e.to==='banished'&&e.reason==='activation-cost'))})
run('fx.silence',({events})=>{assert(events.some(e=>e.from==='hand'&&e.reason==='activation-cost'))})
run('summon.synchro',({g,events})=>{
 const e=events.find(e=>e.type==='summon')
 assert.equal(e.materials.filter(c=>cards[c.key].tuner).length,1)
 assert.equal(e.materials.reduce((a,c)=>a+cards[c.key].level,0),cards[e.key].level)
 const original=g.view('y')
 const durations=['Full','Fast','Competitive'].map(tempo=>queue(events,{tempo},new Set()).find(f=>f.event.type==='summon').duration)
 assert.deepEqual(durations,[6.5,2.35,.34])
 assert.deepEqual(g.view('y'),original)
})
run('summon.xyz',({events})=>{assert.equal(events.filter(e=>e.to==='material').length,2)})
for(const name of ['fusion','ritual'])run('summon.'+name,({a,events})=>{const m=events.find(e=>e.type==='summon');assert.deepEqual(m.materials.map(c=>c.id),a.materials)})
test('collection art references',()=>assert(Object.keys(cards).every(k=>Number.isInteger(artIndex[k]))))
test('custom deck isolation',()=>{
 const d=structuredClone(decks.horizon),g=createLocalDuel({deckY:d,first:'y',seed:70,testing:true})
 assert.equal(g.view('a').prompt.choices.length,0)
 assert.equal(g.view('a').players.y.hand,undefined)
 assert(!g.submit('a',0,0));assert.equal(g.view('y').version,0)
})
test('simultaneous Ember triggers',()=>{
 const main=['ember','echo','jet','dawn','dusk','charge','velocity','book','mechanic','sentry','sol','luna','recall','tune'].flatMap((k,i)=>Array(i<12?3:2).fill(k))
 const deckY={main,extra:['rail']};assert(validateDeck(deckY))
 for(let seed=0;seed<1000;seed++){
  const g=createLocalDuel({first:'y',testing:true,seed,deckY})
  const hand=g.view('y').hand
  const units=hand.filter(c=>c.key==='ember'),spell=hand.find(c=>c.key==='charge')
  if(units.length<2||!spell)continue
  const pick=(type,filter=()=>true)=>{const p=g.prompt(),a=p.choices.find(a=>a.type===type&&filter(a));assert(a,type);assert(g.submit(p.player,a.id,p.version))}
  const pass=()=>{while(g.prompt().kind==='response')pick('pass')}
  pick('advance');pass();pick('advance');pass()
  pick('summon',a=>a.source===units[0].id);pass();pick('activate',a=>a.source===spell.id&&a.target===units[1].id);pass()
  pick('link');pass()
  const log=g.events().filter(e=>e.key==='ember'&&e.type==='resolve')
  assert.deepEqual(log.map(e=>e.chain),[2,1]);assert.equal(g.view('y').players.a.lp,7200)
  return
 }
 throw Error('No hand')
})
test('both results and long sessions',()=>{assert(report.matches.some(m=>m.winner==='y'));assert(report.matches.some(m=>m.winner==='a'));assert(report.matches.some(m=>m.step>=200))})
console.log(results);fs.writeFileSync('qa/contracts.json',JSON.stringify(results,null,2))
