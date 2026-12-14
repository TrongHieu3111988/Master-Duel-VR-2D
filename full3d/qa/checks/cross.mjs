// Run from the repository with LUA_ROOT set to the pinned CardScripts directory.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const read=path=>import(pathToFileURL(resolve(path)))
const {env}=await read('qa/core-env.mjs')
const {engine}=await read('dist/core/ocg.mjs')
const {presets}=await read('dist/core/registry.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const pairs=Object.entries(presets),out={decks:Object.keys(presets),results:[],failed:[],counts:{},seen:{}}
const base=22001
for(const [a,[name,A]] of pairs.entries())for(const [b,[opp,B]] of pairs.entries()){
 if(a===b)continue
 const seed=base+a*pairs.length+b, levels=[(a+b)%4,(a*2+b+1)%4]
 let g,selected=[],peak=0,streak=0,turn=0,longest=0,multi=0,maximum=0,confirmed={},prev=0
 try{
  g=engine(env,seed,[A,B])
  for(let j=0;j<2600&&!g.result;j++){
   const p=g.current,v=g.view(p),s=g.publicField()
   assert.equal(s.hand.length,0)
   assert.equal(s.actions.length,0)
   assert.equal(g.actions(1-p).length,0)
   assert(!v.players[p?'y':'a'].hand)
   if(v.turn!==turn){turn=v.turn;streak=0}
   longest=Math.max(longest,++streak)
   let n=0
   for(const player of Object.values(s.players)){
    n+=player.field.length
    for(const c of [...player.field,...player.spells])if(c.face===false)assert(!c.key)
   }
   peak=Math.max(peak,n)
   multi=Math.max(multi,v.actions.length)
   const action=pilot(v,levels[p])
   assert(v.actions.some(a=>a.id===action.id))
   selected.push([v.request,action.label])
   g.submit(p,action.id)
   const u=g.publicField()
   for(const e of u.events){
    assert(e.eventId>prev);prev=e.eventId
    if(e.type==='summon'){
     const k=e.kind
     confirmed[k]=(confirmed[k]||0)+1
     if(['synchro','fusion','xyz','ritual','link'].includes(k))assert(e.materials.length)
     if(k==='pendulum')assert(e.scales.length===2)
    }
   }
   maximum=Math.max(maximum,u.chain.length)
  }
  assert(g.result,'decision budget')
  const d=g.diagnostics()
  assert(!d.counts.RETRY)
  for(const [key,n] of Object.entries(d.counts))out.counts[key]=(out.counts[key]||0)+n
  for(const [key,n] of Object.entries(confirmed))out.seen[key]=(out.seen[key]||0)+n
  out.results.push({a,b,seed,levels,decisions:d.step,turns:d.turn,result:g.result,peakField:peak,longestTurnDecisions:longest,mostOptions:multi,maxChain:maximum,confirmed})
  console.error(name,'vs',opp,d.step,g.result.reason)
 }catch(e){out.failed.push({a,b,seed,levels,message:e.message,trace:e.stack.slice(0,300),recent:selected.slice(-6)});console.error('Failed',seed,e.message)}
 finally{g?.close()}
}
console.log(JSON.stringify(out,null,1))
if(out.failed.length)process.exitCode=1
