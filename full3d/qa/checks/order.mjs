import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const read=p=>import(pathToFileURL(resolve(p)))
const {env}=await read('qa/core-env.mjs')
const {engine}=await read('dist/core/ocg.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {presets}=await read('dist/core/registry.mjs')
const d=presets['Elfnote × Synchron']
for(const order of [[0,1,2],[2,1,0],[1,0,2],[0,2,1],[2,0,1],[1,2,0]]){
 const g=engine(env,2,[d,d])
 let wanted=[],activated=[],resolved=[],window=false
 try{
  for(let i=0;i<1800&&!g.result;i++){
   const v=g.view(g.current),opts=v.actions.filter(a=>a.verb==='Chain')
   if(!window&&opts.length===3&&opts.some(x=>x.label.includes('Jet Synchron'))){
    window=true
    wanted=order.map(i=>opts[i].code)
   }
   if(window){
    for(const e of v.events){
     if(e.type==='activate')activated.push(e.key)
     if(e.type==='resolve')resolved.push(e.key)
    }
    if(resolved.length>=3)break
   }
   const choice=opts.find(a=>a.code===wanted[activated.length])
   g.submit(g.current,(choice??pilot(v,2)).id)
  }
  assert.deepEqual([...wanted].sort((a,b)=>a-b),[9742784,56651978,68431965])
  assert.deepEqual(activated,wanted.map(code=>"ocg"+code))
  assert.deepEqual(resolved,[...activated].reverse())
  console.log(JSON.stringify({order,wanted,activated,resolved}))
 }finally{g.close()}
}
