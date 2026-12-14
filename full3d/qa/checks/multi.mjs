import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const read=p=>import(pathToFileURL(resolve(p)))
const {env}=await read('qa/core-env.mjs')
const {engine}=await read('dist/core/ocg.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {presets}=await read('dist/core/registry.mjs')
for(const [name,d] of Object.entries(presets)){
 const tally={name,multi:0,forced:0,sort:0,examples:[]}
 for(let seed=1;seed<=4;seed++){
  const g=engine(env,seed,[d,d])
  try{
   for(let n=0;n<1800&&!g.result;n++){
    const v=g.view(g.current)
    if(v.request==='SORT_CHAIN')tally.sort++
    const chain=v.actions.filter(a=>a.verb==='Chain')
    if(v.request==='SELECT_CHAIN'&&chain.length>1){
      tally.multi++
      if(!v.actions.some(a=>a.verb==='Pass'))tally.forced++
      if(tally.examples.length<4)tally.examples.push({seed,n,links:v.chain.length,options:chain.map(a=>a.label)})
      assert.equal(g.view(1-g.current).actions.length,0)
      assert.equal(new Set(chain.map(a=>a.id)).size,chain.length)
    }
    g.submit(g.current,pilot(v,2).id)
   }
   assert(g.result)
  }finally{g.close()}
 }
 console.log(JSON.stringify(tally))
}
