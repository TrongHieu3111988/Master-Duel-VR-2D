import {authority} from '../dist/core/authority.mjs'
import {createLocalDuel} from '../dist/core/local-duel.mjs'
import {queue} from '../dist/core/display.mjs'
import {choose} from '../dist/core/brain.mjs'
import {matrix} from '../dist/compatibility.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const init={op:'start',deckY:'aurora',deckA:'shrine',viewer:'y',level:1,first:'y'}
const fresh=()=>authority(o=>createLocalDuel({...o,seed:49,testing:true}))
test('Shared device starts behind the handoff screen and withholds cards',()=>{
 const send=fresh(),r=send({...init,shared:true})
 assert(r.locked);assert.equal(r.view,null)
 assert.throws(()=>send({op:'reveal',version:0,seat:'a'}))
 const v=send({op:'reveal',version:0,seat:'y'}).view
 assert.equal(v.hand.length,5);assert.equal(v.players.a.hand,undefined)
})
test('A stale, forged or duplicate decision cannot advance play',()=>{
 const send=fresh(),r=send(init)
 const cmd={seat:'y',version:r.version,op:'choose',id:0}
 assert.throws(()=>send({...cmd,id:-1}));assert.throws(()=>send({...cmd,seat:'a'}));assert.throws(()=>send({...cmd,op:'think'}))
 assert.equal(send(cmd).version,1);assert.throws(()=>send(cmd))
})
test('AI prompt stays private, then hands the new projection back to the viewer',()=>{
 const send=fresh(),a=send({...init,first:'a'})
 assert.deepEqual(a.view.prompt.choices,[]);assert.equal(a.view.player,'y')
 const next=send({op:'think',version:a.version,seat:'y'})
 assert.equal(next.version,1);assert.equal(next.view.player,'y')
})
test('Modes, skip and reduced motion leave the event sequence and outcome identical across turns',()=>{
 function run(tempo,skip=false,reduce=false){
  const send=fresh(),seen=new Set,history=[]
  let r=send(init)
  while(true){
   const {view:v,seat,version,events}=r
   const list=queue(events,{tempo,reduce,once:true},seen)
   if(skip)list.length=0
   for(const f of list)f.progress=1
   history.push(...events)
   if(v.result){assert(v.turn>=3);assert(history.some(e=>e.type==='summon'&&e.key==='stardust'));return {history,result:v.result}}
   assert(version<1500)
   r=send({op:v.prompt.player===seat?'choose':'think',seat,version,id:v.prompt.player===seat?choose(v,2).id:null})
  }
 }
 const full=run('Full')
 for(const opt of [['Fast'],['Full',true],['Competitive'],['Full',false,true]])assert.deepEqual(run(...opt),full)
})
test('Only a successful summon may request a hero reveal',()=>{
 const events=[{type:'attempt',kind:'synchro',key:'stardust'},{type:'negate-summon',key:'stardust'}]
 assert(queue(events,{tempo:'Full'},new Set).every(f=>!f.major))
})
test('Compatibility rows have unique local identifiers and no false certification',()=>{
 const rows=matrix();assert.equal(new Set(rows.map(x=>x.key)).size,rows.length);assert(rows.every(r=>r.masterDuel==='Unverified'))
})
