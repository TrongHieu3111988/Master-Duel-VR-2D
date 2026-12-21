import {allocate,overlap,extend,project} from './framing26.mjs'
import {materialSocket} from './vfx25.mjs'
import {ramp,summonStage} from './cinema.mjs'
import {T,V,group,mesh,flat,box,ball,ring,rod,panel,tau,glow} from './parts.mjs'
import {cards} from '../core/presentation.mjs'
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
function disposeTree(o){
 o.removeFromParent()
 o.traverse(m=>{
  if(m.geometry&&!m.isSprite&&!['BoxGeometry','SphereGeometry'].includes(m.geometry.type))m.geometry.dispose()
  m.material?.dispose()
 })
}
function strike(f,col,animate,style){
 const tint={fire:0xff752d,ice:0x8cdfff,lightning:0xffe672,magic:0xff7de9,mechanical:0x8be9ff,charge:0xf6ffff}
 if(tint[style]){
  col=tint[style]
  const cargo=group(f)
  for(let i=0;i<5;i++){
   const a=i*tau/5
   if(style==='mechanical'||style==='magic'||style==='charge'){
    const gate=ring(cargo,flat(i%2?col:0xffffff),.08+i*.055,.012,0,0,-.15*i,style==='mechanical'?6:24)
    gate.rotation.x=style==='magic'?i*.68:0
   }else if(style==='lightning'){
    let start=[0,0,0]
    for(let j=1;j<=7;j++){
     const next=[Math.cos(a+j)*.18,Math.sin(a-j)*.17,-.19*j]
     rod(cargo,flat(i%2?col:0xffffff),start,next,.014);start=next
    }
   }else{
    const shard=mesh(cargo,new T.OctahedronGeometry(.095),flat(i%2?col:0xffffff),Math.cos(a)*.14,Math.sin(a)*.14,-i*.12)
    shard.scale.z=style==='fire'?4.8:2.5
   }
  }
  animate(p=>{cargo.rotation.z=p*13;cargo.position.z=ramp(.17,.54,p)*4;cargo.visible=p>.15&&p<.66;cargo.scale.setScalar(.15+.92*Math.sin(Math.PI*ramp(.13,.68,p)))})
 }
 const charge=glow(f,col,0,0,0,1.45,1.45,.9)
 const impact=glow(f,0xffedd0,0,0,4,2.4,2.4,0)
 animate((p,t,strength)=>{
  charge.material.opacity=strength*Math.sin(Math.PI*ramp(.01,.45,p))
  impact.material.opacity=strength*Math.sin(Math.PI*ramp(.48,.84,p))
 })
 if(style==='slash'){
  for(let i=0;i<2;i++){
   const blade=mesh(f,new T.RingGeometry(.96,1.025,40,1,0,2.1),flat(i?col:0xfff6ba,{side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   animate(p=>{
    const k=ramp(.27+.11*i,.55+.11*i,p)
    blade.position.set((i?1:-1)*(k-.5),-.43,4*k)
    blade.rotation.set(.5,i?-.67:.67,(i?1:-1)*(2.2*k-1.1))
    blade.material.opacity=Math.sin(k*Math.PI);blade.visible=k>0&&k<1
   })
  }
  return
 }
 if(style!=='beam'){
  const shot=group(f)
  ball(shot,flat(0xf5ffff),0,0,0,.085)
  glow(shot,col,0,0,0,.84,.84,.88)
  for(let i=0;i<4;i++)glow(shot,col,0,0,-.1*(i+1),.38-i*.065,.38-i*.065,.73)
  animate(p=>{
   shot.position.z=4*ramp(.16,.53,p)
   shot.visible=p>.12&&p<.57
  })
  return
 }
 const core=group(f)
 animate(p=>{core.visible=p>.22;core.scale.z=Math.max(.001,ramp(.22,.54,p))})
 beam(core,col,animate)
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
import {entity,record} from './artwork.mjs'
export function slots(units,mine,anchor=0){
 const n=units.length,sign=mine?-1:1
 return units.map((c,i)=>{
  const row=n>3&&i>=Math.ceil(n/2)?1:0
  const count=n<=3?n:row?Math.floor(n/2):Math.ceil(n/2)
  const col=i-row*Math.ceil(n/2)
  return {x:sign*(.302+(col-(count-1)/2)*.545/count)+T.MathUtils.clamp(anchor*.07,-.033,.033),y:n>3?.365+row*.232:.529,
   depth:(mine?9.45:10.48)+row*1.18+.16*(i%2),w:(n===1?.576:.51/count),h:n>3?.19:.327}
 })
}
// Maximum span in route-local metres. Keep the same scale across both cameras.
// A smaller cell may cap a silhouette on crowded fields, never stretch either axis.
const profiles={
 small:[1.06,.027,2.82,.027],humanoid:[1.36,.003,1.63,.004],
 champion:[1.74,.005,1.5,.007],mechanical:[1.65,.012,2.35,.012],
 magical:[1.54,.017,1.76,.014],flying:[1.48,.024,2.06,.026],
 dragon:[3.66,.014,1.39,.014],boss:[2.03,.009,1.52,.011],
 marker:[1.66,0,1,0]
}
export function profile(k){
 const c=cards[k],r=record(k)
 if(!r.full)return 'marker'
 if(r.category==='dragon')return 'dragon'
 if(r.category==='mechanical')return 'mechanical'
 if(r.category==='humanoid')return c?.level>=7?'champion':'humanoid'
 if(r.category==='bird'||r.cut==='small'&&r.idle==='floating')return 'small'
 if(r.cut==='boss'||r.cut==='tall')return 'boss'
 return r.idle==='flying'?'flying':'magical'
}
// Reserve the broad upper lane for actual illustrations. Keep Tier C markers
// lower and pack them either side of the head instead of covering the face.
export function formation(units,mine,anchor=0){
 const out=slots(units,mine,anchor),sign=mine?-1:1
 const art=[],other=[]
 for(let i=0;i<units.length;i++){
  const c=units[i]
  if(c.face&&record(c.key).full)art.push(i)
  else other.push(i)
 }
 if(!art.length||art.length>3||other.length>4){
  if(units.length<=3)for(const cell of out)cell.y=.56
  return out
 }
 const cx=.315+T.MathUtils.clamp(anchor*sign*.15-.047,-.027,.03)
 const sw=.571/art.length
 for(const [i,id] of art.entries()){
  out[id]={x:sign*(cx+(i-(art.length-1)/2)*sw),y:.537,depth:(mine?9.55:10.22)+.22*(i%2),w:sw-.012,h:.315}
 }
 if(!other.length)return out
 const head=T.MathUtils.clamp(anchor*sign,.09,.605),count=other.length
 const left=Math.max(0,head-.122),right=Math.max(0,.544-head)
 const a=Math.round(count*left/(left+right))
 for(const [i,id] of other.entries()){
  const before=i<a,n=before?a:count-a,j=before?i:i-a
  const width=Math.min(.229,(before?left:right)/n)
  out[id]={x:sign*(before?.032+(j+.5)*width:.634-(j+.5)*width),y:.245,depth:(mine?9.74:10.51)+.16*(j%2),w:width*.945,h:.155}
 }
 return out
}
export function manager(stage,settings={}){
 const models=new Map(),light=new T.PointLight(0x89ffff,0,19)
 stage.add(light)
 let pack,stamp
 let last=null,fxRoot=null,anim=[],prior=0
 const animate=fn=>anim.push(fn),inv=new T.Matrix4(),transform=new T.Matrix4(),q=new T.Quaternion()
 function draw(t,v,fx,b,lead,cam,before,riders){
  const e=fx?.event,p=fx?.progress||0,summoning=e?.type==='summon',major=summoning&&fx.major
  const impact=e?.type==='attack-impact',exiting=e?.type==='move'&&e.from==='field'&&/^[ME]/.test(e.fromZone)
  const ids=new Set(),subjects=e?.groupIds||[e?.card],delta=t-prior;prior=t
  stage.updateWorldMatrix(true,false)
  transform.multiplyMatrices(inv.copy(stage.matrixWorld).invert(),cam.matrixWorld)
  q.setFromRotationMatrix(transform)
  const h=Math.tan(cam.fov*Math.PI/360),w=h*cam.aspect
  const locate=(x,y,z)=>V(x*w*z,y*h*z,-z).applyMatrix4(transform)
  const heroPos=locate(.197,.276,10.1)
  const signature=major&&e.kind==='synchro'
  const fly=major?ramp(.12,.32,p)*(1-ramp(.835,.997,p)):0
  // Account for camera travel and pose drift between slot allocations.
  const blocked=[],labels=[]
  if(riders&&v)for(const {body} of Object.values(riders)){
   const head=project(body.localToWorld(V(0,1.44,.19)),cam)
   const x=head[0],y=head[1],r=.046*Math.max(1,1.7/cam.aspect)
   blocked.push([x-r,y-.061,x+r,y+.084])
   const rect=[2,2,-2,-2]
   for(const y of [.01,1.15])for(const z of [-1.27,1.18])for(const x of [-.40,.40])extend(rect,project(body.localToWorld(V(x,y,z)),cam))
   blocked.push(rect)
  }
  let focus
  if(v&&riders){
   const roster=['y','a'].flatMap(id=>v.players[id].field.filter(c=>/^[EM]/.test(c.zone)))
   const art=c=>!!c.face&&!!record(c.key).full
   const next=[lead,b>.5,cam.fov.toFixed(1),JSON.stringify(settings.rig),b<.015||b>.985,cam.aspect.toFixed(2),...roster.map(c=>[c.id,c.controller,c.zone,art(c)].join('/'))].join(':')
   if(next!==stamp||(!fx&&pack?.transient)){
    stamp=next;pack=allocate(roster,cam,riders,lead,cam.aspect,art)
    pack.transient=!!fx
   }
  }
  for(const seat of ['y','a']){
   const units=v?.players[seat].field.filter(c=>/^[EM]/.test(c.zone))||[]
   const previous=before?.players[seat]?.field||[]
   const cast=e?.type==='activate'&&e.player===seat&&record(e.key).full&&!settings.reduce&&settings.tempo!=='Competitive'
   if(cast&&!units.some(c=>c.id===e.card)){
    units.push({id:e.card,controller:seat,face:true,key:e.key,zone:null})
   }
   const gone=exiting&&previous.find(c=>c.id===e.card)
   if(gone&&!units.some(c=>c.id===gone.id))units.push(gone)
   const materials=major&&e.player===seat&&p<.49?(e.materials||[]):[]
   for(const mat of materials){
    if(units.some(c=>c.id===mat.id))continue
    const source=previous.find(c=>c.id===mat.id)
    units.push(source||{...mat,controller:seat,face:!!mat.key})
   }
   const anchor=riders?.[seat]?.base.getWorldPosition(V()).project(cam).x||0
   const cells=formation(units,seat===lead,anchor)
   for(const [i,c] of units.entries()){
    const material=materials.findIndex(m=>m.id===c.id)
    const key=[c.face?c.key:'set',seat,c.face?c.materials?.length||0:0].join('/')
    ids.add(c.id)
    let m=models.get(c.id)
    if(m?.key!==key){
     m?.dispose();m=entity(c,!!settings.low);models.set(c.id,m);m.key=key;stage.add(m.root)
    }
    const obj=m.root,rec=m.rec,cell=pack?.get(c.id)||cells[i],index=subjects.indexOf(c.id)
    const active=summoning&&index!==-1,attack=impact&&e.card===c.id,target=impact&&e.target===c.id
    const effect=e?.type==='activate'&&e.card===c.id
    const thrust=attack?ramp(.22,.59,p)*(1-ramp(.64,1,p)):0
    const hit=target?Math.sin(Math.PI*ramp(.48,.9,p)):0
    const pulse=effect?Math.sin(p*Math.PI):0
    const f=delta>0&&delta<.16&&!settings.cut&&!settings.reduce?1-Math.exp(-delta*12):1
    const slot=m.slot??={...cell}
    for(const k of Object.keys(cell))slot[k]+=(cell[k]-slot[k])*f
    const hero=!!rec.full
    const [span,height,rate,bank]=profiles[hero?profile(c.key):'marker']
    const phase=rate*t+i*1.8+(seat==='y'?0:2.59)
    const motion=settings.reduce||!hero?0:1
    const bob=height*Math.sin(phase)*motion
    let size=Math.min(span,w*slot.depth*slot.w/m.width,h*slot.depth*slot.h/m.height)*rec.scale
    size*=hero?1+.007*Math.cos(phase)*motion:.94
    const pos=locate(slot.x+rec.offset[0],slot.y+bob+rec.offset[1],slot.depth+.121*Math.sin(phase*.87)*motion)
    let open=active?(major?signature?ramp(.599,.648,p):ramp(.505,.604,p):ramp(0,.45,p)):1
    let roll=(c.position==='defense'?-.105:0),energy=pulse+hit
    if(material>=0){
     const u=ramp(.21,.485,p),n=materials.length
     const angle=material*tau/n+u*(e.kind==='fusion'?5.7:e.kind==='xyz'?7.8:.94)
     const radius=(1-u)*(e.kind==='xyz'?.42:.31)
     if(e.kind==='synchro'){
      const [x,y]=materialSocket(material,n)
      pos.lerp(locate(x,y,10.1),ramp(.145,.225,p))
      pos.lerp(locate(.197,.27,10.1),ramp(.302,.405,p))
     }else if(e.kind==='ritual')pos.lerp(locate(.19+radius*Math.sin(angle),.02+u*.49,10),u)
     else if(e.kind==='link')pos.lerp(locate(.2+radius*Math.sign(Math.cos(angle)),.28+radius*Math.sign(Math.sin(angle)),10),u)
     else
     pos.lerp(locate(.197+radius*Math.cos(angle),.276+radius*Math.sin(angle)*.7,9.7),ramp(0,.52,u))
     size*=1+.25*Math.sin(u*Math.PI)-.62*u
     open=1-(e.kind==='synchro'?ramp(.302,.405,p):ramp(.265,.49,p));energy=.48+u
    }else if(active&&major){
     const n=subjects.length,wide=rec.cut==='wide'||m.width/m.height>2.7
     // The projection travels out of the tunnel, holds, then docks in its own zone.
     const drive=signature?ramp(.615,.694,p):ramp(.51,.64,p),settle=ramp(.733,.855,p)
     const fromDepth=14.8-7.45*drive+1.27*settle
     const peak=Math.exp(-(((p-(signature?.699:.646))/.029)**2))
     const heroX=(signature?.197:.224)+(index-(n-1)/2)*1.07/n
     const spot=locate(heroX+.061*(1-drive)-.041*settle,.277+.066*(1-drive)-.038*settle,fromDepth)
     pos.lerp(spot,fly)
     const limit=m.loaded?(wide?(signature?1.31:1.205):rec.cut==='small'?.69:1.05):.54
     const frame=Math.min(limit*w*fromDepth/(m.width*n),(signature?1.063:.935)*h*fromDepth/m.height)
     size=T.MathUtils.lerp(size,frame*(.56+.426*drive+.058*peak-.048*settle),fly)
     roll*=1-fly;energy=.2*Math.sin(open*Math.PI)
    }else if(major)size*=1-.72*fly
    if(gone===c){open=1-ramp(.05,.98,p);roll+=e.reason==='banish'?p*.54:0;energy=p}
    if(attack||target||effect){
     const dir=seat===lead?1:-1
     pos.add(V(dir*(1.22*thrust-.31*hit),.12*pulse,.42*thrust).applyQuaternion(q))
     roll+=dir*(thrust*.095+hit*.09);size*=1+.11*thrust+.18*pulse;energy+=attack?Math.sin(p*Math.PI):0
    }
    if(effect&&cast){
     pos.lerp(locate(0,.39,9.7),pulse)
     size=T.MathUtils.lerp(size,Math.min(.93*w*9.7/m.width,.49*h*9.7/m.height),pulse)
     if(!c.zone)open=ramp(0,.2,p)*(1-ramp(.72,1,p))
    }
    if(m.loaded){
     m.plane.rotation.z=bank*Math.sin(phase*.73)*motion*(1-fly)
     m.plane.rotation.y=.036*Math.sin(phase*.5)*motion*(1-fly)
    }
    obj.position.copy(pos);obj.quaternion.copy(q);obj.rotateZ(roll)
    obj.scale.setScalar(Math.max(.0001,size))
    obj.userData={slot:c.zone,owner:seat,card:c.face?c.key:null}
    m.update(t,open,energy*(fx?.flash??.8),{silhouette:active&&major&&m.loaded?1-(signature?ramp(.664,.697,p):ramp(.574,.642,p)):0,dissolve:gone===c||material>=0,far:!active&&slot.depth>11,compact:units.length>1&&!active&&material<0,reduce:settings.reduce,opacity:major&&!active?material<0?1-ramp(.01,.065,p)*(1-ramp(.87,1,p)):ramp(.225,.263,p):1})
    if(obj.visible){
     const rect=[2,2,-2,-2]
     for(const x of [-.5,.5])for(const y of [-.5,.5])extend(rect,project(m.plane.localToWorld(V(x,y,0)),cam))
     labels.push({obj,rect,art:m.loaded,hero:active&&major,priority:active||attack||target||effect||material>=0,m})
    }
    if(active||attack)focus=obj
   }
  }
  // Prioritize the reveal then active cards and hero artwork. Check the
  // projected quad after bank, defense tilt, pivot and attack displacement.
  const used=[],toCamera=transform.clone().invert()
  const rank=v=>4*+v.hero+2*+v.priority+ +v.art
  for(const item of labels.sort((a,b)=>rank(b)-rank(a))){
   const {obj,rect,art,hero,priority,m}=item
   const intersects=r=>blocked.some(box=>overlap(box,r)>0)||used.some(other=>overlap(other,r)>0)
   // Hero artwork has its own framed camera. Keep the player-visible
   // material transformation clear while the rest of the field fades.
   const cinematic=major&&p>.125&&p<.884
   let dest=rect
   const busy=intersects(rect)
   // Hold clearances briefly when banks oscillate near the safe boundary.
   if(busy)m.hold=t+.16
   const release=m.alternate&&delta>0&&delta<.16&&!settings.cut&&!settings.reduce
   if(!(hero&&art&&cinematic)&&(busy||release)){
    const ww=rect[2]-rect[0],hh=rect[3]-rect[1]
    const cx=(rect[2]+rect[0])/2,cy=(rect[3]+rect[1])/2
    let best=Infinity
    dest=null
    const consider=(x,y,bonus)=>{
     const cost=(cx-x)**2+.58*(cy-y)**2-bonus
     if(cost>=best||x-ww/2<.197||x+ww/2>.749||y-hh/2<.126||y+hh/2>.705)return
     const r=[x-ww/2,y-hh/2,x+ww/2,y+hh/2]
     if(!intersects(r)){best=cost;dest=r}
    }
    if(release&&!busy){
     const f=t<m.hold?0:1-Math.exp(-delta*15)
     const [x,y]=m.alternate
     if(Math.hypot(cx-x,cy-y)>.003)consider(x+(cx-x)*f,y+(cy-y)*f,1)
     if(!dest){m.alternate=null;used.push(rect);continue}
    }else if(m.alternate)consider(...m.alternate,.014)
    for(const y of [.132+hh/2,.201,.234,.27,.31,.37,.45,.56,.65]){
     for(let j=0;j<=16;j++)consider(.20+ww/2+(.545-ww)*j/16,y,0)
    }
    if(!dest){obj.visible=false;continue}
    const z=-obj.position.clone().applyMatrix4(toCamera).z
    obj.position.add(V((dest[0]-rect[0])*2*w*z,(rect[1]-dest[1])*2*h*z,0).applyQuaternion(q))
    m.alternate=[dest[0]+ww/2,dest[1]+hh/2]
   }else m.alternate=null
   used.push([dest[0]-.003,dest[1]-.005,dest[2]+.003,dest[3]+.005])
  }
  for(const [id,m] of models)if(!ids.has(id)){m.dispose();models.delete(id)}
  if(e!==last){
   if(fxRoot)disposeTree(fxRoot)
   fxRoot=null;anim=[];last=e
   if(e&&(summoning||impact)&&!settings.reduce){
    fxRoot=group(stage)
    const col=fxColor(e.kind,e.player)
    if(impact)strike(fxRoot,col,animate,record(e.key).attack)
    else summonStage(fxRoot,major?e:{...e,kind:'normal',materials:[]},col,animate,settings.low)
   }
  }
  light.intensity=0
  if(fxRoot){
   fxRoot.position.copy(major?heroPos:focus?.position||heroPos);fxRoot.quaternion.copy(q)
   if(impact){
    const end=models.get(e.target)?.root.position||V(e.player===lead?1:-1,1,e.player===lead?-5:0)
    fxRoot.quaternion.setFromUnitVectors(V(0,0,1),end.clone().sub(fxRoot.position).normalize())
    fxRoot.scale.set(1,1,Math.max(.001,end.distanceTo(fxRoot.position)*.25))
    fxRoot.visible=!!focus&&p<.85
   }else{
    const scale=major?Math.min(h*10.1/3.43,w*10.1/5.54):.49
    fxRoot.userData.halfWidth=w*10.1/scale
    fxRoot.userData.halfHeight=h*10.1/scale
    fxRoot.scale.setScalar(Math.max(.001,scale*ramp(0,.11,p)*(1-ramp(.82,.994,p))))
   }
   light.color.setHex(fxColor(e.kind,e.player));light.position.copy(fxRoot.position).add(V(0,.05,1.14).applyQuaternion(q))
   light.intensity=(major?7.2:2.8)*Math.sin(Math.PI*p)*(fx.flash??1)
   for(const fn of anim)fn(p,t,fx.flash??1)
  }
 }
 draw.dispose=()=>{for(const m of models.values())m.dispose();models.clear();if(fxRoot)disposeTree(fxRoot);light.removeFromParent()}
 return draw
}
