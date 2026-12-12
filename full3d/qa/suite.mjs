import assert from 'node:assert/strict'
import {createLocalDuel,decks,cards,replayLocalDuel,validateDeck} from '../dist/core/local-duel.mjs'
import {choose,exportDeck,importDeck} from '../dist/core/brain.mjs'
import fs from 'node:fs'
const coverage={},seeds={},totals={},matches=[],keys=Object.keys(decks)
let fails=0,passes=0
function check(title,test){try{test();passes++}catch(err){console.error(title,err.message);fails++}}
for(const d of Object.values(decks))check(d.name,()=>{assert(validateDeck(d));assert.deepEqual(importDeck(exportDeck(d)),d)})
check('reject',()=>assert.throws(()=>importDeck('{"main":[]}')))
for(let seed=0;seed<+(process.argv[2]||120);seed++){
 const options={seed,testing:true,deckY:keys[seed%keys.length],deckA:keys[(seed*7+Math.floor(seed/9))%keys.length]}
 check('match '+seed,()=>{
 const g=createLocalDuel(options);let n=0,step=0
 while(!g.view('y').result){
  const p=g.prompt(),v=g.view(p.player),a=choose(v,p.player==='a'?seed%4:(seed+1)%4)
  assert(!g.submit(p.player,-1,p.version));assert(g.submit(p.player,a.id,p.version))
  assert(!g.submit(p.player,a.id,p.version))
  for(const e of g.events(n)){
   n=e.seq
   if(e.key&&['summon','activate','resolve','scale'].includes(e.type)){
    const rec=coverage[e.key]??={};rec[e.type]=(rec[e.type]||0)+1
   }
   const cats=[e.type,e.kind&&e.type+'.'+e.kind,e.type==='activate'&&'fx.'+e.effect,e.reason,e.chain>=2&&'chain2',a.type==='link'&&a.zone[0]==='M'&&'linked',a.type==='summon'&&a.materials.length>0&&'tribute',e.type==='summon'&&e.kind==='pendulum'&&a.units?.length>1&&'multi']
   for(const cat of cats.filter(Boolean)){totals[cat]=(totals[cat]||0)+1;seeds[cat]??={...options,step,seq:n}}
  }
  for(const seat of ['y','a']){
   const view=g.view(seat),s=view.players[seat]
   assert.equal(new Set(s.field.map(x=>x.zone)).size,s.field.length)
   assert.equal(s.deck+view.hand.length+s.field.length+view.extra.length+s.graveyard.length+s.banished.length+s.field.concat(view.extra).reduce((m,c)=>m+(c.materials?.length||0),0),decks[seat==='y'?options.deckY:options.deckA].main.length+decks[seat==='y'?options.deckY:options.deckA].extra.length)
  }
  if(++step>1500)throw Error('step cap')
 }
 const v=g.view('y')
 if(seed%10===0)assert.deepEqual(replayLocalDuel(g.recording()).events(),g.events())
 matches.push({seed,turns:v.turn,step,...v.result})
 })
}
for(const k of ['summon.normal','tribute','summon.fusion','summon.ritual','summon.synchro','summon.xyz','summon.link','summon.pendulum','multi','chain2','fx.silence','fx.echo','negate-summon','negate','banish','damage','lp-zero','linked'])check(k,()=>assert(totals[k]>0))
check('surrender',()=>{const g=createLocalDuel();assert(g.surrender('y',0));assert.equal(g.view('y').result.winner,'a');assert(!g.prompt().choices.length)})
console.log({passes,fails,totals,winners:['y','a'].map(i=>matches.filter(m=>m.winner===i).length),max:Math.max(...matches.map(m=>m.step))})
fs.writeFileSync('qa/regression.json',JSON.stringify({passes,fails,totals,coverage,seeds,matches},null,1))
process.exitCode=fails?1:0
