// Two-pass object IDs using the live skinned meshes, depth buffer and art alpha.
// Opaque vehicle pixels only. Excludes auras, motion trails and HUD.
import {T} from '../dist/world/parts.mjs'
export function visibility(s,draw,w,h){
 const target=new T.WebGLRenderTarget(w,h),a=new Uint8Array(w*h*4),b=new Uint8Array(a.length)
 const bike=new T.MeshBasicMaterial({color:0xff0000,side:T.DoubleSide}),body=new T.MeshBasicMaterial({color:0x0000ff,side:T.DoubleSide})
 const art=new T.MeshBasicMaterial({color:0x00ff00,side:T.DoubleSide,alphaTest:.20})
 art.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(0.,1.,0.,1.);')}
 const r=s.renderer
 return {dispose(){for(const x of [bike,body,art,target])x.dispose()},check(){
  const saved=[],set=(o,k,v)=>{saved.push([o,k,o[k]]);o[k]=v}
  const arts=[],ids=new Map()
  for(const rider of Object.values(s.riders))rider.body.traverseVisible(o=>{
   if(o.isMesh&&(!o.material.transparent||o.isSkinnedMesh))ids.set(o,o.isSkinnedMesh||o.parent?.isBone||o.getObjectByName('Character1_Hips')?body:bike)
  })
  for(const o of s.stage.children)if(o.visible&&o.userData.owner&&o.children[0].material.userData.prism.isArt.value)arts.push(o.children[0])
  const old=r.getRenderTarget(),clr=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
  try{
   set(s.root,'background',null);set(s.root,'fog',null)
   s.root.traverse(o=>{
    if(ids.has(o))set(o,'material',ids.get(o))
    else if(o.isMesh||o.isLine||o.isPoints||o.isSprite)set(o.layers,'mask',0)
   })
   r.setRenderTarget(target);r.setClearColor(0,1)
   const pass=p=>{draw(s.root,s.camera);r.readRenderTargetPixels(target,0,0,w,h,p)}
   pass(a)
   const copies=[]
   for(const o of arts){
    const m=art.clone();copies.push(m);m.onBeforeCompile=art.onBeforeCompile;m.map=o.material.map
    set(o,'material',m);set(o.layers,'mask',1)
   }
   pass(b);copies.forEach(m=>m.dispose())
   let total=0,lost=0
   for(let i=0;i<a.length;i+=4)if(a[i]>128){total++;if(b[i+1]>128)lost++}
   if(!total)throw Error('empty motorcycle ID pass')
   return {total,lost,fraction:lost/total}
  }finally{
   for(const [o,k,v] of saved.reverse())o[k]=v
   r.setRenderTarget(old);r.setClearColor(clr,alpha)
  }
 }}
}
