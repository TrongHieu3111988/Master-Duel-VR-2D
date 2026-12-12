import {T,V,group,mesh,flat,box,ball,ring,rod,panel,tau,glow} from './parts.mjs'
import {cards} from '../core/local-duel.mjs'
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js'
export function bake(o){
 let sets=new Map
 for(let m of o.children.slice()){
  if(!m.isMesh||m.isSkinnedMesh||m.material.transparent)continue
  let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
  g.deleteAttribute("uv");m.updateMatrix();g.applyMatrix4(m.matrix)
  const key=m.material.uuid
  if(!sets.has(key))sets.set(key,[m.material,[]])
  sets.get(key)[1].push(g);o.remove(m)
 }
 for(const [m,gs] of sets.values()){
  let geo=mergeGeometries(gs);if(geo)mesh(o,geo,m)
  gs.forEach(g=>g.dispose())
 }
}
const palette={synchro:0x59ffbb,fusion:0xe05dff,ritual:0x68d8ff,xyz:0xffb646,pendulum:0x64ffee,link:0x4d91ff}
export function fxColor(k,p){return palette[k]||(p==='y'?0x21ddff:0xdd60ff)}
function construct(parent,c){
 const o=group(parent),def=cards[c.key],tint=fxColor(def.extra,c.controller)
 const mat=color=>new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.45,shininess:70,side:T.DoubleSide,flatShading:true})
 const plate=mat(def.extra==='synchro'?0xbfefff:def.ritual?0xffecad:({a:0xbf91ff,y:0x8ca9f5})[c.controller]),ink=mat(0x1f275a),edge=mat(tint),fire=mat(0xffc260)
 for(let m of [plate,ink,edge,fire])m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight += vec3(.15,.3,.42)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
 outgoingLight*=.92+.08*sin(gl_FragCoord.y*1.54);
 #include <opaque_fragment>`)}
 const crystal=(p,m,x,y,z,w,h,d=w)=>{const u=mesh(p,new T.OctahedronGeometry(),m,x,y,z);u.scale.set(w,h,d);return u}
 const wings=[],orbits=[]
 const dragon=def.extra==='synchro'||['luster','alexandrite','blueeyes','guard','rail'].includes(c.key)
 if(dragon){
  const spine=[[0,-.46,-1.2],[0,-.54,-.75],[0,-.37,-.42],[0,-.11,-.09],[0,.16,.08],[0,.41,.14],[0,.59,.31],[0,.57,.54]]
  spine.slice(1).forEach((b,i)=>{rod(o,i%2?ink:plate,spine[i],b,[.05,.12,.19,.19,.11,.10,.07][i],[.006,.05,.12,.19,.19,.11,.10][i],6);crystal(o,edge,b[0],b[1]+.13,b[2]-.1,.07,.17,.13).rotation.x=-.8})
  crystal(o,plate,0,.58,.5,.16,.13,.32);crystal(o,ink,0,.522,.62,.12,.065,.21)
  for(let s of [-1,1]){
   rod(o,fire,[s*.07,.6,.48],[s*.24,.83,.11],.005,.067)
   crystal(o,edge,s*.096,.594,.592,.041,.035,.083)
   const w=group(o,s*.1,.16,0);wings.push(w)
   const pts=[[0,0,0],[s*.54,.60,-.2],[s*1.52,.76,-.48],[s*1.18,.14,-.6],[s*.89,-.16,-.68],[s*.57,-.28,-.64],[s*.25,-.32,-.43]]
   for(let i=2;i<7;i++){
    const a=pts[i],b=pts[i-1],mid=a.map((x,j)=>(x+b[j])*.48+(j===1?.08:0))
    panel(w,i%2?ink:edge,pts[1],mid,a,pts[0]);rod(w,plate,pts[1],a,.009,.043,5);rod(w,edge,a,mid,.008)
   }
   rod(w,plate,pts[0],pts[1],.08,.042)
   for(let j=0;j<4;j++)rod(w,plate,[s*.16,.02,-.02],[s*(.77+j*.18),.74+.07*j,-.38],.006,.056,5)
   for(let j of [-1,1]){
    rod(o,plate,[0,j*.13,0],[s*.28,-.18+j*.14,j*.22],.07,.095)
    rod(o,ink,[s*.28,-.18+j*.14,j*.22],[s*.23,-.34+j*.13,j*.33],.039,.069)
    crystal(o,edge,s*.23,-.37+j*.13,j*.33,.073,.113,.135)
   }
   bake(w)
  }
 }else if(def.rank||def.tuner){
  let m=crystal(o,plate,0,.04,0,.48,.64,.45)
  crystal(o,ink,0,.1,.15,.42,.29,.38);crystal(o,edge,0,.1,.3,.15,.16,.28)
  for(let i=0;i<3;i++)ring(o,i?plate:edge,.59+i*.1,.021).rotation.set(i*.72,.8*i,i*.54)
  for(let s of [-1,1]){
   crystal(o,plate,s*.32,.52,0,.12,.49,.14).rotation.z=-s*.43
   crystal(o,edge,s*.63,-.11,0,.22,.36,.25).rotation.z=s*.48
  }
 }else{
  crystal(o,ink,0,0,0,.39,.47,.31);crystal(o,plate,0,.16,.13,.48,.265,.27)
  crystal(o,edge,0,.16,.32,.126,.2,.095)
  crystal(o,plate,0,.51,0,.21,.27,.24);crystal(o,ink,0,.50,.161,.19,.122,.157)
  for(let s of [-1,1]){
   crystal(o,edge,.081*s,.53,.25,.092,.025,.061)
   rod(o,fire,[s*.11,.52,0],[s*.34,.91,-.1],.012,.064)
   crystal(o,plate,s*.48,.25,0,.29,.259,.34)
   rod(o,ink,[s*.47,.19,0],[s*.49,-.26,.14],.14,.11)
   crystal(o,edge,s*.51,-.18,.22,.19,.326,.26)
   crystal(o,plate,s*.22,-.48,0,.16,.35,.16).rotation.z=s*.34
   crystal(o,ink,s*.285,-.76,-.11,.15,.29,.18)
   crystal(o,plate,s*.37,.28,-.28,.18,.65,.09).rotation.z=-s*.74
  }
 }
 const foot=ring(o,edge,.57,.013,0,-.87);foot.rotation.x=Math.PI/2
 glow(o,tint,0,0,-.14,3.6,3.6,.51)
 bake(o)
 for(let i=0;i<(c.materials?.length||0);i++){
  const node=group(o);orbits.push(node)
  ball(node,fire,0,0,0,.095)
  glow(node,0xffb121,0,0,.065,.58)
 }
 return {o,count:orbits.length,tick(t,open){
  wings.forEach((w,i)=>{w.rotation.y=(i?1:-1)*(.24*Math.cos(t*3)+1.2*(1-open));w.rotation.z=(i?1:-1)*.115*Math.cos(t*2)})
  orbits.forEach((m,i)=>{let a=t*3+i*tau/orbits.length;m.position.set(Math.cos(a)*.99,.47*Math.sin(a),Math.sin(a)*.89)})
 }}
}
const dispose=o=>{o.removeFromParent();o.traverse(m=>{if(m.geometry&&!m.isSprite)m.geometry.dispose();m.material?.dispose()})}
const defSize=d=>d.extra||d.ritual?.79:.64
export function manager(stage){
 const models=new Map,light=new T.PointLight(0x89ffff,0,14);stage.add(light)
 let last=null,fxRoot=null,anim=[]
 function effect(e){
  const k=e.kind,col=fxColor(k,e.player),f=fxRoot=group(stage)
  const line=flat(col,{side:T.DoubleSide}),white=flat(0xffffff,{side:T.DoubleSide}),gold=flat(0xffc468)
  const spin=(o,speed)=>anim.push((p,t)=>o.rotation.z=speed*t)
  if(e.type==='attack-impact'){
   rod(f,line,[0,0,0],[0,0,4],.12,.032);rod(f,white,[0,0,0],[0,0,4],.044)
   glow(f,col,0,0,3.8,2)
   for(let i=0;i<4;i++){
    const r=ring(f,i===3?white:line,.2,.02)
    anim.push(p=>{r.position.z=((p*2+i/4)%1)*4;r.scale.setScalar(.5+r.position.z*.42)})
   }
   return
  }
  glow(f,col,0,0,-.25,6,6)
  if(k==='fusion'){
   const blue=flat(0x4645ff)
   for(let j=0;j<6;j++){
    const arm=group(f)
    for(let i=1;i<=18;i++){
     let a=i*.125+j*tau/6,b=a+.125
     rod(arm,j%2?line:blue,[i*.105*Math.cos(a),i*.105*Math.sin(a),-i*.03],[(i+1)*.105*Math.cos(b),(i+1)*.105*Math.sin(b),-i*.03],.058,.04,5)
    }
    bake(arm);spin(arm,3.5)
   }
  }else if(k==='xyz'){
   const well=ball(f,0x130728,0,0,-1.85,1.35,1.35,.41)
   anim.push(p=>well.scale.setScalar(Math.max(.02,1.4*(1-p**2))))
   for(let j=0;j<2;j++)ring(f,j?gold:white,1.36+j*.07,.018,0,0,-1.77)
   for(let j=0;j<6;j++){let m=ring(f,j%2?gold:white,1.5+j*.09,.016);m.rotation.x=j*.6;anim.push((p,t)=>m.rotation.y=t+j)}
  }else if(k==='link'||k==='ritual'){
   for(let j=0;j<5;j++){
    const r=ring(f,j%2?white:line,1.23+j*.18,.021,0,k==='link'?0:-1+j*.09,-.7,k==='link'?8:j%2?3:48)
    r.rotation.x=k==='link'?0:1.15;spin(r,j%2?1:-1)
   }
   if(k==='link')for(let i=0;i<8;i++){let a=tau*i/8;rod(f,line,[0,0,-1],[Math.cos(a)*3,Math.sin(a)*3,-1],.014)}
  }else if(k==='pendulum'){
   for(let s of [-1,1]){rod(f,line,[s*1.96,-2,0],[s*1.96,2,0],.09);ring(f,white,.45,.033,s*1.96,1.1)}
   let pivot=group(f,0,1.65,0);rod(pivot,line,[0,0,0],[0,-2.5,0],.04);mesh(pivot,new T.OctahedronGeometry(.3),gold,0,-2.5)
   anim.push((p,t)=>pivot.rotation.z=Math.sin(t*4))
  }else{
   let n=e.materials?.filter(c=>cards[c.key].tuner).reduce((n,c)=>n+cards[c.key].level,0)||1
   for(let i=0;i<n;i++){
    const r=group(f);r.rotation.x=.39
    ring(r,line,1.6,.025,0,0,0,80);ring(r,white,1.56,.008,0,0,0,80)
    const halo=flat(col,{side:T.DoubleSide,transparent:true,opacity:.24,blending:T.AdditiveBlending,depthWrite:false})
    ring(r,halo,1.6,.068,0,0,0,80)
    for(let j=0;j<24;j++){
      const a=tau*j/24
      rod(r,white,[1.64*Math.cos(a),1.64*Math.sin(a),0],[(j%3?1.69:1.81)*Math.cos(a),(j%3?1.69:1.81)*Math.sin(a),0],.009)
    }
    bake(r);spin(r,i%2?-.6:.6)
    anim.push((p,t)=>{r.position.z=1.5-((i/n+t*.53)%1)*6;r.scale.setScalar(.72+.33*Math.sin(3*p))})
   }
   let count=e.materials?.filter(c=>!cards[c.key].tuner).reduce((n,c)=>n+cards[c.key].level,0)||0
   for(let i=0;i<count;i++){let a=tau*i/count;let star=mesh(f,new T.OctahedronGeometry(.117),gold,1.38*Math.sin(a),1.38*Math.cos(a),0);spin(star,3);glow(f,0xffb53f,star.position.x,star.position.y,.02,.68)}
   ring(f,white,1.85,.018,0,0,-1)
  }
  const dust=new T.BufferGeometry(),pos=[]
  for(let i=0;i<420;i++){let a=i*2.4,r=.71+(i*149%211)/100;pos.push(r*Math.cos(a),r*Math.sin(a),Math.sin(i)*1.4)}
  dust.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const points=new T.Points(dust,new T.PointsMaterial({color:col,size:.05,transparent:true,blending:T.AdditiveBlending}))
  f.add(points);spin(points,1.1)
  for(const [i,c] of (e.materials||[]).entries()){
   let orb=mesh(f,new T.IcosahedronGeometry(.19),cards[c.key].tuner?line:gold)
   anim.push((p,t)=>{let a=t*3+i*tau/e.materials.length;orb.position.set(Math.cos(a)*2,Math.sin(a)*1.3,1).multiplyScalar(Math.max(0,1-p*2));orb.visible=p<.5})
  }
 }
 return (t,v,fx,b,lead,cam)=>{
  const e=fx?.event,p=fx?.progress||0,ids=new Set
  let focus=null
  for(const seat of ['y','a']){
   const units=v?.players[seat].field.filter(c=>c.face&&/^[EM]/.test(c.zone))||[]
   for(const [i,c] of units.entries()){
    ids.add(c.id);let m=models.get(c.id)
    if(!m||m.count!==(c.materials?.length||0)){if(m)dispose(m.o);m=construct(stage,c);models.set(c.id,m)}
    const y=seat===lead,facing=b<.5?1:-1,active=e?.type==='summon'&&e.card===c.id
    const reveal=active?Math.min(1,Math.max(.005,(p-.22)*4)):1
    const x=(y?-1:1)*facing*(1.26+(i%3-((Math.min(3,units.length)-1)/2))*1.57)
    m.o.position.set(x,1.61+Math.sin(2*t+c.id)*.092+Math.floor(i/3)*.75,y?-4.7:-.4)
    if(cam&&(!e||e.type!=='summon')&&(b<.05||b>.95)){
     const count=Math.min(3,units.length),row=Math.floor(i/3)
     const xN=(y?-1:1)*((units.length===1?.198:.255)+(i%3-(count-1)/2)*.168)
     const offset=V(xN,.373+.25*row+.018*Math.sin(t*2.4+c.id),.3).unproject(cam).sub(cam.position)
     const z=9.6+row*1.42+i%2*.16
     offset.multiplyScalar(z/offset.clone().applyQuaternion(cam.quaternion.clone().invert()).z*-1)
     m.o.position.copy(stage.worldToLocal(offset.add(cam.position)))
    }
    m.o.rotation.y=(y?.22:-.22)+b*Math.PI+.08*Math.cos(t)
    let size=defSize(cards[c.key])*(units.length>1?.58:1)
    if(active){m.o.rotation.y=b*Math.PI-.52+.24*p;m.o.position.lerp(V(1.04*(1-2*b),2.55,-2.5),Math.min(1,(1-p)*6));size=(defSize(cards[c.key]))*(1+.94*Math.sin(Math.PI*p))}
    m.o.rotation.z=c.position==='defense'?-.31:0
    if(active||e?.type==='attack-impact'&&e.card===c.id)focus=m.o
    if(e?.type==='attack-impact'&&e.card===c.id){
     m.o.position.x+=(seat===lead?1:-1)*facing*.51*Math.sin(Math.PI*p)
     m.o.rotation.y+=(seat===lead?1:-1)*.7*Math.sin(Math.PI*p)
    }
    m.o.scale.setScalar(size*reveal);m.tick(t,reveal)
   }
  }
  for(const [id,m] of models)if(!ids.has(id)){dispose(m.o);models.delete(id)}
  if(e!==last){
   if(fxRoot)dispose(fxRoot);fxRoot=null;anim=[];last=e
   if(e&&['summon','attack-impact'].includes(e.type))effect(e)
  }
  light.intensity=0
  if(fxRoot){
   fxRoot.position.copy(focus?.position||V(0,2,-2.5));fxRoot.rotation.y=b*Math.PI
   if(e.type==='attack-impact'){
    const end=models.get(e.target)?.o.position||V(e.player===lead?1:-1,1,e.player===lead?-5:0)
    fxRoot.quaternion.setFromUnitVectors(V(0,0,1),end.clone().sub(fxRoot.position).normalize());fxRoot.scale.set(1,1,end.distanceTo(fxRoot.position)*.25)
   }else fxRoot.scale.setScalar(Math.min(1,Math.max(.001,Math.sin(Math.PI*p)*1.56)))
   light.color.setHex(fxColor(e.kind,e.player));light.position.copy(fxRoot.position);light.intensity=22*Math.sin(Math.PI*p)*(fx.flash??1)
   anim.forEach(fn=>fn(p,t))
  }
 }
}
