import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const read=path=>import(pathToFileURL(resolve(path)))
const {env}=await read('qa/core-env.mjs')
const {session}=await read('dist/core/mr5-session.mjs')
const {presets}=await read('dist/core/registry.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {queue}=await read('dist/core/display.mjs')
const decks=Object.values(presets)
const report={log:[],failures:[],modes:['Full','Fast','Competitive','Skip']}
for(let idx=0;idx<decks.length;idx++)for(let level=0;level<4;level++){
 let game
 const seed=7230+idx*4+level,rival=(idx+level+1)%decks.length
 const seen=new Set(),tempo=report.modes[level]
 let events=0,step=0,last=0,cuts=0,maxQueue=0,latest=null,longest=0
 const mode=level===3?'training':'solo'
 try{
  game=session(env,seed,[decks[idx],decks[rival]],{mode,level,format:'community'})
  let v=game.next()
  for(let n=0;n<1800;n++){
   assert.equal(v.player,'y')
   assert(!v.players.a.hand&&!v.players.a.extra)
   for(const e of v.events){
    assert(e.eventId>last);last=e.eventId;events++
    for(const f of [e.before,e.frame].filter(Boolean)){
     assert(!f.actions&&!f.players.a.hand)
     for(const m of f.players.a.field)if(!m.face)assert(!m.key)
    }
   }
   const q=queue(v.events,{tempo,flash:.75},seen)
   maxQueue=Math.max(q.length,maxQueue)
   for(const fx of q)if(fx.major){assert.equal(fx.event.type,'summon');cuts++}
   if(tempo==='Skip')q.splice(0)
   if(v.result)break
   assert(v.actions.length)
   const a=pilot(v,(level+2)%4)
   if(mode==='training')assert(v.actions.some(x=>x.id===v.suggestion))
   latest=[v.request,a.label]
   const t=performance.now()
   v=game.next(a.id)
   longest=Math.max(longest,performance.now()-t);step++
  }
  assert(v.result,'budget')
  report.log.push({idx,rival,level,mode,tempo,seed,decisions:v.step,agentInputs:step,events,turn:v.turn,cuts,maxQueue,slowestLocalCallMs:longest,result:v.result})
  console.error(idx,level,step,v.result.reason)
 }catch(e){report.failures.push({idx,rival,level,seed,latest,detail:e.stack.slice(0,360)});console.error('Failed',idx,level,e.message)}
 finally{game?.close()}
}
console.log(JSON.stringify(report,null,1));if(report.failures.length)process.exitCode=1
