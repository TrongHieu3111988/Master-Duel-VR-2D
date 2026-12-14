import test from 'node:test'
import assert from 'node:assert/strict'
import {env} from './core-env.mjs'
import {deck} from '../dist/core/registry.mjs'
import {engine} from '../dist/core/ocg.mjs'
import {session} from '../dist/core/mr5-session.mjs'
import {choices} from '../dist/core/choices.mjs'
const cards=Array.from({length:40},(_,sequence)=>({controller:0,location:2,position:8,code:77075360,sequence}))
const prompt=(name,m,ids=[])=>choices(env.O,name,{player:0,...m},ids)
const verb=(a,v)=>a.find(x=>x.verb===v)

test('40 choose 20 edits are reversible, unique and cancellable without enumerating combinations',()=>{
 const m={selects:cards,min:20,max:20,can_cancel:true}
 const view=path=>prompt('SELECT_CARD',m,path)
 let path=[]
 for(let i=0;i<20;i++){
  const options=view(path)
  assert(!verb(options,'Finish'))
  assert.equal(options.filter(a=>a.verb==='Select').length,40-i)
  const a=verb(options,'Select')
  assert.equal(a.response,null)
  path=a.edit
 }
 const final=view(path)
 assert.deepEqual(verb(final,'Finish').response.indicies,Array.from({length:20},(_,i)=>i))
 assert.deepEqual(verb(final,'Undo').edit,path.slice(0,-1))
 assert.equal(verb(final,'Cancel').response.indicies,null)
 assert(!verb(prompt('SELECT_CARD',{...m,can_cancel:false}),'Cancel'))
})
test('Sort chain retains every permutation for 8 simultaneous entries, with explicit keep and undo',()=>{
 const m={cards:cards.slice(0,8)},path=[2,5,3,0,1,4,7,6]
 for(let i=0;i<path.length;i++){
  const options=prompt('SORT_CHAIN',m,path.slice(0,i))
  assert(!verb(options,'Finish'))
  assert(options.some(a=>a.edit?.at(-1)===path[i]&&a.verb==='Select'))
 }
 const options=prompt('SORT_CHAIN',m,path)
 assert.deepEqual(verb(options,'Finish').response,{type:env.O.OcgResponseType.SORT_CARD,order:[3,4,0,2,5,1,7,6]})
 assert.equal(verb(options,'Keep order').response.order,null)
})
test('Choice titles never expose opposing hand codes, indices or names in a draft',()=>{
 const options=prompt('SELECT_CARD',{min:20,max:20,selects:cards.map(c=>({...c,controller:1}))},[1,3])
 assert(!JSON.stringify([options,options.selection]).match(/77075360|Junk Speeder|Hand\d/))
})
test('Counter allocation respects capacity and keeps only feasible prefix values',()=>{
 const m={cards:cards.slice(0,6).map(c=>({...c,count:5})),count:28}
 assert.deepEqual(prompt('SELECT_COUNTER',m).map(a=>a.edit),[[3],[4],[5]])
 const path=[3,5,5,5,5,5]
 assert.deepEqual(verb(prompt('SELECT_COUNTER',m,path),'Finish').response.counters,path)
})
test('Weighted sum respects mandatory materials, dual levels and maximum card count',()=>{
 const m={min:2,max:2,selects_must:[{...cards[0],amount:2}],amount:8,selects:cards.map((c,i)=>({...c,amount:i===0?3+(4<<16):i===1?2:7}))}
 const options=prompt('SELECT_SUM',m)
 assert.deepEqual(options.map(a=>a.edit),[[0],[1]])
 assert.deepEqual(verb(prompt('SELECT_SUM',m,[0,1]),'Finish').response.indicies,[0,1])
})
test('Double tribute value can meet the cost without a second material',()=>{
 const m={min:2,max:2,selects:cards.map((c,i)=>({...c,release_param:i?1:2}))}
 assert(!verb(prompt('SELECT_TRIBUTE',m,[1]),'Finish'))
 assert.deepEqual(verb(prompt('SELECT_TRIBUTE',m,[0]),'Finish').response.indicies,[0])
})
test('Mandatory chain cannot be declined, optional response has an explicit Pass',()=>{
 const m={selects:cards.slice(0,3)}
 assert(!verb(prompt('SELECT_CHAIN',{...m,forced:true}),'Pass'))
 assert.equal(verb(prompt('SELECT_CHAIN',m),'Pass').response.index,null)
})
test('Zone selections preserve opponent coordinates and exact order',()=>{
 const m={count:6,field_mask:0}
 const a=verb(prompt('SELECT_DISFIELD',m,[0,2,3,6,17,25]),'Finish')
 assert.deepEqual(a.response.places.slice(-2),[{player:1,location:4,sequence:1},{player:1,location:8,sequence:1}])
})
test('MR5 exposes sole Pass to human by default and allows explicit auto-pass',()=>{
 const g=session(env,4,[deck,deck],{mode:'solo'})
 const auto=session(env,4,[deck,deck],{mode:'solo',autoPass:true})
 try{
  const v=g.next()
  assert.deepEqual(v.actions.map(a=>a.verb),['Pass'])
  let next=g.next(v.actions[0].id)
  while(next.actions.length===1&&next.actions[0].verb==='Pass')next=g.next(next.actions[0].id)
  const fast=auto.next()
  assert.equal(next.step,fast.step)
  assert.deepEqual(next.actions,fast.actions)
 }finally{g.close();auto.close()}
})
test('MR5 retry restores the live request after malformed input, retaining a usable duel',()=>{
 // Inject one invalid index at the wire boundary. Core generates MSG_RETRY.
 let inject=true
 const altered={...env,lib:{...env.lib,duelSetResponse(h,r){
  env.lib.duelSetResponse(h,inject?{...r,index:999}:r);inject=false
 }}}
 const g=engine(altered,1)
 try{
  const first=g.view(0)
  assert.equal(first.request,'SELECT_IDLECMD')
  g.submit(0,first.actions[0].id)
  const retry=g.view(0)
  assert.equal(g.diagnostics().counts.RETRY,1)
  assert.match(retry.notice,/rejected/)
  assert.equal(g.view(1).notice,undefined)
  assert.deepEqual(first.hand,retry.hand)
  assert.throws(()=>g.submit(0,first.actions[0].id),/stale/)
  g.submit(0,retry.actions[0].id)
  assert.equal(g.view(0).request,'SELECT_PLACE')
 }finally{g.close()}
})
