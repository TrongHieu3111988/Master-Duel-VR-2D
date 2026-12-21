import {T,V} from './parts.mjs'
import {project} from './framing26.mjs'
export const presets={
 A:{range:1,fov:36,track:0,rise:0,yaw:18.25,pitch:5.23,roll:0,aim:0,lane:-.41,rival:.62},
 B:{range:.926,fov:33,track:.331,rise:-.048,yaw:1.14,pitch:4.44,roll:0,aim:0,lane:-1.46,rival:.94}
}
export const fields=[
 ['range','Distance',.85,1.5,.01],['fov','FOV °',25,54,.1],['track','Track',-.8,.8,.01],['rise','Height',-.45,.75,.01],
 ['yaw','Yaw °',-15,35,.01],['pitch','Pitch °',-4,16,.01],['roll','Roll °',-10,10,.1],['aim','Aim X',-.9,.9,.01],['lane','Foreground lane',-2,2,.01],['rival','Rival lane',-2,2,.01]]
export function checked(v){
 const result={}
 for(const a of ['A','B']){
  result[a]={}
  for(const [key,,min,max] of fields){
   const n=v?.[a]?.[key]
   if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid '+a+' '+key)
   result[a][key]=n
  }
 }
 return result
}
export function lens(C,L,b,gap,aspect,rig){
 const deg=Math.PI/180,k=T.MathUtils.clamp((1.73-aspect)/.46,0,1)
 function shot(p,rear){
  const d=(rear?5.32:5.02)*p.range*(1+.135*k),sign=rear?-1:1
  const az=deg*p.yaw, tilt=Math.tan(deg*p.pitch)
  const off=az+Math.atan(Math.tan(p.fov*deg/2)*Math.min(1.78,aspect)*(rear?.225:.224))
  const eye=V(p.lane+p.track+d*Math.sin(off),(rear?1.073:1.055)+p.rise,(rear?-gap:0)+sign*d*Math.cos(off))
  return [eye,eye.clone().add(V(p.aim-d*Math.sin(az),-d*tilt,-sign*d*Math.cos(az)))]
 }
 const a=shot(rig.A,false),z=shot(rig.B,true)
 C.copy(a[0]).lerp(z[0],b);L.copy(a[1]).lerp(z[1],b)
 const bridge=Math.sin(b*Math.PI)
 C.x+=bridge*4.8;C.y+=bridge*2.15
 return T.MathUtils.lerp(rig.A.fov,rig.B.fov,b)+Math.max(0,1.31-aspect)*23
}
export function roadGuide(road,s,cam,angle){
 const dir=angle==='B'?1:-1,k=road.frame(s),ahead=road.frame(s+dir*32)
 const chord=ahead.p.clone().sub(k.p).normalize()
 const ray=v=>project(cam.position.clone().addScaledVector(v,1e4),cam)
 return {tangent:ray(k.Z.clone().multiplyScalar(dir)),chord:ray(chord),turn:Math.atan2(ahead.Z.dot(k.X),ahead.Z.dot(k.Z))*180/Math.PI,
 rails:[-3,3].map(x=>[3,7,14,21,32,45,63].map(d=>project(road.frame(s+dir*d).at(x,0),cam)))}
}
