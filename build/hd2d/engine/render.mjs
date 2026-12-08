import {labelBattlefield} from './battlefield.mjs';
import {drawFieldCue} from './combo-cues.mjs';
import {drawArchiveAgoni,drawCinematicCutIn,drawOpeningCutIn} from './cinematic-cut-in.mjs';
import {pilotDialogue} from './acting-pilot.mjs';
import {drawHandGuides} from './left-hand.mjs';
import {drawRacingEnvironment} from './road-flow.mjs';
import {drawDuelPresentation,protectRiders} from './duel-vfx.mjs';
import {drawCompositionGuides} from './duel-composition.mjs';
import {drawGoldenRoad,goldenRider,goldenSlot,goldenHologram,goldenDrawEffect,goldenFieldHeight} from './golden-art.mjs';
import {clamp,smooth,mix} from './timeline.mjs';
import {directedSample} from './presentation.mjs';
import {W,H,box,path,oval,label,gradient,panel} from './canvas-art.mjs';
import {renderRoad,drawSkyline,drawAtmosphere,mapView,wheelWake,traceRoad} from './road-art.mjs';
import {roadView,riderAnchor,projectRider,projectedVehicleBounds,projectionDebug,screenPoint} from './race-space.mjs';
import {drawHandtraps,activeDrawEffects} from './handtrap-art.mjs';
import {drawPortrait,speakingFrame} from './portrait-art.mjs';
import {drawRider,readyAt} from './rider-art.mjs';
import {summonArt,drawSynchro,worldProfile,formationHeight} from './summon-art.mjs';
import {drawHologramClip} from './hologram-art.mjs';
export {W,H};
const TAU=Math.PI*2;
const colors={regal:'#ffd783',machine:'#7ce7ff',halo:'#fff2bb',celestial:'#ddb9ff',dragon:'#ff6d92',ice:'#9cddff',float:'#6cf4e0',creature:'#b4ffa0'};
function rect(c,x,y,w,h,fill,stroke){c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.strokeRect(x,y,w,h);}}
function line(c,points,color,width=2){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function poly(c,p,fill){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function text(c,s,x,y,size=22,color='#edfbff',align='left'){c.font=`600 ${size}px sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);}
function ellipse(c,x,y,rx,ry,color,width=2){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
const hash=n=>{n=Math.imul(n^0x9e3779b9,0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return ((n^(n>>>16))>>>0)/4294967296;};
const tunnelRays=Array.from({length:60},(_,i)=>{
 const a=hash(i*13)*TAU;
 return [Math.cos(a),Math.sin(a),hash(i*71)*1000,i%3===0];
});
const welcomeHome=22159,rhapsodia=22173;

export function persistentCards(episode,m){
 if(m.ending)return [];
 const welcome=episode.cues.find(c=>c.cid===welcomeHome&&c.kind==='spell');
 const trap=episode.cues.find(c=>c.cid===rhapsodia&&c.kind==='trap');
 const cards=[];
 if(welcome&&(m.cold||m.t>=welcome.at+2.5))cards.push({cid:welcomeHome,owner:'y',back:false,lateral:1.05});
 if(m.state.trap===rhapsodia)cards.push({cid:rhapsodia,owner:'y',back:!m.cold&&m.t<(trap?.at??Infinity),lateral:-1.05});
 return cards;
}

export class Renderer{
 constructor(ctx,registry,episode,makeSurface){this.makeSurface=makeSurface||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});this.c=ctx;this.reg=registry;this.e=episode;this.frames=0;this.opts={hud:true,subtitles:true,quality:'high',camera:'auto'};this.lastObjects=[];}
 draw(model){
  const c=this.c,m={environment:this.opts.environment,actingPilot:this.opts.actingPilot,layeredPilot:this.opts.layeredPilot,...model,view:model.view??roadView(model)};
  if(m.actingPilot)m.dialogue=pilotDialogue(m.t,m.dialogue);
  if(!m.composition&&m.hudState&&m.t>66&&m.t-m.shot.start>.12&&!m.sequence){
   const previous=directedSample(this.e,m.t-.12,{camera:m.authoredCamera?'auto':m.camera,perspective:m.perspective});
   const view=roadView(previous);
   if(view.profile===m.view.profile)m.directionProbe={...previous,view};
  }
  c.save();
  c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
  c.imageSmoothingEnabled=true;
  if(m.hybrid)c.clearRect(0,0,W,H);
  if(m.city){
   if(m.t>16.6){
    drawAtmosphere(this,m);
    drawSkyline(this,m);
    renderRoad(this,m);
    this.racing(m);
    c.globalAlpha=1-smooth(16.6,20.75,m.t);
   }
   if(c.globalAlpha>0)mapView(this,m);
   c.globalAlpha=1;
  }else if(m.login){
   this.login(m);
  }else if(m.t>=36&&m.t<37.3){
   rect(c,0,0,W,H,'#070d18');text(c,'15 MINUTES EARLIER',800,445,38,'#a8f4fa','center');
  }else if(m.t>=51.3&&m.t<66.3){
   this.teleport(m);
  }else{
   if(!m.hybrid)drawAtmosphere(this,m);
   if(m.sequence&&m.t>m.sequence.from+.5&&m.t<m.sequence.end-(m.golden?1.65:.5)){
    this.lastObjects=[];
   }else{
    c.save();
    if(!m.hybrid){
     if(m.composition)drawRacingEnvironment(this,m);
     else if(m.golden)drawGoldenRoad(this,m);
     else {drawSkyline(this,m);renderRoad(this,m);}
    }
    if(m.ending&&m.t>=this.e.shots[124].start&&this.reg.image('yukira-sunrise')){
     this.dawnClose(m);
    }else{
     const standard=this.racing(m);
     if(!m.sequence&&!standard&&!m.composition)this.activation(m);
    }
    c.restore();
   }
   if(m.sequence)drawSynchro(this,m);
   else if(m.scaleStudy)this.drawScaleStudy(m);
   else if(m.composition){drawDuelPresentation(this,m);drawFieldCue(this,m);}
   if(!m.composition&&m.hud!==false&&this.opts.hud&&(!m.gameHud||m.cold||m.hudState?.stage==='grid'||m.t<this.e.shots[13].start+1.08))this.hud(m);
  }
  if(m.composition&&m.hands)drawCinematicCutIn(this,m);
  if(m.actingPilot)drawOpeningCutIn(this,m);
  const agoni=drawArchiveAgoni(this,m);
  this.vignette();
  if(m.debug&&!m.golden&&!m.city&&!m.login&&!m.sequence&&m.t>=66.3)projectionDebug(c,m,traceRoad);
  if(!m.composition&&!agoni&&(m.hud!==false&&this.opts.hud||m.gameHud)&&!(m.actingPilot&&m.dialogue?.text==="Let's Duel."))drawPortrait(this,m);
  if(m.composition&&m.debug){drawCompositionGuides(c,m);drawHandGuides(c,m.hands);if(m.workshop)labelBattlefield(c,m);}
  if(m.subtitles!==false&&this.opts.subtitles&&m.dialogue&&!m.city)this.subtitle(m);
  c.restore();
  this.frames++;
 }
 light(x,y,radius,color,alpha){
  if(radius<1||alpha<.005)return;
  const c=this.c;
  this.lightCache??=new Map();
  if(!this.lightCache.has(color)){
   const image=this.makeSurface(128,128),l=image.getContext('2d');
   const g=l.createRadialGradient(64,64,0,64,64,64);
   g.addColorStop(0,color);
   g.addColorStop(.31,color+'67');
   g.addColorStop(.78,color+'0b');
   g.addColorStop(1,color+'00');
   box(l,0,0,128,128,g);
   this.lightCache.set(color,image);
  }
  const a=c.globalAlpha;
  c.globalAlpha=a*alpha;
  c.drawImage(this.lightCache.get(color),x-radius,y-radius,2*radius,2*radius);
  c.globalAlpha=a;
 }
 atlas(key,index,x,y,height,alpha=1,pivot){
  const im=this.reg.image(key),meta=this.reg.metadata.get(key);
  if(alpha===0||!im||!meta||!meta.frames.length)return;
  const entry=meta.frames[index%meta.frames.length],f=entry.frame,scale=height/f.h,c=this.c;
  const [px,py]=pivot??[f.w*.5,f.h];
  c.save();
  c.globalAlpha*=alpha;
  c.drawImage(im,f.x,f.y,f.w,f.h,x-px*scale,y-py*scale,f.w*scale,height);
  c.restore();
 }
 project(owner,x=0,z=0,elevation=0,m){
  return projectRider(m,owner,x,z,elevation);
 }
 revealPosition(m,owner,offset=0){
  if(m.composition){
   const r=m.revealRect;
   return {x:(r.x+r.w/2)*W,y:(r.y+r.h/2)*H,height:r.h*H,s:1};
  }
  if(m.golden){
   const p=this.project(owner,owner==='y'?-1.18:-.65,.52,1.44,m);
   if(!p.visible)return null;
   return {...p,height:1.04*p.pixels};
  }
  const vehicles=['y','a'].map(id=>projectedVehicleBounds(m,id));
  const holograms=m.state.field.flatMap(field=>{
   const card=this.reg.resolve(field.cid),p=this.monsterSlot(m,card,field.owner);
   if(!p.visible)return [];
   const h=formationHeight(card,p);
   return [{left:p.x-h*.47,right:p.x+h*.47,top:p.y-h,bottom:p.y,visible:true}];
  });
  const candidates=[[.52,2.5,2.72],[-.43,2.5,2.72],[.72,3.3,3.24],[-.67,3.3,3.24],[.85,3.8,4],[-.8,3.8,4]]
   .map(([lane,z,h])=>this.project(owner,lane+offset,z,h,m))
   .filter(p=>p.visible&&p.depth>2.3);
  const safe=(p,h)=>({x:clamp(p.x,415,W-415),y:clamp(p.y,142+h*.5,660-h*.5)});
  const overlap=(p,w,h,items)=>items.reduce((sum,b)=>{
   if(!b.visible)return sum;
   const x=Math.max(0,Math.min(p.x+w*.5,b.right)-Math.max(p.x-w*.5,b.left));
   const y=Math.max(0,Math.min(p.y+h*.5,b.bottom)-Math.max(p.y-h*.5,b.top));
   return sum+x*y/(w*h);
  },0);
  const score=p=>{
   const h=clamp(168*p.s,95,244),w=h*.70,q=safe(p,h);
   return Math.hypot(p.x-q.x,p.y-q.y)*.015+overlap(q,w,h,vehicles)*13+overlap(q,w,h,holograms)*3;
  };
  const best=candidates.sort((a,b)=>score(a)-score(b))[0];
  if(!best)return null;
  const h=clamp(168*best.s,95,244);
  return {...best,...safe(best,h),height:h};
 }
 fieldCard(m,field){
  const pos=this.project(field.owner,field.lateral,1.58,.89,m);
  if(!pos.visible||pos.depth<2.4)return null;
  return {depth:pos.depth,type:'field-card',field,pos};
 }
 drawFieldCard(m,{field,pos}){
  const height=clamp(73*pos.s,27,100),c=this.c;
  const cyan=field.cid===welcomeHome?'#7ff5ca':'#e79df4';
  this.light(pos.x,pos.y,height*.71,cyan,.35);
  this.circle(pos.x,pos.y+height*.56,height*.46,m,cyan,.58);
  c.save();
  c.translate(pos.x,pos.y);
  c.rotate(field.lateral*.14);
  this.card(field.cid,0,0,height,1,field.back,.83);
  c.restore();
 }
 monsterSlot(m,card,owner){
  const planned=m.formationManager?.lookup(m,card.id,owner);
  if(planned)return planned.pos;
  const position=(m.golden&&goldenSlot(card))||worldProfile(card);
  const side=Math.sign(position.lateral);
  const peers=m.state.field.filter(f=>f.owner===owner&&Math.sign(worldProfile(this.reg.resolve(f.cid)).lateral)===side);
  const order=peers.findIndex(f=>f.cid===card.id);
  const slot=order<0?peers.length:order;
  const lift=m.t*1.8+card.id*.79;
  const airborne=position.elevation>1;
  const lateral=position.lateral+side*slot*.67+(airborne?Math.sin(lift)*.16:0);
  const longitudinal=position.longitudinal-slot*.92;
  const elevation=position.elevation+slot*.29+(airborne?Math.cos(lift)*.21:0);
  return this.project(owner,lateral,longitudinal,elevation,m);
 }
 racing(m){
  if(m.composition)return this.composedRace(m);
  const actors=[];
  const standard=this.standardEvents??=[...this.e.events,...this.e.normalEvents].filter(e=>!this.e.sequences.some(s=>s.id===e.cards[0]));
  const event=standard.find(e=>m.t>=e.at-3.1&&m.t<e.at+.95);
  for(const field of m.state.field){
   if(m.ending||event?.cards.includes(field.cid))continue;
   const card=this.reg.resolve(field.cid);
   const pos=this.monsterSlot(m,card,field.owner);
   if(pos.visible)actors.push({depth:pos.depth,type:'monster',f:field,pos,card});
  }
  for(const owner of m.ending?['y']:['y','a']){
   const pos=this.project(owner,0,0,0,m);
   if(pos.visible&&pos.depth>2.1){
    actors.push({depth:pos.depth,type:'rider',owner,pos});
    if(!m.ending&&!m.golden)wheelWake(this,m,owner,riderAnchor(m,owner));
   }
  }
  for(const field of persistentCards(this.e,m)){
   const actor=this.fieldCard(m,field);
   if(actor)actors.push(actor);
  }
  actors.sort((a,b)=>b.depth-a.depth);
  this.lastObjects=actors;
  const storm=!m.ending&&!m.golden&&(m.cold||m.state.drawCount>0);
  if(m.golden&&m.t>=this.e.events[0].at)goldenDrawEffect(this,m);
  if(storm)this.storm(m,false);
  const formation=m.city?smooth(17,20.6,m.t):1;
  for(const a of actors){
   if(a.type==='rider'){
    if(m.golden)goldenRider(this,m,a.owner,a.pos);
    else drawRider(this,m,a.owner,a.pos);
   }
   else if(a.type==='field-card')this.drawFieldCard(m,a);
   else {
    const height=m.golden?goldenFieldHeight(a.card,a.pos):formationHeight(a.card,a.pos);
    if(formation<.98)this.circle(a.pos.x,a.pos.y,height*.23,m,'#9bf2f5',formation*(1-formation));
    if(m.golden)goldenHologram(this,a,m,height);
    else this.monster(a.f.cid,a.pos,m,height*mix(.74,1,formation),.92*formation);
   }
  }
  if(storm)this.storm(m,true);
  if(event)summonArt(this,event,m);
  drawHandtraps(this,m);
  return event;
 }
 composedRace(m){
  const actors=m.formation.filter(item=>item.card.id!==m.sequence?.id).map(item=>({depth:item.depth,item}));
  const arrival=m.presentation.track?.arrival;
  if(arrival){
   const visibleAt=arrival.event.presentationEnd??Math.max(arrival.event.at,m.presentation.track.manifestAt)+1;
   if(m.t<visibleAt){
    const index=actors.findIndex(({item})=>item.kind==='monster'&&item.card.id===arrival.cid);
    if(index>=0)actors.splice(index,1);
   }
  }
  for(const owner of ['y','a']){
   const pos=this.project(owner,0,0,0,m);
   actors.push({depth:pos.depth,owner,pos});
  }
  actors.sort((a,b)=>b.depth-a.depth);
  this.lastObjects=actors;
  for(const actor of actors){
   if(actor.owner){
    goldenRider(this,m,actor.owner,actor.pos);
    continue;
   }
   const {item}=actor,{card,pos,height}=item;
   protectRiders(this.c,m.composition,()=>{
    if(item.kind==='spell'){
     this.light(pos.x,pos.y,height*.72,'#83f4d2',.26);
     this.circle(pos.x,pos.y+height*.5,height*.58,m,'#83f4d2',.68);
     this.card(card.id,pos.x,pos.y-height*.5,height,1,item.faceDown,.86);
    }else goldenHologram(this,{pos,card,f:{owner:item.owner}},item.motion?{...m,hologramClip:item.motion}:m,height);
   },m.workshop);
  }
 }
 drawScaleStudy(m){
  const c=this.c,depth=20,cards=[21903,22523,13868];
  panel(c,294,122,1012,486,'#4cabc3','#08182bef');
  label(c,'HOLOGRAM SCALE STUDY  ·  EQUAL CAMERA DEPTH: 20 m',800,157,23,'#d5f6fd','center');
  for(const [i,cid] of cards.entries()){
   const card=this.reg.resolve(cid),meters=card.cinematicScale.worldHeight,x=450+i*350;
   const height=meters*screenPoint(m.view,[0,0,depth]).pixels,y=498;
   this.monster(cid,{x,y},m,height);
   label(c,card.name,x,y+29,20,'#f3f6fb','center');
   label(c,meters.toFixed(2)+' m  ·  '+Math.round(height)+' px',x,y+57,18,'#8ce9f1','center');
  }
  path(c,[[326,502],[1274,502]],'#5fbdcf81',1.5);
 }
 monster(cid,pos,m,height,alpha=1){
  if(height<4||alpha<=0)return;
  const c=this.c,card=this.reg.resolve(cid),im=this.reg.hologram(cid),profile=m.workshop?card.workshopProfile??card.animationProfile:card.animationProfile;
  const motion=m.hologramClip??m.hologramMotion?.get(cid);
  if(motion&&drawHologramClip(this,card,pos,height,m,motion,alpha))return;
  if(motion?.body===false)return;
  const hue=colors[profile]||colors.float;
  this.light(pos.x,pos.y-height*.42,height*.65,hue,.21*alpha);
  c.save();
  c.globalAlpha*=alpha;
  const t=m.t,cycle=Math.sin(t*4.1+cid);
  if(im){
   const b=card.alphaBounds||[0,0,im.width,im.height],sw=b[2]-b[0],sh=b[3]-b[1];
   const dw=height*sw/sh,x=pos.x-dw*.5;
   const winged=['ice','dragon','halo','celestial'].includes(profile);
   const step=Math.sin(t*5.7+cid);
   const bounce=profile==='creature'?-Math.abs(step)*.92:profile==='machine'?.23*step:
    profile==='meister'?-.38*Math.sin(t*2.1):Math.sin(t*(profile==='halo'?2.1:winged?2.7:3.7)+cid);
   const lift=bounce*Math.min(8,height*(profile==='halo'?.036:.021));
   const y=pos.y-height+lift;
   if(winged){
    // Split outer wing silhouettes from the torso with tapered 2D warp strips.
    // The center stays registered while outer silhouettes bank and flex.
    const strips=m.quality==='low'?5:9;
    for(let i=0;i<strips;i++){
     const u=(i+.5)/strips,edge=Math.pow(Math.abs(2*u-1),1.7);
     const flap=Math.sin(t*(profile==='halo'?2.8:4.4)+cid+(u<.5?0:.55));
     const f=flap*edge*Math.min(16,height*.044);
     c.drawImage(im,b[0]+sw*i/strips,b[1],sw/strips,sh,x+dw*i/strips,y+f,dw/strips+.32,height-f*.8);
    }
   }else{
    const pivot=profile==='machine'?.69:profile==='creature'?.52:.43;
    const slide=cycle*Math.min(4,height*.014)*(profile==='meister'?1.6:1);
    c.drawImage(im,b[0],b[1],sw,sh*pivot,x+slide,y,dw,height*pivot+.5);
    c.drawImage(im,b[0],b[1]+sh*pivot,sw,sh*(1-pivot),x,y+height*pivot,dw,height*(1-pivot));
    if(profile==='machine'){
     this.light(x+dw*.21,y+height*.78,height*.24,'#65eaff',.52+.18*cycle);
     this.light(x+dw*.78,y+height*.78,height*.23,'#65eaff',.43+.17*cycle);
    }
   }
  }else if(card.localFallback){
   const age=m.t-(motion?.at??0),q=motion?.clip==='destroyed'?Math.max(0,1-age/1.35):
    motion?.clip==='summon'?Math.min(1,Math.max(0,age/.8)):1;
   const lift=Math.sin(m.t*1.8+cid)*height*.035;
   const x=pos.x,y=pos.y-height*.43+lift;
   c.globalAlpha*=q;
   const radius=Math.min(47,height*.33);
   const target=motion?.target;
   if(motion?.clip==='attack'&&target&&age>.16&&age<1.3){
    const progress=Math.min(1,(age-.16)/.6);
    path(c,[[x,y],[x+(target.x-x)*progress,y+(target.y-y)*progress]],'#a3fbff',3);
   }
   oval(c,x,pos.y,radius*1.12,7,'#52d7eb',1.5);
   path(c,[[x,y-radius],[x+radius*.72,y],[x,y+radius],[x-radius*.72,y],[x,y-radius]],'#98f5ff',2);
   for(let band=-2;band<=2;band++){
    const width=radius*(.62-Math.abs(band)*.16);
    path(c,[[x-width,y+band*radius*.22],[x+width,y+band*radius*.22]],'#6bc7ed',1);
   }
   label(c,card.name,x,pos.y+19,14,'#e2f6ff','center');
   label(c,'SIGNAL PROXY',x,pos.y+34,10,'#b2d0dd','center');
  }else{
   const front=this.reg.front(cid);
   if(front){
    const w=height*.64,h=height*.52;
    c.globalAlpha*=.8;
    c.drawImage(front,front.width*.12,front.height*.19,front.width*.76,front.height*.46,pos.x-w*.5,pos.y-h,w,h);
    oval(c,pos.x,pos.y+5,w*.55,9,hue,1.4);
    label(c,'ART PROXY',pos.x,pos.y+21,12,'#f2cb8f','center');
   }
  }
  c.restore();
 }
 card(cid,x,y,height,flip=1,back=false,alpha=1,mask=0){
  const c=this.c,im=back||!cid?this.reg.image('card-back'):this.reg.front(cid);
  if(alpha<=0)return;
  if(!im){
   const card=!back&&cid?this.reg.cards.get(cid):null;
   if(!card?.localFallback)return;
   const width=height*59/86;
   c.save();c.globalAlpha*=alpha;
   c.translate(x,y);c.scale(Math.max(.023,Math.abs(flip)),1);
   panel(c,-width/2,-height/2,width,height,'#80e7e3','#122e42');
   label(c,card.type.toUpperCase(),0,-height*.31,height*.087,'#a7f3ef','center');
   const words=card.name.split(' ');
   let row='',offset=-.10;
   for(const word of [...words,'']){
    if(row&&(word===''||row.length+word.length>13)){
     label(c,row,0,height*offset,height*.076,'#e9faff','center');
     row='';offset+=.105;
    }
    row+=(row?' ':'')+word;
   }
   c.restore();return;
  }
  const width=height*im.width/im.height,cosine=Math.max(.023,Math.abs(flip));
  c.save();
  c.globalAlpha*=alpha;
  c.translate(x,y);
  if(cosine>.995||height<90){
   c.scale(cosine,1);
   c.drawImage(im,-width/2,-height/2,width,height);
  }else{
   const n=18;
   for(let i=0;i<n;i++){
    const u=(i+.5)/n-.5,depth=1+u*Math.sign(flip)*Math.sqrt(1-cosine*cosine)*.32;
    const w=width*cosine/n;
    c.drawImage(im,i*im.width/n,0,im.width/n,im.height,u*width*cosine-w/2,-height*depth/2,w+.52,height*depth);
   }
  }
  if(mask>0&&!back){
   c.globalAlpha*=mask;
   rect(c,-width*.405*cosine,-height*.314,width*.81*cosine,height*.488,'#071e29');
  }
  c.restore();
 }
 storm(m,foreground){
  const c=this.c,count=m.state.drawCount;
  if(!count)return;
  const arrivals=m.city?Math.floor(count*smooth(17.3,21,m.t)):count;
  const rider=this.project('a',0,0,0,m),group=[];
  for(let i=0;i<arrivals;i++){
   const a=m.t*(.64+i%3*.10)+i*2.39996,ring=i%3;
   const radius=1.95+ring*.81+count/35*.55;
   const p=this.project('a',Math.cos(a)*radius,Math.sin(a)*radius,2.28+(i%7-3)*.39,m);
   if(!p.visible||p.depth<2.5||(p.depth<rider.depth)!==foreground)continue;
   if(foreground&&Math.abs(p.x-rider.x)<72*rider.s&&p.y>rider.y-295*rider.s&&p.y<rider.y-145*rider.s)continue;
   group.push({p,a,ring,i});
  }
  group.sort((a,b)=>b.p.depth-a.p.depth);
  for(const {p,a,ring,i} of group){
   const h=(63+ring*8)*p.s;
   c.save();c.translate(p.x,p.y);c.rotate(Math.sin(a+i)*.49);
   if(i%4===0)this.light(0,0,h*.68,'#f9a1fa',.34);
   this.card(null,0,0,h,Math.cos(a*1.65),true,.84);
   c.restore();
  }
 }
 circle(x,y,r,m,color='#70f5d0',intensity=1){
  const c=this.c;c.save();c.globalAlpha=intensity;this.light(x,y,r*1.4,color,.25);
  ellipse(c,x,y,r,r*.24,color,3);ellipse(c,x,y,r*.84,r*.2,color,1.5);
  for(let i=0;i<12;i++){const a=i*TAU/12+m.t*.8;line(c,[[x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.21],[x+Math.cos(a)*r*1.05,y+Math.sin(a)*r*.25]],color,2);}
  c.restore();
 }
 activation(m){
  const cue=m.cue;if(!cue||cue.kind==='private'||cue.kind==='material')return;
  const age=m.t-cue.at;if(age<-.45||age>3.8)return;
  const c=this.c,owner=cue.owner,p=this.project(owner,.16,1.51,1.32,m);
  if(!p.visible)return;
  const swing=smooth(-.2,.6,age),alpha=1-smooth(2.5,3.6,age);
  const angle=Math.PI*(1-smooth(-.23,.65,age));
  const reveal=this.revealPosition(m,owner);
  if(!reveal)return;
  const target={x:mix(p.x,reveal.x,swing),y:mix(p.y,reveal.y,swing)};
  const h=mix(57,reveal.height,swing),accent=clamp(reveal.s,.67,1.26);
  const concealed=cue.kind==='set';
  const color=owner==='a'?'#ce98fa':'#94ebfa';
  this.light(target.x,target.y,116*p.s,color,.35*alpha);
  if(age>.05)this.card(cue.cid,target.x,target.y,h,Math.cos(angle),concealed||angle>Math.PI/2,alpha);
  if(age>.12&&age<2.9){
   const name=concealed?'CARD SET':this.reg.resolve(cue.cid).name;
   c.save();c.globalAlpha*=smooth(.12,.43,age)*(1-smooth(2.48,2.9,age));
   panel(c,target.x-138*accent,target.y-h*.5-55*accent,276*accent,36*accent,color);
   label(c,name,target.x,target.y-h*.5-37*accent,(name.length>25?13:17)*accent,'#edf9ff','center');
   c.restore();
  }
 }
 star(x,y,r,color){const pts=[];for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.42:r;pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}poly(this.c,pts,color);}
 stats(cid,x,y,scale=1){
  const c=this.c,card=this.reg.resolve(cid),s=card.stats,accent=colors[card.animationProfile]||colors.float;
  const attribute=({16386:'WIND',13868:'WIND',18825:'LIGHT',11384:'LIGHT',8732:'WATER',22143:'FIRE'})[cid]??null;
  const ww=Math.min(700,Math.max(298,card.name.length*15))*scale;
  panel(c,x-ww/2,y-42*scale,ww,84*scale,accent,'#081323ed');
  label(c,card.name,x,y-13*scale,22*scale,'#f2f5ff','center',700);
  if(s.level)label(c,[attribute,'LV '+s.level,'ATK '+s.atk,'DEF '+s.def].filter(Boolean).join('   /   '),x,y+17*scale,16*scale,'#cee8f0','center');
 }
 login(m){
  const c=this.c,room=this.reg.image('observation-room');
  if(room)c.drawImage(room,0,0,W,H);
  else box(c,0,0,W,H,'#101f30');
  box(c,0,0,W,H,gradient(c,0,H,[[0,'#040b1680'],[.62,'#07182808'],[1,'#04091860']]));
  const age=m.t-this.e.shots[5].start;
  const key=this.reg.image('yukira-login-rear-quarter')?'yukira-login-rear-quarter':'yukira-login-rear';
  const staged=this.reg.metadata.get(key);
  const waits=[.12,.32,.61,.89,1.38,1.59,1.91];
  const index=age<0?0:waits.filter(t=>age>=t).length;
  const reach=smooth(-1.3,.89,age);
  const height=692+40*reach,x=570-17*reach,y=822+6*reach;
  const cell=staged?.frames[index],sole=cell?.sole??[222,419];
  const contact=staged?.frames[4].contact??[365,103];
  const k=height/(staged?.cell?.[1]??443);
  const tx=x+(contact[0]-sole[0])*k,ty=y+(contact[1]-sole[1])*k;
  this.light(x,y-212,378,'#58b7dd',.25);
  oval(c,x,y+3,143,20,'#030811ba');
  c.save();c.globalAlpha=.17;c.translate(x,y+6);c.scale(1,-.36);
  if(staged)this.atlas(key,index,0,0,height,.9,sole);
  c.restore();
  const confirmed=age>=waits[3];
  const accent=confirmed?'#82eed1':'#80def4';
  panel(c,tx-10,ty-213,482,335,accent,'#081627e8');
  label(c,'DUEL NETWORK',tx+30,ty-183,18,'#88cadc');
  label(c,"Let'sDuel",tx+30,ty-126,48,'#f4f9ff','left',800);
  label(c,'RIDING DUEL  /  SESSION REQUEST',tx+30,ty-74,16,'#b8cad7');
  path(c,[[tx,ty-28],[tx+420,ty-28],[tx+420,ty+40],[tx,ty+40]],confirmed?'#194d49':'#133044');
  path(c,[[tx,ty+40],[tx,ty-28],[tx+420,ty-28]],accent,1.8);
  label(c,confirmed?'SESSION CONFIRMED':'ACCEPT',tx+30,ty+5,24,accent);
  label(c,confirmed?'TRANSFERRING TO STARTING GRID':'EPISODE 01  ·  NEO-TOKYO',tx+30,ty+77,15,'#b1c8d5');
  if(staged)this.atlas(key,index,x,y,height,1,sole);
  else {
   const original=this.reg.image('yukira-rear-reference');
   if(original)c.drawImage(original,x-178,y-height,356,height);
  }
  if(confirmed){
   const pulse=smooth(waits[3],1.55,age);
   this.light(tx,ty,125,'#a1ffe7',1-smooth(waits[3],1.9,age));
   if(pulse<1){
    c.save();c.globalAlpha*=1-pulse;oval(c,tx,ty,10+pulse*112,8+pulse*61,'#a7ffe7',2.7);c.restore();
   }
  }
  label(c,'OBSERVATION LEVEL  /  LOGIN',65,70,16,'#aec5d7');
 }
 teleport(m){
  const c=this.c,age=m.t-51.3;
  const assemble=smooth(58.8,65.6,m.t);
  const tunnel=smooth(0,1.7,age)*(1-assemble);
  const room=this.reg.image('observation-room');
  rect(c,0,0,W,H,'#031422');
  if(room&&tunnel<1&&assemble<1){
   c.save();c.globalAlpha*=(1-tunnel)*(1-assemble);c.drawImage(room,0,0,W,H);c.restore();
  }
  if(assemble>0){
   const grid={...m,camera:'grid'};
   grid.view=roadView(grid);
   c.save();c.globalAlpha*=assemble;
   drawAtmosphere(this,grid);drawSkyline(this,grid);renderRoad(this,grid);this.racing(grid);
   c.restore();
  }
  const x=800,y=449;
  if(tunnel>0){
   c.save();c.globalAlpha*=tunnel;
   for(const [dx,dy,seed,bright] of tunnelRays){
    const r=30+(seed+age*205)%1030;
    const x0=x+dx*r*.64,y0=y+dy*r*.55,x1=x+dx*r,y1=y+dy*r*.86;
    if(Math.max(x0,x1)<-2||Math.min(x0,x1)>W+2||Math.max(y0,y1)<-2||Math.min(y0,y1)>H+2)continue;
    c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);
    c.strokeStyle=bright?'#96ffea':'#1f6f83';c.lineWidth=bright?2:1;c.stroke();
   }
   for(let i=0;i<5;i++){
    const u=(age*.24+i/5)%1,r=54+u*u*670;
    c.globalAlpha=tunnel*Math.sin(u*Math.PI)*.75;
    ellipse(c,x,y,r,r*.72,i%2?'#82ecd9':'#3494ac',1+4*u);
   }
   c.restore();
  }
  const key=this.reg.image('yukira-login-rear-quarter')?'yukira-login-rear-quarter':'yukira-login-rear';
  const sole=this.reg.metadata.get(key)?.frames[0]?.sole??[222,419];
  this.light(x,y,360,'#7bffe6',tunnel*.66);
  this.atlas(key,0,mix(570,x,smooth(0,2.8,age)),824,692,1-smooth(3.2,7.1,age),sole);
 }
 dawnClose(m){
  const c=this.c,shot=this.e.shots[124],age=m.t-shot.start;
  const settle=smooth(0,4.2,age),pull=smooth(this.e.duration-5,this.e.duration,m.t);
  const height=mix(630,558,settle)-32*pull;
  const x=mix(633,675,settle)-127*pull;
  const y=786+15*pull+Math.sin(m.t*1.5)*1.8;
  const audience=m.t>=this.e.shots[125].start;
  const frame=audience?speakingFrame(m.dialogue,m.t,[1,2,3,2]):0;
  this.light(x+225,438,420,'#ffb680',.24);
  this.atlas('yukira-sunrise',frame,x,y,height,.99);
  const cockpit=this.reg.metadata.get('yukira-dawn-cockpit');
  if(cockpit){
   c.save();
   c.beginPath();c.rect(0,y-79,W,H-y+81);c.clip();
   this.atlas('yukira-dawn-cockpit',0,x+5,y+397,530,1,[129,295]);
   c.restore();
  }
  this.lastObjects=[];
 }
 portraitThumb(owner,x,y,w,h){
  const c=this.c,key=owner==='y'?'yukira-cutin':'agoni-cutin';
  const im=this.reg.image(key);
  if(!im)return;
  const f=this.reg.metadata.get(key)?.frames[0]?.frame;
  if(!f)return;
  const [sx,sy]=owner==='y'?[311,91]:[149,53];
  c.save();
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.drawImage(im,f.x+sx,f.y+sy,145,146,x,y,w,h);
  c.restore();
 }
 hudPlate(x,y,owner,avatar){
  const c=this.c,right=owner==='a',color=right?'#ce8cff':'#6ae9ff';
  const width=337,height=83,bevel=26;
  const polygon=[[x+bevel,y],[x+width,y],[x+width-bevel,y+height],[x,y+height]];
  const g=c.createLinearGradient(x,y,x,y+height);
  g.addColorStop(0,right?'#271842e8':'#12304aee');g.addColorStop(1,'#051020ed');
  path(c,polygon,g);
  path(c,[polygon[3],polygon[0],polygon[1],polygon[2]],color+'60',2);
  path(c,[[x+4,y+height],[x+width-bevel,y+height]],color,3);
  path(c,[[x+26,y+height+5],[x+104,y+height+5]],color+'76',3);
  if(avatar)this.portraitThumb(owner,right?x+230:x+24,y+6,74,69);
  const tx=right?x+43:x+(avatar?116:43);
  label(c,right?'AGONI':"LET'SDUEL",tx,y+21,19,color,'left',800);
  label(c,'8,000',tx,y+53,32,'#f7fcff','left',850);
  label(c,'LP',tx+102,y+54,15,'#c1d8ea');
  const len=right?80:73;
  path(c,[[tx+132,y+58],[tx+132+len,y+58]],color,2.8);
 }
 hud(m){
  const c=this.c,s=m.state,gameplay=m.t>=this.e.shots[20].end||m.cold;
  if(m.ending||m.sequence)return;
  this.hudPlate(43,32,'y',!m.cold&&m.t>141.8);
  this.hudPlate(W-380,32,'a',true);
  if(!gameplay){
   const grid=m.route.route==='STARTING GRID';
   const launch=this.e.shots[13].start;
   if(grid){
    panel(c,645,44,310,92,'#abd8df');
    label(c,'RIDING DUEL',800,69,17,'#96b8c5','center');
    label(c,'STARTING GRID',800,103,28,'#edfaff','center',800);
    if(m.t>=launch-3){
     label(c,String(Math.ceil(launch-m.t)),800,218,94,'#e6faff','center',800);
    }else if(m.t>=this.e.shots[9].start){
     panel(c,49,127,156,42,'#85e9ed');panel(c,1396,127,156,42,'#d5abf7');
     label(c,m.t>=readyAt(this.e,'y')?'READY':'CHECKING',127,148,19,'#8fe9ee','center');
     label(c,m.t>=readyAt(this.e,'a')?'READY':'CHECKING',1474,148,19,'#dcc0fa','center');
    }
   }else if(m.t<launch+1.08){
    label(c,'GO',800,225,93,'#bdffeb','center',800);
   }else{
    panel(c,624,43,352,83,'#95dbe6');
    label(c,m.route.route,800,65,15,'#abc7d4','center');
    label(c,Math.round(m.route.speed*3.6)+' KM/H',800,99,29,'#ecf7fa','center',800);
   }
   return;
  }
  panel(c,624,31,352,42,'#73dabf','#09192de5');
  label(c,m.cold?'FINAL TURN  /  FLASH FORWARD':'TURN 01   /   MAIN PHASE',800,54,18,'#dbf4fc','center',750);
  panel(c,1283,142,262,46,s.deck===0?'#ffac91':'#ba9bdb','#0d1422d9');
  label(c,'DECK',1301,165,16,'#d7c4ed');
  label(c,String(s.deck).padStart(2,'0'),1524,165,24,s.deck===0?'#ffc1a5':'#f0e8fc','right',800);
  activeDrawEffects(this.e,m).forEach((effect,i)=>{
   const y=202+i*35;
   panel(c,1356,y,188,31,effect.color,'#091423df');
   label(c,effect.label,1450,y+16,15,effect.color,'center',750);
  });
  const chainNames={E29:'MAGNAMHUT',E30a:'STRELITZIA',E30:'GHOST BELLE',E45:'FAIMENA',E46:'BARONNE',E16:'PATRON',E17:'ASH BLOSSOM'};
  if(s.chain.length){
   s.chain.forEach((id,i)=>{
    const y=174+i*48;
    panel(c,56,y,221,41,'#b795dc');
    label(c,'CL'+(i+1),69,y+21,16,'#ceb2ed');
    label(c,chainNames[id]??id,121,y+21,16,'#e5dcf0');
   });
  }
  if(s.failed){
   panel(c,570,109,460,91,'#ffa394','#201820ed');
   label(c,s.result?"VICTORY  /  Let'sDuel":'MANDATORY DRAW FAILED',800,138,24,'#fff0ea','center',800);
   label(c,'DECK OUT',800,175,18,'#ffb29f','center');
  }
  if(m.fieldLabels&&!m.cold&&m.quality!=='low'&&s.field.length){
   const f=s.field.filter(f=>f.owner==='y');
   f.forEach((slot,i)=>{
    const name=this.reg.resolve(slot.cid).name;
    const w=234,x=55+i*(w+8),y=843;
    panel(c,x,y,w,30,'#74bac6','#081826e6');
    label(c,name.length>24?name.slice(0,22)+'…':name,x+10,y+16,15,'#c9e2ea');
   });
  }
 }
 subtitle(m){const c=this.c,l=m.dialogue;rect(c,180,708,1240,100,'#03101ce8');text(c,l.speaker,210,732,19,l.speaker==='AGONI'?'#dbb3ff':'#95f4ed');
  const words=l.text.split(' '),lines=[''];for(const w of words){const i=lines.length-1;if((lines[i]+' '+w).length>83)lines.push(w);else lines[i]+=(lines[i]?' ':'')+w;}lines.slice(0,2).forEach((s,i)=>text(c,s,210,765+i*30,27));}
 vignette(){
  if(!this.lensMask){
   this.lensMask=this.makeSurface(400,225);
   const c=this.lensMask.getContext('2d');
   const g=c.createRadialGradient(200,112,73,200,112,223);
   g.addColorStop(0,'#02071100');
   g.addColorStop(.74,'#02071106');
   g.addColorStop(1,'#02071151');
   box(c,0,0,400,225,g);
  }
  this.c.drawImage(this.lensMask,0,0,W,H);
 }
}
