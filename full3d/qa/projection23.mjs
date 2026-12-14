import './head.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {formation,profile,manager} from '../dist/world/holo.mjs'
import {record,requestArt,entity} from '../dist/world/artwork.mjs'
import {T,group} from '../dist/world/parts.mjs'
const art={key:'stardust',face:true,id:18,controller:'y',zone:'M3'}
const missing={...art,key:'ocg73218792',id:19,zone:'M2'}
test('A failed decode returns a Tier C indicator and allows subsequent retry',async()=>{
 const load=globalThis.loadArtImage
 let count=0
 try{
  globalThis.loadArtImage=async()=>{count++;throw Error('simulated image failure')}
  const f=await entity(art).ready
  assert(!f.loaded);assert.equal(count,1);assert(f.plane.material.map.image)
  f.dispose()
 }finally{globalThis.loadArtImage=load}
 assert(await requestArt(art.key))
})
test('A hidden card never fetches any art or emission mask',async()=>{
 const load=globalThis.loadArtImage
 let requests=0
 try{
  globalThis.loadArtImage=async()=>{requests++;throw Error('unexpected hidden request')}
  const h=await entity({...art,key:'ocg77075360',face:false,materials:['a']}).ready
  assert.equal(requests,0);assert.equal(h.rec.key,null);assert.equal(h.root.children.length,1)
  h.dispose()
 }finally{globalThis.loadArtImage=load}
})
test('Mixed formations reserve space for the image and maintain the projected head gutter',()=>{
 const units=[missing,missing,art,missing],initial=structuredClone(units)
 for(const anchor of [.24,.51,-.23,-.5]){
  const cells=formation(units,anchor<0,anchor)
  assert(cells[2].w>.5)
  for(const i of [0,1,3])assert(Math.abs(cells[i].x-anchor)>cells[i].w/2+.08)
 }
 assert.deepEqual(units,initial)
 assert.equal(profile(art.key),'dragon');assert.equal(profile(missing.key),'marker')
})
test('The recovered map produces one projector and one image even after cache hits',async()=>{
 const h=await entity(art).ready
 assert(h.loaded)
 assert.equal(h.root.children.length,2)
 h.update(3,.5,1,{reduce:true})
 assert.equal(h.plane.material.userData.prism.clock.value,0)
 h.dispose()
})
test('Repeated slot invalidation cannot leave a stale projected monster',()=>{
 const stage=group(),camera=new T.PerspectiveCamera(37,16/9,.05,100)
 const draw=manager(stage,{reduce:true}),view={players:{y:{field:[art,missing]},a:{field:[]}}}
 camera.updateMatrixWorld()
 draw(1,view,null,0,'y',camera)
 assert.equal(stage.children.length,3)
 view.players.y.field.pop()
 draw(2,view,null,0,'y',camera)
 assert.equal(stage.children.length,2)
 view.players.y.field.length=0
 draw(3,view,null,0,'y',camera)
 assert.equal(stage.children.length,1)
 draw.dispose()
 assert.equal(stage.children.length,0)
})
