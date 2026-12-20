// Measured in the owner's 830 x 467 review proxies. [left, top, right, bottom] in viewport units.
// Face incl. hair, motorcycle incl. wheels but not trails. Foreground rider includes the legs.
import {V,T} from './parts.mjs'
export const reference={
 A:{reveal:[.39,.23,.61,.66],rider:[.319,.222,.512,.576],bike:[.282,.376,.503,.723],opponent:[.658,.289,.716,.445],otherBike:[.633,.344,.711,.494],art:[.258,.074,.588,.393],opposingArt:[.686,.203,.795,.383],horizon:.361,vanishing:[.787,.361],info:[.007,.127,.183,.717],log:[.815,.126,.993,.67],hand:[0,.71,1,.946]},
 B:{reveal:[.39,.23,.61,.66],rider:[.523,.245,.72,.622],bike:[.506,.382,.812,.789],opponent:[.313,.296,.366,.429],otherBike:[.31,.36,.369,.47],art:[.197,.14,.378,.382],opposingArt:[.681,.117,.811,.389],horizon:.368,vanishing:[.491,.368],info:[.007,.168,.195,.73],log:[.814,.17,.994,.73],hand:[0,.735,1,1]}
}
// Aim in the route frame rather than scaling the meshes. Lateral drift is less than a lane, with longitudinal clearance throughout.
export function tracking(C,L,b,gap,aspect,params={}){
 const k=T.MathUtils.clamp((1.73-aspect)/.46,0,1)
 const pull=params.range??1,shift=params.track??0
 const solve=(rear)=>{
  const yaw=(rear?.443:.521)-k*.09
  const d=(rear?5.32:5.02)*pull*(1+.135*k)
  const sign=rear?-1:1,x=rear?-.17:-.21,z=rear?-gap:0
  const f=rear?33:36,half=Math.tan(f*Math.PI/360)
  const az=yaw-Math.atan(half*aspect*(rear?.213:.224))
  const eye=V(x+d*Math.sin(yaw), (rear?1.046:1.055)+(params.rise||0),z+sign*d*Math.cos(yaw))
  const target=eye.clone().add(V(-d*Math.sin(az),-d*half*(rear?.235:.285),-sign*d*Math.cos(az)))
  target.x+=shift
  return {eye,target,f}
 }
 const a=solve(false),z=solve(true)
 C.copy(a.eye).lerp(z.eye,b);L.copy(a.target).lerp(z.target,b)
 const bridge=Math.sin(Math.PI*b)
 C.x+=bridge*4.8;C.y+=bridge*2.15
 return (params.fov||T.MathUtils.lerp(a.f,z.f,b))+Math.max(0,1.31-aspect)*23
}

export const project=(v,cam)=>{const p=v.project(cam);return [(.5+.5*p.x),(.5-.5*p.y)]}
export function extend(r,[x,y]){r[0]=Math.min(x,r[0]);r[1]=Math.min(y,r[1]);r[2]=Math.max(x,r[2]);r[3]=Math.max(y,r[3])}
export function overlap(a,b){
 return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
}
// Precise projection of the animated vertices, for QA only. Exclude glow sprites, contact decals and trails.
export function measure(camera,riders,lead,angle,stage,stride=1){
 const boxes={},rev=angle==='B',include=()=>[Infinity,Infinity,-Infinity,-Infinity]
 stage.updateWorldMatrix(true,true)
 for(const [id,r] of Object.entries(riders)){
  const fg=(id===lead)!==rev
  const body=boxes[fg?'rider':'opponent']=include(),vehicle=boxes[fg?'bike':'otherBike']=include(),face=boxes[fg?'face':'otherFace']=include()
  const p=V(),vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  r.body.traverseVisible(o=>{
   if(!o.isMesh||o.isSprite||o.material?.transparent&&!o.isSkinnedMesh)return
   const human=o.isSkinnedMesh||!!o.parent?.isBone||o.getObjectByName('Character1_Hips')
   const head=/head_Def|Face_DEF|eye_def|EYE_DEF|Face_Def|head_def/i.test(o.name)
   const m=new T.Matrix4().multiplyMatrices(vp,o.matrixWorld)
   for(let i=0;i<o.geometry.attributes.position.count;i+=head?1:stride){
    o.getVertexPosition(i,p).applyMatrix4(m)
    const q=[.5+.5*p.x,.5-.5*p.y]
    extend(human?body:vehicle,q)
    if(head)extend(face,q)
   }
  })
 }
 const vanish=project(stage.localToWorld(V(0,0,rev?10000:-10000)),camera)
 for(const o of stage.children)if(o.userData?.owner&&o.visible){
  const m=o.children[0],b=include()
  for(const x of [-.5,.5])for(const y of [-.5,.5])extend(b,project(m.localToWorld(V(x,y,0)),camera))
  boxes['unit'+o.userData.owner+o.userData.slot]=b
 }
 return {boxes,vanish}
}

// Project the real head anchors once. Collision choice is quantised to avoid swimming on bends.
// Each occupied aperture stays in world space. Cards in tactical view are never reordered.
export function allocate(roster,cam,riders,lead,aspect,hasArt){
 const seats=[lead,lead==='a'?'y':'a']
 const heads=seats.map(id=>{
  const bike=riders[id]
  const [x,y]=project(bike.body.localToWorld(V(0,1.43,.2)),cam)
  const v=Math.round(y*40)/40,u=Math.round(x*40)/40
  const w=.046*Math.max(1,1.63/aspect)
  return [u-w,v-.067,u+w,v+.102]
 })
 const bikes=seats.map(id=>{
  const b=riders[id].body,box=[2,2,-2,-2]
  for(const y of [.2,.99])for(const z of [-1.03,.94])for(const x of [-.37,.37])extend(box,project(b.localToWorld(V(x,y,z)),cam))
  return box
 })
 const beds=new Map(),taken=[],crowd=roster.length,wide=aspect>1.96
 const order=roster.slice().sort((a,b)=>Number(hasArt(b))-Number(hasArt(a)))
 for(const card of order){
  const art=hasArt(card),left=card.controller===lead
  const target=left?.345:.627
  let best=Infinity,chosen
  const many=order.filter(hasArt).length>2
  const width=art?(many?.163:.255):crowd>5?.091:.112
  for(let i=0;i<5;i++){
   const w=width*(1-i*.11),h=art?(many?.111:.143)*(1-i*.136):w*aspect*.40
   for(const y of [.134+h/2,.21,.25,.279,.317,.367,.437,.51,.58,.65]){
    for(let j=0;j<=30;j++){
     const x=.202+w*.5+(.54-w)*j/30
     const rect=[x-w*.5,y-h*.5,x+w*.5,y+h*.5]
     const cost=i*.107+Math.abs(x-target)+Math.abs(y-(art?.21:.24))*.82+(left?x>.506:x<.474)*.23
     if(cost>=best||rect[1]<.126||rect[3]>.7)continue
     if(bikes.some(b=>overlap(b,rect))||heads.some(b=>overlap(b,rect))||taken.some(b=>overlap(b,rect)))continue
     if(y>.32&&heads.some(([l,,r])=>x+w*.5>l-.045&&x-w*.5<r+.045))continue
     best=cost;chosen={x,y,w,h,rect}
    }
   }
   if(chosen)break
  }
  // A packed row may leave no full label. Reserve a compact rail under the
  // phase header, never fall back to a position across a rider’s face.
  if(!chosen){
   const n=order.length,j=order.indexOf(card)
   const w=.536/n,x=.203+(j+.5)*w
   chosen={x,y:.17,w:w*.93,h:.072,rect:[x-w/2,.134,x+w/2,.206]}
  }
  const {x,y,w,h,rect}=chosen
  taken.push([rect[0]-.006,rect[1]-.008,rect[2]+.006,rect[3]+.008])
  beds.set(card.id,{x:2*x-1,y:1-2*y,w:2*w,h:2*h,depth:(left?8.25:9.65)+y*1.9})
 }
 return beds
}
