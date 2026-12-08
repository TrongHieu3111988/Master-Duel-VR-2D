import {createPoseSurface} from './pose-surface.mjs';
import {hologramClips,hologramPose,hologramProfile,pilotHolograms} from './hologram-clips.mjs';
import {oval,path} from './canvas-art.mjs';
import {clamp,mix,smooth} from './timeline.mjs';

const poseShader=`
uniform vec2 partA,partB;
uniform vec2 jointA,jointB,widthA,widthB;
uniform float dissolve,build;
float influence(vec2 p,vec2 center,vec2 width){
 float d=length((p-center)/width);
 return 1.-smoothstep(.1,1.,d);
}
vec2 pose(vec2 uv){
 vec2 p=(uv-vec2(.09))/.82;
 vec2 cell=floor(p*vec2(36.,29.));
 float noise=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
 if(noise<dissolve||p.y<1.-build-max(0.,noise-.6)*.38)return vec2(-1.);
 p-=partA*influence(p,jointA,widthA)+partB*influence(p,jointB,widthB);
 p.x+=(noise-.5)*dissolve*.19;
 return p;
}
`;

export function drawHologramClip(renderer,card,pos,height,m,clipInfo,opacity){
 const c=renderer.c,im=renderer.reg.hologram(card.id);
 if(!im)return false;
 const {clip,at,body=true,vfx=true,target}=clipInfo;
 const pilot=pilotHolograms[card.id],profile=hologramProfile(card.id);
 const now=m.t-at,p=hologramPose(card.id,clip,now,m.t-(clipInfo.summonedAt??at));
 const b=card.alphaBounds??[0,0,im.width,im.height],sw=b[2]-b[0],sh=b[3]-b[1],w=height*sw/sh;
 const tx=pos.x+w*p.rootX,ty=pos.y-height+height*p.rootY;
 const tint=profile.tint;
 c.save();c.globalAlpha*=opacity;
 if(vfx)drawHologramVfx(renderer,{x:pos.x,y:pos.y,height,tint,clip,p,time:m.t,target,attack:profile.attack});
 if(body&&p.alpha>0){
  c.globalAlpha*=p.alpha;
  let frame=null;
  if(pilot){
   if(renderer.hologramSurface===undefined){
    try{renderer.hologramSurface=createPoseSurface(renderer.makeSurface,640,560,poseShader,
     ['partA','partB','jointA','jointB','widthA','widthB','dissolve','build'],4);}
    catch{renderer.hologramSurface=null;}
   }
   if(renderer.hologramSurface){
    renderer.hologramSources??=new Map();
    if(!renderer.hologramSources.has(card.id)){
     const surface=renderer.makeSurface(sw,sh);
     surface.getContext('2d').drawImage(im,...b.slice(0,2),sw,sh,0,0,sw,sh);
     renderer.hologramSources.set(card.id,surface);
    }
    const [[ax,ay,aw,ah],[bx,by,bw,bh]]=profile.joints;
    frame=renderer.hologramSurface.render(renderer.hologramSources.get(card.id),[
     p.left,p.right,[ax,ay],[bx,by],[aw,ah],[bw,bh],p.dissolve,p.build
    ]);
   }
  }
  if(frame){
   c.drawImage(frame,tx-w/2-w*.09/.82,ty-height*.09/.82,w/.82,height/.82);
  }else{
   const y=ty+height*(1-p.build);
   c.beginPath();c.rect(tx-w*.64,y,w*1.28,height*p.build+2);c.clip();
   const strips=pilot?8:3;
   for(let i=0;i<strips;i++){
    const u=(i+.5)/strips,v=u<.5?p.left:p.right;
    const influence=Math.abs(u-.5)*2;
    const dy=height*v[1]*influence;
    if(p.dissolve>(Math.sin(i*14.9)*.5+.5))continue;
    c.drawImage(im,b[0]+i*sw/strips,b[1],sw/strips,sh,tx-w/2+i*w/strips+w*v[0]*.12*influence,ty+dy,w/strips+.35,height-dy);
   }
  }
 }
 c.restore();
 return true;
}

function drawHologramVfx(renderer,{x,y,height:h,tint,clip,p,time,target,attack}){
 const c=renderer.c,u=p.u,center=y-h*.5,ta=Math.PI*2;
 c.save();c.globalCompositeOperation='screen';
 if(clip==='summon'||clip==='hero'){
  const gate=clip==='summon'?Math.sin(u*Math.PI):1-smooth(.48,1,u);
  renderer.light(x,y-h*.17,h*.67,tint,Math.max(0,gate)*.68);
  for(let i=0;i<4;i++){
   const q=(u+.23*i)%1;
   const r=h*(.16+q*.38);
   c.globalAlpha=(1-q)*.64*gate;
   oval(c,x,y-q*h*.76,r,r*.23,tint,1.8+3*(1-q));
  }
 }else if(clip==='effect'){
  const release=hologramClips.effect.markers.EffectRelease/hologramClips.effect.duration;
  const charge=smooth(.08,.55,u)*(1-smooth(.65,1,u));
  renderer.light(x,center,h*(.35+u*.37),tint,charge*.76);
  c.globalAlpha=charge;
  for(let i=0;i<6;i++){
   const a=(i/6+u*(attack==='charge'?1.1:.45))*ta,r=h*(.55-.29*charge);
   const a0=[x+Math.cos(a)*r,center+Math.sin(a)*r];
   const a1=[x+Math.cos(a)*(r-13),center+Math.sin(a)*(r-13)];
   path(c,[a0,a1],tint,3);
  }
  if(u>=release)oval(c,x,center,h*(.21+.66*(u-release)),h*.30,tint,2+4*(1-u));
 }else if(clip==='attack'){
  const a=hologramClips.attack.markers.AttackRelease/hologramClips.attack.duration;
  const b=hologramClips.attack.markers.AttackImpact/hologramClips.attack.duration;
  const tx=target?.x??x+h*.59,ty=target?.y??center+h*.03;
  const s=smooth(a,b,u),fade=1-smooth(b,.89,u);
  if(u>=a&&fade>0){
   c.globalAlpha=fade;
   const px=mix(x,tx,s),py=mix(center,ty,s);
   if(attack==='strike'){
    c.beginPath();c.ellipse(px,py,h*.24,h*.44,-.8,-1.6,1.25);c.lineWidth=h*.039;c.strokeStyle=tint;c.stroke();
   }else if(attack==='beam'){
    path(c,[[x,center],[px,py]],tint,h*.055);path(c,[[x,center],[px,py]],'#edfbff',h*.016);
   }else{
    const tail=Math.max(0,s-.32);
    path(c,[[mix(x,tx,tail),mix(center,ty,tail)],[px,py]],tint,h*.023);
    oval(c,px,py,h*.054,h*.035,'#e8fbff');
   }
   if(u>=b)renderer.light(tx,ty,h*.37,tint,fade*.86);
  }
 }else if(clip==='destroyed'){
  for(let i=0;i<15;i++){
   const a=i*2.39996,d=h*(.08+u*(.20+(i%4)*.09));
   const alpha=clamp(1-u)*smooth(.08,.26,u);
   c.globalAlpha=alpha;
   path(c,[[x+Math.cos(a)*d,center+Math.sin(a)*d],
    [x+Math.cos(a)*(d+h*.04),center+Math.sin(a)*(d+h*.04)]],i%3?tint:'#fff4df',2.6);
  }
 }else{
  c.globalAlpha=.36+.16*Math.sin(time*ta/hologramClips.idle.duration);
  oval(c,x,y+h*.025,h*.42,h*.068,tint,1.8);
 }
 c.restore();
}
