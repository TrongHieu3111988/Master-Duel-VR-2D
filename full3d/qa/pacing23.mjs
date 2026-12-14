import test from 'node:test'
import assert from 'node:assert/strict'
import {queue} from '../dist/core/display.mjs'
const a={type:'summon',kind:'synchro',key:'stardust',card:1},b={...a,key:'other',card:2}
for(const [frequency,count] of Object.entries({Every:3,Category:1,Heroes:2,First:2,Off:0})){
 test('frequency '+frequency,()=>{
  const seen=new Set(),opts={frequency,heroes:new Set(['stardust']),tempo:'Full'}
  const list=[a,b,a].flatMap(e=>queue([e],opts,seen))
  assert.equal(list.filter(f=>f.major).length,count)
  for(const f of list)assert.equal(f.duration,f.major?6.5:1.04)
 })
}
test('Pendulum batch carries only confirmed members',()=>{
 const e=[a,b].map(m=>({...m,kind:'pendulum'}))
 const clips=queue([...e,{...a,type:'negate-summon',card:3}],{tempo:'Full'},new Set())
 assert.deepEqual(clips[0].event.groupIds,[1,2]);assert.equal(clips.filter(c=>c.major).length,1)
 assert(!e[0].groupIds)
})
test('Reduced, competitive and skip controls',()=>{
 for(const opts of [{reduce:true},{tempo:'Competitive'}])assert.equal(queue([a],opts,new Set())[0].duration,.34)
 assert.equal(queue([a],{tempo:'Skip'},new Set()).length,0)
})
