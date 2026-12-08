import {createPoseMesh} from './pose-mesh.mjs';
import {standingPose,standingRigs} from './standing-poses.mjs';
import {W,H,oval,label} from './canvas-art.mjs';

export const standingAssets=Object.entries(standingRigs).flatMap(([name,rig])=>[
 {key:'standing-ref-'+name,path:'assets/v10-standing/'+name+'-front.png'},
 {key:'standing-'+name,path:'assets/v102/'+rig.file}
]);

function matte(makeSurface,image){
 const c=makeSurface(image.width,image.height),ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0);
 const {width:w,height:h}=c, pixels=ctx.getImageData(0,0,w,h),data=pixels.data;
 const work=new Int32Array(w*h),seen=new Uint8Array(w*h);
 let head=0,tail=0;
 const seed=i=>{
  if(seen[i])return;
  seen[i]=1;
  if(Math.max(data[i*4],data[i*4+1],data[i*4+2])<=10){work[tail++]=i;data[i*4+3]=0;}
 };
 for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}
 for(let y=1;y<h-1;y++){seed(y*w);seed(y*w+w-1);}
 while(head<tail){
  const i=work[head++],x=i%w;
  if(x>0)seed(i-1);
  if(x<w-1)seed(i+1);
  if(i>=w)seed(i-w);
  if(i<w*(h-1))seed(i+w);
 }
 ctx.putImageData(pixels,0,0);
 return c;
}

export function drawStandingReview(renderer,name,t,{guides=false,reference=false,silhouette=false,zoom=1,pan=0,vertical=0,transparent=false}={}){
 const rig=standingRigs[name],c=renderer.c;
 const art=renderer.reg.image((reference?'standing-ref-':'standing-')+name);
 c.save();
 c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
 c.clearRect(0,0,W,H);
 const g=c.createRadialGradient(W*.5,H*.48,38,W*.5,H*.49,660);
 g.addColorStop(0,'#172739');g.addColorStop(1,'#05090f');
 if(!transparent){c.fillStyle=g;c.fillRect(0,0,W,H);}
 if(!art){
  label(c,reference?'Reference unavailable':'Standing pose unavailable',W/2,H/2,24,'#eaf2ff','center');
  c.restore();
  return null;
 }
 renderer.standingReferences??=new Map();
 renderer.standingMeshes??=new Map();
 const pose=reference?null:standingPose(t,name);
 let frame;
 if(reference){
  if(!renderer.standingReferences.has(name))renderer.standingReferences.set(name,matte(renderer.makeSurface,art));
  frame=renderer.standingReferences.get(name);
 }else{
  if(!renderer.standingMeshes.has(name)){
   let mesh=null;
   try{mesh=createPoseMesh(renderer.makeSurface,art,rig);}
   catch(error){console.warn('Standing mesh unavailable:',error.message);}
   renderer.standingMeshes.set(name,mesh);
  }
  frame=renderer.standingMeshes.get(name)?.render(pose);
 }
 const h=700*zoom,w=h*art.width/art.height,x=(W-w)/2+pan,y=788-h+vertical;
 if(!transparent&&reference)oval(c,W/2+pan,y+h,w*.34,12,'#0008');
 else if(!transparent)for(const [px,py] of rig.footprints)oval(c,x+w*px/1024,y+h*py/1536+4,w*.16,10,'#0008');
 if(silhouette)c.filter='brightness(0) invert(1)';
 c.drawImage(frame??art,x,y,w,h);
 c.filter='none';
 if(guides&&pose){
  for(const [i,[px,py]] of pose.joints.entries()){
   const tx=x+w*px/1024,ty=y+h*py/1536;
   oval(c,tx,ty,5,5,rig.accent);
   label(c,rig.joints[i][0],tx+11,ty+3,14,'#eaf2ff','left');
  }
  for(const [px,py] of rig.footprints)oval(c,x+w*px/1024,y+h*py/1536,7,7,rig.accent,2);
 }
 c.restore();
 return {name,time:t,backend:reference?'Reference':frame?'WebGL2':'Canvas still',pose};
}
