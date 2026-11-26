import {path,oval} from './canvas-art.mjs';
import {smooth} from './timeline.mjs';
import {riderOrientation} from './race-space.mjs';

const wheelContacts={
 y:[[244,496],[238,495],[242,495],[260,495],[267,494],[275,495]],
 a:[[240,496],[237,496],[246,496],[255,491],[232,468],[266,474]]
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
 return {key,index,data,contact:key===legacy?wheelContacts[owner][index]:data?.pivot};
}

export function drawRider(renderer,m,owner,pos) {
 const c=renderer.c,heading=riderOrientation(m,owner),yukira=owner==='y';
 const age=m.cue?.owner===owner&&m.cue.kind!=='private'&&m.cue.kind!=='material'?m.t-m.cue.at:-10;
 const action=age>=-.39&&age<2.25?{stage:yukira&&age>.39&&age<1.78?2:1}:null;
 const bank=m.ending?0:m.route.curve;
 const cel=selectCel(renderer,m,owner,heading,action,bank);
 if(!cel.data)return;
 const tint=yukira?'#40e6ff':'#bc7aff';
 const rear=renderer.project(owner,0,-.95,0,m),front=renderer.project(owner,0,.96,.05,m);
 const projectedBase=Math.hypot(front.x-rear.x,front.y-rear.y);
 const s=pos.s,bodyH=(heading.angleName==='side'?2.50:2.94)*pos.pixels;
 const bodyBounds=cel.data.bounds;
 const sourceH=bodyBounds?bodyBounds[3]-bodyBounds[1]:cel.data.frame.h;
 const height=bodyH*cel.data.frame.h/sourceH;
 const motion=smooth(0,21,m.route.speed);
 const pulse=Math.sin(m.route.distance*.73);
 const p=rear.visible?rear:pos;

 renderer.light(p.x,p.y-9*s,94*s,tint,.31+.12*motion);
 oval(c,pos.x,pos.y,Math.max(49*s,projectedBase*.93),10*s,'#020612ac');
 oval(c,pos.x,pos.y+1,Math.max(31*s,projectedBase*.65),5.5*s,'#01040cbc');
 c.save();
 if(heading.angleName==='side'&&cel.data.frontContact&&cel.data.rearContact&&front.visible&&rear.visible){
  const [ax,ay]=cel.data.rearContact,[bx,by]=cel.data.frontContact;
  const headingOnScreen=Math.atan2(front.y-rear.y,front.x-rear.x);
  const headingInArt=Math.atan2(by-ay,bx-ax);
  c.translate(rear.x,rear.y);
  c.rotate(headingOnScreen-headingInArt);
  renderer.atlas(cel.key,cel.index,0,0,cel.data.frame.h*projectedBase/Math.hypot(bx-ax,by-ay),1,[ax,ay]);
 }else{
  c.translate(pos.x,pos.y);
  const steer=bank*.078*(heading.side==='right'?1:-1);
  c.transform(1,0,steer,1+pulse*.005*motion,0,0);
  renderer.atlas(cel.key,cel.index,0,0,height,1,cel.contact);
 }
 c.restore();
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
