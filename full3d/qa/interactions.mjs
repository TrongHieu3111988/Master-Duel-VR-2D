import {engine} from '../dist/core/ocg.mjs'
import {env} from './core-env.mjs'
import {deck} from '../dist/core/registry.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const opponent=code=>({...deck,main:[code,...deck.main.slice(1)]})
const has=(g,p,id)=>g.view(p).hand.some(c=>c.key==='ocg'+id)
const play=(g,verb,code)=>{
 const p=g.current,a=g.actions(p).find(x=>x.verb===verb&&(!code||x.code===code))
 assert(a,verb+' '+code+' '+JSON.stringify(g.actions(p)).slice(0,240));g.submit(p,a.id)
}
function fixture(id,actor,count=1){
 for(let seed=1;seed<=2500;seed++){
  const g=engine(env,seed,[deck,opponent(id)])
  if(has(g,1,id)&&g.view(0).hand.filter(c=>c.key==="ocg"+actor).length>=count)return g
  g.close()
 }
 throw Error('No seed')
}
function until(g,verb,code){
 for(let i=0;i<40;i++){
  const actions=g.actions(g.current)
  if(actions.some(x=>x.verb===verb&&(!code||x.code===code)))return
  if(actions.some(x=>x.verb==='Place'))play(g,'Place')
  else if(actions.some(x=>x.verb==='Attack position'))play(g,'Attack position')
  else play(g,'Pass')
 }
 throw Error('Unreached decision')
}
test('Tuning searches a Synchron tuner and sends the next card to GY',()=>{
 const g=fixture(14558127,96363153)
 try{
  until(g,'Activate',96363153);play(g,'Activate',96363153)
  until(g,'Choose',63977008)
  const n=g.view(0).hand.filter(c=>c.key==='ocg63977008').length
  play(g,'Choose',63977008);until(g,'End')
  const v=g.view(0)
  assert.equal(v.players.y.deck,33)
  assert.equal(v.players.y.graveyard.length,2)
  assert.equal(v.hand.filter(c=>c.key==='ocg63977008').length,n+1)
 }finally{g.close()}
})
test('Ash Blossom chained to Tuning pays discard and prevents search and mill',()=>{
 const g=fixture(14558127,96363153)
 try{
  until(g,'Activate',96363153);play(g,'Activate',96363153)
  until(g,'Chain',14558127);play(g,'Chain',14558127);until(g,'End')
  const v=g.view(0)
  assert.equal(v.players.y.deck,35)
  assert.equal(v.hand.length,4)
  assert.deepEqual(v.players.a.graveyard,[{key:'ocg14558127'}])
  assert.equal(g.diagnostics().counts.CHAIN_SOLVED,2)
  assert.equal(g.diagnostics().counts.CHAIN_DISABLED,1)
 }finally{g.close()}
})
test('Maxx C before Lucina draws exactly one on her successful special summon',()=>{
 const g=fixture(23434538,13597785)
 try{
  until(g,'Chain',23434538);play(g,'Chain',23434538)
  until(g,'Special',13597785)
  assert.equal(g.view(1).hand.length,4)
  play(g,'Special',13597785);until(g,'End')
  const v=g.view(0)
  assert.equal(v.players.a.handCount,5)
  assert.equal(v.players.a.deck,34)
  assert.equal(v.players.y.field[0].key,'ocg13597785')
  assert.equal(v.players.y.field[0].zone,'M3')
 }finally{g.close()}
})
test('Setting an opponent monster produces no card identifier in the public field',()=>{
 const g=fixture(14558127,32295838)
 try{
  until(g,'Set',32295838);play(g,'Set',32295838);until(g,'End')
  for(const v of [g.view(1),g.publicField()]){
   assert.equal(v.players.y.field[0].face,false)
   assert(!Object.hasOwn(v.players.y.field[0],'key'))
   assert(!JSON.stringify(v.players.y).includes('32295838'))
  }
 }finally{g.close()}
})
for(const [handTrap,name,negation] of [[59438930,'Ghost Ogre',false],[97268402,'Effect Veiler',true],[10045474,'Infinite Impermanence',true]]){
 test(name+' responds to the optional on-summon search of Junk Meister',()=>{
  const g=fixture(handTrap,73218792)
  try{
   until(g,'Summon',73218792);play(g,'Summon',73218792)
   until(g,'Yes');play(g,'Yes')
   until(g,'Chain',handTrap);play(g,'Chain',handTrap)
   if(negation){until(g,'Choose',73218792);play(g,'Choose',73218792)}
   else{until(g,'Choose',63977008);play(g,'Choose',63977008)}
   until(g,'End')
   const v=g.view(0)
   assert.equal(v.players.y.deck,negation?35:34)
   assert.equal(v.players.y.field.length,negation?1:0)
   assert(v.players.a.graveyard.some(c=>c.key==='ocg'+handTrap))
   assert.equal(v.chain.length,0)
  }finally{g.close()}
 })
}
test('Droll after Tuning prevents further searches this turn',()=>{
 const g=fixture(94145021,96363153,2)
 try{
  until(g,'Activate',96363153);play(g,'Activate',96363153)
  until(g,'Choose',63977008);play(g,'Choose',63977008)
  until(g,'Chain',94145021);play(g,'Chain',94145021)
  until(g,'End')
  assert.equal(g.view(0).players.y.deck,33)
  assert.equal(g.view(0).players.a.graveyard[0].key,'ocg94145021')
  assert(!g.actions(0).some(a=>a.verb==='Activate'&&a.code===96363153))
 }finally{g.close()}
})
