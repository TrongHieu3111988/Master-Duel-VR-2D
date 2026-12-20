import {brakes,duct} from './cycle251.mjs'
import {refineProfile} from './portrait251.mjs'
import {facePose,keyPose,racingMaterial,sweptHair,roadFinish} from './acting.mjs'
import {T,V,tau,group,mesh,flat,coat,ball,ring,rod,panel,glow,haloTex} from './parts.mjs'
const X=V(1,0,0),world=o=>o.getWorldPosition(V())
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
import {bindDigits,articulate} from './glove25.mjs'
export function rig(model,id,mount){
 const controls=()=>mount.userData.performance25||mount.parent?.userData.performance25||{}
 const original=controls().original
 if(id==='y'&&!original)bindDigits(model)
 const rider=group(null);rider.add(model);model.scale.multiplyScalar(id==='a'?.98:1.08)
 const cache=new Map(),bone=k=>{if(!cache.has(k))cache.set(k,model.getObjectByName('Character1_'+k));return cache.get(k)}
 const rest=[],faces=[],hair=[],fringe=[],coatMotion=[]
 model.traverse(o=>{
  if(o.name.includes('Character1_')||o.name.includes('Hair_')||/^J_1_/.test(o.name))rest.push([o,o.quaternion.clone()])
  if(o.name.startsWith('J_Hair_Tail_'))hair.push(o)
  if(/HairFront_0[01]$/.test(o.name))fringe.push(o)
  if(/Cape(Back|Front|Side).*0[1-4]$/.test(o.name))coatMotion.push(o)
  if(o.morphTargetDictionary)faces.push([o.morphTargetInfluences,Object.entries(o.morphTargetDictionary).map(([k,i])=>[k.toLowerCase(),i])])
  if(id==='a'&&!original&&o.name==='head_Def')refineProfile(o)
  if(o.isMesh){o.frustumCulled=false;o.material=racingMaterial(o)}
 })
 const hips=bone('Hips'),head=bone('Head'),spine=bone('Spine')
 model.position.add(V(0,.88,-.20).sub(world(hips)))
 if(id==='a'&&!original)sweptHair(head)
 mount.add(rider)
 const wristGrips=id==='a'?[-.03181,-.70639,.03181,.70639]:[-.3067,-.68294,.32117,.57998]
 const sides=[-1,1].map(sign=>{
  const B=s=>bone((sign===1?'Left':'Right')+s)
  const fingers=[]
  for(const finger of ['Index','Middle','Ring','Pinky','Thumb'])for(let i=1;i<=3;i++){
   const digit=B('Hand'+finger+i)
   if(digit){
    const curve=finger==='Thumb'?[.05,.34,.28]:id==='a'?[.49,.90,.65]:[.43,.82,.77]
    fingers.push([digit,curve[i-1],finger,i])
   }
  }
  const [x,y,z,w]=wristGrips
  return {sign,B,fingers,grip:new T.Quaternion(x,sign*y,sign*z,w).normalize()}
 })
 let previous=-1,last=''
 return (t,pose,lean=0,action='ride',progress=.5,v=0,force=false)=>{
  if(!force&&t-previous<.022&&t>=previous&&action===last)return
  const step=t-previous,blend=force||previous<0||step<=0?1:1-Math.exp(-step*20)
  previous=t;last=action
  const s=keyPose(action,progress,pose,t,v,lean,id)
  const baseQ=rider.getWorldQuaternion(new T.Quaternion),axis=X.clone().applyQuaternion(baseQ)
  const pitch=(b,a)=>turn(b,new T.Quaternion().setFromAxisAngle(axis,a))
  for(let [o,q] of rest)o.quaternion.copy(q)
  pitch(hips,.15)
  pitch(spine,s.tilt)
  spine.rotateY(s.twist*.69);spine.rotateZ(s.bank*.18)
  const collar=bone('Spine1')
  if(collar){collar.rotateY(s.twist*.31);collar.rotateZ(-s.side*.047*s.stretch)}
  else spine.rotateY(s.twist*.31)
  const neck=bone('Neck')
  if(neck)pitch(neck,s.lift*.30)
  pitch(head,s.lift*(neck?.70:1))
  head.rotateY(s.look);head.rotateZ(-s.ear*.32)
  for(let [i,o] of hair.entries()){
   o.rotateX((i===0?.77:.068)*s.rush+(.024+.068*s.rush)*Math.cos(t*6-i*1.22)+.055+.05*s.stamp)
   o.rotateY((.045+.065*s.rush)*Math.sin(t*4-i*.7)-s.bank*.14-s.twist*.29*Math.sin(progress*5-i*.38))
  }
  const fixate=T.MathUtils.smoothstep(progress,.015,.12)*(1-T.MathUtils.smoothstep(progress,.58,.85))
  const gazeX=-s.look*.31+.008*Math.sin(t*3.6)+s.side*(.116*s.focus-.087*s.stamp)-.048*s.hit*fixate,gazeY=-.081*s.stamp-.027*s.down+.122*s.focus
  for(const eye of [bone('LeftEye'),bone('RightEye')])if(eye){eye.rotateY(gazeX);eye.rotateX(gazeY)}
  // Bounded phase offsets are independent of refresh rate and remain seekable in Studio.
  for(const [i,b] of fringe.entries()){
   b.rotateX(.035*Math.sin(7*t+i*.9)+s.stamp*.05+s.twist*.15)
   b.rotateY(.055*Math.cos(t*4.7-i*.9)*s.rush)
  }
  for(const b of coatMotion){
   const i=Number(b.name.at(-1)),sign=b.name.includes('_R_')?-1:1
   b.rotateZ(sign*(.034*Math.sin(t*4.8-i*.84)*s.rush+.026*s.hit-.021*s.stamp))
   b.rotateY(.018*Math.sin(t*3.2-i*.76)+s.twist*.076-s.bank*.04)
  }
  facePose(faces,t,s,controls(),blend)
  for(let {sign,B,fingers,grip} of sides){
   const free=sign===s.side?s.stretch:0
   const target=(sign===s.side?s.wrist:s.contact).clone();target.x*=sign
   const hand=B('Hand')
   limb(B('Arm'),B('ForeArm'),hand,rider.localToWorld(target),V(sign*(id==='y'?1.64-.83*free:.72),id==='y'?-.36-.66*free:-1,-.56).applyQuaternion(baseQ))
   // Swing off the grip into the forearm line. Avoid a discontinuous half-turn
   // by interpolating in the vehicle frame rather than flipping between Euler poses.
   const pivot=new T.Quaternion().setFromEuler(new T.Euler(
    -free*(action==='attack'?.11:.4+.51*s.stamp),sign*free*(action==='attack'?-.18:.21),
    sign*free*(action==='draw'?.32:-.68),'YXZ'))
   // Correct swing in vehicle space while preserving palm pronation. The
   // supplied hand bind axes differ, so measure the metacarpal, not Euler X.
   if(free>0){
    const ray=B('HandMiddle1').position.clone().normalize().applyQuaternion(grip).applyQuaternion(pivot)
    const arm=world(hand).sub(world(B('ForeArm'))).normalize().applyQuaternion(baseQ.clone().invert())
    const angle=arm.angleTo(ray)
    const correction=new T.Quaternion().setFromUnitVectors(ray,arm)
    const amount=T.MathUtils.smoothstep(free,.03,.80)*(.27+.65*T.MathUtils.smoothstep(angle,.18,1.27))
    pivot.premultiply(new T.Quaternion().slerp(correction,amount))
   }
   hand.quaternion.copy(hand.parent.getWorldQuaternion(new T.Quaternion).invert().multiply(baseQ).multiply(pivot).multiply(grip))
   for(const [digit,curl,name,index] of fingers){
    const pointer=action==='attack'||action==='select'||action==='link'
    const closure=pointer?(name==='Index'?.08:name==='Thumb'?.22:.94):1-s.handOpen
    // Fingers follow the palm in a fan. Keep the original grip weights at rest.
    const delay=({Thumb:0,Index:.025,Middle:.056,Ring:.094,Pinky:.133})[name]+(index-1)*.018
    const opening=T.MathUtils.smoothstep(free,delay,.75+delay)
    const amount=1-opening*(1-closure)
    const spread=index===1?({Index:-.14,Middle:-.04,Ring:.045,Pinky:.145,Thumb:-.27})[name]*(1-amount):0
    articulate(digit,curl*amount,baseQ,pivot,sign,spread,name==='Thumb')
   }
   limb(B('UpLeg'),B('Leg'),B('Foot'),rider.localToWorld(V(sign*.258,.345,-.31)),V(sign*.47,.22,1).applyQuaternion(baseQ))
   const toe=B('ToeBase');if(toe)point(B('Foot'),toe,world(B('Foot')).add(V(0,-.07,.14).applyQuaternion(baseQ)))
  }
 }
}
// Shaft placement follows the boot sole, even when swapping bike liveries.
export const footpeg=id=>id==='a'?[.2159,-.240]:[.2233,-.225]
export function bike(parent,id,alt=false){
 let base=group(parent),body=group(base),wheels=[]
 const white=(id==='y')!==alt, neon=white?0x00f8ff:0xd648ff,trim=white?0xd90e35:0x8031c9
 const steel=coat(0x68728a,.58),tire=coat(0x10101b,.03),black=coat(0x171c32),armor=coat(white?0xe2edff:0x312353,.22),stripe=coat(trim,.2),glass=coat(0x202049,.5),light=flat(neon,{side:T.DoubleSide}),gold=coat(0xf6ad51)
 const tail=flat(white?0xff1a46:0xff31ce,{side:T.DoubleSide})
 const core=flat(white?0xc0fdff:0xffc4ff,{side:T.DoubleSide})
 tire.roughness=.84;steel.roughness=.27;glass.metalness=.5
 armor.roughness=.29;glass.roughness=.16;black.roughness=.53
 const sweep={value:0}
 for(const [m,k] of [[armor,'shell'],[glass,'visor'],[stripe,'paint'],[black,'carbon'],[steel,'alloy'],[tire,'rubber']])roadFinish(m,white,sweep,k)
 armor.emissive.setHex(white?0x172337:0x100425);stripe.emissive.setHex(white?0x470007:0x230844)
 const suspension=group(body);suspension.name='Suspended chassis'
 for(const i of [-1,1]){
  const w=group(body,0,.348,i*.756);wheels.push(w)
  w.name=i===1?'Front wheel':'Rear wheel'
  w.rotation.order='YXZ'
  const front=i===1
  brakes(w,body,front,white,{steel,black,light,stripe,tire,armor})
  const rubber=mesh(w,new T.TorusGeometry(.257,.091,12,48),tire)
  rubber.rotation.y=Math.PI/2;rubber.scale.z=front?1.09:1.46
  const radius=front?.09:.12
  const at=(s,r,a)=>[s,Math.cos(a)*r,Math.sin(a)*r]
  for(let j=0;j<30;j++){
   const a=tau*j/30
   for(let k of [-1,1])panel(w,black,at(k*radius*.2,.348,a),at(k*radius*.8,.326,a+.1),at(k*radius*.9,.32,a+.14),at(k*radius*.4,.345,a+.048))
  }
  for(const s of [-1,1]){
   for(const [m,r,size] of [[steel,.196,.02],[light,.209,.012],[light,.161,.004],[black,.117,.017]])ring(w,m,r,size,s*(radius-.009),0,0,32).rotation.y=Math.PI/2
   // Segmented light guides sit just proud of the brake rotor.
   for(let j=0;j<16;j++){
    const a=tau*j/16,x=s*(radius+.004)
    panel(w,light,at(x,.19,a),at(x,.19,a+.27),at(x,.183,a+.32),at(x,.183,a+.095))
   }
   rod(w,steel,[0,0,0],[s*.107,0,0],.054)
   for(let j=0;j<8;j++){
    const a=tau*j/8
    rod(w,black,at(s*.05,.033,a),at(s*.068,.20,a-.31),.016,.027,5)
    panel(w,light,at(s*.061,.042,a),at(s*.072,.169,a-.30),at(s*.072,.16,a-.25))
   }
   if(i===1){
    rod(body,gold,[s*.109,.34,.78],[s*.109,1,.47],.032)
    rod(body,black,[s*.11,.32,.78],[s*.11,.54,.68],.044)
    rod(body,stripe,[s*.145,.295,.724],[s*.145,.435,.65],.035,.044)
    rod(body,steel,[s*.11,.5,.71],[s*.11,.599,.663],.045,.04)
   }else{
    rod(body,black,[s*.144,.352,-.76],[s*.14,.46,.06],.061,.043)
    rod(body,steel,[s*.147,.383,-.74],[s*.17,.555,-.19],.023)
    rod(body,light,[s*.194,.332,-.76],[s*.18,.413,-.14],.007)
    rod(body,steel,[s*.13,.352,-.756],[s*.194,.352,-.756],.041)
    rod(body,black,[s*.17,.352,-.756],[s*.20,.352,-.756],.023)
   }
   glow(body,neon,s*.15,.34,i*.756,.74,.76,.30)
   if(!front){
    // Floating rear axle guide, bolted to the swing arm.
    ring(body,light,.068,.006,s*.191,.352,-.756,24).rotation.y=Math.PI/2
    rod(body,light,[s*.197,.352,-.756],[s*.202,.352,-.756],.013)
   }
   for(let j=0;j<12;j++){
    const t0=-.86+j*.135,t1=t0+.135
    const f=(x,t,r)=>[x,.348+Math.cos(t)*r,i*.756+Math.sin(t)*r]
    panel(body,front?armor:black,f(0,t0,.39),f(0,t1,.39),f(s*.1,t1,.354),f(s*.1,t0,.354))
    panel(body,front?stripe:steel,f(s*.1,t0,.354),f(s*.1,t1,.354),f(s*.118,t1,.331),f(s*.118,t0,.331))
   }
  }
 }
 coachwork(suspension,white,id,{armor,black,light,stripe,steel,glass,core,tail,tire,neon})
 const shadow=mesh(base,new T.PlaneGeometry(1.86,4.15),flat(0x000011,{map:haloTex(),transparent:true,opacity:.98,depthWrite:false}),0,.018,0);shadow.rotation.x=-Math.PI/2
 const contactMap=haloTex()
 const occlusion=flat(0x010012,{map:contactMap,transparent:true,opacity:1,depthWrite:false})
 for(const z of [-.756,.756]){
  const point=mesh(base,new T.PlaneGeometry(.94,1.29),occlusion,0,.016,z)
  point.rotation.x=-Math.PI/2
 }
 const beam=mesh(base,new T.PlaneGeometry(1.56,6.82),flat(white?0xb8f8ff:0xe0a4ff,{map:contactMap,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}),0,.026,2.7)
 beam.rotation.x=-Math.PI/2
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
 },bind:model=>{animate=rig(model,id,suspension);dummy.visible=false},update(t,dt,v,angle,pose=0,action=pose?'activate':'ride',progress=.5){
  body.rotation.z=angle;body.position.y=.091*(1-Math.cos(angle))
  wheels[1].rotation.y=angle*.13
  sweep.value=(dt===0?t*v*.24:sweep.value+v*dt*.24)%tau
  beam.rotation.z=angle*.16;beam.position.x=-angle*.38
  beam.material.opacity=.25+.12*Math.min(1,v/50)+.07*Math.sin(sweep.value)
  const travel=Math.min(1,v/45)
  suspension.position.y=-.008+(.004*Math.sin(t*19)+.002*Math.sin(t*27))*travel
  suspension.rotation.x=(action==='brake'?.026:action==='acceleration'?-.018:0)*(.72+.28*Math.sin(progress*Math.PI))
  tail.color.setHex(action==='brake'?0xff7583:white?0xff1a46:0xff31ce)
  trail.scale.y=.69+v*.017;trail.material.opacity=Math.min(.86,v/57)
  for(const w of wheels)w.rotation.x=(dt===0?t*v/.348:w.rotation.x+dt*v/.348)%tau
  trail.visible=v>3;lamp.intensity=.77+pose*3
  animate?.(t,pose,angle,action,progress,v,dt===0)
 }}
}

// Double-shell fairing. Each half is authored in X (out), Y (up), Z (forward).
function coachwork(o,white,id,{armor,black,light,stripe,steel,glass,core,tail,tire,neon}){
 ball(o,black,0,.525,0,.214,.224,.395)
 ball(o,tire,0,id==='y'?.689:.6905,-.22,.164,.048,.29)
 ball(o,armor,0,.805,.14,.20,.14,.26)
 for(let s of [-1,1]){
  const side=([x,y,z])=>[s*x,y,z],face=(m,...v)=>panel(o,m,...v.map(side))
  const pipe=(m,a,b,r,r2=r,n)=>rod(o,m,side(a),side(b),r,r2,n)
  const edge=(m,a,b,r=.006)=>pipe(m,a,b,r,r,5)
  const A=[0,.78,1.037],B=[.055,.819,1.008],C=[.132,.922,.791],D=[.221,1.017,.488],E=[.29,.95,.546],F=[.345,.855,.575],G=[.268,.748,.613],H=[.182,.749,.81]
  const U=[0,.928,.83],W=[0,1.122,.41],R=[.165,1.08,.425]
  face(armor,A,B,C,U);face(armor,C,D,R,U)
  face(glass,U,R,W);face(glass,R,D,[.176,1.036,.374])
  face(glass,D,R,[.181,1.038,.395]);face(black,[.181,1.038,.395],D,[.19,.956,.278])
  // Recessed windscreen rail and sculpted intake surround.
  edge(black,[.156,1.081,.43],[.043,.928,.841],.009)
  edge(steel,[.157,1.086,.435],[.052,.94,.817],.0035)
  edge(stripe,[.185,1.043,.462],[.129,.922,.798],.011)
  edge(black,[.131,.919,.803],[.066,.837,.997],.008)
  face(steel,W,R,[.116,1.064,.483])
  face(stripe,C,B,[.222,.93,.65],D)
  face(black,B,C,E,F,G,H,A)
  face(armor,H,[.306,.744,.518],[.356,.806,.455],[.285,.806,.652])
  face(stripe,[.145,.789,.904],[.262,.802,.744],[.355,.803,.451],[.295,.785,.67])
  face(armor,D,[.207,.902,.709],E)
  face(stripe,E,F,[.208,.816,.846],[.33,.886,.607])
  face(black,[.067,.814,.982],[.27,.914,.708],[.331,.87,.607],[.204,.753,.832])
  const lens=[[.042,.805,1.008],[.285,.882,.753],[.297,.842,.742],[.163,.802,.925]]
  face(light,...lens)
  for(let j=0;j<lens.length;j++){
   const v=lens[j],w=lens[(j+1)%lens.length]
   const back=([x,y,z])=>[x*.87,y,z-.061]
   face(black,v,w,back(w),back(v))
  }
  face(core,[.091,.811,.987],[.26,.861,.802],[.217,.827,.88])
  edge(steel,[.056,.796,1.01],[.163,.797,.935],.006)
  edge(light,[.159,.797,.934],[.292,.838,.75],.005)
  edge(core,[.074,.819,.993],[.284,.885,.760],.004)
  edge(stripe,[.138,.753,.853],[.29,.756,.588],.009)
  for(let i=0;i<3;i++){
   const dz=.04*i
   edge(steel,[.28+i*.017,.891-i*.012,.752-dz],[.307+i*.016,.879-i*.01,.697-dz],.005)
  }
  face(armor,[0,.745,.978],A,H,[.238,.711,.613])
  face(stripe,[0,.745,.978],[.272,.77,.775],[.26,.713,.663],[.096,.724,.802])
  face(black,[0,.745,.978],[.26,.713,.663],[.157,.743,.458],[0,.77,.366])
  face(armor,F,G,[.25,.67,.377],[.35,.73,.428])
  face(armor,F,E,[.262,.842,.213],[.35,.73,.428])
  face(black,D,E,[.262,.842,.213],[.19,.956,.278])
  face(stripe,[.339,.879,.58],[.358,.742,.395],[.291,.797,.145])
  face(light,[.347,.829,.552],[.357,.755,.414],[.301,.785,.18])
  if(!white){
   const t=[.407,1.009,.149],v=[.39,.876,.264]
   face(armor,E,F,v,t);face(black,F,[.351,.734,.431],v)
   face(stripe,F,t,[.31,.928,.448]);edge(light,F,t)
  }
  const T=[.289,.68,.34],J=[.26,.254,.269],K=[.226,.241,-.348],L=[.267,.352,-.157],M=[.235,.625,-.258]
  face(black,[.234,.735,.61],T,J,[.176,.374,.24])
  face(black,T,[.27,.831,.149],M,L,J)
  face(armor,T,[.305,.582,.125],L,J)
  face(stripe,T,J,[.314,.584,.129])
  face(stripe,J,L,[.266,.287,-.083],K)
  edge(light,J,K);edge(steel,T,[.29,.766,.13])
  duct(o,s,white,{black,tire,steel,armor,light,stripe})
  face(black,J,K,[0,.209,-.359],[0,.21,.26])
  face(black,J,[0,.21,.26],[0,.575,.32],[.214,.541,.282])
  face(tire,[.204,.57,.291],[0,.57,.335],[0,.745,.39],[.193,.745,.413])
  for(let i=0;i<6;i++){
   const h=.416+.055*i
   edge(steel,[.023,h,.323+.02*i],[.21,h,.298+.019*i],.009)
  }
  edge(black,[.21,.41,.297],[.21,.724,.424],.016)
  face(black,[.14,.703,-.612],[.143,.778,-.836],[0,.79,-.84],[0,.727,-.414])
  face(steel,J,[.212,.532,.31],[.251,.38,.34])
  face(black,[.168,.797,-.366],[.197,.682,-.437],[.182,.429,-.345],[.176,.316,-.208],[.177,.713,.12])
  face(armor,[.206,.793,-.355],[.232,.76,-.317],[.21,.54,-.267],[.168,.64,-.544])
  face(stripe,[.212,.773,-.388],[.216,.71,-.456],[.211,.627,-.319])
  edge(light,[.219,.676,-.411],[.227,.754,-.306])
  // Subframe, seat and upswept pillion cover
  const N=[.207,.817,-.407],Q=[.157,.969,-.841],O=[0,.998,-.967],P=[.232,.908,-.711],I=[.165,.814,-.798]
  face(armor,N,P,Q,[.137,.861,-.385])
  face(armor,[.194,.725,-.239],[.225,.744,-.495],P,N)
  face(black,[.173,.626,-.3],[.161,.72,-.58],[.225,.744,-.495],[.194,.725,-.239])
  face(black,[.225,.744,-.495],I,P)
  face(stripe,[.229,.771,-.466],[.228,.871,-.623],[.213,.793,-.33])
  edge(light,[.228,.767,-.489],I)
  face(armor,[.137,.861,-.385],Q,O,[0,.866,-.343])
  face(stripe,N,I,P);face(black,I,O,Q,P)
  face(black,[0,.798,-.348],[0,.84,-.878],I,N)
  face(stripe,[.03,.986,-.937],[.142,.965,-.829],[.079,.923,-.599])
  face(tail,[0,.924,-.974],Q,[.16,.918,-.895],[0,.86,-.946])
  face(black,[0,.862,-.947],[.16,.917,-.895],I,[0,.84,-.878])
  edge(core,[0,.892,-.971],[.148,.938,-.892],.006)
  edge(steel,I,[.224,.75,-.514],.007)
  edge(stripe,[.023,.986,-.95],[.171,.889,-.638],.011)
  edge(tail,[.156,.915,-.899],[.225,.906,-.716],.007)
  for(let j=0;j<4;j++){
   const x=.02+.03*j
   edge(black,[x,.878+j*.01,-.957+.011*j],[x+.017,.922+j*.01,-.979+.015*j],.004)
  }
  edge(black,[.131,1.047,.456],[.212,.99,.475],.01)
  edge(steel,[.018,.926,.828],[.14,1.066,.453],.004)
  edge(light,P,N,.009)
  if(!white){
   const fin=[.264,1.073,-1.02]
   face(armor,P,Q,fin);face(stripe,I,P,fin);edge(light,P,fin,.008)
  }
  pipe(steel,[.182,.538,-.098],[.163,.792,-.6],.02)
  pipe(black,[.16,1.019,.26],[.37,1.019,.26],id==='y'?.026:.018,id==='y'?.026:.018,24)
  pipe(steel,[.16,1.015,.267],[.135,.91,.408],.025)
  pipe(black,[.16,1.019,.26],[.194,1.019,.26],.04)
  pipe(steel,[.194,1.019,.26],[.218,1.019,.26],.036)
  pipe(steel,[.18,1.019,.263],[.287,1.017,.34],.009)
  pipe(steel,[.287,1.017,.34],[.369,1.012,.336],.008)
  // Recessed switch cap with an insulated bezel. Keep the gripping
  // surface cylindrical across the full span used by the IK checks.
  const cap=(mat,x,X,r,R=r,n=20)=>pipe(mat,[x,1.019,.26],[X,1.019,.26],r*(id==="a"?.78:1),R*(id==="a"?.78:1),n)
  cap(steel,.37,.378,.029,.031)
  cap(light,.378,.381,.0305)
  cap(black,.381,.387,.0305,.026)
  cap(steel,.387,.388,.021)
  cap(black,.388,.389,.014,.014,8)
  cap(light,.389,.39,.007)
  for(let j=0;j<3;j++)cap(tire,.351+j*.006,.354+j*.006,id==='y'?.0263:.0183)
  const [pegY,pegZ]=footpeg(id)
  pipe(black,[.171,.278,-.156],[.20,pegY,pegZ],.023)
  pipe(steel,[.185,pegY,pegZ],[.312,pegY,pegZ],.016,.016,28)
  for(const [mat,x,X,r] of [[black,.312,.32,.0138],[steel,.32,.322,.0115],[black,.322,.323,.009]])
   pipe(mat,[x,pegY,pegZ],[X,pegY,pegZ],r,r,12)
  pipe(steel,[.157,.318,-.125],[.192,.444,-.465],.031)
  glow(o,neon,s*.173,.834,.907,.57,.27)
 }
 glow(o,white?0xff2256:0xff2cee,0,.915,-.999,.89,.37)
}
