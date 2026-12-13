import {env} from './core-env.mjs'
import {session} from '../dist/core/mr5-session.mjs'
import {decide} from '../dist/core/choices.mjs'
import {queue} from '../dist/core/display.mjs'
import assert from 'node:assert/strict'
const modes=['Full','Fast','Competitive','Skip']
const outcomes=[]
for(const tempo of modes){
 const game=session(env,1),seen=new Set(),events=[],ids=[]
 try{
  let v=game.next()
  for(let i=0;i<500;i++){
   const fx=queue(v.events,{tempo,flash:.8},seen)
   if(tempo==='Skip')fx.splice(0)
   for(const {frame,before,...e} of v.events){
    assert(!frame.players.a.hand)
    assert(!frame.actions)
    assert(!before?.actions)
    events.push(e)
   }
   if(v.result)break
   const a=decide(v.actions,v.step)
   ids.push(a.id);v=game.next(a.id)
  }
  assert(v.result)
  assert.equal(v.players.a.lp,0)
  assert(events.some(e=>e.type==='attack-impact'))
  assert(events.some(e=>e.key==='stardust'&&e.kind==='synchro'))
  outcomes.push({ids,events,result:v.result})
  assert.deepEqual(outcomes[0],outcomes.at(-1))
  console.log(tempo,v.result,ids.length,events.length)
 }finally{game.close()}
}
