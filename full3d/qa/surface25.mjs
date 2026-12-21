// Evaluate deformed skin in bike-local coordinates against the two grip
// cylinders and footpeg shafts. This is a vertex sample, not a pressure model.
import {model} from './head.mjs'
import {V,group} from '../dist/world/parts.mjs'
import {rig,footpeg,gripZ} from '../dist/world/rider.mjs'
import {keyPose} from '../dist/world/acting.mjs'
import assert from 'node:assert/strict'
for(const id of ['y','a']){
 const m=await model('models/'+(id==='a'?'yuji-rider':'Yukira_v8')+'.glb'),mount=group(null),move=rig(m,id,mount)
 const clusters={}
 for(const side of ['Left','Right'])for(const end of ['Hand','Foot']){
  const key=side+end,points=[]
  clusters[key]=points
  m.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const {skinIndex,skinWeight}=o.geometry.attributes
   const use=o.skeleton.bones.map(b=>b.name.startsWith('Character1_'+key))
   for(let i=0;i<skinIndex.count;i++){
    if(use[skinIndex.getX(i)]&&skinWeight.getX(i)>.35)points.push([o,i])
   }
  })
  assert(points.length>10)
 }
 const p=V()
 for(const action of ['ride','corner','activate','synchro','attack','brake']){
  const stats={}
  for(let i=0;i<=20;i++){
   const t=i*.15,u=i/20,bank=action==='corner'?.35*Math.cos(u*2*Math.PI):0,g=['ride','corner','brake'].includes(action)?0:Math.sin(u*Math.PI)
   const k=keyPose(action,u,g,t,42,bank,id)
   move(t,g,bank,action,u,42,true);mount.updateMatrixWorld(true)
   for(const [key,points] of Object.entries(clusters)){
    const sign=key.startsWith('Left')?1:-1,hand=key.endsWith('Hand')
    if(hand&&k.stretch&&k.side===sign)continue
    let near=Infinity,inside=0,deep=0,count=0
    for(const [o,j] of points){
     o.getVertexPosition(j,p).applyMatrix4(o.matrixWorld)
     const x=sign*p.x
     if(x<(hand?.218:.185)||x>(hand?.37:.312))continue
     const gap=1000*Math.hypot(p.y-(hand?1.019:footpeg(id)[0]),p.z-(hand?gripZ:footpeg(id)[1]))-(hand?(id==='a'?18:26):16)
     near=Math.min(Math.abs(gap),near)
     if(gap<0)inside++
     if(gap<-5)deep++
     count++
    }
    assert(Number.isFinite(near))
    const a=stats[key]??={worstNearestMm:0,maxInside:0,maxBeyond5mm:0,samples:0}
    a.worstNearestMm=Math.max(a.worstNearestMm,+near.toFixed(2));a.maxInside=Math.max(a.maxInside,inside);a.maxBeyond5mm=Math.max(a.maxBeyond5mm,deep);a.samples++
   }
  }
  console.log(JSON.stringify({id,action,stats}))
 }
}
