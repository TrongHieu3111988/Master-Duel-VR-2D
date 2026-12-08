import {createPoseSurface} from './pose-surface.mjs';
import {resolveDirectionalSprite} from './directional-sprites.mjs';
import {W,H,box,label,oval} from './canvas-art.mjs';

const effect=`
uniform float breath, head;
vec2 pose(vec2 uv){
 float center=1.-smoothstep(.14,.48,abs(uv.x-.48));
 float moving=1.-smoothstep(.16,.42,uv.y);
 float facemask=1.-smoothstep(.12,.24,uv.y);
 uv+=vec2(head*.006*center*facemask,breath*.007*moving*center);
 return uv;
}
`;

export function drawDirectionalRiderReview(renderer,t,options){
 const {owner,azimuth,elevation,zoom,pan,vertical,transparent,reference}=options;
 const ref=resolveDirectionalSprite(owner,{azimuth,elevation});
 const c=renderer.c,data=renderer.reg.metadata.get(ref.key)?.frames?.[ref.index],art=renderer.reg.image(ref.key);
 if(art&&data)c.canvas.dataset.directionalFrame=owner+':'+azimuth;
 else delete c.canvas.dataset.directionalFrame;
 c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
 c.clearRect(0,0,W,H);
 if(!transparent){
  const gradient=c.createRadialGradient(W*.5,H*.53,42,W*.5,H*.52,690);
  gradient.addColorStop(0,'#193e56');gradient.addColorStop(1,'#050b15');
  box(c,0,0,W,H,gradient);
 }
 const y=H*.80+vertical,x=W*.50+pan;
 if(art&&data){
  renderer.directionalSources??=new Map();
  const key=ref.key+':'+ref.index;
  if(!renderer.directionalSources.has(key)){
   const f=data.frame,source=renderer.makeSurface(f.w,f.h);
   source.getContext('2d').drawImage(art,f.x,f.y,f.w,f.h,0,0,f.w,f.h);
   renderer.directionalSources.set(key,source);
  }
  if(renderer.directionalPose===undefined){
   try{renderer.directionalPose=createPoseSurface(renderer.makeSurface,512,512,effect,['breath','head'],4);}
   catch{renderer.directionalPose=null;}
  }
  const source=renderer.directionalSources.get(key);
  const h=H*.69*zoom,w=h*source.width/source.height;
  const geometry=data.pivot??[512/2,512],px=geometry[0]/source.width,py=geometry[1]/source.height;
  const phase=t*2*Math.PI/4;
  const breath=Math.sin(phase)+(owner==='a'?.37:.14)*Math.sin(phase*2+.3);
  const moving=reference?null:renderer.directionalPose?.render(source,[breath,Math.sin(phase+.65)]);
  if(!transparent)oval(c,x,y+4,w*.34,9,'#000c');
  c.drawImage(moving??source,x-px*w,y-py*h,w,h);
  label(c,(owner==='y'?'Yukira · Sport Bike':'Agoni · Hell Cat')+' · '+ref.azimuth+'° source',W/2,H*.94,26,'#d8f5ff','center');
 }
 c.restore();
 return ref;
}
