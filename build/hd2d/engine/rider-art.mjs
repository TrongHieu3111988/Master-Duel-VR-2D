import {path,oval} from './canvas-art.mjs';
import {clamp,smooth} from './timeline.mjs';
import {projectPolygon,projectWheels,riderOrientation,wheelbase} from './race-space.mjs';
import {canonicalRig,resolveDirectionalSprite,standardPlates} from './directional-sprites.mjs';
import {firstLaunchInsert,gridReadyTime,raceLaunch,startingGridCel} from './starting-grid-cels.mjs';

const actorMasks={
 y:[[0,0],[512,0],[512,164],[359,163],[329,174],[287,184],[270,207],[246,237],[191,235],[166,212],[135,201],[0,190]],
 a:[[0,0],[512,0],[512,176],[361,175],[310,182],[276,205],[239,234],[193,241],[154,219],[119,202],[0,192]]
};

const clipLengths={
 spell:[.48,1.56,2.04],trap:[.31,.98,1.48],handtrap:[.25,.96,1.52],
 normal:[.46,1.48,2.13],special:[.53,1.62,2.12],synchro:[.61,2.24,2.92],effect:[.39,1.23,1.88],level:[.32,1.07,1.77]
};

export function riderAction(episode,m,owner){
 const cue=m.cue?.owner===owner?m.cue:null;
 const ready=readyAt(episode,owner);
 if(Math.abs(m.t-ready)<.57)return {kind:'ready',phase:clamp((m.t-ready+.43)/1),frame:1,weight:smooth(-.43,0,m.t-ready)*(1-smooth(.11,.56,m.t-ready))};
 if(cue&&clipLengths[cue.kind]){
  const age=m.t-cue.at,[strike,hold,end]=clipLengths[cue.kind];
  const frame=owner==='y'&&age>=strike&&['summon','synchro','normal','special','spell'].includes(cue.kind)?2:1;
  return {kind:cue.kind,phase:clamp((age+.36)/(end+.36)),frame,weight:smooth(-.36,strike*.74,age)*(1-smooth(hold,end,age))};
 }
 if(owner==='a'&&m.state.deck<8&&!m.cold)return {kind:'pressure',phase:0,frame:2,weight:.76};
 return {kind:'idle',phase:0,frame:0,weight:0};
}

export function vehicleGeometry(renderer,m,owner,pos){
 const heading=riderOrientation(m,owner),{rear,front}=projectWheels(m,owner);
 const start=m.t>=59.3&&!m.cold&&heading.angle<100&&
  (m.t<raceLaunch(renderer.e)||m.v104&&firstLaunchInsert(renderer.e,m.t));
 const action=riderAction(renderer.e,m,owner);
 const prior=m.directionProbe?riderOrientation(m.directionProbe,owner).spriteAzimuth:undefined;
 const ref=resolveDirectionalSprite(owner,{azimuth:heading.spriteAzimuth,elevation:heading.elevation,
  previousAzimuth:prior,profile:m.view.profile,bank:m.route.curve,action:action.kind,posePhase:action.phase});
 const gridIndex=(owner==='y'?0:2)+(front.x>rear.x?1:0);
 const gridCel=m.v104&&start?startingGridCel(renderer.e,m.t,owner):null;
 const gridKey=gridCel&&renderer.reg.image(gridCel)?gridCel:'starting-grid-poses';
 const [key,index]=start?[gridKey,gridIndex]:[ref.key,ref.index];
 const data=renderer.reg.metadata.get(key)?.frames[index];
 if(!data)return null;
 const contacts=start?[data.rearContact,data.frontContact]:ref.contacts??[data.rearContact,data.frontContact];
 const baseScale=canonicalRig.metresPerPixel*pos.pixels;
 const {scale,pin,pivot,error}=registerContacts(contacts,rear,front,baseScale,data.pivot,pos);
 return {key,index,data,contacts,scale,fit:null,pin,pivot,heading,rear,front,ref,action,direction:ref.direction,error};
}

export function registerContacts([back,toward],rear,front,baseScale,fallback,position){
 const useFront=toward&&front.visible&&(!back||!rear.visible||front.depth<rear.depth);
 const pin=useFront?front:back&&rear.visible?rear:position;
 const pivot=useFront?toward:pin===rear?back:fallback;
 let scale=baseScale,error=null;
 if(back&&toward&&rear.visible&&front.visible&&(back[0]!==toward[0]||back[1]!==toward[1])){
  const ax=toward[0]-back[0],ay=toward[1]-back[1];
  const bx=front.x-rear.x,by=front.y-rear.y;
  const leastSquares=(ax*bx+ay*by)/(ax*ax+ay*ay);
  scale=clamp(leastSquares,baseScale*.88,baseScale*1.12);
  error=Math.hypot(bx-ax*scale,by-ay*scale);
 }
 return {scale,pin,pivot,error};
}

function layerPath(c,points){
 c.moveTo(...points[0]);
 for(const point of points.slice(1))c.lineTo(...point);
 c.closePath();
}

export function drawRegisteredRider(renderer,m,owner,geometry){
 const {key,index,data,scale,pin,pivot}=geometry;
 const c=renderer.c,frame=data.frame;
 c.save();
 c.translate(pin.x,pin.y);
 c.scale(scale,scale);
 c.translate(-pivot[0],-pivot[1]);

 const action=geometry.action??riderAction(renderer.e,m,owner);
 const overlay=key===(owner==='y'?'yukira-riding':'agoni-riding')&&index===0&&action.frame>0&&action.weight>.39;
 if(overlay){
  const mask=actorMasks[owner];
  c.save();
  c.beginPath();c.rect(0,0,frame.w,frame.h);layerPath(c,mask);c.clip('evenodd');
  renderer.atlas(key,index,0,0,frame.h,1,[0,0]);
  c.restore();
  c.save();
  c.beginPath();layerPath(c,mask);c.clip();
  renderer.atlas(key,action.frame,0,0,frame.h,1,[0,0]);
  c.restore();
 }else renderer.atlas(key,index,0,0,frame.h,1,[0,0]);
 c.restore();
}

export function calibrationReferences(registry){
 return Object.entries(standardPlates).flatMap(([owner,views])=>views.map(({direction,key,index,azimuth,contacts})=>{
  const data=registry.metadata.get(key)?.frames[index];
  const [rear,front]=contacts??[data?.rearContact,data?.frontContact];
  const f=data?.frame;
  const [x0,y0,x1,y1]=data?.bounds??[0,0,f?.w??512,f?.h??512];
  const rearX=rear?.[0]??(x0+x1)/2,frontX=front?.[0]??(x0+x1)/2;
  const y=y1-y0,x=x1-x0,mid=(rearX+frontX)/2;
  const seat=[rearX*.68+frontX*.32,y0+y*.51];
  const anchor=(px,py)=>[px,py];
  return {owner,direction,key,index,azimuth,frame:f,pivot:data?.pivot,contacts:[rear,front],
   precision:'Tire contacts measured where visible. Rider and control anchors are calibration guides.',
   bodyBounds:[x0,y0+y*.29,x1,y1],
   anchors:{
    rearContact:rear,frontContact:front,
    rearWheel:rear?anchor(rear[0],rear[1]-y*.13):null,
    frontWheel:front?anchor(front[0],front[1]-y*.14):null,
    seat,pelvis:[seat[0],seat[1]-y*.04],
    leftGrip:[mid+x*.11,y0+y*.4],rightGrip:[mid-x*.11,y0+y*.42],
    leftPeg:[seat[0]+x*.065,y0+y*.68],rightPeg:[seat[0]-x*.065,y0+y*.70],
    head:[mid,y0+y*.145],shoulder:[mid,y0+y*.253]
   },
   actorMask:index===0&&key.endsWith('-riding')&&!key.includes('rear')?actorMasks[owner]:null};
 }));
}

function drawContactShadow(c,m,anchor){
 for(const [width,length,offset,fill] of [[.63,wheelbase*1.34,0,'#02061260'],[.23,.66,-wheelbase/2,'#01040cb5'],[.23,.66,wheelbase/2,'#01040cb5']]){
  const points=Array.from({length:12},(_,i)=>{
   const angle=i*Math.PI/6;
   return [anchor.lane+Math.cos(angle)*width,anchor.z+offset+Math.sin(angle)*length*.5,.007];
  });
  const shadow=projectPolygon(m.view,points);
  if(shadow.length>=3)path(c,shadow,fill);
 }
}

export function readyAt(episode,owner){
 return gridReadyTime(episode,owner);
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
 const c=renderer.c,yukira=owner==='y';
 const geometry=vehicleGeometry(renderer,m,owner,pos);
 if(!geometry)return;
 const {rear,front,heading}=geometry;
 const tint=yukira?'#40e6ff':'#bc7aff',s=pos.s;
 const motion=smooth(0,21,m.route.speed);
 const p=rear.visible?rear:pos;
 renderer.light(p.x,p.y-9*s,94*s,tint,.31+.12*motion);
 drawContactShadow(c,m,heading.anchor);
 drawRegisteredRider(renderer,m,owner,geometry);
 if(m.hud!==false&&renderer.opts.hud)drawReady(renderer,m,owner,tint);
 if(m.debug){
  path(c,[[rear.x,rear.y],[front.x,front.y]],tint,3);
  oval(c,rear.x,rear.y,4,4,'#ffffff');
  oval(c,front.x,front.y,4,4,'#ffffff');
 }
 if(!m.gameHud&&m.hud!==false&&!m.sequence&&!m.ending&&!m.cold&&m.t>=renderer.e.shots[20].end&&pos.depth<25){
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
