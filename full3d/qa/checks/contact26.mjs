// Bike-local skinned triangle tests independent of the IK effector checks.
// Clip the testing volume to the physical extent of each part. Distances to
// the ellipsoid are radial bounds in mm scaled by its shortest semiaxis.
import {model} from '../head.mjs'
import {V,T,group} from '../../dist/world/parts.mjs'
import {rig,footpeg} from '../../dist/world/rider.mjs'
import {keyPose} from '../../dist/world/acting.mjs'
import assert from 'node:assert/strict'
function cut(poly,x,d){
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
function poseSet(model,re){
 const meshes=[]
 model.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const {skinIndex,skinWeight}=o.geometry.attributes
  const use=o.skeleton.bones.map(b=>re.test(b.name))
  if(!use.some(Boolean))return
  const idx=o.geometry.index?.array||Array.from({length:skinIndex.count},(_,i)=>i)
  const tris=[],vertices=new Map()
  for(let i=0;i<idx.length;i+=3){
   const tri=[idx[i],idx[i+1],idx[i+2]]
   if(!tri.some(j=>use[skinIndex.getX(j)]&&skinWeight.getX(j)>.35))continue
   for(const j of tri)if(!vertices.has(j))vertices.set(j,V())
   tris.push(tri.map(j=>vertices.get(j)))
  }
  if(tris.length)meshes.push({o,vertices,tris})
 })
 assert(meshes.length)
 return (sign,origin,radius,span)=>{
  let minimum=Infinity
  const q=V(),tri=new T.Triangle(),zero=V()
  for(const {o,vertices,tris} of meshes){
   for(const [j,v] of vertices){
    o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld)
    v.x*=sign
    v.sub(origin).divide(radius)
   }
   for(const t of tris){
    if(span&&t.every(v=>v.x<span[0])||span&&t.every(v=>v.x>span[1]))continue
    const poly=span?cut(cut(t,span[0],1),span[1],-1):t
    if(poly.length<3)continue
    for(let i=2;i<poly.length;i++){
     tri.a.copy(poly[0]);tri.b.copy(poly[i-1]);tri.c.copy(poly[i])
     if(span)tri.a.x=tri.b.x=tri.c.x=0
     if(tri.getArea()>1e-11)minimum=Math.min(minimum,tri.closestPointToPoint(zero,q).length())
     for(const edge of [[tri.a,tri.b],[tri.b,tri.c],[tri.c,tri.a]]){
      const dir=q.subVectors(edge[1],edge[0])
      const u=T.MathUtils.clamp(-edge[0].dot(dir)/(dir.lengthSq()||1),0,1)
      minimum=Math.min(minimum,q.multiplyScalar(u).add(edge[0]).length())
     }
    }
   }
  }
  return Number.isFinite(minimum)?(minimum-1)*1000*Math.min(...radius.toArray()):null
 }
}
for(const id of ['y','a']){
 const m=await model('models/'+(id==='a'?'yuji-rider':'Yukira_v8')+'.glb'),mount=group(null),move=rig(m,id,mount)
 const seat=poseSet(m,/Character1_(Hips|LeftUpLeg|RightUpLeg)/)
 const parts=[1,-1].map(sign=>{
  const side=sign===1?'Left':'Right',hand=poseSet(m,new RegExp('Character1_'+side+'Hand')),foot=poseSet(m,new RegExp('Character1_'+side+'(Foot|Toe)'))
  const get=k=>m.getObjectByName('Character1_'+side+k).getWorldPosition(V())
  return {sign,side,hand,foot,get}
 })
 const stats={}
 function add(k,x){
  const row=stats[k]??={n:0,min:Infinity,max:-Infinity}
  if(x===null)return
  assert(Number.isFinite(x))
  row.n++;row.min=Math.min(row.min,x);row.max=Math.max(row.max,x)
 }
 const N=Number(process.argv[2]||12)
 for(const action of ['ride','corner','activate','synchro','attack','negate','ritual','damage','fusion','pendulum','link','xyz','victory','defeat']){
  for(let j=0;j<=N;j++){
   const p=j/N,t=3*p,lean=action==='corner'?.35*Math.cos(2*Math.PI*p):0,g=['ride','corner'].includes(action)?0:Math.sin(Math.PI*p)
   const s=keyPose(action,p,g,t,42,lean,id)
   move(t,g,lean,action,p,42,true);mount.updateMatrixWorld(true)
   add('seatBound',seat(1,V(0,id==='y'?.689:.6905,-.22),V(.164,.048,.29)))
   for(const {sign,side,hand,foot,get} of parts){
    const held=!(s.stretch&&sign===s.side)
    const w=get('Hand'),a=w.clone().sub(get('ForeArm')),b=get('HandMiddle1').sub(w)
    add(held?'gripAngle':'gestureAngle',a.angleTo(b)*180/Math.PI)
    add('cap',hand(sign,V(0,1.019,.26),V(1,...Array(2).fill(.031*(id==="a"?.78:1))),[.37,.387]))
    add('collar',hand(sign,V(0,1.019,.26),V(1,.036,.036),[.194,.218]))
    add('pegEnd',foot(sign,V(0,...footpeg(id)),V(1,.0138,.0138),[.312,.32]))
   }
  }
 }
 console.log(JSON.stringify({id,stats}))
}
