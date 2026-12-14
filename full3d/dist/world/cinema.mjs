import {T,V,group,mesh,flat,ball,ring,rod,panel,tau,glow,texture} from './parts.mjs'
import {cards} from '../core/presentation.mjs'

const mix=T.MathUtils.lerp
export const ramp=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const ink=(color,a=1)=>flat(color,{transparent:true,opacity:a,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
const radial=(r,a,z=0)=>[r*Math.cos(a),r*Math.sin(a),z]
const marks=new Map()
// Reusable vector atlases. Each disc is a depth-tested plane with its own transform.
function glyph(style){
 if(marks.has(style))return marks.get(style)
 const map=texture(768,768,g=>{
  g.translate(384,384);g.strokeStyle=g.fillStyle='#fff'
  g.shadowColor='#fff';g.shadowBlur=7;g.lineWidth=2
  const arc=(r,a=0,b=tau)=>{g.beginPath();g.arc(0,0,r,a,b);g.stroke()}
  const poly=(r,n,step=1,start=0)=>{
   g.beginPath()
   for(let i=0;i<=n;i++){let a=start+i*tau/n*step;g.lineTo(Math.sin(a)*r,Math.cos(a)*r)}
   g.stroke()
  }
  if(style==='net'){
   for(let i of [352,338,263,257])poly(i,8)
   for(let j=0;j<8;j++){
    g.rotate(tau/8);g.strokeRect(-12,275,24,21);g.strokeRect(-6,280,12,11)
    for(let i=0;i<6;i++)g.fillRect(26+i*11,308-i*4.6,6,7)
   }
  }else if(style==='altar'){
   for(let i of [353,344,297,289,176,166,92])arc(i)
   poly(285,7,3);poly(352,7,2);poly(174,7)
   for(let j=0;j<28;j++){
    g.rotate(tau/28);g.beginPath();g.moveTo(-12,310);g.lineTo(0,330);g.lineTo(12,310)
    if(j%2)g.lineTo(-14,310)
    if(j%3)g.lineTo(-10,335)
    g.stroke();g.strokeRect(19,312,6,14)
   }
  }else if(style==='star'){
   g.beginPath()
   for(let i=0;i<=8;i++){let a=tau*i/8,r=i%2?58:i%4?241:365;g.lineTo(r*Math.sin(a),r*Math.cos(a))}
   g.fill()
   let c=g.createRadialGradient(0,0,0,0,0,363);c.addColorStop(0,'white');c.addColorStop(.35,'rgba(255,255,255,.28)');c.addColorStop(1,'rgba(255,255,255,0)')
   g.fillStyle=c;g.fillRect(-372,-372,744,744)
  }else{
   g.lineWidth=4;arc(319);g.lineWidth=2;arc(332)
   for(let i=0;i<24;i++){
    g.rotate(tau/24)
    if(i%3===0){
     g.strokeRect(-18,-348,36,43);g.fillRect(-5,-332,10,10)
     arc(310,.08,.59)
    }else {g.fillRect(-1,-337,3,22);arc(348,-.06,.06)}
    for(let j=0;j<5;j++)g.fillRect(18+j*10,-331+j,2.6,7)
   }
  }
 })
 marks.set(style,map)
 return map
}
function seal(parent,kind,col,r,alpha=1){
 const mat=ink(col,alpha);mat.map=glyph(kind)
 const m=mesh(parent,new T.PlaneGeometry(r*2,r*2),mat)
 m.renderOrder=4
 return m
}
function strip(parent,fn,n,color,alpha){
 const pos=[],idx=[]
 for(let i=0;i<=n;i++){
  pos.push(...fn(i/n,0),...fn(i/n,1));let a=i*2
  if(i)idx.push(a-2,a-1,a,a,a-1,a+1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setIndex(idx)
 return mesh(parent,geometry,ink(color,alpha))
}
const markerAngles={'→':0,'↗':1,'↑':2,'↖':3,'←':4,'↙':5,'↓':6,'↘':7}
// Only public material facts from the accepted summon determine geometry.
// Animation callbacks are stateless in p and support scrubbing and skip.
export function summonStage(f,e,col,animate,low=false){
 const k=e.kind,units=e.materials||[],white=0xf0ffff
 const core=group(f),flare=glow(core,col,0,0,-.9,6,6,.46)
 const pulse=glow(core,white,0,0,-.12,4,4,.6)
 animate((p,t,brightness)=>{
  pulse.material.opacity=brightness*.76*Math.exp(-((p-.605)**2)/.002)
  flare.material.opacity=(.12+.38*brightness)*Math.sin(p*Math.PI)
  core.visible=p>.07
 })
 if(k==='synchro'){
  const levels=tuner=>units.filter(c=>!!(c.tuner??cards[c.key]?.tuner)===tuner).reduce((n,c)=>n+(c.level??cards[c.key]?.level??0),0)
  const n=levels(true),count=levels(false)
  for(let i=0;i<n;i++){
   const plane=seal(core,'ring',i%2?0x27ffbb:0x24ff89,2.44)
   animate((p,t)=>{
    const enter=ramp(.16+i*.015,.40+i*.009,p)
    const turn=ramp(.47,.67,p),depth=i/Math.max(1,n-1)
    plane.position.set(0,mix(.07,.68-depth*1.56,turn),mix(-3.6+depth*4.7+1.1*enter,-.86+.46*depth,turn))
    plane.scale.setScalar(.02+enter*(.82+depth*.23+Math.sin(enter*Math.PI)*.16))
    plane.rotation.set(mix(.13,depth>.5?1.32:-.38,turn),.12,(i%2?-1:1)*(p*3+i*.83))
    plane.material.opacity=(.95-.17*turn)*enter
   })
  }
  for(let i=0;i<count;i++){
   const star=seal(core,'star',white,.34)
   animate((p,t)=>{
    const phase=i*tau/count+.37,swirl=ramp(.28,.55,p)
    const a=phase+swirl*1.59,r=mix(1.12+.27*Math.cos(phase),2.44,swirl)
    star.position.set(Math.cos(a)*r,Math.sin(a)*r*.78,mix(-i*.43+.85,-.22,swirl))
    star.rotation.z=t*.54+phase;star.scale.setScalar(.13+ramp(.23,.35,p)*(.74+.16*Math.cos(t*5+phase)))
    star.visible=p>.22;star.material.opacity=.97-.19*ramp(.48,.74,p)
   })
  }
  // One draw for the travelling filaments. The count of procedural rings above
  // remains exactly the effective tuner level, independent of the speed lines.
  const rails=[],tints=[],lanes=low?34:88
  for(let i=0;i<lanes;i++){
   const a=i*2.399963,r=1.35+(i%13)*.071,z=-7+(i%17)*.46
   rails.push(...radial(r,a,z),...radial(r+.09,a,z+.42+(i%11)*.16))
   tints.push(.01,.05,.12,...(i%4?[.16,.98,.66]:[.84,.98,1]))
  }
  const lanesGeo=new T.BufferGeometry()
  lanesGeo.setAttribute('position',new T.Float32BufferAttribute(rails,3))
  lanesGeo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  const streaks=new T.LineSegments(lanesGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  core.add(streaks)
  animate((p,t,flash)=>{
   const travel=ramp(.235,.605,p)
   streaks.visible=travel>0&&travel<1
   streaks.position.z=-1+travel*6.4
   streaks.rotation.z=travel*.28
   streaks.scale.set(.74+travel*.65,.74+travel*.65,1)
   streaks.material.opacity=Math.sin(travel*Math.PI)*flash*.72
  })
  // Stardust wakes follow the selected stars into the vanishing point.
  if(e.key==='stardust'){
   for(let i=0;i<count;i++){
    const trace=strip(core,(u,j)=>{
     const a=i*tau/count+u*2.49
     return radial(.15+u*2.69+j*.034,a,-4.2+u*5.49)
    },32,i%2?0x58ecff:0xd9fff3,.71)
    animate((p,t,brightness)=>{
     const u=ramp(.23,.59,p)
     trace.visible=u>0&&u<1;trace.rotation.z=1.2*u
     trace.scale.setScalar(.25+u*.88);trace.material.opacity=brightness*Math.sin(u*Math.PI)*.84
    })
   }
   for(let i=0;i<(low?5:11);i++){
    const star=seal(core,'star',i%3?0xbeffff:white,.22)
    animate((p,t,flash)=>{
     const t0=.51+(i%5)*.023,k=ramp(t0,t0+.24,p)
     star.visible=k>0&&k<1
     star.position.set(((i*7)%11-5)*.49,.45*Math.cos(i*8.7)+.82*k,.11+.6*k)
     star.rotation.z=t*.43+i
     star.scale.setScalar(.4+1.6*Math.sin(k*Math.PI))
     star.material.opacity=flash*Math.sin(k*Math.PI)
    })
   }
  }
  // A bank of curved light ribbons converges along the camera axis. One buffer per bank.
  for(let bank=0;bank<2;bank++){
   const geo=new T.BufferGeometry(),xyz=[],indices=[]
   const n=low?14:32
   for(let i=0;i<n;i++){
    const alpha=i*tau/n+bank*.08
    for(let j=0;j<=16;j++){
     const u=j/16,a=alpha+.42*u*u,r=(1.45+.82*u)*(1+.075*Math.sin(i*7))
     const width=(.01+.048*u)*(i%3?1:1.7)
     const s=xyz.length/3
     xyz.push(...radial(r,a,-9+13*u),...radial(r,a+width,-9+13*u))
     if(j)indices.push(s-2,s-1,s,s,s-1,s+1)
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(indices)
   const jet=mesh(core,geo,ink(bank?0x66ffb6:0x60eaff))
   animate((p,t,brightness)=>{
    const u=ramp(.335,.636,p)
    jet.visible=u>0&&u<1
    jet.scale.set(.32+1.6*u,.32+1.6*u,1)
    jet.rotation.z=bank?u*1.33:-u*.93
    jet.position.z=u*4
    jet.material.opacity=Math.sin(Math.PI*u)*brightness*.38
   })
  }
  const tunnel=group(core)
  for(let i=0;i<6;i++){
   const ray=strip(tunnel,(u,j)=>radial(1.5+u*.62,tau*i/6+u*.34+j*.018,-6+u*8),16,i%2?col:white,.72)
   ray.renderOrder=2
  }
  animate(p=>{
   tunnel.rotation.z=p*3.4;tunnel.visible=p>.31&&p<.62
   tunnel.scale.setScalar(.02+ramp(.31,.46,p)*(1+ramp(.46,.62,p)*2))
  })
 }else if(k==='fusion'){
  const vortex=group(core)
  for(let i=0;i<6;i++){
   const tint=[0x6a57ff,0xff803d,0xe439ff][i%3]
   for(let band=0;band<2;band++){
    const spiral=strip(vortex,(u,j)=>radial(.03+u*2.8,i*tau/6-u*3.54+j*(band?.032:.53),-.36-2.8*(1-u)**2),42,band?white:tint,band?.69:.59)
    spiral.renderOrder=band
   }
  }
  animate(p=>{vortex.rotation.z=5*p+6*ramp(.26,.54,p);vortex.position.z=-.86+1.18*ramp(.44,.56,p);vortex.scale.setScalar(.02+ramp(.09,.34,p)*(1-.27*ramp(.45,.72,p)))})
 }else if(k==='xyz'){
  const hole=ball(core,0x090117,0,0,-1.63,1.52)
  const disk=group(core,0,0,-1.48)
  for(let i=0;i<7;i++){
   const band=strip(disk,(u,j)=>radial(1.5+i*.095+j*(i?.027:.17),u*(i?4.8:tau)+i*2,0),65,i%2?0xff9c47:0xffdfbd,i?.7:1)
   if(i>0)band.rotation.x=1.16+.061*i
  }
  animate(p=>{disk.rotation.x=.52*(1-ramp(.18,.53,p));disk.rotation.z=-p*1.9;hole.scale.setScalar(1.49*(1-.43*ramp(.44,.7,p)));disk.scale.setScalar(1-.26*ramp(.44,.7,p))})
 }else if(k==='ritual'){
  for(let i=0;i<3;i++){
   const altar=seal(core,'altar',[0x61f3ff,0xffcb57,0x91a9ff][i],i===1?1.54:2.48,.85)
   altar.position.z=i===2?-1.46:0
   animate(p=>{
    altar.rotation.set(i===2?.03:1.25,0,(i%2?1:-1)*(p*2.62+.48))
    altar.position.y=i===2?0:-1.26+i*.24+.58*(1-ramp(.18,.65,p))
    altar.scale.setScalar(.03+ramp(.1,.45,p))
   })
  }
  for(let i=0;i<7;i++){
   const a=tau*i/7
   const pillar=strip(core,(u,j)=>[1.8*Math.sin(a)+j*.062,-1.18+u*2.53,1.8*Math.cos(a)],2,0xffdd9d,.45)
   animate(p=>{pillar.material.opacity=.8*ramp(.23,.47,p)*(1-ramp(.54,.74,p))})
  }
 }else if(k==='link'){
  const gate=seal(core,'net',0x50c2ff,2.4)
  gate.position.z=-.62
  const links=(cards[e.key]?.markers||[]).map(m=>markerAngles[m]).filter(Number.isFinite)
  for(let j=0;j<8;j++){
   const arm=group(core,0,0,-.44);arm.rotation.z=j*tau/8
   const on=links.includes(j),tip=panel(arm,ink(on?0xff4422:0x265ede,on?1:.56),[1.74,-.25,0],[2.17,0,0],[1.74,.25,0],[1.84,0,0])
   if(on)glow(arm,0xff5514,1.96,0,.14,.93,.93,.87)
   const data=strip(arm,(u,b)=>[2.09+u*1.12,b*.036,u*1.6],4,0x59ddff,.72)
   animate(p=>{
    const pos=1-((p*3+j*.33)%1)
    data.position.x=pos*.74;data.material.opacity=on?Math.sin(Math.PI*pos):.12
    tip.position.x=on?.13*Math.sin(p*9):0
   })
  }
  animate(p=>{gate.rotation.z=(1-ramp(.07,.42,p))*Math.PI/2})
 }else if(k==='pendulum'){
  for(let s of [-1,1]){
   const column=group(core,s*2.33,0,-.38),tint=s<0?0x48deff:0xff435f
   const jewel=mesh(column,new T.OctahedronGeometry(.24),flat(tint))
   for(let j of [-1,1]){
    const blade=mesh(column,new T.OctahedronGeometry(.23),ink(tint,.9),0,j*.97,0)
    blade.scale.set(.71,3.78,.71)
    glow(column,tint,0,j*.65,.05,.65,2.7,.88)
   }
   animate(p=>{column.scale.y=.02+ramp(.07,.39,p);jewel.rotation.y=p*6})
  }
  const swing=group(core,0,1.94,-1)
  rod(swing,ink(white),[0,0,0],[0,-2.96,0],.022)
  mesh(swing,new T.OctahedronGeometry(.28),flat(0xffd056),0,-3,0).scale.y=1.8
  glow(swing,0xffd027,0,-3,.08,1.21)
  const arc=strip(swing,(u,b)=>[Math.sin(u*.67)*(3+b*.06),-Math.cos(u*.67)*(3+b*.06),0],32,0xffd587,.86)
  animate(p=>{swing.rotation.z=Math.cos(p*8.7)*.83;arc.scale.x=Math.sin(p*8.7)})
 }else{
  const floor=seal(core,'ring',col,1.34)
  floor.rotation.x=1.25;floor.position.y=-.75
  animate(p=>floor.rotation.z=p*1.68)
 }
 const dust=new T.BufferGeometry(),pos=[],colors=[]
 for(let i=0,n=low?176:436;i<n;i++){
  const a=i*2.4,r=.89+(i*149%211)/82
  pos.push(r*Math.cos(a),r*Math.sin(a),Math.sin(i)*2)
  colors.push(...new T.Color(i%3?col:white).toArray())
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(pos,3));dust.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const stars=new T.Points(dust,new T.PointsMaterial({size:.085,vertexColors:true,map:glyph('star'),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 core.add(stars)
 animate((p,t,brightness)=>{
  stars.rotation.z=p*(k==='fusion'?4.7:k==='xyz'?-3.6:1.2)
  stars.position.z=k==='synchro'?2.3*p:0
  stars.position.y=k==='ritual'?p*1.74-.87:0
  stars.scale.setScalar(.52+.72*ramp(.28,.64,p))
  stars.material.opacity=.32+brightness*.57
 })
}
