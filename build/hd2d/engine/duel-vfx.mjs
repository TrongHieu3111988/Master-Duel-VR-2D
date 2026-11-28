import {W,H,path,oval} from './canvas-art.mjs';
import {center,framePoint} from './duel-composition.mjs';
import {manifestationProgress} from './duel-choreography.mjs';
import {handtrapTrajectory} from './handtrap-art.mjs';
import {mix,smooth,clamp} from './timeline.mjs';
import {projectRider,screenPoint,viewPoint} from './race-space.mjs';

const palette={y:'#7afaff',a:'#daa0ff'};
const TAU=Math.PI*2;
export const ghostArc=236;

export function protectRiders(c,composition,draw,idle=false){
 c.save();
 c.beginPath();c.rect(0,0,W,H);
 for(const zone of (idle?composition.idleHull:composition.hull)){
  c.rect(zone.x*W,zone.y*H,zone.w*W,zone.h*H);
 }
 c.clip('evenodd');
 draw();
 c.restore();
}

export function impactPositions(m,trap){
 const location=m.formationManager.lookup(m,trap.cue.cid,trap.cue.owner,'temporary');
 const origin=trap.cue.cid===11708
  ?projectRider(m,trap.cue.owner,2.75,-.79,2.28)
  :location?cardCenterInWorld(m,location):projectRider(m,trap.cue.owner,.48,.39,1.57);
 if(trap.target!==22523)return {origin,target:origin};
 const regina=m.formationManager.lookup(m,22523,'y','monster',trap.resolve-.001);
 if(!regina)return {origin,target:origin};
 return {origin,target:cardCenterInWorld(m,regina)};
}

function cardCenterInWorld(m,piece){
 const world=piece.pos.world.slice();
 world[1]+=piece.height/piece.pos.pixels*.52;
 return {...screenPoint(m.view,viewPoint(m.view,world)),world};
}

function drawFieldMotion(renderer,m,x,y,h,color,alpha){
 renderer.light(x,y,h*.92,color,alpha*.42);
 const c=renderer.c,t=m.t*2.7;
 c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){
  const a=i*TAU/9+t,r=h*(.28+(i%4)*.072);
  const x0=x+r*Math.cos(a),y0=y+r*.65*Math.sin(a);
  path(c,[[x0,y0],[x0+Math.cos(a)*h*.15,y0+Math.sin(a)*h*.13]],color,1.05);
 }
 c.restore();
}

function drawReveal(renderer,m,reveal){
 const {face,art,alpha,glow,flip,cid,owner}=reveal,c=renderer.c;
 if(alpha<.001)return;
 const artworkCenter=center(art),cardCenter=center(face);
 const a=framePoint(artworkCenter.x,artworkCenter.y),p=framePoint(cardCenter.x,cardCenter.y);
 const hue=palette[owner];
 c.save();
 const aura=Math.min(face.w*W,face.h*H)*.47;
 renderer.light(p.x,p.y,aura,hue,alpha*.46);
 c.beginPath();c.rect(face.x*W,face.y*H,face.w*W,face.h*H);c.clip();
 renderer.card(cid,p.x,p.y,face.h*H,flip,flip<0,alpha);
 if(flip>.94&&glow>.02){
  c.save();c.beginPath();c.rect(art.x*W,art.y*H,art.w*W,art.h*H);c.clip();
  c.globalCompositeOperation='screen';renderer.light(a.x,a.y,art.w*W*.82,hue,glow*alpha*.75);
  c.restore();
 }
 c.restore();
}

export function emergenceGeometry(m,p){
 const {track,reveal}=p,time=m.t;
 const u=manifestationProgress(track,time);
 if(u==null||!reveal)return;
 const {cid,owner}=track;
 const {art}=reveal,{x,y}=center(art);
 const origin=framePoint(x,y);
 const landing=track.arrival?m.formationManager.lookup(m,cid,owner,'monster',track.arrival.event.at+.01):null;
 const {origin:caster}=track.trap?impactPositions(m,track.trap):{};
 if(!landing&&!caster)return;
 const hue=palette[owner],h=landing?.height??caster.pixels*(reveal.scale??.91);
 const px=landing?.pos.x??caster.x,py=landing?landing.pos.y-h*.48:caster.y;
 const drift=smooth(.19,1,u);
 const focalX=mix(origin.x,px,drift),focalY=mix(origin.y,py,drift)-Math.sin(Math.PI*drift)*24;
 const height=mix(Math.max(6,Math.min(art.w*W,art.h*H)*.34),h,smooth(0,1,u))*(1+.19*Math.sin(Math.PI*u)**2);
 const alpha=smooth(0,.16,u)*(track.trap&&cid!==11708?1-smooth(.66,1,u):1);
 return {art,origin,x:focalX,y:focalY,height,alpha,u,cid,hue};
}

function drawEmergence(renderer,m,p){
 const fx=emergenceGeometry(m,p);
 if(!fx)return;
 const {art,origin,x,y,height,alpha,u,cid,hue}=fx,c=renderer.c;
 c.save();
 if(u<.24){
  const release=smooth(.11,.24,u);
  c.beginPath();c.ellipse(origin.x,origin.y,art.w*W*(.39+release*.44),art.h*H*(.42+release*.42),0,0,TAU);c.clip();
 }
 drawFieldMotion(renderer,m,x,y,height,hue,alpha);
 const pulse=smooth(.04,.22,u)*(1-smooth(.38,.78,u));
 if(pulse>.01){
  const r=12+height*(.44+u*.25);
  c.save();c.globalAlpha*=pulse;c.globalCompositeOperation='screen';
  oval(c,x,y,r,r*.72,hue,2.5,u*.64);
  oval(c,x,y,r*.85,r*.82,'#b5f6ff',1.3,-u*.5);
  renderer.light(origin.x,origin.y,r*.95,hue,.44);
  for(let i=0;i<13;i++){
   const a=i*TAU/13+m.t*.53,x0=x+Math.cos(a)*r,y0=y+Math.sin(a)*r*.73;
   path(c,[[x0,y0],[x0+18*Math.cos(a),y0+13*Math.sin(a)]],i%3?hue:'#e3fcff',1.7);
  }
  c.restore();
 }
 renderer.monster(cid,{x,y:y+height*.48},m,height,alpha);
 c.restore();
}

function drawImpact(renderer,m,trap,target){
 const c=renderer.c,age=m.t-trap.resolve,u=clamp(age/.77);
 const size=16+u*target.pixels*1.48;
 c.save();c.globalAlpha*=1-u;
 renderer.light(target.x,target.y,size*1.65,'#92eeff',.76);
 oval(c,target.x,target.y,size,size*.38,'#a2efff',3.1);
 for(let i=0;i<24;i++){
  const angle=i*TAU/24+.31;
  const r=size*(.51+.17*(i%5)),x=target.x+Math.cos(angle)*r,y=target.y+Math.sin(angle)*r*.62;
  const slant=(i%4)*2.2;
  path(c,[[x,y-9-slant],[x+8+slant,y+4],[x-4,y+2]],i%3===0?'#f8ffff':'#90cbf8');
 }
 c.restore();
}

function drawGhostFlight(renderer,m){
 const ghost=m.choreography.traps.find(e=>e.cue.cid===11708);
 if(!ghost)return;
 const age=m.t-ghost.resolve;
 if(m.t<ghost.cue.at+3.33||age>.78)return;
 const {origin,target}=impactPositions(m,ghost);
 if(age>=0)drawImpact(renderer,m,ghost,target);
 const move=smooth(-1.42,0,age),alpha=(1-smooth(0,.48,age))*(.93+.07*Math.sin(m.t*3.5));
 if(alpha<.001)return;
 const p=handtrapTrajectory(m,origin,target,move,ghostArc),h=p.pixels*(renderer.reg.resolve(11708).cinematicScale?.emergenceHeight??.91);
 protectRiders(renderer.c,m.composition,()=>{
  const c=renderer.c;
  const streak=Array.from({length:7},(_,i)=>{
   const q=handtrapTrajectory(m,origin,target,Math.max(0,move-(6-i)*.051),ghostArc);
   return [q.x,q.y];
  });
  c.save();c.globalAlpha=alpha*.62;
  if(move>0){path(c,streak,'#879aff',8);path(c,streak,'#c9fbff',2.4);}
  c.restore();
  drawFieldMotion(renderer,m,p.x,p.y,h*.91,'#a1e7ff',alpha);
  renderer.monster(11708,{x:p.x,y:p.y+h*.48},m,h,alpha);
 },true);
}

export function drawDuelPresentation(renderer,m){
 const p=m.presentation;
 const c=renderer.c;
 if(!m.workshop)drawGhostFlight(renderer,m);
 protectRiders(c,m.composition,()=>{
  drawEmergence(renderer,m,p);
  if(p.reveal)drawReveal(renderer,m,p.reveal);
 });
}
