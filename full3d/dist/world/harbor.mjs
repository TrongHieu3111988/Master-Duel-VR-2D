import {concourse} from './concourse251.mjs'
// Hoshimi transit quarter. Geometry is in metres, stations along the racing line.
// Base shells use one indexed trim sheet, with detailed hardware streamed separately.
import {T,V,mesh,texture,flat,tau} from './parts.mjs'
const night=0x101931,brass=0xffbd71,shell=0x788aba,blue=0x283965,ice=0x6befff,orchid=0xfa5bba

// Facade, canopy soffit, destination board and concourse glass share an atlas.
// All writing is drawn in reading order on the inward facing track wall.
function stationTrim(){
 const tex=texture(1024,1024,(g,w,h)=>{
  
  g.fillStyle='#0a1436';g.fillRect(0,0,w,h)
  const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  function text(s,x,y,size,color){
   g.fillStyle=color;g.font='italic 900 '+size+'px sans-serif';g.fillText(s,x,y)
  }
  function sign(top,label,index,accent){
   const grad=g.createLinearGradient(0,top,w,top+153)
   grad.addColorStop(0,'#070f25');grad.addColorStop(.16,'#0e2142');grad.addColorStop(.74,'#15204d');grad.addColorStop(1,accent)
   fill(0,top,w,251,grad)
   fill(0,top+3,w,5,accent)
   fill(0,top+230,w,3,accent)
   fill(8,top+10,221,209,accent)
   text(index,20,top+163,139,'#071636')
   text('M   /   TRANSIT',24,top+202,24,'#111731')
   text('H O S H I M I     /     C I T Y    L I N K',274,top+68,25,accent)
   text(label,260,top+172,97,'white')
   for(let i=0;i<10;i++)fill(265+53*i,top+204,i%3?31:48,7,accent)
   for(let i=0;i<5;i++){
    g.beginPath();g.moveTo(856+27*i,top+65);g.lineTo(888+27*i,top+123);g.lineTo(856+27*i,top+181)
    g.lineWidth=10;g.strokeStyle='white';g.stroke()
   }
  }
  sign(0,'NORTH PIER','01','#5dfff8')
  sign(256,'BAY LINE','02','#ff80bc')
  // Two-storey concourse, cross-lit behind mullions, recessed mezzanine.
  for(let j=0;j<2;j++){
   const y=516+j*126
   const glass=g.createLinearGradient(0,y,0,y+119)
   glass.addColorStop(0,'#172342');glass.addColorStop(.13,'#4e7098')
   glass.addColorStop(.16,'#a9c2df');glass.addColorStop(.32,'#476494')
   glass.addColorStop(1,'#131f46')
   fill(0,y,w,123,glass)
   for(let i=0;i<16;i++){
    const x=i*64
    if(i%5===1||i===10)fill(x,y,61,115,'#151a49a6')
    else if(i%7<4)fill(x,y+16,61,99,'#f4bd846d')
    for(let k=0;k<4;k++)fill(x+3,y+27+k*5,57,2,'#30437077')
    fill(x+7,y+18,49,4,'#fff9cc')
    fill(x+11,y+62,i%3?30:18,34,i%3?'#42558e':'#e3719d')
    fill(x,y+99,64,13,'#0a122d')
    fill(x+4,y+84,46,23,'#101935')
    fill(x,y,i%4?4:8,123,'#090f25')
    fill(x,y,1,117,'#95b0d8')
   }
   fill(0,y+114,w,2,'#b3c1e7')
  }
  for(let i=0;i<8;i++){
   const x=i*128
   fill(x,769,124,247,'#282f50');fill(x,772,3,245,'#535476')
   fill(x+9,794,110,166,'#151a35')
   for(let k=0;k<12;k++)fill(x+9,796+13*k,110,5,'#343b61')
   fill(x+12,979,98,8,i%4?'#ffc26d':'#baeeff')
   fill(x+12,980,98,2,'white')
  }
 })
 tex.flipY=false;tex.anisotropy=4
 return tex
}

// The same profile is lofted along straight, chamfered or curved spines.
function loft(){
 const p=[],c=[],u=[],ix=[],scratch=new T.Color()
 function quad(a,b,d,e,color,row=-1){
  const start=p.length/3
  scratch.set(color)
  for(const v of [a,b,d,e]){
   p.push(v.x,v.y,v.z)
   c.push(scratch.r,scratch.g,scratch.b)
  }
  const top=(row*256+5)/1024,btm=top+.237
  u.push(.004,btm,.996,btm,.996,top,.004,top)
  ix.push(start,start+1,start+2,start,start+2,start+3)
 }
 function wall(a,b,floor,height,color,row=-1){
  const y=h=>V(0,h,0)
  quad(a.clone().add(y(floor)),b.clone().add(y(floor)),b.clone().add(y(floor+height)),a.clone().add(y(floor+height)),color,row)
 }
 function beam(a,b,width,height,color){
  const z=b.clone().sub(a).normalize()
  const x=V(0,1,0).cross(z)
  if(x.lengthSq()<.0001)x.set(1,0,0)
  x.normalize()
  const y=z.clone().cross(x).multiplyScalar(height*.5)
  x.multiplyScalar(width*.5)
  const path=v=>[v.clone().add(x).add(y),v.clone().sub(x).add(y),v.clone().sub(x).sub(y),v.clone().add(x).sub(y)]
  const s=path(a),t=path(b),clr=new T.Color(color)
  for(let i=0;i<4;i++)quad(s[i],s[(i+1)%4],t[(i+1)%4],t[i],clr.clone().multiplyScalar([1,.66,.34,.85][i]))
  quad(...s,color);quad(...t,color)
 }
 function geometry(){
  const geo=new T.BufferGeometry()
  for(const [name,data,n] of [['position',p,3],['color',c,3],['uv',u,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
  geo.setIndex(ix);geo.computeBoundingSphere();return geo
 }
 return {quad,wall,beam,geometry}
}

// Two curved passenger platforms flanking the interchange. Offset columns and
// split folding roof leave an aperture between street and central skylight.
function station(route,start,variant,low){
 const stone=loft(),glass=loft(),neon=variant?orchid:ice
 const n=low?6:12
 const node=(k,x,y,offset=0)=>route.frame(start+k*60/n+offset).at(x,y)
 for(let i=0;i<n;i++){
  const a=(x,y)=>node(i,x,y),b=(x,y)=>node(i+1,x,y)
  const sag=t=>1.4*Math.sin(Math.PI*t/n)
  const roof=(x,y,col)=>stone.beam(a(x,y+sag(i)),b(x,y+sag(i+1)),x<-15?.32:.16,.21,col)
  // Stone retaining wall, stepped steel deck, gallery, illuminated edge trims.
  stone.quad(a(-16,-25),b(-16,-25),b(-16,10),a(-16,10),night)
  for(const y of [-3.2,2.5,8.8]){
   stone.beam(a(-15.36,y),b(-15.36,y),3,.62,blue)
   stone.beam(a(-13.84,y+.11),b(-13.84,y+.11),.12,.16,y===2.5?brass:neon)
  }
  stone.quad(a(-20,9.1),b(-20,9.1),b(-12,10.5+sag(i+1)),a(-12,10.5+sag(i)),0x313857)
  stone.quad(a(-20,9.1),b(-20,9.1),b(-22,13.6+sag(i+1)),a(-22,13.6+sag(i)),0x5175a0)
  roof(-12,10.5,neon);roof(-22,13.6,shell)
  if((i%2===0||low)&&(i<=n/3||i>=2*n/3)){
   stone.beam(a(-16,8.9),a(-14,-6),.74,.69,shell)
   stone.beam(a(-14.6,3),a(-12.6,10.38+sag(i)),.34,.4,0xb8bedb)
  }
  if(!low&&(i<=n/3||i>=2*n/3))stone.beam(a(-15,3.1),a(-14,7.7),.09,.08,neon)
 }
 for(let j=0;j<3;j++){
  const i=n*j/3,end=n*(j+1)/3
  // Screens face the route. Positive world Z is to the left from the road.
  const board=(x,y,h,t)=>glass.quad(node(end,x,y),node(i,x,y),node(i,x,y+h),node(end,x,y+h),0xffffff,t)
  board(-14.2,-2.8,5,3)
  board(-15,2.89,5.59,2)
  if(j===1)board(-13.16,3.28,4.67,variant)
  if(j!==1)board(-15.2,9,1.17,3)
 }
 return [stone.geometry(),glass.geometry()]
}

// Crown facade is a sequence of radial bays, with a tapered twin stack and
// an overhanging restaurant deck. No box tower in the silhouette.
function lantern(route,s,side,kind,low){
 const base=route.frame(s),center=base.at(side*21.2,0)
 center.y=0
 const stone=loft(),glass=loft(),neon=kind?orchid:ice,h=kind?59:81
 const N=low?10:20
 const point=(i,y,r)=>center.clone().add(V(Math.sin(tau*i/N)*r,y,Math.cos(tau*i/N)*r*1.41))
 for(let i=0;i<N;i++){
  function band(bottom,top,r,R,col,g=stone,row=-1){
   g.quad(point(i,bottom,r),point(i+1,bottom,r),point(i+1,top,R),point(i,top,R),col,row)
  }
  band(0,h*.62,7.26,5.62,blue)
  band(h*.62,h,5.51,4.88,night)
  for(let j=0;j<7;j++){
   const y=j*h/7,r=7.5-j*.33
   for(let k=0;k<3;k++){
    const R=r-.11*k
    band(y+.25+k*h/21,y+(k+1)*h/21-.25,R,R-.11,(j+k+i)%3===0?0xb489c9:0x79b2da,glass,2)
   }
   band(y,y+.25,r+.15,r+.15,j%2?blue:shell)
   if(j===3||j===6)band(y-.28,y,r+.16,r+.16,neon)
  }
  band(h-9,h-6,5.7,8.1,blue);band(h-6,h-5.69,8.2,8.2,neon)
  band(h-5.69,h-3,7.93,7.73,0xffeccc,glass,2)
  band(h-3,h-2,8.21,8.21,blue);band(h-2,h-1.7,8.22,8.22,brass)
  const h1=h+4+6*Math.cos(tau*i/N),h2=h+4+6*Math.cos(tau*(i+1)/N)
  stone.quad(point(i,h-2,5),point(i+1,h-2,5),point(i+1,h2,5),point(i,h1,5),0x232849)
  stone.beam(point(i,h1,5),point(i+1,h2,5),.19,.26,neon)
  stone.quad(center.clone().setY(h-1.7),point(i,h-1.7,8.2),point(i+1,h-1.7,8.2),center.clone().setY(h-1.7),0x1d2640)
  if(i%2===0){
   stone.beam(point(i,0,7.66),point(i,h-9,5.68),.33,.57,shell)
   stone.beam(point(i,h*.33,7.23),point(i,h-9,6.04),.12,.14,i%4?neon:brass)
  }
 }
 return [stone.geometry(),glass.geometry()]
}

export function harbor(parent,route,low){
 const trim=stationTrim()
 const solids=flat(0xffffff,{vertexColors:true,side:T.DoubleSide}),windows=flat(0xffffff,{vertexColors:true,side:T.DoubleSide,map:trim})
 const data=[
  [station,55,0],[station,161,1],[lantern,31,-1,0],[lantern,236,-1,1],
  [lantern,318,1,0],[lantern,397,1,1],[lantern,721,-1,1],[lantern,807,-1,0],
  [lantern,999,-1,1],[lantern,1486,-1,0],[lantern,1681,1,1],[lantern,1850,-1,1]
 ]
 // These landmark silhouettes remain resident to avoid skyline pop-in.
 const landmark=concourse(loft,low).map((g,i)=>{
  const m=mesh(parent,g,i?windows:solids)
  m.name='Hoshimi interchange / '+(i?'gallery':'structure')
  return m
 })
 const chunks=data.map(([build,s,...args])=>{
  const pos=route.frame(s+(build===station?30:0)).p
  return {pos,s,objects:null,create:()=>build(route,s,...args,low).map((g,i)=>{
   const m=mesh(parent,g,i?windows:solids)
   m.name=(build===station?'Hoshimi platform ':'Sail crown ')+s+' / '+(i?'trim':'frame')
   return m
  })}
 })
 const state={detailChunks:0,visibleChunks:0,district:''}
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 function update(camera){
  state.detailChunks=1;state.visibleChunks=0
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const m of landmark)m.visible=frustum.intersectsObject(m)
  if(landmark.some(m=>m.visible))state.visibleChunks++
  const d=camera.position,view=low?145:320
  for(const c of chunks){
   const r=d.distanceTo(c.pos)
   if(!c.objects&&r<view+52)c.objects=c.create()
   if(c.objects&&r>view+92){
    for(const m of c.objects){m.removeFromParent();m.geometry.dispose()}
    c.objects=null
   }
   if(!c.objects)continue
   state.detailChunks++
   let visible=false
   for(const m of c.objects){
    m.visible=r<view&&frustum.intersectsObject(m)
    visible||=m.visible
   }
   if(visible)state.visibleChunks++
  }
  const a=d.x-151
  state.district=Math.abs(a)<65?'Bay crossing':a>0?'East terraces':d.z<0?'Hoshimi terminal':'North pier'
 }
 return {update,state}
}
