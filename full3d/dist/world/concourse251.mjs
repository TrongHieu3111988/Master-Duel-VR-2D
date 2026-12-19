// Hoshimi interchange at chainage 286. The viaduct passes through the
// negative space between an offset pair of fin-backed glass towers.
import {T,V,tau} from './parts.mjs'
const ink=0x101632,blue=0x243557,porcelain=0x9eaccd,amber=0xffc578,pearl=0xace8ff
export const reserve=(x,z)=>Math.abs(z+12)<26&&Math.min(Math.abs(x+12),Math.abs(x-64))<24

export function concourse(loft,low){
 const stone=loft(),glass=loft()
 const glow=hex=>new T.Color(hex).multiplyScalar(2.25)
 const beam=stone.beam
 const bays=low?8:16
 for(const side of [-1,1]){
  const x=26+side*38,z=-12,h=side===1?94:126,light=glow(side===1?0xff638b:0x53ecff)
  const skin=(i,y,bump=0)=>{
   const angle=i*tau/bays
   const shift=side*4.6*Math.sin(y/h*Math.PI*.96)
   const r=13.4-4.8*(y/h)+bump
   return V(x+shift+r*Math.cos(angle),y,z+1.37*r*Math.sin(angle))
  }
  const band=(a,b,r,R,color,row=-1)=>{
   for(let i=0;i<bays;i++){
    const v=[skin(i,a,r),skin(i+1,a,r),skin(i+1,b,R),skin(i,b,R)]
    const tint=(i*5+Math.floor(a/9))%7
    if(row<0)stone.quad(...v,color)
    else glass.quad(...v,tint===1?0x987bb4:tint>3?0x93bafc:color,row)
   }
  }
  const n=side===1?10:14
  for(let j=0;j<n;j++){
   const a=j*8
   band(a,a+6.9,0,0,j%3===0?0xffd5ad:0x89afcf,2)
   band(a+6.9,a+8,.12,.12,ink)
   if(j%3===1){
    band(a+6.9,a+7.32,.64,.73,blue)
    band(a+7.32,a+7.51,.75,.74,j%2?glow(amber):light)
    band(a+7.51,a+8,.73,.12,porcelain)
   }
  }
  for(let i=0;i<bays;i+=low?2:1){
   let last=skin(i,0,.4)
   for(let j=1;j<=4;j++){
    const v=skin(i,n*2*j,.4)
    beam(last,v,i%4?.26:.76,.43,i%4?blue:porcelain)
    last=v
   }
  }
  const roof=n*8
  band(roof,roof+1.5,.1,2,blue)
  band(roof+1.5,roof+1.96,2,2.1,light)
  band(roof+1.96,roof+6.5,1.46,1.46,0xfad5af,2)
  band(roof+6.5,roof+7,2,2,amber)
  band(roof+7,roof+8,2,-4,ink)
  // Elliptical split crown. The exterior sail rises away from the road.
  for(let i=0;i<bays;i++){
   const keystone=j=>skin(j,h+14+side*16*Math.cos(tau*j/bays),.2)
   const a=keystone(i),b=keystone(i+1)
   stone.quad(skin(i,roof+7,-1),skin(i+1,roof+7,-1),b,a,blue)
   beam(a,b,.59,.87,light)
   const slit=t=>V().lerpVectors(skin(i,roof+7,-1),a,t)
   if(i%2===0)beam(slit(.07),slit(.83),.22,.21,light)
   if(i%2===0)beam(skin(i,roof+7,-.7),a,.21,.22,porcelain)
  }
  for(const dz of [-1,1]){
   const fin=(r,y,k)=>V(x+r*side,y,z+k*dz)
   const points=[fin(5,6,18),fin(11,41,15),fin(12,roof-7,8),fin(9,h+32,1)]
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j]
    beam(a,b,1.4,1.1,porcelain)
    const offset=V(0,0,.68*dz)
    beam(a.clone().add(offset),b.clone().add(offset),.25,.27,light)
   }
  }
  // A split band of occupied sky lounges breaks the dark wall at road height.
  for(const floor of [25,49]){
   band(floor-1,floor,.82,2.25,blue)
   band(floor,floor+.38,2.25,2.25,light)
   band(floor+.38,floor+5,1.98,1.98,glow(0xffdfaa),2)
   band(floor+5,floor+5.32,2.25,2.25,glow(pearl))
   band(floor+5.32,floor+6,2.25,.09,blue)
  }
  beam(V(x,roof+7,z),V(x,h+37,z),.87,.85,ink)
  beam(V(x,h+28,z),V(x,h+37,z),.26,.3,pearl)
 }
 // Passenger gallery above the upper deck, with a clear sight line below.
 for(const [y,z,span] of [[39,-12,63],[75,-10,58]]){
  const p=(dx,dy,offset)=>V(26+dx,y+dy,z+offset)
  beam(p(-span/2,0,0),p(span/2,0,0),8,1.2,ink)
  beam(p(-span/2,5.8,0),p(span/2,5.8,0),8.4,.64,porcelain)
  for(const dir of [-1,1]){
   if(y===39){
    const face=(dx,dy,z)=>p(dx*dir,dy,dir*z)
    stone.quad(face(-10,-.75,4.3),face(10,-.75,4.3),face(10,4.75,4.3),face(-10,4.75,4.3),ink)
    glass.quad(face(-9.5,-.38,4.45),face(9.5,-.38,4.45),face(9.5,4.37,4.45),face(-9.5,4.37,4.45),glow(0xf8fcff),dir===-1?1:0)
   }
   for(let j=-5;j<5;j++){
    const a=j*span/10,b=(j+1)*span/10
    glass.quad(p(a,.42,dir*3.6),p(b,.42,dir*3.6),p(b,5.48,dir*3.6),p(a,5.48,dir*3.6),0xf9ebdc,2)
    const brace=(i,depth)=>p(i*span/10,i%2===0?5.56:.1,dir*depth)
    beam(brace(j,3.94),brace(j+1,3.94),.45,.5,blue)
    beam(brace(j,4.24),brace(j+1,4.24),.08,.1,y===39?amber:pearl)
   }
   beam(p(-span/2,-.35,dir*4),p(span/2,-.35,dir*4),.13,.15,pearl)
  }
 }
 return [stone.geometry(),glass.geometry()]
}
