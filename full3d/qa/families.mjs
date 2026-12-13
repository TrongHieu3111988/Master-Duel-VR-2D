import {env} from './core-env.mjs'
import {engine} from '../dist/core/ocg.mjs'
import {presets} from '../dist/core/registry.mjs'
import {pilot} from '../dist/core/pilot.mjs'
import assert from 'node:assert/strict'
const runs=+process.argv[2]||4,failures=[],log=[],hits={},counts={},scripts=new Set(),loaded=new Set()
for(const [idx,[name,d]] of Object.entries(presets).entries()){
 if(process.argv[3]&&idx!==Number(process.argv[3]))continue
 for(let seed=1;seed<=runs;seed++){
 let g,recent=[],summons=[],level=(seed+1)%4
 try{
 g=engine(env,seed,[d,d])
 for(let i=0;i<2600&&!g.result;i++){
  const v=g.view(g.current)
  assert(!v.players[v.player==='a'?'y':'a'].hand)
  for(const s of Object.values(v.players))assert(s.field.every(m=>m.face||!m.key))
  const a=pilot(v,level)
  recent.push([v.request,a.label])
  g.submit(g.current,a.id)
  for(const e of g.publicField().events)if(e.type==='summon'){
   summons.push(e.kind)
   if(!hits[e.kind]||e.key==='stardust'&&!hits.stardust)hits[e.key==='stardust'?'stardust':e.kind]={idx,seed,level,i,e}
  }
 }
 assert(g.result,'budget')
 const diag=g.diagnostics()
 for(const k in diag.counts)counts[k]=(counts[k]||0)+diag.counts[k]
 diag.scripts.forEach(s=>scripts.add(s))
 diag.loaded?.forEach(s=>loaded.add(s))
 log.push({idx,seed,level,decisions:diag.step,turns:diag.turn,result:g.result,summons})
 console.error(name,seed,diag.step,[...new Set(summons)].join(' '))
 }catch(e){failures.push([idx,seed,e.message.slice(0,200),recent.slice(-5)]);console.error(JSON.stringify(failures.at(-1)))}
 finally{g?.close()}
 }
}
console.log(JSON.stringify({log,hits,failures,counts,loaded:[...loaded],scripts:[...scripts]},null,1))
if(failures.length)process.exitCode=1
