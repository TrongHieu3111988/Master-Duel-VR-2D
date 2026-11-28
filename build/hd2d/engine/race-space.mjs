import {goldenFormation,goldenRoadPoint,goldenView} from './golden-space.mjs';
import {canonicalRig} from './directional-sprites.mjs';
import {W,H} from './canvas-art.mjs';
import {clamp,mix,smooth} from './timeline.mjs';

const near=.85;
export const wheelbase=canonicalRig.wheelbase;
const profiles={
 cold:[4.8,10.5,3.4,.4,1.81,-2,1090], slate:[4.8,10.5,3.4,.4,1.81,-2,1090],
 grid:[1,12.5,3.05,0,1.25,0,1050], gridTwo:[-5.5,10,3.2,0,1.1,0,1000],
 pair:[-4.0,11,3.1,0,1.15,0,1040], reverseWide:[-1.3,15,4.1,0,1.30,0,1190],
 reverseY:[6.2,9.8,2.9,1.0,1.25,0,1060], reverseA:[-7.3,9.2,2.8,-1.05,1.27,0,1050],
 quarterY:[5.7,8.3,2.7,1.1,1.24,.5,970], quarterA:[-6.5,8.8,2.8,-1.0,1.24,.5,990],
 rearY:[4.0,-10,3.4,.7,1.0,1,950], rearA:[-4.4,-10,3.35,-.5,1.08,1,940],
 sideY:[11,2.10,2.9,1.0,1.19,0,1000], sideA:[-11,2.2,2.85,-1,1.19,0,1000],
 sideYWide:[13,-5.3,3.25,1.0,1.21,0,1010], sideAWide:[-13,-5.3,3.25,-1.0,1.21,0,1010],
 goldenFirst:[-1,4.66,.80,.65,.05,-.43,785,570],
 goldenSecond:[-9.08,-13.47,2.15,.90,.74,-4.58,1438],
 bankLeft:[-7.5,12.8,3.7,.55,1.52,-.65,1160],
 bankRight:[7.1,9.65,1.48,.65,.31,0,1110,510],
 quarterYWide:[4.2,15.8,3.8,1.05,1.39,0,1140],
 quarterAWide:[-4.7,15.8,3.8,-1.05,1.39,0,1140],
 profileY:[8.9,4.5,2.85,1.5,1.37,.4,1000], profileA:[-8.9,4.6,2.9,-1.5,1.37,-1.20,990],
 eyes:[5.1,8.2,2.85,1.6,1.46,.5,1030], wheelY:[6.2,5.0,1.22,1.05,1.15,.1,860],
 checkpoint:[-4.5,-13,5.2,0,1.18,3.4,1060], elevated:[5,-13,6.6,0,1.2,1,1110],
 tactical:[-.7,14,5.4,0,1.6,3,1080], formation:[-3.9,-12.1,3.2,.4,1.69,3.1,1040],
 finalFormation:[4.8,13.7,4.1,.45,1.9,-2.5,1090],
 ending:[5.6,7.7,2.9,1.0,1.27,0,1080],
};
const aliases={readyY:'quarterY',readyA:'quarterA',hudY:'quarterY',deckY:'quarterY',deckA:'quarterA',orbitA:'profileA',reaction:'profileA',forced:'profileA',defeat:'profileA',winner:'quarterY',victory:'reverseY',impact:'quarterA',transfer:'pair',monster:'formation',declaration:'quarterY',tuning:'pair',hero:'pair',dawn:'ending',closing:'ending','rear chase':'rearY'};
export const separatedCoverage=Object.freeze({
 'V4-018':'quarterYWide','V4-023':'quarterYWide','V4-029':'sideYWide','V4-030':'quarterYWide',
 'V4-033':'quarterYWide','V4-039':'quarterYWide','V4-040':'quarterYWide','V4-041':'quarterYWide',
 'V4-042':'quarterYWide','V4-052':'sideYWide','V4-053':'rearY','V4-054':'quarterYWide',
 'V4-056':'quarterYWide','V4-057':'quarterYWide','V4-061':'reverseWide','V4-063':'reverseWide',
 'V4-064':'goldenFirst','V4-065':'quarterYWide','V4-079':'quarterYWide','V4-080':'sideYWide',
 'V4-084':'quarterYWide','V4-089':'quarterYWide','V4-094':'quarterYWide','V4-096':'quarterYWide',
 'V4-100':'sideYWide','V4-111':'quarterYWide','V4-114':'quarterYWide','V4-116':'quarterYWide',
 'V4-119':'quarterYWide','V4-123':'quarterYWide',
 'V4-022':'goldenFirst','V4-027':'goldenFirst','V4-037':'goldenFirst',
 'V4-047':'goldenFirst','V4-073':'goldenFirst','V4-078':'goldenFirst',
 'V4-085':'goldenFirst','V4-101':'goldenFirst','V4-105':'goldenFirst'
});
const radians=180/Math.PI;
const unit=(x,y,z)=>{const length=Math.hypot(x,y,z)||1;return [x/length,y/length,z/length];};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

export function roadPoint(view,lane,distance,height=0){
 if(view.pointAt)return view.pointAt(lane,distance,height);
 if(view.golden)return goldenRoadPoint(lane,distance,height);
 const scale=34, curve=view.curvature;
 const magnitude=Math.hypot(scale,distance);
 const angle=Math.atan2(curve*distance,magnitude);
 const centerX=curve*(magnitude-scale);
 const cross=lane*Math.cos(view.bank);
 return [centerX+cross*Math.cos(angle),height+lane*Math.sin(view.bank)+view.grade*distance,distance-cross*Math.sin(angle)];
}

export function viewPoint(v,p){
 const offset=[p[0]-v.eye[0],p[1]-v.eye[1],p[2]-v.eye[2]];
 return [dot(offset,v.right),dot(offset,v.up),dot(offset,v.forward)];
}

export function screenPoint(v,p){
 const depth=p[2], pixels=v.focal/Math.max(near,depth);
 const x=p[0]*pixels,y=-p[1]*pixels;
 return {x:(v.centerX??W/2)+x*v.cosRoll-y*v.sinRoll,y:v.centerY+x*v.sinRoll+y*v.cosRoll,s:pixels/90,pixels,depth,visible:depth>=near};
}

export function projectRoad(view,lane,z,elevation=0){
 const world=roadPoint(view,lane,z,elevation);
 return {...screenPoint(view,viewPoint(view,world)),world};
}

export function projectPolygon(view,coordinates){
 const vertices=coordinates.map(([lane,z,h])=>viewPoint(view,roadPoint(view,lane,z,h)));
 const clipped=[];
 for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length];
  if(a[2]>=near)clipped.push(a);
  if((a[2]>=near)!==(b[2]>=near)){
   const t=(near-a[2])/(b[2]-a[2]);
   clipped.push([mix(a[0],b[0],t),mix(a[1],b[1],t),near]);
  }
 }
 return clipped.map(p=>{const s=screenPoint(view,p);return [s.x,s.y];});
}

export function riderFormation(m){
 if(m.golden)return goldenFormation;
 if(m.ending)return {y:{lane:1.34,z:0},a:{lane:-2.08,z:-4.3}};
 const bend=m.route.curve;
 const raced=m.cold?1:smooth(0,18,m.route.speed);
 const battle=m.cold||m.state.deck<9;
 // Stagger is authored in road distance so a cut cannot reorder the riders.
 const lead=m.scriptedFormation?.lead??(battle?-4.65:clamp(m.route.lead*.89,-5.25,4.2));
 const lane=2.10+Math.abs(bend)*.16;
 const evade=m.scriptedFormation?.evade??0,pass=m.scriptedFormation?.pass??0;
 return {y:{lane:lane+.29*bend-1.30*evade-.96*pass,z:0},
  a:{lane:-lane+.25*bend-.55*pass,z:lead*raced}};
}

export function riderAnchor(m,owner){
 return riderFormation(m)[owner];
}

export function projectedVehicleBounds(m,owner){
 const {rear,front}=projectWheels(m,owner);
 const center=projectRider(m,owner);
 const helmet=projectRider(m,owner,0,0,2.55);
 const width=.57*center.pixels;
 return {left:Math.min(rear.x,front.x,helmet.x)-width,
  right:Math.max(rear.x,front.x,helmet.x)+width,
  top:Math.min(helmet.y,front.y,rear.y),bottom:Math.max(front.y,rear.y),
  depth:center.depth,visible:center.visible};
}

export function vehicleOverlap(m){
 const a=projectedVehicleBounds(m,'a'),y=projectedVehicleBounds(m,'y');
 if(!a.visible||!y.visible)return 0;
 const dx=Math.max(0,Math.min(a.right,y.right)-Math.max(a.left,y.left));
 const dy=Math.max(0,Math.min(a.bottom,y.bottom)-Math.max(a.top,y.top));
 const area=Math.min((a.right-a.left)*(a.bottom-a.top),(y.right-y.left)*(y.bottom-y.top));
 return area>0?dx*dy/area:0;
}

export function projectRider(m,owner,lateral=0,longitudinal=0,elevation=0){
 const {lane,z}=riderAnchor(m,owner);
 return projectRoad(m.view,lane+lateral,z+longitudinal,elevation);
}

export function projectWheels(m,owner){
 return {
  rear:projectRider(m,owner,0,-wheelbase/2),
  front:projectRider(m,owner,0,wheelbase/2)
 };
}

export function cameraProfile(camera){return aliases[camera]??(camera in profiles?camera:'pair');}

export function roadView(m){
 if(m.golden)return goldenView(m.golden);
 const preset=m.presentationCamera??(m.authoredCamera&&!m.sequence?separatedCoverage[m.shot?.id]??m.camera:m.camera);
 const name=m.ending?'ending':cameraProfile(preset);
 const profile=name==='formation'&&m.state.drawCount>=24?'finalFormation':name;
 const [cx,cz,cy,tx,ty,tz,focal,principalY]=profiles[profile];
 const bend=m.route.curve;
 const progress=smooth(0,1,m.progress);
 const view={
  curvature:-1.02*bend,bank:-.10*bend,grade:m.ending?0:.015*Math.sin(m.route.distance*.002),
  focal,centerY:principalY??(m.ending?438:441),direction:cz<0?-1:1,rear:cz<0,
  horizon:362,center:W*.5,bend,profile
 };
 const anchor=m.followRacer?riderAnchor(m,m.followRacer):null;
 const eyeLane=anchor?anchor.lane+(m.followRacer==='a'?-1.8:1.8):cx;
 const aimLane=anchor?anchor.lane*.38:tx;
 const followZ=anchor?.z??0;
 const breathing=m.route.speed>11?Math.sin(m.route.distance*.52)*.022:0;
 const slide=m.sequence?0:(progress-.5)*.48*smooth(0,12,m.route.speed);
 view.eye=roadPoint(view,eyeLane+slide,followZ+cz+(m.ending?-3*progress:.25*slide),cy+breathing);
 let target=roadPoint(view,aimLane,followZ+tz,ty);
 if(m.orbit){
  const {owner,azimuth,elevation}=m.orbit,subject=riderAnchor(m,owner);
  const radius=7.75,cameraAzimuth=azimuth/radians;
  const deltaZ=Math.cos(cameraAzimuth)*radius;
  view.eye=roadPoint(view,subject.lane+Math.sin(cameraAzimuth)*radius,subject.z+deltaZ,
   radius*Math.tan(elevation/radians));
  target=roadPoint(view,subject.lane,subject.z,1.35);
  view.rear=deltaZ<0;view.direction=view.rear?-1:1;
 }
 view.forward=unit(target[0]-view.eye[0],target[1]-view.eye[1],target[2]-view.eye[2]);
 const [fx,fy,fz]=view.forward;
 view.right=unit(fz,0,-fx);
 view.up=unit(-view.right[2]*fy,view.right[2]*fx-view.right[0]*fz,view.right[0]*fy).map(n=>-n);
 const roll=m.ending?0:-bend*(profile.startsWith('side')?.067:.035);
 view.cosRoll=Math.cos(roll);view.sinRoll=Math.sin(roll);
 view.horizon=view.centerY+view.focal*fy/Math.hypot(fx,fz);
 return view;
}

export function riderOrientation(m,owner){
 const anchor=riderAnchor(m,owner),view=m.view;
 const p=roadPoint(view,anchor.lane,anchor.z);
 const q=roadPoint(view,anchor.lane,anchor.z+.5);
 const heading=unit(q[0]-p[0],0,q[2]-p[2]);
 const toEye=unit(view.eye[0]-p[0],0,view.eye[2]-p[2]);
 const signed=Math.atan2(heading[2]*toEye[0]-heading[0]*toEye[2],dot(heading,toEye))*radians;
 const side=dot(heading,view.right)>=0?'right':'left';
 const angle=Math.abs(signed);
 const angleName=angle<13?'front':angle<64?'front-quarter':angle<116?'side':angle<165?'rear-quarter':'rear';
 const elevation=Math.atan2(view.eye[1]-p[1],Math.hypot(view.eye[0]-p[0],view.eye[2]-p[2]))*radians;
 const spriteAzimuth=side==='right'?angle:-angle;
 return {angle,signed,side,angleName,heading,anchor,elevation,spriteAzimuth};
}

export function projectionDebug(c,m,trace){
 const {view}=m;
 trace(c,[-1,0,1].map(z=>projectRoad(view,0,z*80)), '#83ffe5', 3);
 for(const owner of ['y','a']){
  const {rear:a,front:b}=projectWheels(m,owner);
  trace(c,[a,b],owner==='y'?'#00efff':'#dc8aff',4);
  trace(c,[{x:a.x-12,y:a.y},{x:a.x+12,y:a.y}],'#fff0b6',3);
 }
 trace(c,[{x:W/2-35,y:view.centerY},{x:W/2+35,y:view.centerY}],'#fff0b6',2);
}
