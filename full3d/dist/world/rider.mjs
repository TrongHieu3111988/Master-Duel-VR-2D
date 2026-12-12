import {T,V,tau,group,mesh,flat,coat,box,ball,ring,rod,panel,glow,haloTex} from './parts.mjs'
const up=V(0,1,0),X=V(1,0,0),world=o=>o.getWorldPosition(V())
function turn(b,q){
 let p=b.parent.getWorldQuaternion(new T.Quaternion)
 b.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p));b.updateWorldMatrix(true,false)
}
function point(a,b,v){
 turn(a,new T.Quaternion().setFromUnitVectors(world(b).sub(world(a)).normalize(),v.clone().sub(world(a)).normalize()))
}
function limb(a,b,c,t,pole){
 let from=world(a),joint=world(b),end=world(c),dir=t.clone().sub(from)
 let l=joint.distanceTo(from),r=end.distanceTo(joint),d=T.MathUtils.clamp(dir.length(),Math.abs(l-r)+.001,l+r-.001)
 dir.normalize();const h=(d*d+l*l-r*r)/(2*d)
 const elbow=from.clone().addScaledVector(dir,h).addScaledVector(pole.addScaledVector(dir,-pole.dot(dir)).normalize(),Math.sqrt(Math.max(0,l*l-h*h)))
 point(a,b,elbow);point(b,c,t)
}
export function rig(model,id,mount){
 const rider=group(null);rider.add(model);model.scale.multiplyScalar(id==='a'?.98:1.08)
 const bone=k=>model.getObjectByName('Character1_'+k)
 const rest=[],faces=[],hair=[]
 model.traverse(o=>{
  if(o.name.includes('Character1_')||o.name.includes('Hair_'))rest.push([o,o.quaternion.clone()])
  if(o.name.startsWith('J_Hair_Tail_'))hair.push(o)
  if(o.morphTargetDictionary)faces.push(o)
  if(o.isMesh){
   const m=o.material;o.frustumCulled=false
   if(/Face|Cheek|Iris|Eyeline|Mouth/.test(m.name)){o.material=new T.MeshBasicMaterial({color:m.color,map:m.map,side:T.DoubleSide,alphaTest:m.alphaTest,transparent:m.transparent,depthWrite:m.depthWrite});return}
   o.material=new T.MeshToonMaterial({color:m.color,map:m.map,side:T.DoubleSide,alphaTest:m.alphaTest,transparent:m.transparent,depthWrite:m.depthWrite,emissiveMap:m.map,emissive:m.map?0x5a5166:0x15102a})
  }
 })
 const hips=bone('Hips'),head=bone('Head'),spine=bone('Spine')
 model.position.add(V(0,.88,-.20).sub(world(hips)))
 mount.add(rider)
 let previous=-1
 return (t,pose,lean=0)=>{
  if(t-previous<.033&&t>=previous)return;previous=t
  const baseQ=rider.getWorldQuaternion(new T.Quaternion),axis=X.clone().applyQuaternion(baseQ)
  for(let [o,q] of rest)o.quaternion.copy(q)
  turn(hips,new T.Quaternion().setFromAxisAngle(axis,.15))
  turn(spine,new T.Quaternion().setFromAxisAngle(axis,.65-.42*pose+.025*Math.sin(4*t)))
  turn(head,new T.Quaternion().setFromAxisAngle(axis,-.72+.34*pose))
  head.rotateY(.12*Math.sin(t*.9)+lean*.2)
  for(let [i,o] of hair.entries())o.rotateX(.15*Math.cos(t*5+i)+.15)
  for(let m of faces)for(let [name,i] of Object.entries(m.morphTargetDictionary)){
   if(/blink|eye_close|eye_def_c/i.test(name))m.morphTargetInfluences[i]=Math.max(0,Math.cos(1.8*t))**250
   if(/mouth_a|mth_a/i.test(name))m.morphTargetInfluences[i]=pose*(.35+.3*Math.sin(t*22))
  }
  for(let sign of [-1,1]){
   const k=sign===1?'Left':'Right',B=s=>bone(k+s)
   let g=sign>0?pose:0
   limb(B('Arm'),B('ForeArm'),B('Hand'),rider.localToWorld(V(sign*(.30+.04*g),1.014+g*.48,.34+.06*g)),V(sign*.62,-1,-.48).applyQuaternion(baseQ))
   limb(B('UpLeg'),B('Leg'),B('Foot'),rider.localToWorld(V(sign*.237,.335,-.31)),V(sign*.42,.22,1).applyQuaternion(baseQ))
   const toe=B('ToeBase');if(toe)point(B('Foot'),toe,world(B('Foot')).add(V(0,-.07,.14).applyQuaternion(baseQ)))
  }
 }
}
export function bike(parent,id,alt=false){
 let base=group(parent),body=group(base),wheels=[]
 const white=(id==='y')!==alt, neon=white?0x00f8ff:0xd648ff,trim=white?0xd90e35:0x8031c9
 const steel=coat(0x68728a,.58),tire=coat(0x10101b,.03),black=coat(0x171c32),armor=coat(white?0xe2edff:0x312353,.22),stripe=coat(trim,.2),glass=coat(0x202049,.5),light=flat(neon,{side:T.DoubleSide}),gold=coat(0xf6ad51)
 for(const i of [-1,1]){
  const w=group(body,0,.348,i*.756);wheels.push(w)
  let rubber=ring(w,tire,.265,i===1?.082:.096,0,0,0,42);rubber.rotation.y=Math.PI/2;rubber.scale.z=1.28
  for(const s of [-1,1]){
   for(const [m,r,size] of [[steel,.216,.028],[light,.236,.011],[steel,.143,.012],[black,.098,.017]])ring(w,m,r,size,s*.059,0,0,32).rotation.y=Math.PI/2
   rod(w,steel,[0,0,0],[s*.107,0,0],.054)
   for(let j=0;j<8;j++){
    const a=tau*j/8
    rod(w,black,[s*.065,0,0],[s*.065,Math.cos(a)*.21,Math.sin(a)*.21],.016,.027,5)
   }
   if(i===1){
    rod(body,gold,[s*.109,.34,.78],[s*.109,1,.47],.032)
    rod(body,black,[s*.11,.32,.78],[s*.11,.54,.68],.044)
   }else rod(body,steel,[s*.128,.33,-.76],[s*.127,.46,.06],.045)
   glow(body,neon,s*.12,.34,i*.756,.73,.7,.29)
  }
 }
 ball(body,black,0,.52,0,.23,.28,.52);ball(body,tire,0,.765,-.22,.207,.074,.38)
 ball(body,armor,0,.805,.14,.20,.14,.26)
 for(let s of [-1,1]){
  const tri=(mat,...coords)=>panel(body,mat,...coords.map(([x,y,z])=>[x*s,y,z]))
  const P=[0,.83,1.013],Q=[.315,.84,.63],R=[.296,1.021,.46],S=[0,1.177,.38],U=[0,.961,.903],W=[.283,.675,.362],H=[.24,.239,.25],J=[.244,.27,-.395]
  tri(armor,P,Q,R,U);tri(stripe,[.04,.899,.967],[.237,.893,.741],[.26,.964,.582]);tri(black,[.028,.826,.997],[.20,.821,.773],[.23,.782,.65]);tri(stripe,U,R,S);tri(glass,U,S,[.23,1.117,.365],R)
  tri(black,P,[.278,.783,.633],Q);tri(light,[.046,.831,.983],[.265,.887,.704],[.27,.827,.685])
  tri(armor,Q,R,W);tri(stripe,R,[.222,.774,-.13],W);tri(armor,W,[.22,.64,-.34],H);tri(stripe,[.28,.627,.283],[.25,.49,-.099],[.26,.37,.19]);rod(body,light,[s*.282,.663,.36],[s*.229,.617,-.26],.009)
  tri(black,Q,W,H);tri(stripe,H,J,[.22,.64,-.34]);tri(armor,H,J,[0,.196,-.236])
  tri(black,Q,R,[.363,.823,.295]);tri(light,W,[.31,.696,.36],[.266,.35,.276])
  tri(armor,[.23,.69,-.25],[.178,.935,-.93],[.221,.838,-.365]);tri(stripe,[.23,.69,-.25],[.146,.81,-.88],[.178,.935,-.93])
  tri(armor,[.178,.935,-.93],[0,.948,-.971],[0,.813,-.36],[.221,.838,-.365])
  tri(black,[.178,.935,-.93],[.15,.807,-.88],[0,.768,-.926],[0,.948,-.971])
  rod(body,flat(0xff2256),[s*.167,.90,-.94],[0,.84,-.976],.018)
  rod(body,light,[s*.258,.32,.163],[s*.22,.34,-.37],.012)
  rod(body,black,[s*.18,.994,.37],[s*.39,1,.36],.026)
  rod(body,steel,[s*.185,.27,-.21],[s*.282,.27,-.21],.016)
  rod(body,black,[s*.19,.38,-.35],[s*.175,.665,-.836],.062,.04)
  rod(body,light,[s*.176,.658,-.84],[s*.175,.665,-.851],.054)
  glow(body,neon,s*.18,.856,.896,.54,.25)
  glow(body,0xff2256,0,.86,-.98,.78,.35)
 }
 const shadow=mesh(base,new T.PlaneGeometry(1.86,4.15),flat(0x000011,{map:haloTex(),transparent:true,opacity:.98,depthWrite:false}),0,.018,0);shadow.rotation.x=-Math.PI/2
 const trail=mesh(base,new T.PlaneGeometry(.68,6),flat(neon,{map:haloTex(),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),0,.03,-2.1);trail.rotation.x=-Math.PI/2
 const lamp=new T.PointLight(neon,1.1,3);lamp.position.set(0,.32,.65);body.add(lamp)
 // An original helmeted mannequin keeps the public, asset-free checkout playable.
 const dummy=group(body)
 rod(dummy,black,[0,.83,-.2],[0,1.21,.1],.17,.122,10)
 ball(dummy,armor,0,1.18,.08,.211,.138,.145)
 const helmet=group(dummy,0,1.397,.192)
 ball(helmet,armor,0,0,0,.145,.165,.172)
 ball(helmet,glass,0,.005,.064,.149,.096,.139)
 ball(helmet,light,0,.009,.083,.149,.014,.128)
 for(let side of [-1,1]){
  const knee=[.236*side,.632,.168],foot=[.246*side,.325,-.26]
  rod(dummy,black,[.105*side,.87,-.23],knee,.085,.105)
  rod(dummy,armor,knee,foot,.046,.082)
  ball(dummy,stripe,...knee,.084,.083,.11)
  ball(dummy,black,...foot,.068,.059,.141)
  const elbow=[.31*side,1.014,-.036],grip=[.30*side,1.014,.34]
  rod(dummy,black,[.16*side,1.2,.09],elbow,.052,.08)
  rod(dummy,armor,elbow,grip,.044,.062)
  ball(dummy,black,...grip,.054,.055,.071)
 }
 let animate=(t,pose,lean)=>{helmet.rotation.y=lean+.14*Math.sin(t);helmet.rotation.x=-.14*pose}
 let paint
 return {base,body,livery(theme='Factory'){
  if(theme===paint)return
  paint=theme;armor.color.setHex(theme==='Chrome'?0xb4cddb:theme==='Midnight'?0x15162c:white?0xe2edff:0x312353)
  armor.metalness=theme==='Chrome'?.66:.22
  stripe.color.setHex(theme==='Chrome'?0x173761:theme==='Midnight'?neon:trim)
 },bind:model=>{animate=rig(model,id,body);dummy.visible=false},update(t,dt,v,angle,pose){
  body.rotation.z=angle;body.position.y=Math.sin(t*19)*.006
  wheels[1].rotation.y=angle*.26
  for(const w of wheels)w.rotation.x+=dt*v/.35
  trail.visible=v>3;lamp.intensity=.77+pose*3
  animate?.(t,pose,angle)
 }}
}
