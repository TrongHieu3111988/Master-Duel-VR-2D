import {visibility} from "./visibility27.mjs"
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
const samples=new Map();let activation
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
  if(!activation&&fxs.some(x=>x.event.type==="activate"))activation={...z,fx:fxs.find(x=>x.event.type==="activate")}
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
const prior=process.env.REFERENCE?JSON.parse(fs.readFileSync(process.env.REFERENCE)).results:null
fs.mkdirSync(out,{recursive:true})
import {observe} from '../dist/core/observe.mjs'
import {measure,project} from '../dist/world/framing26.mjs'
import {V} from '../dist/world/parts.mjs'
import {createCanvas} from '@napi-rs/canvas'
const events={activation,synchro:observe(env,'stardust','Full',5),attack:observe(env,'attack'),turn:observe(env,'turn')}
const results=[],masks=new WeakMap(),worst={}
function mask(img){
 if(masks.has(img))return masks.get(img)
 const g=createCanvas(48,24).getContext('2d'),points=[]
 g.drawImage(img,0,0,48,24)
 const data=g.getImageData(0,0,48,24).data
 for(let i=0;i<48*24;i++)if(data[4*i+3]>50)points.push([((i%48)+.5)/48-.5,.5-(Math.floor(i/48)+.5)/24])
 masks.set(img,points);return points
}
const inside=([x,y],r)=>r&&x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]
for(const [w,h] of [[1280,720],[916,412],[1024,768]]){
 const c=canvas(w,h),settings={capture:true,cut:true,low:w<960,optics:'Off'}
 const s=scene(c,w,h,settings,model)
 await s.ready
 const draw=s.renderer.render.bind(s.renderer)
 const ids=visibility(s,draw,w,h)
 // Advance live pose, camera, visibility and projection. Rasterize only worst samples.
 s.renderer.render=()=>{}
 const routes={}
 for(let d=100;d<s.road.len-75;d+=3){
  const a=s.road.frame(d),b=s.road.frame(d+32)
  const bend=b.Z.dot(a.X),curv=Math.max(Math.abs(bend),Math.abs(s.road.frame(d-32).Z.dot(a.X)))
  for(const [key,delta] of Object.entries({straight:curv,left:Math.abs(bend+.27),right:Math.abs(bend-.27)}))if(!routes[key]||delta<routes[key].delta)routes[key]={d,delta}
 }
 async function run(angle,occ,key,z,d,n){
  await Promise.all(Object.values(z.view?.players||{}).flatMap(f=>f.field).filter(m=>m.face&&m.key).map(m=>requestArt(m.key,w<960)))
  settings.cut=true
  const start={...z,angle,distance:d,speed:125}
  s.render(.033,start);await s.flush()
  settings.cut=false
  for(let i=0;i<n;i++){
   const p=i/(n-1),speed=115+76*Math.sin(p*Math.PI)
   d+=speed/108
   const state={...start,angle:key==='switch'&&i>0?(angle==='A'?'B':'A'):angle,distance:d,speed,accelerating:p<.45,braking:p>.6,fx:z.fx?{...z.fx,progress:p}:null}
   s.render(1/30,state)
   s.root.updateMatrixWorld(true) // Also refresh the SkinnedMesh inverse bind (normally done by renderer.render).
   const {boxes,vanish}=measure(s.camera,s.riders,'y',state.angle,s.stage,12)
   const row={w,h,angle,occ,key,i,d,vanish,visible:0,collapsed:0,face:0,labelBike:0,labelLabel:0,shoulder:0,artBike:0,art:0,labels:0,indicators:0,projection:0}
   const labels=[]
   for(const obj of s.stage.children.filter(o=>o.userData?.owner)){
    if(!obj.visible){row.collapsed++;continue}
    row.visible++
    const plane=obj.children[0],art=!!plane.material.userData.prism.isArt.value
    row[art?'art':'labels']++
    for(const child of obj.children.slice(1))if(child.visible)row[child.material.isShaderMaterial?'projection':'indicators']++
    const alpha=mask(plane.material.map.image)
    const pts=alpha.map(([x,y])=>project(plane.localToWorld(V(x,y,0)),s.camera))
    const area=pts.length||1
    const coverage=(a,b)=>pts.filter(pt=>inside(pt,boxes[a])||inside(pt,boxes[b])).length/area
    row.face=Math.max(row.face,coverage('face','otherFace'))
    row.shoulder=Math.max(row.shoulder,coverage('rider','opponent'))
    const k=art?'artBike':'labelBike'
    row[k]=Math.max(row[k],coverage('bike','otherBike'))
    if(!art){
     const rect=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))]
     if(rect){if(labels.some(r=>overlap(r,rect)>0))row.labelLabel++;labels.push(rect)}
    }
   }
   if(row.artBike||row.art&&i===9||prior?.[results.length]?.idBuffer) row.idBuffer=ids.check()
   const metric=row.face*1e4+row.labelLabel*1e3+row.labelBike*100+row.artBike+row.shoulder*.1+row.collapsed*.001
   const id=w+'-'+angle+'-'+(z.fx?key:key==='switch'?'switch':'road')
   if(!(id in worst)||metric>worst[id].metric){
    worst[id]={metric,...row}
    draw(s.root,s.camera)
    fs.writeFileSync(out+'/'+id+'.jpg',c.capture().toBuffer('image/jpeg',90))
   }
   results.push(row)
  }
 }
 for(const a of ['A','B']){
  for(const n of [0,1,3,5,7]){
   const z=n?samples.get(n):{mode:'duel'}
   for(const [k,r] of Object.entries(routes))await run(a,n,k,z,r.d,16)
   await run(a,n,'switch',z,131,46)
  }
  for(const [k,z] of Object.entries(events))await run(a,'event',k,z,131,k==='synchro'?65:22)
 }
 console.log(w,results.length,c.getContext().getError())
 ids.dispose();s.dispose()
}
fs.writeFileSync(out+'/motion.json',JSON.stringify({results,worst},(_,v)=>typeof v==='number'?+v.toFixed(6):v))
