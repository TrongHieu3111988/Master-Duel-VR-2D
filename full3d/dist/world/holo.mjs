import {ramp,summonStage} from './cinema.mjs'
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
 const dragon=c.key==='apex'||['luster','alexandrite','blueeyes','guard','rail'].includes(c.key)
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
 // Distinct development silhouettes for the original local bosses.
 if(c.key==='twin'){
   for(let side of [-1,1]){
    const array=group(o,.44*side,.38,-.19);wings.push(array)
    for(let j=0;j<4;j++){
     crystal(array,j%2?ink:plate,(.19+j*.15)*side,.14-j*.21,-.19,.096,.66-j*.069,.14).rotation.z=-side*1.12
     crystal(array,edge,(.53+j*.14)*side,.31-j*.21,-.18,.078,.32,.086).rotation.z=-side*1.12
    }
    bake(array)
   }
 }
 if(c.key==='warden'){
   for(let i=0;i<9;i++){
    let a=tau*i/9
    crystal(o,i%2?fire:edge,Math.sin(a)*.81,.21+Math.cos(a)*.81,-.29,.117,.292,.072).rotation.z=-a
   }
   ring(o,fire,.82,.022,0,.21,-.28)
   rod(o,fire,[-.57,-.85,.39],[-.57,1.01,.39],.026)
   ring(o,fire,.172,.026,-.57,1,.39)
 }
 if(c.key==='vector'){
   for(let side of [-1,1]){
    crystal(o,plate,side*.52,.49,.21,.186,.19,.23)
    crystal(o,edge,side*.52,.49,.38,.137,.076,.17)
    crystal(o,fire,side*.6,.64,.11,.088,.31,.09).rotation.z=-side*.34
   }
 }
 if(c.key==='rotor'){
   for(let i=0;i<6;i++){
    const a=tau*i/6
    crystal(o,ink,Math.sin(a)*.82,Math.cos(a)*.82,0,.146,.426,.127).rotation.z=-a-.78
    crystal(o,fire,Math.sin(a)*.94,Math.cos(a)*.94,.04,.067,.267,.088).rotation.z=-a-.78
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
// Clone materials and animate the authored pivot hierarchy. The private model
// owns the source geometry, so a departing instance never frees shared buffers.
export function buildHero(glbScene,seat='y'){
 const root=glbScene.clone(true),parts={},mats=new Map()
 const u={uPulse:{value:0},uReveal:{value:1},uSide:{value:new T.Color(seat==='y'?0x68edff:0xed86ff)}}
 root.traverse(obj=>{
  if(obj.name)parts[obj.name]=obj
  if(!obj.isMesh)return
  if(!mats.has(obj.material)){
   const m=obj.material.clone()
   m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u)
    shader.fragmentShader='uniform float uPulse,uReveal; uniform vec3 uSide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float scan=sin(gl_FragCoord.y*1.36-uPulse*4.2);
      float mask=fract(sin(dot(floor(gl_FragCoord.xy/1.5),vec2(31.79, 71.43)))*1847.465);
      if(mask>uReveal)discard;
      float rim=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.3);
      outgoingLight*=0.97+0.028*scan;
      outgoingLight+=uSide*(.36*rim+.24*(1.-uReveal));
      #include <opaque_fragment>`)
   }
   m.customProgramCacheKey=()=> 'mc-constellation-2'
   mats.set(obj.material,m)
  }
  obj.material=mats.get(obj.material)
 })
 function update(t,open=1,attack=0){
  u.uPulse.value=t;u.uReveal.value=ramp(0,.6,open)
  for(const [key,s] of [['WingL',-1],['WingR',1]]){
   const a=parts[key]
   if(!a)continue
   a.rotation.y=s*(1.14*(1-open)+.077*Math.sin(t*2.6)+.29*attack)
   a.rotation.z=s*(.136*Math.sin(t*2.6-.63)+.12*Math.sin(open*Math.PI)-.26*attack)
  }
  if(parts.Head)parts.Head.rotation.set(.071*Math.cos(t*2.6)-.14*attack,.32+.11*Math.sin(t*1.3)-.22*attack,.06*Math.sin(t*1.8))
  if(parts.Jaw)parts.Jaw.rotation.x=.23+.063*(1+Math.sin(t*2.3))+.38*attack+.26*Math.sin(open*Math.PI)
  for(let j=1;j<=3;j++){
   let tail=parts['Tail'+j]
   if(tail){tail.rotation.y=.17*Math.sin(t*2.4-j*.54);tail.rotation.x=.09*Math.cos(t*2.36-j*.42)}
  }
 }
 return {root,update,dispose(){root.removeFromParent();for(const m of mats.values())m.dispose()}}
}
function disposeTree(o){
 o.removeFromParent()
 o.traverse(m=>{
  if(m.geometry&&!m.isSprite&&!['BoxGeometry','SphereGeometry'].includes(m.geometry.type))m.geometry.dispose()
  m.material?.dispose()
 })
}
export function buildMonster(key,seat='y'){
 if(key==='stardust'||!cards[key])throw Error('A dedicated model is required')
 const m=construct(null,{key,controller:seat,materials:[]})
 return {root:m.o,update(t,open=1,attack=0){m.tick(t,open);m.o.rotation.x=attack*.17},dispose:()=>disposeTree(m.o)}
}
function silhouette(stage,c,source){
 const owner=c.controller==='y'?0x49ecff:0xe785ff
 if(!c.face){
  const o=group(stage)
  box(o,flat(owner),0,0,0,.87,1.16,.043)
  box(o,flat(0x16142d),0,0,0,.8,1.1,.053)
  ring(o,flat(owner),.265,.021,0,0,.036,6)
  return {o,tick(){},height:1.16,width:.87,remove:()=>disposeTree(o)}
 }
 if(c.key==='stardust'){
  if(!source)return null
  const hero=buildHero(source,c.controller),o=hero.root;stage.add(o)
  return {o,tick:hero.update,height:4.6,width:10,remove:hero.dispose}
 }
 const m=construct(stage,c)
 const wide=['luster','alexandrite','blueeyes','guard','rail','apex','twin'].includes(c.key)
 return {...m,height:2.04,width:wide?3.51:2.19,remove:()=>disposeTree(m.o)}
}
function beam(f,col,animate){
 const line=flat(col),white=flat(0xffffff)
 rod(f,line,[0,0,0],[0,0,4],.117,.035);rod(f,white,[0,0,0],[0,0,4],.049)
 glow(f,col,0,0,3.8,2)
 for(let i=0;i<4;i++){
  const r=ring(f,i===3?white:line,.2,.02)
  animate(p=>{r.position.z=((p*2+i/4)%1)*4;r.scale.setScalar(.5+r.position.z*.42)})
 }
}
// Projecting screen-safe cells into route-local world space preserves real
// depth while avoiding riders and side panels even on wide displays.
export function manager(stage,settings={}){
 const models=new Map,light=new T.PointLight(0x89ffff,0,14)
 stage.add(light)
 let source=null,last=null,fxRoot=null,anim=[]
 const animate=fn=>anim.push(fn)
 const inv=new T.Matrix4(),fromCamera=new T.Matrix4(),q=new T.Quaternion(),spin=new T.Quaternion()
 function draw(t,v,fx,b,lead,cam){
  const e=fx?.event,p=fx?.progress||0,ids=new Set(),summoning=e?.type==='summon',major=summoning&&fx.major
  if(!cam)return
  stage.updateWorldMatrix(true,false)
  fromCamera.multiplyMatrices(inv.copy(stage.matrixWorld).invert(),cam.matrixWorld)
  q.setFromRotationMatrix(fromCamera)
  const h=Math.tan(cam.fov*Math.PI/360),w=h*cam.aspect
  const locate=(x,y,z)=>V(x*w*z,y*h*z,-z).applyMatrix4(fromCamera)
  const cardIds=e?.groupIds?.length?e.groupIds:[e?.card]
  const heroPos=locate(.195,.302,10.1)
  const fly=major?ramp(.085,.25,p)*(1-ramp(.863,.997,p)):0
  let focus=null
  for(const seat of ['y','a']){
   const units=v?.players[seat].field.filter(c=>/^[EM]/.test(c.zone))||[]
   for(const [i,c] of units.entries()){
    ids.add(c.id)
    let m=models.get(c.id)
    const key=[c.face?c.key:'set',c.controller,c.materials?.length||0].join(':')
    if(!m||m.key!==key){
     if(m){m.remove();models.delete(c.id)}
     m=silhouette(stage,c,source)
     if(!m)continue
     m.key=key;models.set(c.id,m)
    }
    const mine=seat===lead,n=units.length,sign=mine?-1:1
    const row=n>3&&i>=3?1:0,count=n<=3?n:row?n-3:3,col=i-row*3
    const x=sign*((n===1?.382:.315)+(col-(count-1)/2)*(.525/count))
    const y=(n>3?(row?.624:.357):.541)+.012*Math.sin(2*t+c.id)
    const depth=9.41+row*1.28+i%2*.19
    m.o.position.copy(locate(x,y,depth))
    const groupIndex=cardIds.indexOf(c.id),active=summoning&&groupIndex!==-1
    const attack=e?.type==='attack-impact'&&e.card===c.id
    const targeted=(e?.type==='attack-impact'||e?.type==='activate')&&e.target===c.id
    const thrust=attack?Math.sin(Math.PI*p):0
    let size=Math.min(w*depth*((n===1?.425:.53)/count)/m.width,h*depth*(n>3?.215:n>1?.31:.347)/m.height)
    if(c.face&&!cards[c.key]?.extra&&!cards[c.key]?.ritual)size*=.83
    let yaw=sign*-.23+.092*Math.cos(1.7*t)
    if(active&&major){
     const count=cardIds.length,offset=groupIndex-(count-1)/2
     const spot=locate(.195+offset*(1.04/count),.302+.073*Math.sin(p*4+groupIndex),10.1)
     m.o.position.lerp(spot,fly)
     const heroScale=Math.min(1.064*w*10.1/(m.width*count),(count>1?.684:.852)*h*10.1/m.height)
     size=T.MathUtils.lerp(size,heroScale,fly)
     yaw=T.MathUtils.lerp(yaw,(c.key==='stardust'?.132:-.32)+.84*(p-.71),fly)
    }else if(major)size*=1-.72*fly
    if(attack){m.o.position.add(V(-sign*.72*thrust,0,thrust*.38).applyQuaternion(q));yaw-=sign*.68*thrust}
    if(targeted){size*=1+.092*Math.sin(Math.PI*p);yaw+=.12*Math.sin(Math.PI*4*p)}
    const open=active?(major?ramp(.45,.684,p):ramp(0,.45,p)):1
    m.o.visible=open>0
    m.o.quaternion.copy(q).multiply(spin.setFromEuler(new T.Euler(-.08,yaw,c.position==='defense'?-.33:0)))
    m.o.scale.setScalar(Math.max(.0001,size*(active&&major?.24+.76*open:open)))
    m.tick(t,open,thrust)
    if(active||attack)focus=m.o
   }
  }
  for(const [id,m] of models)if(!ids.has(id)){m.remove();models.delete(id)}
  if(e!==last){
   if(fxRoot)disposeTree(fxRoot)
   fxRoot=null;anim=[];last=e
   if(e&&(summoning||e.type==='attack-impact')&&!settings.reduce){
    fxRoot=group(stage)
    const col=fxColor(e.kind,e.player)
    if(e.type==='attack-impact')beam(fxRoot,col,animate)
    else summonStage(fxRoot,major?e:{...e,kind:'normal',materials:[]},col,animate,settings.low)
   }
  }
  light.intensity=0
  if(fxRoot){
   fxRoot.position.copy(major?heroPos:focus?.position||heroPos);fxRoot.quaternion.copy(q)
   if(e.type==='attack-impact'){
    const end=models.get(e.target)?.o.position||V(e.player===lead?1:-1,1,e.player===lead?-5:0)
    fxRoot.quaternion.setFromUnitVectors(V(0,0,1),end.clone().sub(fxRoot.position).normalize())
    fxRoot.scale.set(1,1,Math.max(.001,end.distanceTo(fxRoot.position)*.25))
   }else{
    const scale=major?Math.min(h*10.1/3.43,w*10.1/5.54):.49
    fxRoot.scale.setScalar(Math.max(.001,scale*ramp(0,.11,p)*(1-ramp(.82,.994,p))))
   }
   light.color.setHex(fxColor(e.kind,e.player));light.position.copy(fxRoot.position).add(V(0,.05,1.14).applyQuaternion(q))
   light.intensity=(major?4.2:2.8)*Math.sin(Math.PI*p)*(fx.flash??1)
   for(const fn of anim)fn(p,t,fx.flash??1)
  }
 }
 draw.bindHero=scene=>{source=scene}
 draw.dispose=()=>{for(const m of models.values())m.remove();models.clear();if(fxRoot)disposeTree(fxRoot);light.removeFromParent()}
 return draw
}
