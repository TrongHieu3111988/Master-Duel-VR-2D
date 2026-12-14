import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const read=p=>import(pathToFileURL(resolve(p)))
const {env}=await read('qa/core-env.mjs')
const {session}=await read('dist/core/mr5-session.mjs')
const {presets}=await read('dist/core/registry.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {queue}=await read('dist/core/display.mjs')
const decks=Object.values(presets)
const results=[]
for(let i=0;i<decks.length;i++){
 const seed=8100+i
 const vs=(i+1)%decks.length
 let first
 for(const tempo of ['Full','Fast','Competitive','Skip']){
  const game=session(env,seed,[decks[i],decks[vs]],{mode:'local',format:'community'})
  let handoffs=0,steps=0,events=0,clips=0,seat='y',previous=null
  const digest=createHash('sha256'),seen=new Set()
  try{
   let v=game.next()
   while(steps<2000){
    if(v.handoff){
     assert.deepEqual(Object.keys(v),['handoff'])
     assert.notEqual(v.handoff,seat)
     seat=v.handoff;handoffs++
     assert.throws(()=>game.next(previous),/locked/)
     v=game.reveal()
    }
    assert.throws(()=>game.reveal(),/No pending/)
    assert.equal(v.player,seat)
    assert.equal(v.hand.length,v.players[seat].handCount)
    for(const e of v.events){
     events++
     for(const f of [e.frame,e.before].filter(Boolean)){
      assert(!f.actions&&!f.request&&!f.hand.length)
      for(const p of Object.values(f.players)){
       assert(!p.hand&&!p.extra)
       for(const m of p.field)if(!m.face)assert(!m.key&&!m.materials)
      }
     }
    }
    digest.update(JSON.stringify(v))
    const q=queue(v.events,{tempo,flash:0.5},seen)
    if(tempo==='Skip')q.splice(0)
    for(const f of q)if(f.major)assert.equal(f.event.type,'summon')
    clips+=q.length
    if(v.result)break
    const id=pilot(v,seat==='a'?2:3).id
    assert(v.actions.some(a=>a.id===id))
    if(previous)assert.throws(()=>game.next(previous),/stale/)
    v=game.next(id); previous=id;steps++
   }
   assert(v.result&&handoffs)
   const hash=digest.digest('hex')
   first??=hash
   assert.equal(hash,first)
   results.push({seed,i,vs,tempo,handoffs,steps,events,clips,hash,result:v.result})
   console.error(seed,tempo,steps,handoffs)
  } finally{game.close()}
 }
}
console.log(JSON.stringify(results,null,1))
