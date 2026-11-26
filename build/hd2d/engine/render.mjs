import {clamp,smooth,mix} from './timeline.mjs';
import {W,H,box,path,oval,label,gradient,panel} from './canvas-art.mjs';
import {roadView,projectRoad,riderAnchor,renderRoad,drawSkyline,drawAtmosphere,mapView,wheelWake,traceRoad} from './road-art.mjs';
import {projectionDebug} from './race-space.mjs';
import {drawPortrait,speakingFrame} from './portrait-art.mjs';
import {drawRider} from './rider-art.mjs';
import {summonArt,drawSynchro,worldProfile} from './summon-art.mjs';
export {W,H};
const TAU=Math.PI*2;
const colors={regal:'#ffd783',machine:'#7ce7ff',halo:'#fff2bb',celestial:'#ddb9ff',dragon:'#ff6d92',ice:'#9cddff',float:'#6cf4e0',creature:'#b4ffa0'};
function rect(c,x,y,w,h,fill,stroke){c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.strokeRect(x,y,w,h);}}
function line(c,points,color,width=2){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function poly(c,p,fill){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function text(c,s,x,y,size=22,color='#edfbff',align='left'){c.font=`600 ${size}px sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);}
function ellipse(c,x,y,rx,ry,color,width=2){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
const hash=n=>{n=Math.imul(n^0x9e3779b9,0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return ((n^(n>>>16))>>>0)/4294967296;};
export class Renderer{
 constructor(ctx,registry,episode,makeSurface){this.makeSurface=makeSurface||((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});this.c=ctx;this.reg=registry;this.e=episode;this.frames=0;this.opts={hud:true,subtitles:true,quality:'high',camera:'auto'};this.lastObjects=[];}
 draw(model){
  const c=this.c,m={...model,view:roadView(model)};
  c.save();
  c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
  c.imageSmoothingEnabled=true;
  if(m.city){
   if(m.t>17.2){
    drawAtmosphere(this,m);
    drawSkyline(this,m);
    renderRoad(this,m);
    this.racing(m);
    c.globalAlpha=1-smooth(17.2,22,m.t);
   }
   mapView(this,m);
   c.globalAlpha=1;
  }else if(m.login){
   this.login(m);
  }else if(m.t>=36&&m.t<37.3){
   rect(c,0,0,W,H,'#070d18');text(c,'15 MINUTES EARLIER',800,445,38,'#a8f4fa','center');
  }else if(m.t>=51.3&&m.t<66.3){
   this.teleport(m);
  }else{
   drawAtmosphere(this,m);
   if(m.sequence&&m.t>m.sequence.from+.5&&m.t<m.sequence.end-.5){
    this.lastObjects=[];
   }else{
    c.save();
    drawSkyline(this,m);
    renderRoad(this,m);
    if(m.ending&&m.t>=this.e.shots[124].start&&this.reg.image('yukira-sunrise')){
     this.dawnClose(m);
    }else{
     const standard=this.racing(m);
     if(!m.sequence&&!standard)this.activation(m);
    }
    c.restore();
   }
   if(m.sequence)drawSynchro(this,m);
   if(m.hud!==false&&this.opts.hud)this.hud(m);
  }
  this.vignette();
  if(m.debug&&!m.city&&!m.login&&!m.sequence&&m.t>=66.3)projectionDebug(c,m,traceRoad);
  if(m.hud!==false&&this.opts.hud)drawPortrait(this,m);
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
  if(!im||!meta||!meta.frames.length)return;
  const entry=meta.frames[index%meta.frames.length],f=entry.frame,scale=height/f.h,c=this.c;
  const [px,py]=pivot??[f.w*.5,f.h];
  c.save();
  c.globalAlpha*=alpha;
  c.drawImage(im,f.x,f.y,f.w,f.h,x-px*scale,y-py*scale,f.w*scale,height);
  c.restore();
 }
 project(owner,x=0,z=0,elevation=0,m){
  const anchor=riderAnchor(m,owner);
  return projectRoad(m.view,anchor.lane+x,anchor.z+z,elevation);
 }
 racing(m){
  const actors=[];
  const standard=this.standardEvents??=[...this.e.events,...this.e.normalEvents].filter(e=>!this.e.sequences.some(s=>s.id===e.cards[0]));
  const event=standard.find(e=>m.t>=e.at-3.1&&m.t<e.at+.95);
  const simultaneous={left:0,right:0};
  for(const field of m.state.field){
   if(m.ending||event?.cards.includes(field.cid))continue;
   const card=this.reg.resolve(field.cid),p=worldProfile(card);
   const key=p.lateral<0?'left':'right';
   const slot=simultaneous[key]++;
   const lateral=p.lateral+Math.sign(p.lateral)*slot*.8;
   const pos=this.project(field.owner,lateral,p.longitudinal-slot*1.75,p.elevation+slot*.45,m);
   if(pos.visible)actors.push({depth:pos.depth,type:'monster',f:field,pos,card});
  }
  for(const owner of m.ending?['y']:['y','a']){
   const pos=this.project(owner,0,0,0,m);
   if(pos.visible&&pos.depth>2.1){
    actors.push({depth:pos.depth,type:'rider',owner,pos});
    if(!m.ending)wheelWake(this,m,owner,riderAnchor(m,owner));
   }
  }
  actors.sort((a,b)=>b.depth-a.depth);
  this.lastObjects=actors;
  const storm=!m.ending&&(m.cold||m.state.drawCount>0);
  if(storm)this.storm(m,false);
  for(const a of actors){
   if(a.type==='rider')drawRider(this,m,a.owner,a.pos);
   else this.monster(a.f.cid,a.pos,m,a.card.scaleH*162*a.pos.s,.92);
  }
  if(storm)this.storm(m,true);
  if(event)summonArt(this,event,m);
  if(m.t>=this.e.ogreAt-1.1&&m.t<this.e.ogreAt+1.3)this.ogre(m);
  return event;
 }
 monster(cid,pos,m,height,alpha=1){
  if(height<4||alpha<=0)return;
  const c=this.c,card=this.reg.resolve(cid),im=this.reg.hologram(cid),profile=card.animationProfile;
  const hue=colors[profile]||colors.float;
  this.light(pos.x,pos.y-height*.42,height*.65,hue,.21*alpha);
  c.save();
  c.globalAlpha*=alpha;
  const t=m.t,cycle=Math.sin(t*4.1+cid);
  if(im){
   const b=card.alphaBounds||[0,0,im.width,im.height],sw=b[2]-b[0],sh=b[3]-b[1];
   const dw=height*sw/sh,x=pos.x-dw*.5;
   const winged=['ice','dragon','halo','celestial'].includes(profile);
   const lift=Math.sin(t*(winged?2.7:3.7)+cid)*Math.min(6,height*.021);
   const y=pos.y-height+lift;
   if(winged){
    // Split outer wing silhouettes from the torso with tapered 2D warp strips.
    // The center stays registered while outer silhouettes bank and flex.
    const strips=m.quality==='low'?5:9;
    for(let i=0;i<strips;i++){
     const u=(i+.5)/strips,edge=Math.pow(Math.abs(2*u-1),1.7);
     const flap=Math.sin(t*4.4+cid+(u<.5?0:.55));
     const f=flap*edge*Math.min(16,height*.044);
     c.drawImage(im,b[0]+sw*i/strips,b[1],sw/strips,sh,x+dw*i/strips,y+f,dw/strips+.32,height-f*.8);
    }
   }else{
    const pivot=profile==='machine'?.69:profile==='creature'?.52:.43;
    const step=cycle*Math.min(4,height*.014);
    c.drawImage(im,b[0],b[1],sw,sh*pivot,x+step,y,dw,height*pivot+.5);
    c.drawImage(im,b[0],b[1]+sh*pivot,sw,sh*(1-pivot),x,y+height*pivot,dw,height*(1-pivot));
    if(profile==='machine'){
     this.light(x+dw*.21,y+height*.78,height*.24,'#65eaff',.52+.18*cycle);
     this.light(x+dw*.78,y+height*.78,height*.23,'#65eaff',.43+.17*cycle);
    }
   }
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
  if(!im||alpha<=0)return;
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
  const rider=this.project('a',0,0,0,m),group=[];
  for(let i=0;i<count;i++){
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
  const reveal=this.project(owner,owner==='y'?.47:-.42,2.7,2.11,m);
  const target={x:clamp(mix(p.x,reveal.x,swing),185,W-185),y:clamp(mix(p.y,reveal.y-71*p.s,swing),222,640)};
  const color=owner==='a'?'#ce98fa':'#94ebfa';
  this.light(target.x,target.y,116*p.s,color,.35*alpha);
  if(age>.05)this.card(cue.cid,target.x,target.y,(70+118*swing)*p.s,Math.cos(angle),angle>Math.PI/2,alpha);
  if(age>.12&&age<2.9){
   const name=this.reg.resolve(cue.cid).name;
   c.save();c.globalAlpha*=smooth(.12,.43,age)*(1-smooth(2.48,2.9,age));
   panel(c,target.x-138*p.s,target.y-145*p.s,276*p.s,51*p.s,color);
   label(c,name,target.x,target.y-119*p.s,(name.length>25?13:17)*p.s,'#edf9ff','center');
   c.restore();
  }
  if(cue.kind==='handtrap'&&cue.cid!==11708&&age>1&&age<3.8)
   this.monster(cue.cid,{x:target.x+125*p.s,y:target.y+140*p.s},m,155*p.s,smooth(1,1.5,age)*(1-smooth(2.8,3.8,age)));
 }
 ogre(m){
  const c=this.c,age=m.t-this.e.ogreAt,profile=worldProfile(this.reg.resolve(22523));
  const p=this.project('y',profile.lateral,profile.longitudinal,profile.elevation,m);
  const q=this.project('a',.55,0,1.55,m),u=smooth(-1.1,.04,age);
  if(!q.visible||!p.visible)return;
  const hit={x:mix(q.x,p.x,u),y:mix(q.y+60,p.y,u)-Math.sin(Math.PI*u)*58};
  this.monster(11708,hit,m,217*q.s,smooth(-1.1,-.73,age)*(1-smooth(.18,.94,age)));
  if(age<0)return;
  this.light(p.x,p.y-130,270,'#c4faff',1-smooth(0,.65,age));
  c.save();c.globalAlpha*=1-smooth(.18,1.25,age);
  for(let i=0;i<(m.quality==='low'?15:35);i++){
   const a=hash(i)*TAU,d=age*(90+hash(i+50)*340),x=p.x+Math.cos(a)*d,y=p.y-120+Math.sin(a)*d;
   poly(c,[[x,y],[x+7,y-13],[x+14,y]],i%4?'#97def6':'#ffe1a8');
  }
  c.restore();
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
  const staged=this.reg.metadata.get('yukira-login-rear');
  const waits=[.58,.92,1.26,2.38,2.68,3.23,3.72];
  const index=age<0?(Math.sin(m.t*1.4)>.84?1:0):waits.filter(t=>age>=t).length;
  const height=716,x=594,y=829;
  const cell=staged?.frames[index],sole=cell?.sole??[222,419];
  const contact=staged?.frames[4].contact??[365,103];
  const k=height/(staged?.cell?.[1]??443);
  const tx=x+(contact[0]-sole[0])*k,ty=y+(contact[1]-sole[1])*k;
  const breathing=Math.sin(m.t*2.15)*.0019;
  this.light(x,y-212,378,'#58b7dd',.25);
  oval(c,x,y+3,143,20,'#030811ba');
  c.save();c.globalAlpha=.17;c.translate(x,y+6);c.scale(1,-.36);
  if(staged)this.atlas('yukira-login-rear',index,0,0,height,.9,sole);
  c.restore();
  if(staged)this.atlas('yukira-login-rear',index,x,y,height*(1+breathing),1,sole);
  else {
   const original=this.reg.image('yukira-rear-reference');
   if(original)c.drawImage(original,x-178,y-height,356,height);
  }
  const confirmed=age>=1.26;
  const accent=confirmed?'#82eed1':'#80def4';
  panel(c,tx-10,ty-213,482,335,accent,'#081627e8');
  label(c,'DUEL NETWORK',tx+30,ty-183,18,'#88cadc');
  label(c,"Let'sDuel",tx+30,ty-126,48,'#f4f9ff','left',800);
  label(c,'RIDING DUEL  /  SESSION REQUEST',tx+30,ty-74,16,'#b8cad7');
  path(c,[[tx,ty-28],[tx+420,ty-28],[tx+420,ty+40],[tx,ty+40]],confirmed?'#194d49':'#133044');
  path(c,[[tx,ty+40],[tx,ty-28],[tx+420,ty-28]],accent,1.8);
  label(c,confirmed?'SESSION CONFIRMED':'ACCEPT',tx+30,ty+5,24,accent);
  label(c,confirmed?'TRANSFERRING TO STARTING GRID':'EPISODE 01  ·  NEO-TOKYO',tx+30,ty+77,15,'#b1c8d5');
  if(confirmed){
   const pulse=smooth(1.26,1.82,age);
   this.light(tx,ty,125,'#a1ffe7',1-smooth(1.26,2.06,age));
   if(pulse<1){
    c.save();c.globalAlpha*=1-pulse;oval(c,tx,ty,10+pulse*112,8+pulse*61,'#a7ffe7',2.7);c.restore();
   }
  }
  label(c,'OBSERVATION LEVEL  /  LOGIN',65,70,16,'#aec5d7');
 }
 teleport(m){const c=this.c,u=smooth(51.3,59.3,m.t);rect(c,0,0,W,H,'#031422');
  for(let i=0;i<70;i++){const a=hash(i*13)*TAU,r=30+(hash(i*71)*1000+m.t*300)%1100;line(c,[[800+Math.cos(a)*r*.2,450+Math.sin(a)*r*.2],[800+Math.cos(a)*r,450+Math.sin(a)*r]],i%3?'#1f6f83':'#96ffea',i%3?1:3);}
  this.atlas('yukira-login-rear',0,640,840,720,1-smooth(.45,.93,u),[222,419]);this.light(700,430,350,'#7bffe6',u*.8);text(c,'CONNECTING TO STARTING GRID',1080,461,23,'#8ed8dd','center');}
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
   if(grid){
    panel(c,645,44,310,92,'#abd8df');
    label(c,'RIDING DUEL',800,69,17,'#96b8c5','center');
    label(c,'STARTING GRID',800,103,28,'#edfaff','center',800);
    if(m.t>=this.e.shots[9].start&&m.t<this.e.shots[13].start){
     panel(c,116,701,210,61,'#85e9ed');panel(c,1274,701,210,61,'#d5abf7');
     label(c,m.t>=this.e.shots[10].start?'READY':'CHECKING',220,733,24,'#8fe9ee','center');
     label(c,'READY',1379,733,24,'#dcc0fa','center');
    }
   }else if(m.t<this.e.shots[13].start+3){
    const n=Math.max(1,3-Math.floor(m.t-this.e.shots[13].start));
    label(c,String(n),800,225,112,'#e6faff','center',800);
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
