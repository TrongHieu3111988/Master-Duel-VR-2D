import * as T from '../vendor/three.module.min.js'
export {T}
export const V=(...v)=>new T.Vector3(...v),tau=Math.PI*2
export const group=(o,x=0,y=0,z=0)=>{let m=new T.Group();o?.add(m);m.position.set(x,y,z);return m}
export const flat=(color,params)=>new T.MeshBasicMaterial({color,...params})
export const coat=(color,metalness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness:.34,side:T.DoubleSide})
export function mesh(o,geo,mat,x=0,y=0,z=0){
 let m=new T.Mesh(geo,typeof mat==='object'?mat:flat(mat));o?.add(m);m.position.set(x,y,z);return m
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10)
export function box(o,mat,x,y,z,w,h,d){let m=mesh(o,cube,mat,x,y,z);m.scale.set(w,h,d);return m}
export function ball(o,mat,x,y,z,w,h=w,d=w){let m=mesh(o,sphere,mat,x,y,z);m.scale.set(w,h,d);return m}
export function ring(o,mat,r,t,x=0,y=0,z=0,n=48){return mesh(o,new T.TorusGeometry(r,t,5,n),mat,x,y,z)}
export function rod(o,mat,a,b,r=.02,bottom=r,n=8){
 const v=V(...a),w=V(...b),m=mesh(o,new T.CylinderGeometry(r,bottom,v.distanceTo(w),n),mat)
 m.position.lerpVectors(v,w,.5);m.quaternion.setFromUnitVectors(V(0,1,0),w.sub(v).normalize());return m
}
export function panel(o,mat,...verts){
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));let ix=[]
 for(let i=2;i<verts.length;i++)ix.push(0,i-1,i)
 geo.setIndex(ix);geo.computeVertexNormals();return mesh(o,geo,mat)
}
export function texture(w,h,paint){
 let c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export const haloTex=()=>texture(128,128,ctx=>{
 const grad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.16,.55],[.5,.13],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
})
let glowMap
export function glow(o,color,x,y,z,w,h=w,opacity=.75){
 let m=new T.Sprite(new T.SpriteMaterial({map:glowMap??=haloTex(),color,opacity,blending:T.AdditiveBlending,depthWrite:false}))
 m.position.set(x,y,z);m.scale.set(w,h,1);o.add(m);return m
}
