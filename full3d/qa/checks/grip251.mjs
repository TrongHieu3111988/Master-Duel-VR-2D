// Exact minimum distance in the shaft's YZ cross-section after clipping
// each posed triangle against the end planes of the grip or peg.
import {model} from '../head.mjs'
import {V,group} from '../../dist/world/parts.mjs'
import {rig,footpeg} from '../../dist/world/rider.mjs'
import {keyPose} from '../../dist/world/acting.mjs'
import assert from 'node:assert/strict'
function clip(poly,x,d){
 const out=[]
 let a=poly.at(-1)
 for(const b of poly){
  const ina=d*(a.x-x)>=0,inb=d*(b.x-x)>=0
  if(ina!==inb)out.push(a.clone().lerp(b,(x-a.x)/(b.x-a.x)))
  if(inb)out.push(b)
  a=b
 }
 return out
}
function radius(poly){
 let best=Infinity,inside=false,a=poly.at(-1)
 for(const b of poly){
  const dy=b.y-a.y,dz=b.z-a.z
  const u=Math.min(1,Math.max(0,-(a.y*dy+a.z*dz)/(dy*dy+dz*dz||1)))
  best=Math.min(best,Math.hypot(a.y+dy*u,a.z+dz*u))
  if((a.z>0)!==(b.z>0)&&a.y-dy*a.z/dz>0)inside=!inside
  a=b
 }
 return inside?0:best
}
assert.equal(radius([V(0,1,1),V(0,-1,1),V(0,0,-1)]),0)
assert.equal(radius([V(0,.1,1),V(0,.1,-1),V(0,1,0)]),.1)
for(const id of ['y','a']){
 const m=await model('models/'+(id==='a'?'yuji-rider':'Yukira_v8')+'.glb'),mount=group(null),move=rig(m,id,mount)
 for(const sign of [1,-1])for(const hand of [true,false]){
  const key=(sign>0?'Left':'Right')+(hand?'Hand':'Foot')
  const groups=[]
  m.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const {skinIndex,skinWeight}=o.geometry.attributes
   const joint=o.skeleton.bones.map(b=>b.name.startsWith('Character1_'+key))
   if(!joint.some(Boolean))return
   const indices=o.geometry.index?.array||Array.from({length:skinIndex.count},(_,i)=>i)
   const triangles=[],vertices=new Map()
   for(let i=0;i<indices.length;i+=3){
    const tri=[indices[i],indices[i+1],indices[i+2]]
    if(!tri.some(j=>joint[skinIndex.getX(j)]&&skinWeight.getX(j)>.35))continue
    for(const j of tri)if(!vertices.has(j))vertices.set(j,V())
    triangles.push(tri.map(j=>vertices.get(j)))
   }
   groups.push({o,triangles,vertices})
  })
  const r=hand?id==='a'?18:26:16
  let min=Infinity,max=-Infinity,samples=0
  for(const action of ['ride','corner','activate','synchro','attack','brake']){
   for(let i=0;i<=20;i++){
    const t=i*.15,u=i/20,bank=action==='corner'?.35*Math.cos(u*2*Math.PI):0,g=['ride','corner','brake'].includes(action)?0:Math.sin(u*Math.PI)
    const k=keyPose(action,u,g,t,42,bank,id)
    if(hand&&k.stretch&&k.side===sign)continue
    move(t,g,bank,action,u,42,true);mount.updateMatrixWorld(true)
    let gap=Infinity
    for(const {o,triangles,vertices} of groups){
     for(const [j,p] of vertices){
      o.getVertexPosition(j,p).applyMatrix4(o.matrixWorld)
      p.set(sign*p.x,p.y-(hand?1.019:footpeg(id)[0]),p.z-(hand?.26:footpeg(id)[1]))
     }
     for(const tri of triangles){
      const poly=clip(clip(tri,hand?.218:.185,1),hand?.37:.312,-1)
      if(poly.length)gap=Math.min(gap,radius(poly)*1000-r)
     }
    }
    assert(Number.isFinite(gap))
    min=Math.min(min,gap);max=Math.max(max,gap);samples++
   }
  }
  console.log(JSON.stringify({id,key,samples,minMm:min,maxMm:max}))
  assert(min>=0&&max<.75,'contact outside cylinder clearance')
 }
}
