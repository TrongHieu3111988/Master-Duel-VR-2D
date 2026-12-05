import {activationPerformance} from './character-performance.mjs';
import {W,H,oval,path} from './canvas-art.mjs';
import {mix,smooth} from './timeline.mjs';
import {pilotGesture} from './acting-pilot.mjs';
import {drawLayeredUpper,drawTorsoPose} from './layered-rider.mjs';
import {sampleHand,handGeometry,drawArticulatedHand} from './hand-performance.mjs';
import {drawJoinedWrist,wristCel} from './wrist-cels.mjs';

// Native cel pixels. The front views show the left shoulder on screen-right.
// In B, Yukira's far shoulder is obscured by her back and Agoni's is near us.
export const leftHandRigs=Object.freeze({
 'a-y':{
  joints:[[512,242],[581,312],[530,349],[487,355]],right:[130,315],
  anticipation:[[565,286],[542,305]],reach:[[604,270],[668,238]],chant:[[585,210],[627,131]],
  upper:[[480,221],[510,203],[544,211],[573,244],[597,281],[635,309],[634,335],[590,355],[555,333],[545,306],[507,273]],
  lower:[[605,280],[634,305],[636,331],[617,352],[564,369],[522,375],[515,344],[545,332],[571,310]],
  hand:[[448,344],[468,332],[500,336],[531,342],[535,371],[520,377],[463,376],[446,364]]
 },
 'a-a':{
  joints:[[562,194],[637,315],[558,357],[513,373]],right:[109,310],
  anticipation:[[624,293],[545,304]],reach:[[550,308],[447,326]],chant:[[611,251],[637,153]],
  upper:[[519,160],[565,142],[600,152],[625,181],[640,227],[660,252],[683,311],[680,335],[655,348],[621,335],[597,313],[583,277],[552,246],[543,217]],
  lower:[[639,277],[673,296],[685,316],[671,344],[623,365],[570,389],[548,389],[530,352],[565,329],[615,312]],
  hand:[[481,348],[500,339],[525,342],[551,351],[568,373],[551,391],[516,401],[480,391],[468,379]]
 },
 'b-y':{
  joints:[[416,162],[469,231],[510,267],[536,279]],right:[602,322],donor:'a-y',behind:true,
  anticipation:[[452,205],[513,234]],reach:[[470,175],[574,189]],chant:[[452,137],[488,75]]
 },
 'b-a':{
  joints:[[276,189],[205,259],[144,300],[111,324]],right:[564,246],rightOccluded:true,
  anticipation:[[212,247],[160,263]],reach:[[180,212],[99,203]],chant:[[211,180],[168,106]],
  upper:[[266,159],[298,160],[338,181],[334,207],[295,233],[267,263],[234,285],[195,307],[180,277],[197,248],[225,229],[245,196]],
  lower:[[220,248],[249,260],[242,287],[214,310],[168,327],[142,338],[121,321],[105,293],[139,271],[173,251],[194,245]],
  hand:[[54,338],[84,315],[113,294],[130,291],[150,316],[133,336],[97,363],[56,369]]
 }
});

const mixPoint=(a,b,n)=>[mix(a[0],b[0],n),mix(a[1],b[1],n)];
const arc=(from,to,weight,rise)=>[mix(from[0],to[0],weight),mix(from[1],to[1],weight)-Math.sin(weight*Math.PI)*rise];
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);

export function leftHandPose(m,owner,geometry){
 const track=m.presentation.track;
 if(track?.owner!==owner||m.t<track.select||m.t>track.poseEnd)return null;
 const rig=leftHandRigs[geometry.key];
 const [shoulder,elbow,wrist,palm]=rig.joints;
 const candidate=m.v10?activationPerformance(track,m.t,rig,m.v102):null;
 const pilot=m.actingPilot&&!candidate?pilotGesture(track,m.t,rig):null;
 const select=smooth(track.select,track.at-.13,m.t);
 const throwWeight=candidate?.extension??pilot?.extension??smooth(track.at-.11,track.at+.33,m.t);
 const follow=smooth(track.at+.36,track.at+.98,m.t);
 const recover=candidate?.recovery??pilot?.recovery??smooth(track.poseEnd-.78,track.poseEnd,m.t);
 const weight=candidate?.weight??pilot?.weight??select*(1-recover);
 const [elbowTarget,wristTarget]=track.sequence?rig.chant:rig.reach;
 const anticipation=rig.anticipation;
 const releasedElbow=arc(anticipation[0],elbowTarget,throwWeight,13);
 const releasedWrist=arc(anticipation[1],wristTarget,throwWeight,24);
 const e=candidate?.elbow??mixPoint(elbow,pilot?.points[0]??[releasedElbow[0],releasedElbow[1]+9*follow],weight);
 const w=candidate?.wrist??mixPoint(wrist,pilot?.points[1]??[releasedWrist[0],releasedWrist[1]+14*follow],weight);
 const rotation=(angle(e,w)-angle(elbow,wrist))*(candidate?1:weight);
 const d=[palm[0]-wrist[0],palm[1]-wrist[1]];
 const tip=[w[0]+Math.cos(rotation)*d[0]-Math.sin(rotation)*d[1],w[1]+Math.sin(rotation)*d[0]+Math.cos(rotation)*d[1]];
 const k=geometry.height/geometry.sprite.height;
 const project=([x,y])=>({x:geometry.left+x*k,y:geometry.top+y*k});
 const revealAt=track.sequence?.reveal??track.revealAt;
 const phase=m.layeredPilot&&Math.abs(m.t-revealAt)<.001?'card-reveal':
  recover>.01?'recovery':throwWeight>.98?'follow-through':throwWeight>0?'release':
  m.layeredPilot&&m.t<track.select+.17?'left-hand release':
  m.layeredPilot&&m.t>track.at-.22?'anticipation':'selection';
 const pivot=candidate?.pivot??shoulder;
 const fingers=m.v103?handGeometry(sampleHand(track,m.t,weight,m.emotion?.tension),w,tip,geometry.key):null;
 if(fingers&&m.v104&&weight>.115)fingers.cel=wristCel(geometry.key,fingers);
 return {owner,animation:track.id,view:geometry.key[0],phase:candidate?.phase??phase,anatomicalHand:'left',body:candidate?.body,
  ...(candidate?{ik:{upperLength:candidate.upperLength,lowerLength:candidate.lowerLength,unreachable:candidate.unreachable}}:{}),
  weight,extension:throwWeight,rotation,local:[pivot,e,w,tip],point:project(tip),rightGrip:project(rig.right),
  fingers,tips:fingers?.digits.map(d=>project(d.world.at(-1))),
  arm:[project(pivot),project(e),project(w),project(tip)],rightOccluded:!!rig.rightOccluded};
}

function region(c,vertices){
 c.beginPath();
 for(const [i,[x,y]] of vertices.entries())i?c.lineTo(x,y):c.moveTo(x,y);
 c.closePath();
}

function makeLayers(renderer,key){
 const rig=leftHandRigs[key],src=renderer.reg.image(key+'-idle');
 const donor=rig.donor?leftHandRigs[rig.donor]:rig;
 const donorImage=rig.donor?renderer.reg.image(rig.donor+'-idle'):src;
 if(!src||!donorImage)return null;
 const torso=renderer.makeSurface(src.width,Math.min(435,src.height));
 const c=torso.getContext('2d');
 c.drawImage(src,0,0);
 if(!rig.donor){
  c.globalCompositeOperation='destination-out';
  for(const zone of [rig.upper,rig.lower,rig.hand]){region(c,zone);c.fill();}
 }
 const segments=['upper','lower','hand'].map(name=>{
  const poly=donor[name];
  const x=Math.floor(Math.min(...poly.map(p=>p[0]))),y=Math.floor(Math.min(...poly.map(p=>p[1])));
  const w=Math.ceil(Math.max(...poly.map(p=>p[0])))-x+1,h=Math.ceil(Math.max(...poly.map(p=>p[1])))-y+1;
  const surface=renderer.makeSurface(w,h),ctx=surface.getContext('2d');
  ctx.translate(-x,-y);region(ctx,poly);ctx.clip();ctx.drawImage(donorImage,0,0);
  return {surface,x,y};
 });
 return {torso,segments,joints:donor.joints};
}

function segment(c,image,sourceA,sourceB,a,b,stretch=true){
 const oldLen=Math.hypot(sourceB[0]-sourceA[0],sourceB[1]-sourceA[1]);
 const newLen=Math.hypot(b[0]-a[0],b[1]-a[1]);
 c.save();c.translate(...a);c.rotate(angle(a,b));c.scale(stretch?Math.max(.48,newLen/oldLen):1,1);
 c.rotate(-angle(sourceA,sourceB));
 c.drawImage(image.surface,image.x-sourceA[0],image.y-sourceA[1]);c.restore();
}

export function drawLeftHand(renderer,g,pose,time,model){
 if(!pose||pose.weight<.001)return false;
 const {c}=renderer,k=g.height/g.sprite.height;
 renderer.leftHands??=new Map();
 if(!renderer.leftHands.has(g.key))renderer.leftHands.set(g.key,makeLayers(renderer,g.key));
 const layers=renderer.leftHands.get(g.key);
 if(!layers)return false;
 const rig=leftHandRigs[g.key],p=pose.local;
 c.save();c.translate(g.left,g.top);c.scale(k,k);
 const drawTorso=()=>{
  if(pose.body&&drawTorsoPose(renderer,layers.torso,pose,rig,model.riderPerformance?.[pose.owner]))return;
  if(time==null)c.drawImage(layers.torso,0,0);
  else drawLayeredUpper(c,layers.torso,g.key,time,1-pose.weight*.6,model);
 };
 if(!rig.behind)drawTorso();
 if(rig.behind)c.globalAlpha*=smooth(.07,.28,pose.weight);
 for(let i=0;i<2;i++)segment(c,layers.segments[i],layers.joints[i],layers.joints[i+1],p[i],p[i+1]);
 const joined=pose.fingers&&model.v105&&drawJoinedWrist(c,pose.fingers,pose.owner,
  renderer.reg.image('v105-'+pose.owner+'-wrist'));
 if(!joined&&pose.fingers&&pose.weight>.095)drawArticulatedHand(c,pose.fingers,pose.owner,renderer.reg.image('v104-'+pose.owner+'-hand'));
 else if(!joined)segment(c,layers.segments[2],layers.joints[2],layers.joints[3],p[2],p[3],false);
 if(rig.behind){c.globalAlpha=1;drawTorso();}
 c.restore();
 if(pose.phase==='release'||pose.phase==='follow-through'||pose.phase==='card-reveal'){
  renderer.light(pose.point.x,pose.point.y,17,pose.owner==='y'?'#83faff':'#e6a4ff',.45*pose.weight);
 }
 return true;
}

export function drawHandGuides(c,hands){
 for(const hand of Object.values(hands??{})){
  const color=hand.owner==='y'?'#7afcfc':'#ffaaee';
  path(c,hand.arm.map(p=>[p.x,p.y]),color,2);
  oval(c,hand.point.x,hand.point.y,7,7,color,2);
  oval(c,hand.rightGrip.x,hand.rightGrip.y,5,5,'#f7faff',2);
  for(const tip of hand.tips??[])oval(c,tip.x,tip.y,2,2,'#fff',1);
 }
}

// A collision guard spans the visible sleeve and fingertips instead of clipping the actor.
export function armGuards(hands){
 return Object.values(hands??{}).flatMap(h=>[
  ...h.arm.slice(1).map((p,i)=>[h.arm[i],p,15]),
  ...(h.weight>.095?(h.tips??[]).map(p=>[h.point,p,9]):[])
 ].map(([a,p,pad])=>{
  return {x:(Math.min(a.x,p.x)-pad)/W,y:(Math.min(a.y,p.y)-pad)/H,
   w:(Math.abs(a.x-p.x)+2*pad)/W,h:(Math.abs(a.y-p.y)+2*pad)/H};
 }));
}
