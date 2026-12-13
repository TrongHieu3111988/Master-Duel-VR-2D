import {env} from './core-env.mjs'
import {db,deck,presets,validate} from '../dist/core/registry.mjs'
import {engine} from '../dist/core/ocg.mjs'
import {session} from '../dist/core/mr5-session.mjs'
import {encode,decode} from '../dist/core/deck-io.mjs'
import {choices} from '../dist/core/choices.mjs'
import {pilot} from '../dist/core/pilot.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
for(const [name,d] of Object.entries(presets))test(name+' round trip',()=>{
 assert.deepEqual(decode(encode(d)),d)
 assert.deepEqual(decode(JSON.stringify(d)),d)
})
test('Reject unknown data, wrong Extra, excess duplicates, restricted and side decks',()=>{
 for(const id of [0,44508094,999999999,24224830,deck.main[0]])assert.throws(()=>validate({...deck,main:[...deck.main,id]}))
 assert.throws(()=>decode(encode(deck)+'44508094'))
 const open=Object.values(db).find(c=>c.supported&&!c.enabled&&!c.extra)
 const d={...deck,main:[...deck.main,open.code]}
 validate(d,'open');assert.throws(()=>validate(d))
})
test('Shared screen locks the hidden seat and strips historical hands',()=>{
 const g=session(env,1,[deck,deck],{mode:'local'})
 let n=0
 try{
  let v=g.next()
  for(let i=0;i<180&&!v.result;i++){
   if(v.handoff){
    n++;assert.deepEqual(Object.keys(v),['handoff']);assert.throws(()=>g.next('0-0'))
    v=g.reveal();assert.throws(()=>g.reveal())
   }
   for(const e of v.events){
    assert.equal(e.frame.hand.length,0);if(e.before)assert.equal(e.before.hand.length,0)
   }
   assert(v.actions.length);v=g.next(pilot(v,1).id)
  }
  assert(n>1)
 }finally{g.close()}
})
test('Training suggestions are real legal IDs',()=>{
 const g=session(env,5,[deck,deck],{mode:'training',level:2})
 try{const v=g.next();assert(v.actions.some(a=>a.id===v.suggestion))}finally{g.close()}
})
const opts=(name,extra)=>choices(env.O,name,{player:0,...extra})
test('Multi-place, order, announcement and counter encodings',()=>{
 assert.equal(opts('SELECT_PLACE',{count:2,field_mask:~7}).length,3)
 const cards=[{controller:0,code:77075360,location:4,sequence:0,count:2},{controller:0,code:44508094,location:4,sequence:1,count:1}]
 assert.equal(opts('SORT_CARD',{cards}).length,3)
 assert.deepEqual(opts('ANNOUNCE_NUMBER',{options:[4n,6n]}).map(a=>a.response.value),[0,1])
 assert.equal(opts('ANNOUNCE_ATTRIB',{count:2,available:7}).length,3)
 assert.equal(opts('ANNOUNCE_RACE',{count:1,available:3n}).length,2)
 assert.equal(opts('SELECT_COUNTER',{cards,count:2}).length,2)
 assert(!JSON.stringify(opts('SELECT_CARD',{selects:[{controller:1,code:77075360,location:4,position:8,sequence:4}],min:1,max:1}).map(a=>a.label)).includes('Junk'))
})
test('Load every deck-eligible record into a shuffled MR5 duel and verify required script callbacks',()=>{
 const rows=Object.values(db).filter(c=>c.enabled),ids=extra=>rows.filter(c=>c.extra===extra).map(c=>c.code)
 const main=ids(false),extra=ids(true),loaded=new Set(),scripts=new Set()
 let n=0
 while(main.length||extra.length){
  const pack={main:main.splice(0,60),extra:extra.splice(0,15)}
  for(const id of deck.main)if(pack.main.length<40&&pack.main.filter(k=>k===id).length<3)pack.main.push(id)
  const g=engine(env,7+n++,[pack,deck])
  try{
   assert(g.view(0).hand.length===5)
   const diag=g.diagnostics()
   diag.loaded.forEach(id=>loaded.add(id));diag.scripts.forEach(p=>scripts.add(p))
  }finally{g.close()}
 }
 const missing=rows.filter(c=>!loaded.has(c.code)||c.script&&!scripts.has(c.script.split('/').at(-1)))
 writeFileSync((process.env.OUT||'evidence')+'/loaded.json',JSON.stringify({duels:n,loaded:[...loaded],scripts:[...scripts],missing:missing.map(c=>c.code)}))
 assert.deepEqual(missing.map(c=>c.code),[])
})
test('Failed draw after the last card ends an external MR5 game',()=>{
 const vanilla=Object.values(db).filter(c=>c.enabled&&c.normal).slice(0,40).map(c=>c.code)
 const d={main:vanilla,extra:[]},g=engine(env,22,[d,d])
 try{
  for(let i=0;i<900&&!g.result;i++){
   const actions=g.actions(g.current)
   const a=actions.find(a=>a.verb==='End')||actions.find(a=>a.verb==='Pass')||actions.find(a=>a.verb==='Choose')
   assert(a)
   g.submit(g.current,a.id)
  }
  assert.equal(g.result.reason,'deck-out')
  assert.equal(g.diagnostics().turn,72)
 }finally{g.close()}
})
test('Difficulty policies on identical legal prompt sets',()=>{
 const choices=[0,1,2,3].map(()=>[]),levels=[0,1,2,3]
 for(const d of Object.values(presets)){
  const g=engine(env,13,[d,d])
  try{
   for(let i=0;i<350&&!g.result;i++){
    const v=g.view(g.current)
    if(v.actions.length>1)for(const level of levels)choices[level].push(pilot(v,level).id)
    g.submit(g.current,pilot(v,2).id)
   }
  }finally{g.close()}
 }
 const differences=choices.map(xs=>choices.map(ys=>xs.filter((x,i)=>x!==ys[i]).length))
 console.log({sharedPrompts:choices[0].length,differences})
 for(const i of levels)for(const j of levels)if(i!==j)assert(differences[i][j]>0)
})
