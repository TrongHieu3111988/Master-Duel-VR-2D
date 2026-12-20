// Run in the private project root. Set LUA_ROOT to the pinned revision and OUT to an empty private directory.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const read=p=>import(pathToFileURL(resolve(p)))
const {env}=await read('qa/core-env.mjs')
const {engine}=await read('dist/core/ocg.mjs')
const {presets}=await read('dist/core/registry.mjs')
const {pilot}=await read('dist/core/pilot.mjs')
const {queue}=await read('dist/core/display.mjs')
const decks=Object.values(presets)
const samples=new Map()
const run=(seed,a,b,levels)=>{
 const g=engine(env,seed,[decks[a],decks[b]])
 const turns=new Map()
 let multi=null,peak=null,lastTime=0
 try{
 for(let step=1;step<=2600&&!g.result;step++){
  const p=g.current,viewer=g.view(p),before=g.view(0)
  // Stress only. Prefer the largest legal selection provided by Core in the Pendulum pair.
  const offered=a===4?viewer.actions:[]
  const extra=offered.filter(x=>x.verb==='Choose'&&x.label.includes(' + ')).sort((x,y)=>y.label.split(' + ').length-x.label.split(' + ').length)[0]
  const keep=offered.some(x=>x.verb==='Finish')&&offered.find(x=>x.verb==='Select')
  const act=extra||keep||pilot(viewer,levels[p])
  assert(viewer.actions.some(x=>x.id===act.id))
  const start=performance.now()
  g.submit(p,act.id)
  const view=g.view(0),elapsed=performance.now()-start
  assert(!view.players.a.hand);assert(!g.publicField().hand.length)
  const count=Object.values(view.players).reduce((n,f)=>n+f.field.length,0)
  const fxs=queue(view.events,{tempo:'Full',flash:.75},new Set())
  const z={mode:'duel',view,before,fx:null,angle:'A',speed:161,step,seed,distance:131,elapsed,count}
  if(!samples.has(count))samples.set(count,z)
  for(const v of [view,before]){delete v.actions;delete v.request;delete v.events}
  if(!turns.has(viewer.turn))turns.set(viewer.turn,[])
  turns.get(viewer.turn).push(z)
  if(!peak||z.count>peak.count)peak=z
  const fx=fxs.find(({event:e})=>e.type==='summon'&&e.kind==='pendulum'&&e.group?.length>1)
  if(fx&&!multi)multi={...z,fx,angle:fx.event.player==='a'?'B':'A'}
 }
 assert(g.result&&!g.diagnostics().counts.RETRY)
 return {longest:[...turns.values()].sort((x,y)=>y.length-x.length)[0],peak,multi,result:g.result}
 }finally{g.close()}
}
const {longest,peak,result}=run(22003,0,2,[2,3])
assert.equal(longest.length,124)
assert.equal(peak.count,7)
let multi
for(let seed=1;seed<=35&&!multi;seed++)multi=run(seed,4,4,[2,2]).multi
console.log({longest:longest.length,peak:peak.count,multi:multi?.fx.event,seed:multi?.seed,result})
if(!multi)throw Error("No multiple event")
import {canvas,model} from './head.mjs'
import {scene} from '../dist/world/scene.mjs'
import {requestArt} from '../dist/world/artwork.mjs'
import {overlap,reference} from '../dist/world/framing26.mjs'
const out=process.env.OUT
fs.mkdirSync(out,{recursive:true})
const results=[]
for(const [w,h] of [[1280,720],[916,412],[1024,768]]){
 const c=canvas(w,h),s=scene(c,w,h,{capture:true,cut:true,low:w<960},model)
 await s.ready
 const tally={}
 for(const count of [0,1,3,5,7])for(const angle of ['A','B']){
  const state=count?samples.get(count):{speed:161,mode:'duel',distance:131}
  if(!state)continue
  if(count)await Promise.all(Object.values(state.view.players).flatMap(f=>f.field).filter(m=>m.face&&m.key).map(m=>requestArt(m.key,w<960)))
  const draw=()=>s.render(1/30,{...state,angle,previewTime:1.8,distance:131})
  draw();await s.flush()
  for(const k in tally)delete tally[k]
  s.root.traverse(o=>{
   if(!o.geometry||o.userData.audit)return
   o.userData.audit=true
   let group='environment'
   for(let node=o;node;node=node.parent){
    if(node===s.stage&&group==='environment')group='projection'
    if(Object.values(s.riders).some(b=>node===b.body))group=o.isSkinnedMesh?'skin':'vehicleAndAttachments'
   }
   const old=o.onBeforeRender
   o.onBeforeRender=function(...args){
    old.apply(this,args)
    const a=tally[group]??={calls:0,tris:0}
    a.calls++
    const g=o.geometry
    if(o.isMesh)a.tris+=(args[5]?.count??g.index?.count??g.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3
   }
  })
  draw();await s.flush()
  const {boxes,vanish,road}=s.composition('y',angle)
  const units=Object.keys(boxes).filter(k=>k.startsWith('unit'))
  const bounds={...boxes,actions:[w<960?.753:.79,h<580?.21:.19,.99,.74],info:reference[angle].info,hand:[0,.77,1,1],top:[0,0,1,.12]}
  const hits={}
  for(const k of ['face','otherFace','bike','rider','otherBike','opponent',...units]){
   for(const name of ['actions','info','hand','top',...units]){
    if(k===name)continue
    const a=bounds[k],pct=100*overlap(a,bounds[name])/((a[2]-a[0])*(a[3]-a[1]))
    if(pct>.001)hits[k+'-'+name]=pct
   }
  }
  const f=Object.fromEntries(Object.entries(boxes).filter(([k])=>/face/i.test(k)))
  assert(Object.values(f).flat().every(Number.isFinite))
  results.push({w,h,count,angle,boxes,vanish,road,hits,tally:structuredClone(tally),calls:s.renderer.info.render.calls,tris:s.renderer.info.render.triangles})
  console.log(w,count,angle,units.length,JSON.stringify(hits,(_,v)=>typeof v==='number'?+v.toFixed(1):v))
  if(count===7||!count)fs.writeFileSync(out+'/'+w+'-'+count+angle+'.jpg',c.capture().toBuffer('image/jpeg',94))
 }
}
fs.writeFileSync(out+'/audit.json',JSON.stringify({reference,results},(_,v)=>typeof v==='number'?+v.toFixed(5):v,1))
