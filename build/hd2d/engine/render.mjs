import {clamp,smooth,mix} from './timeline.mjs';
import {W,H,box,path,oval,label,gradient,panel} from './canvas-art.mjs';
import {roadView,projectRoad,riderAnchor,renderRoad,drawSkyline,drawAtmosphere,mapView} from './road-art.mjs';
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
   if(m.t>19){
    drawAtmosphere(this,m);
    drawSkyline(this,m);
    renderRoad(this,m);
    this.racing(m);
    c.globalAlpha=1-smooth(19.7,22,m.t);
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
    this.cameraTransform(m);
    drawSkyline(this,m);
    renderRoad(this,m);
    const standard=this.racing(m);
    if(!m.sequence&&!standard)this.activation(m);
    c.restore();
   }
   if(m.sequence)drawSynchro(this,m);
   if(m.hud!==false&&this.opts.hud)this.hud(m);
  }
  if(m.ending){
   label(c,'FINAL OVERLOOK',76,126,19,'#ffddb8');
   if(m.t>this.e.duration-14)label(c,'THANKS FOR RIDING WITH ME',76,169,27,'#fff0df');
  }
  this.vignette();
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
 cameraTransform(m){
  const c=this.c,name=m.camera,py=this.project('y',0,0,0,m),pa=this.project('a',0,0,0,m);
  let zoom=1,focus=800,panY=0;
  if(/^(reaction|forced|defeat|deckA|orbitA|profileA)$/.test(name)){zoom=m.state.failed?1.39:1.26;focus=mix(800,pa.x,m.state.failed?.97:.67);panY=8;}
  else if(/^(profileY|quarterY|eyes|declaration)$/.test(name)){zoom=1.34;focus=mix(800,py.x,.75);panY=45;}
  else if(/^(sideY|sideA|reverseA|reverseY|quarterA)$/.test(name)){zoom=1.12;focus=mix(800,name.endsWith('A')?pa.x:py.x,.34);}
  else if(name==='wheelY'){zoom=1.62;focus=mix(800,py.x,.61);panY=145;}
  else if(name==='rearY'||name==='rearA'){zoom=1.1;focus=mix(800,name==='rearA'?pa.x:py.x,.31);}
  if(m.ending){zoom=1.15;focus=718;panY=28;}
  c.translate(800,600);
  c.rotate(m.ending?0:-m.route.curve*.055);
  c.scale(zoom,zoom);
  c.translate(-focus,-600-panY);
 }
 atlas(key,index,x,y,height,alpha=1,pivot){
  const im=this.reg.image(key),meta=this.reg.metadata.get(key);
  if(!im||!meta)return;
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
   const pos=this.project(field.owner,lateral,p.longitudinal+slot*1.75,p.elevation+slot*.45,m);
   actors.push({y:pos.y,type:'monster',f:field,pos,card});
  }
  for(const owner of m.ending?['y']:['y','a']){
   const pos=this.project(owner,0,0,0,m);
   actors.push({y:pos.y,type:'rider',owner,pos});
  }
  actors.sort((a,b)=>a.y-b.y);
  this.lastObjects=actors;
  const storm=!m.ending&&(m.cold||m.state.drawCount>0);
  if(storm)this.storm(m,false);
  for(const a of actors){
   if(a.type==='rider')drawRider(this,m,a.owner,a.pos);
   else this.monster(a.f.cid,a.pos,m,a.card.scaleH*280*a.pos.s,.91);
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
  const p=this.project('a',0,0,0,m);
  const intensity=count/35;
  const group=[];
  for(let i=0;i<count;i++){
   const a=m.t*(.58+i%3*.12)+i*2.39996,depth=Math.sin(a);
   if((depth>0)!==foreground)continue;
   const ring=i%3,rx=190+ring*82+intensity*76;
   const x=p.x+Math.cos(a)*rx*p.s;
   const y=p.y-267*p.s+depth*(94+ring*20)*p.s+(i%6-2.5)*50*p.s;
   if(foreground&&Math.abs(x-p.x)<105*p.s&&Math.abs(y-(p.y-305*p.s))<92*p.s)continue;
   group.push({x,y,a,depth,ring,i});
  }
  group.sort((a,b)=>a.depth-b.depth);
  for(const {x,y,a,depth,ring,i} of group){
   const h=(71+depth*34+ring*7)*p.s;
   c.save();c.translate(x,y);c.rotate(Math.sin(a+i)*.58);
   this.card(null,0,0,h,Math.cos(a*1.65),true,.64+depth*.25);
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
  const c=this.c,owner=cue.owner,p=this.project(owner,.56,0,1.3,m);
  const swing=smooth(-.2,.6,age),alpha=1-smooth(2.5,3.6,age);
  const angle=Math.PI*(1-smooth(-.23,.65,age));
  const anchor=this.project(owner,0,0,0,m);
  const target=owner==='y'?{x:anchor.x-(22+139*swing)*p.s,y:anchor.y-(272+100*swing)*p.s}:{x:p.x-139*swing*p.s,y:p.y-(26+107*swing)*p.s};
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
  let frame=0;
  if(age>=.65&&age<1.18)frame=1;
  else if(age>=1.18&&age<2.18)frame=2;
  else if(age>=2.18&&age<2.63)frame=3;
  else if(age>=2.63&&age<3.17)frame=4;
  else if(age>=3.17&&age<3.76)frame=5;
  const meta=this.reg.metadata.get('yukira-accept');
  const height=694,x=558,y=829,scale=height/640;
  const f=meta.frames[frame],contact=meta.frames[3].contact;
  const shift=[0,4,-7,0,-12,19][frame];
  const step=age<0?-39*(1-smooth(-5,-.2,age)):0;
  const foot=f.bounds[3];
  const tx=x+contact[0]*scale-256*scale,ty=y-meta.frames[3].bounds[3]*scale+contact[1]*scale;
  this.light(x,y-220,350,'#58b7dd',.13);
  oval(c,x+shift-55,y+2,113,16,'#020910a8');
  c.save();
  c.globalAlpha=.12;
  c.translate(0,y+4);c.scale(1,-.32);c.translate(0,-y);
  this.atlas('yukira-accept',frame,x+shift+step,y,height,.8,[256,foot]);
  c.restore();
  this.atlas('yukira-accept',frame,x+shift+step,y,height,1,[256,foot]);
  const confirmed=age>=2.18;
  const accent=confirmed?'#82eed1':'#80def4';
  panel(c,tx,ty-224,482,335,accent,'#081627f2');
  label(c,'DUEL NETWORK',tx+30,ty-183,18,'#88cadc');
  label(c,"Let'sDuel",tx+30,ty-126,48,'#f4f9ff','left',800);
  label(c,'RIDING DUEL  /  SESSION REQUEST',tx+30,ty-74,16,'#b8cad7');
  path(c,[[tx,ty-28],[tx+420,ty-28],[tx+420,ty+40],[tx,ty+40]],confirmed?'#194d49':'#133044');
  path(c,[[tx,ty+40],[tx,ty-28],[tx+420,ty-28]],accent,1.8);
  label(c,confirmed?'SESSION CONFIRMED':'ACCEPT  →',tx+30,ty+5,24,accent);
  label(c,confirmed?'TRANSFERRING TO STARTING GRID':'EPISODE 01  ·  NEO-TOKYO',tx+30,ty+77,15,'#b1c8d5');
  if(confirmed)this.light(tx,ty,89,'#a1ffe7',1-smooth(2.18,2.91,age));
  label(c,'OBSERVATION LEVEL  /  LOGIN',65,70,16,'#aec5d7');
 }
 teleport(m){const c=this.c,u=smooth(51.3,59.3,m.t);rect(c,0,0,W,H,'#031422');
  for(let i=0;i<70;i++){const a=hash(i*13)*TAU,r=30+(hash(i*71)*1000+m.t*300)%1100;line(c,[[800+Math.cos(a)*r*.2,450+Math.sin(a)*r*.2],[800+Math.cos(a)*r,450+Math.sin(a)*r]],i%3?'#1f6f83':'#96ffea',i%3?1:3);}
  this.atlas('yukira-accept',0,640,840,720,1-smooth(.45,.93,u));this.light(700,430,350,'#7bffe6',u*.8);text(c,"LET'S DUEL",1010,420,64,'#dafffb','center');text(c,'CONNECTING TO STARTING GRID',1010,490,23,'#8ed8dd','center');}
 hud(m){
  const c=this.c,s=m.state,gameplay=m.t>=this.e.shots[20].end||m.cold;
  if(m.ending||m.sequence)return;
  const plates=[{x:55,name:"Let'sDuel",color:'#80dce4',value:'8,000'},{x:W-317,name:'Agoni',color:'#d3a5f7',value:'8,000'}];
  for(const {x,name,color,value} of plates){
   panel(c,x,35,262,91,color);
   label(c,name,x+18,58,21,color);
   label(c,value,x+18,97,31,'#f4f8fc','left',800);
   label(c,'LP',x+120,100,15,'#a4bdce');
   path(c,[[x+153,96],[x+235,96]],color,3);
  }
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
  label(c,m.cold?'FINAL TURN  /  FLASH FORWARD':'TURN 1  /  MAIN PHASE',800,51,19,'#daebf1','center');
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
  if(!m.cold&&m.quality!=='low'&&s.field.length){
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
