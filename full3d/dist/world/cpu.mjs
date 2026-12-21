// Low-detail fallback for machines that reject WebGL2. Reads the same scene and skin.
import {T,V} from './parts.mjs'
export function softwareRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),cache=new WeakMap(),proj=new T.Matrix4(),mvp=new T.Matrix4(),combined=new T.Matrix4(),imat=new T.Matrix4(),pos=V(),tmp=V()
 let W,H,frame,z,pix,time=0,N=0,triangles=0
 const setSize=(w,h)=>{
  W=canvas.width=Math.round(Math.min(704,w));H=canvas.height=Math.round(h*W/w);frame=ctx.createImageData(W,H);z=new Float32Array(W*H);pix=new Uint32Array(frame.data.buffer)
 }
 const tex=map=>{
  const im=map.image
  if(!im?.width)return
  if(!cache.has(im)){
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d')
   if(im instanceof ImageData)g.putImageData(im,0,0);else g.drawImage(im,0,0)
   cache.set(im,{w:c.width,h:c.height,flip:map.flipY,data:new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer)})
  }
  return cache.get(im)
 }
 let xy=new Float32Array(6*100000)
 const tint=new T.Color()
 function project(o,matrix,material,override){
  const geo=o.geometry,A=geo.attributes.position,U=geo.attributes.uv,idx=geo.index?.array
  if(!A||material.opacity<.5)return
  if(A.count*6>xy.length)xy=new Float32Array(A.count*6)
  const M=mvp.multiplyMatrices(proj,matrix).elements,t=U&&material.map?tex(material.map):null
  const attr=material.vertexColors&&geo.attributes.color
  const col=override??material.color?.getHex()??0x181836
  const rgb=0xff000000|(col&255)<<16|(col&65280)|col>>16
  for(let i=0;i<A.count;i++){
   if(o.isSkinnedMesh)o.getVertexPosition(i,pos);else pos.fromBufferAttribute(A,i)
   const {x,y,z:v}=pos,iz=1/(x*M[3]+y*M[7]+v*M[11]+M[15]),j=6*i
   xy[j]=W*(.5+.5*(x*M[0]+y*M[4]+v*M[8]+M[12])*iz)
   xy[j+1]=H*(.5-.5*(x*M[1]+y*M[5]+v*M[9]+M[13])*iz);xy[j+2]=iz
   if(t){xy[j+3]=U.getX(i)*iz;xy[j+4]=(t.flip?1-U.getY(i):U.getY(i))*iz}
  }
  let len=idx?idx.length:A.count
  for(let i=0;i<len;i+=3){
   const a=(idx?idx[i]:i)*6,b=(idx?idx[i+1]:i+1)*6,c=(idx?idx[i+2]:i+2)*6
   const ia=xy[a+2],ib=xy[b+2],ic=xy[c+2];if(ia<=0||ib<=0||ic<=0)continue
   const x=xy[a],y=xy[a+1],x1=xy[b],y1=xy[b+1],x2=xy[c],y2=xy[c+1]
   const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-ex*dy
   if(det<.045&&det>-.045||det>0&&material.side===T.FrontSide&&!o.isSkinnedMesh)continue
   let left=Math.max(0,Math.ceil(Math.min(x,x1,x2))),right=Math.min(W-1,Math.floor(Math.max(x,x1,x2))),top=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bot=Math.min(H-1,Math.floor(Math.max(y,y1,y2)))
   if(left>right||top>bot)continue
   const u0=ey/det,v0=-dy/det
   triangles++
   const power=t||material.isMeshBasicMaterial?1:.69+.31*Math.abs(Math.cos(i*.94))
   let face=rgb
   if(attr&&!t&&override===undefined){
    const color=tint.fromBufferAttribute(attr,a/6).multiply(material.color).getHex()
    face=0xff000000|(color&255)<<16|(color&65280)|color>>16
   }
   const shade=power===1?face:0xff000000|(((face>>16&255)*power)|0)<<16|(((face>>8&255)*power)|0)<<8|((face&255)*power)|0
   for(let Y=top;Y<=bot;Y++){
    let u=((left-x)*ey-(Y-y)*ex)/det,v=((Y-y)*dx-(left-x)*dy)/det,at=Y*W+left
    for(let X=left;X<=right;X++,u+=u0,v+=v0,at++){
     const f=1-u-v
     if(u<-.00001||v<-.00001||f<-.00001)continue
     const iz=f*ia+u*ib+v*ic
     if(iz<=z[at])continue
     let value=shade
     if(t){
      const tx=(xy[a+3]*f+xy[b+3]*u+xy[c+3]*v)/iz,ty=(xy[a+4]*f+xy[b+4]*u+xy[c+4]*v)/iz
      value=t.data[Math.floor((ty-Math.floor(ty))*t.h)*t.w+Math.floor((tx-Math.floor(tx))*t.w)]
      if((value>>>24)<(material.userData.cpuVfx?174:86))continue
      const mask=material.userData.prism
      if(mask&&1-ty>mask.reveal.value)continue
      if(mask?.silhouette.value>.5){
       // A two-texel outline separates the dark silhouette from the unlit fallback sky.
       const u=Math.floor((tx-Math.floor(tx))*t.w),v=Math.floor((ty-Math.floor(ty))*t.h),at=v*t.w+u
       const border=u<2||u>=t.w-2||v<2||v>=t.h-2||(t.data[at-2]>>>24)<86||(t.data[at+2]>>>24)<86||
        (t.data[at-2*t.w]>>>24)<86||(t.data[at+2*t.w]>>>24)<86
       value=border?0xffedffb5:0xff75331b
      }
      if(material.userData.cpuTint)value=material.userData.cpuTint
     }
     z[at]=iz;pix[at]=value
    }
   }
  }
 }
 function render(scene,cam){
  const now=performance.now();if(now-time<65)return
  time=now;N++;triangles=0;z.fill(0);pix.fill(0xff411609)
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  const frustum=new T.Frustum().setFromProjectionMatrix(proj),bound=new T.Sphere
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.material.isShaderMaterial||o.material.transparent&&!o.isSkinnedMesh&&!o.material.userData.prism&&!o.material.userData.cpuVfx)return
   if(o.isInstancedMesh){
    for(let j=0;j<o.count;j++){
     o.getMatrixAt(j,imat);combined.multiplyMatrices(o.matrixWorld,imat);tmp.setFromMatrixPosition(combined)
     if(tmp.distanceToSquared(cam.position)>30000)continue
     bound.center.copy(tmp);bound.radius=.87*combined.getMaxScaleOnAxis()
     if(frustum.intersectsSphere(bound)){if(o.instanceColor)o.getColorAt(j,tint);project(o,combined,o.material,o.instanceColor?tint.getHex():undefined)}
    }
   }else if(o.isSkinnedMesh||frustum.intersectsObject(o)){if(o.isSkinnedMesh)o.skeleton.update();project(o,o.matrixWorld,o.material)}
  })
  ctx.putImageData(frame,0,0)
 }
 return {render,setSize,info:{render:{get triangles(){return triangles}}}}
}
