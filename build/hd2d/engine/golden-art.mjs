import {W,H,path,oval,random} from './canvas-art.mjs';
import {smooth} from './timeline.mjs';
import {goldenCameras} from './golden-space.mjs';
import {drawRidingCel} from './riding-cels.mjs';
import {riderAction} from './rider-art.mjs';
import {formationHeight} from './summon-art.mjs';
import {drawLeftHand,leftHandRigs} from './left-hand.mjs';
import {ridingCel} from './riding-transition.mjs';
import {drawCoordinatedUpper,drawLayeredUpper,drawLockedLayers} from './layered-rider.mjs';

const staticRigs={
 a:{
  y:{pivot:[.50,.85],rear:[.91,.82],front:[.16,.986],hair:[.66,.02,.31,.28]},
  a:{pivot:[.50,.90],rear:[.78,.885],front:[.16,.984],hair:[.52,0,.25,.135]}
 },
 b:{
  y:{pivot:[.51,.94],rear:[.43,.98],front:[.87,.795],hair:[0,.06,.50,.24]},
  a:{pivot:[.50,.90],rear:[.72,.986],front:[.10,.775],hair:[.31,0,.22,.13]}
 }
};

const colors={y:'#3cecff',a:'#da58ff'};
const palettes=['#3be9ff','#3864ff','#e061f4','#f1ae51','#e132ea','#bceaff'];

export function goldenRiderGeometry(renderer,m,owner,pos){
 const g=staticRigs[m.golden][owner],key=m.golden+'-'+owner;
 const sprite=renderer.reg.image(key);
 if(!sprite)return null;
 const height=2.3*pos.pixels*(m.foregroundScale&&owner===(m.golden==='a'?'y':'a')?m.foregroundScale:1);
 const width=height*sprite.width/sprite.height;
 const left=pos.x-width*g.pivot[0],top=pos.y-height*g.pivot[1];
 const point=([x,y])=>({x:left+x*width,y:top+y*height});
 return {sprite,key,left,top,width,height,point,g,front:point(g.front),rear:point(g.rear)};
}

export function goldenRider(renderer,m,owner,pos){
 const c=renderer.c,g=goldenRiderGeometry(renderer,m,owner,pos);
 if(!g)return;
 const {sprite,left,top,width,height,rear,front}=g;
 const color=colors[owner];
 const span=Math.abs(front.x-rear.x);
 const step=m.travel??m.route.distance;
 const pulse=.48+.19*Math.sin(step*.44);
 const vehicleSpeed=smooth(0,40,m.route.speed);
 oval(c,(rear.x+front.x)/2,(rear.y+front.y)/2+height*.012,Math.max(width*.15,span*.55),height*.05,'#020612a3');
 renderer.light(rear.x,rear.y-height*.04,height*.46,color,.36);
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<11;i++){
  const n=random(i*97+owner.charCodeAt(0)),u=(step*.027*(.65+n*.8)+n)%1;
  const sign=m.golden==='a'?1:-1;
  const x=rear.x+sign*u*height*(.40+n*.40),y=rear.y-sign*u*height*.20+(n-.55)*height*.10;
  c.globalAlpha=(1-u)*(.17+.33*n)*(.38+.62*vehicleSpeed);
  path(c,[[x,y],[x+sign*height*(.06+n*.21),y-sign*height*.053]],color,1+height*.004*n);
 }
 c.restore();
 if(!m.composition){
  const action=m.presentation?m.presentation.gesture:riderAction(renderer.e,m,owner);
  let phase='idle';
  if(!m.presentation||action?.owner===owner){
   const weight=action?.power??action?.weight??0;
   phase=weight>.65?(action.chant?'chant':'gesture'):weight>.16?'prep':'idle';
  }else if(m.presentation.resolving?.cue.cid===11708&&owner==='y'){
   phase='reaction';
  }else if(owner==='a'&&m.t>=238.28&&m.t<239.48){
   phase='reaction';
  }else if(m.t<130){
   if(m.acceleration>.80)phase='accel';
   else if(m.acceleration<-.70)phase='brake';
   else if(m.route.curve>.24)phase='bank-left';
   else if(m.route.curve<-.24)phase='bank-right';
  }else if(owner==='a'&&m.dialogue?.speaker==='AGONI'){
   phase='talk';
  }
  const desired=g.key+'-'+phase;
  const key=renderer.reg.image(desired)?desired:g.key+(phase==='chant'?'-gesture':'-idle');
  const cel=renderer.reg.image(key),pose=renderer.reg.metadata.get(key)?.rect;
  c.drawImage(sprite,left,top,width,height);
  if(cel&&pose){
   const k=height/sprite.height,[x,y,w,h]=pose;
   c.drawImage(cel,left+x*k,top+y*k,w*k,h*k);
   if(phase==='idle')drawHair(c,m,{...g,sprite:cel});
  }
 }else if(!drawRidingCel(renderer,g,m.ridingCels?.[owner])){
  const pose=ridingCel(renderer,m,owner,g.key);
  const drive=m.riderPerformance?.[owner];
  if(m.layeredPilot)drawLockedLayers(renderer,g,drive);
  else c.drawImage(sprite,left,top,width,height);
  if(!drawLeftHand(renderer,g,m.hands?.[owner],m.layeredPilot?m.t:undefined,m)&&pose.image&&pose.rect){
   const k=height/sprite.height,[x,y,w,h]=pose.rect;
   const drift=k*Math.sin(step*.32+owner.charCodeAt(0))*1.52*vehicleSpeed;
   if(m.layeredPilot&&pose.pose==='idle'){
    c.save();c.translate(left,top);c.scale(k,k);
    if(!drive||!drawCoordinatedUpper(renderer,pose.image,g.key,leftHandRigs[g.key],drive))drawLayeredUpper(c,pose.image,g.key,m.t,1,m);
    c.restore();
   }else c.drawImage(pose.image,...(pose.crop??[0,0,pose.image.width,pose.image.height]),
    left+x*k,top+y*k+(m.layeredPilot?0:drift),w*k,h*k);
  }
 }
 c.save();c.globalCompositeOperation='screen';
 renderer.light(rear.x,rear.y-height*.16,height*.22,color,(.12+.23*vehicleSpeed)*pulse);
 if(m.composition){
  const rx=height*.043,ry=height*.095,angle=step*.87,wx=rear.x,wy=rear.y-height*.127;
  c.globalAlpha=.37*vehicleSpeed;
  c.beginPath();c.ellipse(wx,wy,rx,ry,-.26,angle,angle+1.15);c.strokeStyle=color;c.lineWidth=Math.max(1,height*.004);c.stroke();
 }
 c.restore();
 if(m.debug){
  path(c,[[front.x,front.y],[rear.x,rear.y]],color,2);
  for(const p of [front,rear])oval(c,p.x,p.y,4,4,'#edffff');
 }
}

function drawHair(c,m,{sprite,left,top,width,height,g}){
 const [u,v,w,h]=g.hair;
 const {width:sw,height:sh}=sprite;
 const dx=left+u*width,dy=top+v*height,dw=w*width,dh=h*height;
 const wind=Math.sin((m.travel??m.route.distance)*.37)*height*.009*smooth(0,38,m.route.speed);
 c.save();
 c.globalAlpha=.66;
 c.beginPath();c.ellipse(dx+dw*.55,dy+dh*.52,dw*.47,dh*.45,0,0,Math.PI*2);c.clip();
 c.drawImage(sprite,u*sw,v*sh,w*sw,h*sh,dx,dy+wind,dw,dh);
 c.restore();
}

function surface(c,view){
 c.beginPath();
 for(const [i,[x,y]] of goldenCameras[view].roadMask.entries()){
  if(i)c.lineTo(x*W,y*H);else c.moveTo(x*W,y*H);
 }
 c.closePath();
 c.clip();
}

function warpRoad(c,image,m){
 const {center:vx,horizon:vy}=m.view;
 const direction=m.golden==='a'?-1:1;
 const travel=m.route.distance*.0205*direction;
 const bands=m.quality==='low'?34:52;
 const u=((travel%1)+1)%1;
 const draw=(phase,alpha)=>{
  if(alpha<.01)return;
  c.globalAlpha=alpha;
  for(let i=0;i<bands;i++){
   const d=i/bands,e=(i+1)/bands;
   const f=d/(1+phase*d*.38),g=e/(1+phase*e*.38);
   const scale=d>0?d/f:1;
   const dy=vy+(H-vy)*d,dh=(H-vy)*(e-d);
   const sy=vy+(H-vy)*f,sh=(H-vy)*(g-f);
   c.drawImage(image,0,sy,image.width,sh+.75,vx*(1-scale),dy,W*scale,dh+1);
  }
 };
 c.save();surface(c,m.golden);
 draw(u,.94*smooth(0,.19,u));draw(u+.81,.94*(1-smooth(0,.19,u)));
 c.restore();
}

function roadLights(c,m){
 const {center:vx,horizon:vy}=m.view;
 const travel=m.route.distance,reverse=m.golden==='a';
 c.save();surface(c,m.golden);
 c.globalCompositeOperation='screen';
 for(let i=0;i<79;i++){
  const scatter=random(i*7+47),sid=random(i*71+6),speed=.66+.9*scatter;
  const z=((scatter+travel*.00212*speed*(reverse?-1:1))%1+1)%1;
  const progress=z**2.35,dx=(sid-.47)*W*1.7;
  const size=progress*(.014+.066*random(i*9));
  const x=vx+dx*progress,y=vy+(H-vy)*progress;
  c.globalAlpha=smooth(0,.16,progress)*(.085+.23*scatter);
  path(c,[[x,y],[x+dx*size,y+(H-vy)*size]],palettes[i%palettes.length],.4+2.8*progress);
 }
 c.restore();
}

export function drawGoldenRoad(renderer,m){
 const c=renderer.c,image=renderer.reg.image('city-'+m.golden);
 if(!image)return;
 c.drawImage(image,0,0,W,H);
 warpRoad(c,image,m);
 roadLights(c,m);
 const {center:vx,horizon:vy}=m.view;
 const time=m.route.distance*.002;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){
  const x=vx+(random(i*75)-.58)*W*1.38,y=vy-16-random(i*3+6)*218;
  renderer.light(x,y,35+random(i+2)*83,i%3===0?'#c143ff':'#5798ff',.10*(1+Math.sin(time+i*1.3)));
 }
 c.restore();
}

export function goldenSlot(card){
 if(card.id===22119)return {lateral:.38,longitudinal:-.16,elevation:1.02};
 if(card.id===22523)return {lateral:.86,longitudinal:-1.95,elevation:.88};
 return null;
}

export function goldenFieldHeight(card,pos){
 if(card.cinematicScale)return card.cinematicScale.fieldHeight*pos.pixels;
 const scale=card.id===22119?.76:card.id===22523?.62:1;
 return formationHeight(card,pos)*scale;
}

export function goldenHologram(renderer,actor,m,height) {
 const {pos,card}=actor,tint=colors[actor.f.owner],c=renderer.c;
 if(m.hologramClip||m.hologramMotion?.has(card.id)){
  renderer.monster(card.id,pos,m,height,.96);
  return;
 }
 const ringY=pos.y-height*.50;
 c.save();
 c.globalCompositeOperation='screen';
 renderer.light(pos.x,ringY,height*.80,tint,.35);
 c.globalAlpha=.52;
 c.beginPath();c.ellipse(pos.x,ringY,height*.61,height*.675,-.16,0,Math.PI*2);
 c.strokeStyle=tint;c.lineWidth=1.1;c.stroke();
 c.globalAlpha=.84;
 const phase=m.t*.78;
 const arcs=m.quality==='low'?7:16;
 for(let i=0;i<arcs;i++){
  const a=i*Math.PI*2/arcs+phase;
  c.beginPath();c.ellipse(pos.x,ringY,height*.595,height*.66,-.16,a,a+.27);
  c.lineWidth=i%3===0?2.4:1;
  c.strokeStyle=i%3===0?tint:'#94edff85';c.stroke();
 }
 c.restore();
 // The ownership tint lives in the aura. A filter on every wing strip
 // forces repeated offscreen compositing on the high-quality tier.
 renderer.monster(card.id,pos,m,height,.94);
}

export function goldenDrawEffect(renderer,m){
 const pos=renderer.project('a',.75,-.25,1.33,m);
 if(!pos.visible)return;
 const card=renderer.reg.resolve(20500);
 goldenHologram(renderer,{pos,card,f:{owner:'a'}},m,pos.pixels*.92);
}
