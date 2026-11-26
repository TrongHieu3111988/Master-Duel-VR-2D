import {path,oval} from './canvas-art.mjs';
import {smooth} from './timeline.mjs';
import {projectPolygon,projectWheels,riderOrientation,wheelbase} from './race-space.mjs';

// Local cel pixels. Each pair identifies the painted rear and front tire.
const contactAtlas={
 'yukira-riding':[
  [[108,466],[364,492]],[[101,467],[354,491]],[[107,471],[360,492]],
  [[167,490],[374,468]],[[93,446],[419,489]],[[409,449],[139,492]]
 ],
 'agoni-riding':[
  [[97,456],[379,489]],[[94,455],[378,489]],[[116,456],[385,489]],
  [[197,489],[422,451]],[[355,431],[112,472]],[[108,441],[404,470]]
 ],
 'yukira-directions':[
  [[105,498],[424,502]],[[404,500],[82,499]],[[336,503],[105,470]],
  [[126,474],[349,503]],[[90,499],[430,503]],[[107,478],[373,502]]
 ],
 'agoni-directions':[
  [null,[289,504]],[[289,504],null],[[119,500],[484,504]],
  [[467,503],[107,502]],[[398,506],[142,467]],[[420,477],[163,505]]
 ],
 'yukira-rear-riding':[[[210,485],null]]
};

function selectCel(renderer,m,owner,heading,action,bank){
 const {angleName,side}=heading;
 const yukira=owner==='y';
 const legacy=yukira?'yukira-riding':'agoni-riding';
 const directional=yukira?'yukira-directions':'agoni-directions';
 const clear=renderer.reg.metadata.get(directional);
 let key=legacy,index=0;
 if(angleName==='rear'){
  key=yukira?'yukira-rear-riding':directional;
  index=yukira?0:1;
 }else if(angleName==='rear-quarter'){
  if(side==='left'&&clear){key=directional;index=yukira?2:4;}
  else index=3;
 }else if(angleName==='side'&&clear){
  key=directional;index=yukira?(side==='right'?0:1):(side==='right'?2:3);
  if(yukira&&side==='right'&&Math.abs(bank)>.53)index=bank>0?4:5;
  if(!yukira&&side==='left'&&renderer.reg.metadata.has('agoni-bank-side')){
   key='agoni-bank-side';
   const phase=Math.abs(bank);
   index=phase>.59?4:phase>.36?3:phase>.16?2:m.route.speed>33?1:0;
  }
 }else if(angleName==='front'&&!yukira&&clear&&!action){
  key=directional;index=0;
 }else if((angleName==='front-quarter'||angleName==='front')&&side==='left'&&clear){
  if(yukira&&renderer.reg.metadata.has('yukira-bank-left')){
   key='yukira-bank-left';
   const phase=Math.abs(bank);
   index=phase>.62?3:phase>.42?2:phase>.18?1:m.route.speed>32?5:0;
  }else if(yukira)index=5;
  else {key=directional;index=5;}
 }else if(action&&side==='right'&&angleName!=='side'){
  index=action.stage;
 }else if(angleName==='front-quarter'&&side==='right'&&Math.abs(bank)>.43){
  index=yukira?4:5;
 }else if(m.state.deck<5&&!yukira){
  index=2;
 }else if(yukira&&clear&&side==='right'&&angleName==='front-quarter'){
  key=directional;index=3;
 }
 if(!renderer.reg.metadata.has(key)){key=legacy;index=angleName.startsWith('rear')?3:0;}
 const data=renderer.reg.metadata.get(key)?.frames[index];
 const contacts=contactAtlas[key]?.[index]??[data?.rearContact,data?.frontContact];
 return {key,index,data,contacts};
}

export function tireTransform(contacts,rear,front,scale){
 const [back,toward]=contacts;
 if(!back||!toward||!rear.visible||!front.visible)return null;
 const artX=toward[0]-back[0],artY=toward[1]-back[1];
 const roadX=front.x-rear.x,roadY=front.y-rear.y;
 const artLength=Math.hypot(artX,artY),roadLength=Math.hypot(roadX,roadY);
 if(artLength<1||roadLength<1)return null;
 const angle=Math.atan2(roadY,roadX)-Math.atan2(artY,artX);
 const cross=roadLength/artLength;
 const slope=Math.atan2(artY,artX);
 return {angle,scale,cross,slope};
}

function drawContactShadow(c,m,anchor){
 for(const [width,length,fill] of [[.58,wheelbase*1.28,'#02061260'],[.32,wheelbase*1.13,'#01040c90']]){
  const points=Array.from({length:12},(_,i)=>{
   const angle=i*Math.PI/6;
   return [anchor.lane+Math.cos(angle)*width,anchor.z+Math.sin(angle)*length*.5,.007];
  });
  const shadow=projectPolygon(m.view,points);
  if(shadow.length>=3)path(c,shadow,fill);
 }
}

export function readyAt(episode,owner){
 return episode.shots[owner==='a'?9:10].start+.92;
}

function drawReady(renderer,m,owner,tint){
 const age=m.t-readyAt(renderer.e,owner);
 if(m.route.route!=='STARTING GRID'||age<-.76||age>2.05)return;
 const button=renderer.project(owner,0,1.12,1.43,m);
 if(!button.visible)return;
 const c=renderer.c,scale=button.s,span=53*scale;
 const active=age>=0;
 c.save();c.globalAlpha*=1-smooth(1.34,2.05,age);
 path(c,[[button.x-span,button.y+14*scale],[button.x-span*.89,button.y-14*scale],[button.x+span,button.y-14*scale],[button.x+span*.92,button.y+14*scale]],active?'#173747ee':'#101e30ef');
 path(c,[[button.x-span,button.y+14*scale],[button.x-span*.89,button.y-14*scale],[button.x+span,button.y-14*scale]],tint,1.5*scale);
 c.fillStyle=tint;
 c.font=`700 ${14*scale}px sans-serif`;c.textAlign='center';c.textBaseline='middle';
 c.fillText('READY',button.x,button.y);
 if(active)renderer.light(button.x,button.y,48*scale,tint,1-smooth(0,.65,age));
 c.restore();
}

export function drawRider(renderer,m,owner,pos) {
 const c=renderer.c,heading=riderOrientation(m,owner),yukira=owner==='y';
 const age=m.cue?.owner===owner&&m.cue.kind!=='private'&&m.cue.kind!=='material'?m.t-m.cue.at:-10;
 const readyAge=m.t-readyAt(renderer.e,owner);
 const readyGesture=readyAge>=-.42&&readyAge<.56;
 const action=readyGesture?{stage:1}:age>=-.39&&age<2.25?{stage:yukira&&age>.39&&age<1.78?2:1}:null;
 const bank=m.ending?0:m.route.curve;
 let cel=selectCel(renderer,m,owner,heading,action,bank);
 const launch=m.t-renderer.e.shots[13].start;
 const grid=launch<.48&&m.t>=59.3&&!m.cold&&heading.angle<100;
 const {rear,front}=projectWheels(m,owner);
 if(grid){
  const key='starting-grid-poses';
  const index=(yukira?0:2)+(front.x>rear.x?1:0);
  const data=renderer.reg.metadata.get(key)?.frames[index];
  if(data)cel={key,index,data,contacts:[data.rearContact,data.frontContact]};
 }
 if(!cel.data)return;
 const tint=yukira?'#40e6ff':'#bc7aff';
 const s=pos.s,bodyH=2.65*pos.pixels;
 const bodyBounds=cel.data.bounds;
 const sourceH=bodyBounds?bodyBounds[3]-bodyBounds[1]:cel.data.frame.h;
 const height=bodyH*cel.data.frame.h/sourceH;
 const motion=smooth(0,21,m.route.speed);
 const p=rear.visible?rear:pos;

 renderer.light(p.x,p.y-9*s,94*s,tint,.31+.12*motion);
 drawContactShadow(c,m,heading.anchor);
 c.save();
 const scale=height/cel.data.frame.h;
 const transform=tireTransform(cel.contacts,rear,front,scale);
 const [back,toward]=cel.contacts;
 if(transform&&Math.abs(transform.angle)<.36&&transform.cross/scale>.72&&transform.cross/scale<1.42){
  c.translate(rear.x,rear.y);
  c.rotate(transform.angle+transform.slope);
  c.scale(transform.cross,transform.scale);
  c.rotate(-transform.slope);
  renderer.atlas(cel.key,cel.index,0,0,cel.data.frame.h,1,back);
 }else{
  const contact=heading.angle<90&&toward?front:back?rear:pos;
  const pivot=contact===front?toward:contact===rear?back:cel.data.pivot;
  renderer.atlas(cel.key,cel.index,contact.x,contact.y,height,1,pivot);
 }
 c.restore();
 if(m.hud!==false&&renderer.opts.hud)drawReady(renderer,m,owner,tint);
 if(m.debug){
  path(c,[[rear.x,rear.y],[front.x,front.y]],tint,3);
  oval(c,rear.x,rear.y,4,4,'#ffffff');
  oval(c,front.x,front.y,4,4,'#ffffff');
 }
 if(m.hud!==false&&!m.sequence&&!m.ending&&!m.cold&&m.t>=renderer.e.shots[20].end&&pos.depth<25){
  const hand=yukira?m.state.hand:[null,null,null];
  const grip=renderer.project(owner,-.05,1.18,1.40,m);
  if(!grip.visible)return;
  const x=grip.x,y=grip.y,w=81*s;
  c.save();c.globalAlpha=.86;
  path(c,[[x-w*.5,y+15*s],[x-w*.44,y-14*s],[x+w*.52,y-14*s],[x+w*.47,y+15*s]],'#071a25e9');
  path(c,[[x-w*.5,y+15*s],[x-w*.44,y-14*s],[x+w*.52,y-14*s]],tint,1.5*s);
  for(let i=0;i<Math.min(5,hand.length);i++)renderer.card(hand[i],x+(-29+i*14)*s,y,17*s,1,!yukira);
  path(c,[[x+w*.24,y+23*s],[x+w*.52,y+23*s],[x+w*.52,y+32*s],[x+w*.24,y+32*s]],'#101b31');
  path(c,[[x+w*.24,y+23*s],[x+w*.52,y+23*s]],tint,s);
  c.restore();
 }
}
