import {lattice} from './lattice27.mjs'
// Shared framing coordinates in normalized device space, identical for the material and its wake.
export function materialSocket(i,n){
 const row=n>4?Math.floor(i/Math.ceil(n/2)):0
 const count=n>4?(row?Math.floor(n/2):Math.ceil(n/2)):n
 const col=i-row*Math.ceil(n/2)
 return [.197+(col-(count-1)/2)*Math.min(.63,1.02/Math.max(1,count-1)),.242-.205*row]
}

import {T,V,mesh,flat,tau,texture,glow} from './parts.mjs'
import {cards} from '../core/presentation.mjs'
const smooth=(a,b,p)=>T.MathUtils.smoothstep(p,a,b)
const blend=T.MathUtils.lerp
const beat=(t,k,w)=>Math.exp(-Math.pow((t-k)/w,2))
const profiles={
 synchro:{focus:0x081833,accent:0x57ffc4,sparks:[94,212],roll:.38},
 fusion:{focus:0x140b37,accent:0x97a8ff,sparks:[84,181],roll:1.33},
 xyz:{focus:0x080616,accent:0xffc450,sparks:[95,222],roll:-1.04},
 ritual:{focus:0x0f1e48,accent:0xffde81,sparks:[68,174],roll:.65},
 link:{focus:0x031640,accent:0x65eaff,sparks:[62,140],roll:0},
 pendulum:{focus:0x120939,accent:0x74f0ff,sparks:[62,134],roll:.39}
}
export const vfxProfile=(e,low)=>{
 const v=profiles[e.kind]
 return v?{...v,owner:e.player,quality:low?'low':'full',particleLimit:v.sparks[low?0:1],sound:e.kind,impact:e.kind==='synchro'?.69:.605}:null
}
let fieldMap,ringMap
// This layer attenuates competing city luminance behind the subject only.
// A foreground rider still occludes the projection by depth.
export function chamber(parent,v,animate){
 if(v.sound==='synchro')aperture(parent,animate)
 fieldMap??=texture(256,256,g=>{
  const a=g.createRadialGradient(128,128,0,128,128,128)
  for(const [p,b] of [[0,1],[.32,.98],[.55,.71],[.82,.13],[1,0]])a.addColorStop(p,'rgba(255,255,255,'+b+')')
  g.fillStyle=a;g.fillRect(0,0,256,256)
 })
 const shade=mesh(parent,new T.PlaneGeometry(1,1),flat(v.focus,{map:fieldMap,transparent:true,depthWrite:false}),0,-.28,-1.86)
 shade.renderOrder=-1
 const ray=glow(parent,v.accent,0,0,-.58,6,.4,0)
 animate((p,t,b)=>{
  const wake=smooth(.17,.43,p)*(1-smooth(.82,.97,p)),hit=beat(p,v.impact,.033)
  shade.visible=wake>0;shade.scale.set(17+hit*2,10+1.74*wake,1)
  shade.material.opacity=wake*(.62+.24*beat(p,.49,.12)+(v.sound==='synchro'?.23*beat(p,.667,.069):0))
  ray.visible=hit>.01&&b>0;ray.material.opacity=b*hit;ray.scale.set(2+13*smooth(.56,.66,p),.08+.6*hit,1)
 })
}
function hoopMap(){
 return ringMap??=texture(1024,1024,g=>{
  g.translate(512,512)
  const radial=g.createRadialGradient(0,0,328,0,0,500)
  for(const [x,c] of [[0,0],[.29,.045],[.484,.27],[.59,.74],[.61,1],[.647,.28],[1,0]])
   radial.addColorStop(x,'rgba(145,255,201,'+c+')')
  g.fillStyle=radial;g.fillRect(-512,-512,1024,1024)
  g.strokeStyle=g.fillStyle='white'
  function hoop(radius,start,end,width){
   g.beginPath();g.arc(0,0,radius,start,end);g.lineWidth=width;g.stroke()
  }
  hoop(434,0,tau,5);hoop(412,0,tau,2)
  for(let i=0;i<18;i++){
   g.rotate(tau/18)
   hoop(459,.014,.31,2)
   if(!(i%3)){
    hoop(448,.076,.323,8)
    g.beginPath();g.moveTo(476,0);g.lineTo(432,11);g.lineTo(376,0);g.lineTo(432,-11);g.fill()
   }else hoop(403,.04,.292,2)
   for(let j=0;j<10;j++){
    g.rotate(tau/180);g.fillRect(465,-1.6,j%5?7:16,3.2)
   }
   g.rotate(-tau/18)
  }
 })
}
// A single reusable buffer follows the same trajectories as the heads. Segments
// taper in width and lose luminance toward the tail, even when seeking backwards.
function wakes(parent,tracks,steps,animate){
 const pos=new T.BufferAttribute(new Float32Array(tracks.length*(steps+1)*6),3)
 const colors=[],index=[],geom=new T.BufferGeometry()
 pos.setUsage(T.DynamicDrawUsage)
 for(const [i,path] of tracks.entries()){
  const c=new T.Color(path.color)
  for(let j=0;j<=steps;j++){
   const a=(i*(steps+1)+j)*2,u=j/steps
   for(let side=0;side<2;side++)colors.push(c.r*u*u,c.g*u*u,c.b*u*u)
   if(j>0)index.push(a-2,a-1,a,a,a-1,a+1)
  }
 }
 geom.setAttribute('position',pos);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(index)
 const layer=mesh(parent,geom,flat(0xffffff,{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true}))
 layer.frustumCulled=false;layer.material.forceSinglePass=true;layer.renderOrder=1
 const v=V(),prev=V()
 animate((p,t,flash)=>{
  layer.visible=p>.29&&p<.623
  if(!layer.visible)return
  layer.material.opacity=(.5+.5*flash)*(1-smooth(.57,.623,p))
  let cursor=0
  for(const path of tracks){
   for(let j=0;j<=steps;j++){
    const u=j/steps
    path.at(v,p-(1-u)*.078)
    const dx=v.x-prev.x,dy=v.y-prev.y
    const width=path.width*u/Math.max(.002,Math.hypot(dx,dy))
    pos.setXYZ(cursor++,v.x-width*dy,v.y+width*dx,v.z)
    pos.setXYZ(cursor++,v.x+width*dy,v.y-width*dx,v.z)
    prev.copy(v)
   }
  }
  pos.needsUpdate=true
 })
}
// The path starts at the accepted material's own projection. Each unit of
// effective level gets a distinct trajectory, regardless of the material split.
export function synchro(parent,e,animate,low,seal,ink){
 lattice(parent,animate,low)
 const tracks=[],parts=e.materials||[],projection=parent.parent.userData
 let tuners=0,stars=0
 for(const [index,m] of parts.entries()){
  const level=m.level??cards[m.key]?.level
  if(!Number.isInteger(level)||level<=0)continue
  const tuner=m.tuner??cards[m.key]?.tuner
  const [x,y]=materialSocket(index,parts.length)
  for(let i=0;i<level;i++){
   tracks.push({tuner,idx:tuner?tuners++:stars++,x:x-.197,y:y-.276,width:tuner?.028:.044,color:tuner?0x24ffaf:0xfff3cc})
  }
 }
 for(const track of tracks){
  const {idx:i,x,y,tuner}=track,n=tuner?tuners:stars
  const depth=(i+.5)/n,start=.294+.068*i/n,a=i*tau/n
  const mat=tuner?ink(i%2?0x35ffad:0x6effb4):null
  if(mat){mat.map=hoopMap();mat.forceSinglePass=true}
  const head=tuner?mesh(parent,new T.PlaneGeometry(2,2),mat):seal(parent,'star',0xfffee7,.54)
  head.renderOrder=tuner?2:4
  head.material.userData.cpuVfx=true
  head.material.userData.cpuTint=tuner?0xffaafa58:0xffbbf5ff
  const crown=glow(parent,tuner?0x36ffbb:0xffe99c,x,y,0,.72,.72)
  track.at=(v,p)=>{
   const q=smooth(start,.43+.034*depth,p),ease=Math.sin(q*Math.PI)
   const collapse=smooth(.492+.024*depth,.606,p)
   const theta=a+(tuner?1.52:-1.17)+q*(tuner?1.4:2.3)
   const radius=tuner?0:1.34+.25*Math.sin(a)
   const hx=x*(projection.halfWidth||6.1),hy=y*(projection.halfHeight||3.42)
   const horiz=blend(hx,-.3+radius*Math.cos(theta),q)+Math.cos(theta)*ease*.68
   const vert=blend(hy,-.28+radius*Math.sin(theta),q)+Math.sin(theta)*ease*.77
   const z=tuner?blend(-10.8,1.7,depth)+smooth(.438,.608,p)*(10.3-3*depth):-.23+.62*Math.sin(a)
   return v.set(horiz*(1-collapse),vert*(1-collapse),blend(.02,z,q)+ease*.65-(tuner?0:collapse*2.1))
  }
  animate((p,t,b)=>{
   const active=smooth(start,start+.029,p)*(1-smooth(tuner?.51+.049*(1-depth):.58,.619,p))
   head.visible=crown.visible=active>.001
   if(!head.visible)return
   track.at(head.position,p)
   const open=smooth(start+.013,.436+.025*depth,p),v=beat(p,start+.043,.025)
   crown.position.copy(head.position);crown.material.opacity=active*(tuner?v:.53)*(.48+b*.5)
   if(tuner){
    const sweep=smooth(.414+.051*(1-depth),.591,p)
    head.rotation.set((1-open)*.57+.055,(1-open)*.82+.16*(1-sweep),p*(i%2?-1:1)*3+i)
    head.scale.setScalar(.15+.31*v+open*(2.19+.3*depth+.44*sweep))
   }else{
    head.rotation.z=2.9*p+i*.46
    head.scale.setScalar(.71+.61*v+.43*beat(p,.457,.049)+.09*Math.sin(p*24+a))
   }
   head.material.opacity=active*(.62+.34*b)
  })
 }
 if(tracks.length)wakes(parent,tracks,low?12:23,animate)
 // Paired accelerating rails share one mesh, with perspective set by real depth.
 const xyz=[],indices=[],colors=[],n=low?22:50
 for(let i=0;i<n;i++){
  const width=(i%4?.017:.045),base=i*2.399963,radius=1.62+.098*(i%9)
  const tint=new T.Color(i%7?i%3?0x38ffc3:0x54b8ff:0xfffadc)
  for(let j=0;j<=12;j++){
   const u=j/12,theta=base+.42*u*u,r=radius*(.83+.27*u),s=xyz.length/3
   const a=width*u*(i%3?.73:1.4)
   for(const edge of [theta,theta+a]){
    xyz.push(r*Math.cos(edge),r*Math.sin(edge),-10+u*12+.12*(i%11))
    colors.push(tint.r*u,tint.g*u,tint.b*u)
   }
   if(j)indices.push(s-2,s-1,s,s,s-1,s+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
 const rail=mesh(parent,geo,ink(0xffffff));rail.material.vertexColors=true;rail.material.forceSinglePass=true
 animate((p,t,b)=>{
  const u=smooth(.403,.635,p);rail.visible=u>0&&u<1
  if(!rail.visible)return
  rail.position.set(-.52*(1-u),-.44*(1-u),7.2*u)
  rail.scale.set(.39+u*1.09,.39+u*1.09,1)
  rail.rotation.z=u*.61;rail.material.opacity=Math.sin(u*Math.PI)*(.17+.23*b)
 })
 // A shallow angled light curtain splits at the horizon, leaving the reveal clear.
 for(const side of [-1,1]){
  const wing=glow(parent,0x55ffda,0,0,-.52,.5,4)
  const streak=glow(parent,0xeefff6,0,0,-.46,.1,3.9)
  const base=glow(parent,0x6be9ff,0,0,-.69,5,.6)
  animate((p,t,b)=>{
   const u=smooth(.657,.752,p),strength=smooth(.602,.646,p)*(1-smooth(.672,.738,p))
   wing.visible=streak.visible=strength>0
   const tilt=side*(.049+u*.84)
   for(const ray of [wing,streak]){
    ray.position.x=side*4.94*u;ray.material.rotation=-tilt
    ray.material.opacity=b*strength
   }
   base.position.set(side*(1.98+.64*u),-1.03,-.69)
   base.material.rotation=side*.18
   base.material.opacity=smooth(.57,.67,p)*(1-smooth(.74,.87,p))*b*.5
  })
 }
}

// The aperture sits behind the projection and in front of the skyline.
// One derivative-filtered pass. Only the radial corona writes transparency.
function aperture(parent,animate){
 const phase={value:0},power={value:1}
 const mat=new T.ShaderMaterial({
  uniforms:{phase,power},depthWrite:false,transparent:true,
  vertexShader:`varying vec2 coord;
   void main(){coord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;uniform float phase,power;
  float stroke(float x,float width){float band=max(.0003,fwidth(x));return 1.-smoothstep(width,width+band,abs(x));}
  void main(){
    float t=phase;vec2 d=coord;float r=length(d);
    float angle=atan(d.y,d.x);
    float outer=.62+.12*smoothstep(.5,.69,t);
    float fade=(1.-smoothstep(.52,.99,r))*smoothstep(.504,.61,t)*(1.-smoothstep(.785,.939,t));
    float f=angle*8.-11.*t;
    float engraved=stroke(r-outer,.0025)*.48+stroke(r-outer+.062,.005)*smoothstep(-.35,.2,cos(f))+
     stroke(r-outer+.029,.013)*smoothstep(.73,.88,cos(f*12.));
    float rib=exp2(-34.*abs(r-outer+.062));
    float beam=pow(max(0.,cos(angle*24.+5.*t)),10.)*.23+pow(max(0.,cos(angle*8.-3.*t)),28.)*.37;
    float slit=exp2(-58.*abs(d.x+.13*d.y))+.55*exp2(-60.*abs(d.y));
    float flare=1.-smoothstep(.005,.11,abs(t-.69));
    vec3 c=vec3(.002,.006,.023)+vec3(.009,.037,.109)*(.22+r*r+beam);
    c+=vec3(.11,.93,.62)*(engraved*.85+rib*.28+smoothstep(.34,.66,r)*(beam*.29+slit*flare))*power;
    c+=vec3(.49,.94,1.)*(.10+flare*.56)*exp2(-13.*abs(r-.52))*power;
    gl_FragColor=vec4(c,fade*.98*smoothstep(-.88,-.45,d.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
 })
 const disk=mesh(parent,new T.PlaneGeometry(1,1),mat,0,.01,-.46)
 disk.renderOrder=1
 animate((p,t,flash)=>{
  phase.value=p;power.value=.32+.67*flash
  disk.visible=p>.504&&p<.939
  const open=smooth(.49,.68,p)
  disk.scale.set(6.4+5*open,2.6+1.74*open,1)
  disk.rotation.z=.18-.20*open
 })
}
