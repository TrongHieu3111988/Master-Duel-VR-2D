import {W,H,box,gradient,oval,path,random} from './canvas-art.mjs';
import {mix,smooth} from './timeline.mjs';
import {projectPolygon,projectRoad} from './race-space.mjs';

const water=[
 [[0,550],[220,492],[420,450],[648,425],[866,455],[833,512],[676,650],[367,767],[168,795],[0,862]],
 [[1160,326],[1280,284],[1497,279],[1345,329],[1220,370],[1118,372]]
];
const arterial=[[1616,878],[1450,714],[1288,601],[1143,490],[972,426],[765,394],[573,362],[481,329],[516,304],[680,289],[903,305],[1073,323]];
const viaduct=[[1144,412],[1260,391],[1406,373],[1553,371],[1583,348],[1530,329]];
const track=[[186,475],[400,439],[544,416],[664,408],[776,413]];

function polygon(c,points){
 c.moveTo(...points[0]);
 for(const p of points.slice(1))c.lineTo(...p);
 c.closePath();
}

const rippleBands=[
 // Include a sampling margin outside each water polygon. The largest
 // horizontal displacement is 4.6 source pixels.
 {left:1110,right:1505,top:279,bottom:372},
 {left:0,right:874,top:425,bottom:862}
];
let waterClip;
function clipWater(c){
 if(!waterClip&&typeof Path2D==='function'){
  waterClip=new Path2D();
  for(const region of water)polygon(waterClip,region);
 }
 if(waterClip)c.clip(waterClip);
 else{
  c.beginPath();
  for(const region of water)polygon(c,region);
  c.clip();
 }
}

function linkedPoint(points,u){
 const sample=u*(points.length-1),segment=Math.min(points.length-2,Math.floor(sample));
 const a=points[segment],b=points[segment+1],f=sample-segment;
 return [mix(a[0],b[0],f),mix(a[1],b[1],f)];
}

export function animateAerial(c,image,t,quality){
 const alpha=c.globalAlpha;
 c.save();clipWater(c);
 c.globalAlpha*=.46;
 const step=quality==='low'?15:9;
 for(const {left,right,top,bottom} of rippleBands){
  const start=Math.max(282,282+Math.ceil((top-7-282)/step)*step);
  const width=Math.min(image.width,right)-left;
  if(width<=0)continue;
  for(let y=start;y<=bottom;y+=step){
   const d=Math.sin(y*.041+t*2.9)*2.9+Math.sin(y*.013-t*1.74)*1.7;
   c.drawImage(image,left,y,width,7,left+d,y,width,7);
  }
 }
 for(let i=0;i<30;i++){
  const y=480+random(i*37)*367,x=random(i*39+7)*862;
  box(c,x+Math.sin(t*2.6+i)*10,y,6+random(i*19)*32,1.2,i%3?'#6dc8ff4d':'#f1bb7259');
 }
 c.restore();
 c.save();
 for(const [route,count,speed] of [[arterial,18,.069],[viaduct,9,.083]]){
  for(let i=0;i<count;i++){
   const u=(i/count+t*speed)%1,v=(u+.013)%1;
   if(v<u)continue;
   const a=linkedPoint(route,u),b=linkedPoint(route,v);
   c.globalAlpha=alpha*(.55+.42*Math.sin(Math.PI*u));
   path(c,[a,b],i%3?'#fff0bb':'#ff6b9a',2.3);
   oval(c,a[0],a[1],4.8,2.5,i%3?'#fff1be40':'#ff8ab252');
  }
 }
 const train=(t*.094)%1;
 for(let i=0;i<13;i++){
  const u=train-i*.015;
  if(u<0||u>=1)continue;
  const a=linkedPoint(track,u);
  c.globalAlpha=alpha*.77;
  box(c,a[0],a[1]-4,9,3,i%3?'#a3efff':'#ffd9a0');
 }
 c.globalAlpha=alpha*.68;
 for(const [x,y] of [[361,127],[499,156],[1082,177],[1115,204],[1297,220],[1430,245],[1570,169]]){
  const s=.35+.28*Math.sin(t*2.8+x)+.12*Math.sin(t*7.1+x);
  c.globalAlpha=alpha*s;
  oval(c,x,y,9,4,'#65e7ff5c');
  box(c,x-2,y-2,4,2,'#aeffffc5');
 }
 const wave=((t*.46)%1),amp=smooth(1.5,3.5,t)*(1-wave);
 c.globalAlpha=alpha*amp*.62;
 oval(c,1090,468,14+wave*53,6+wave*19,'#b4fcff',1.3);
 oval(c,1090,468,3,2,'#daffff');
 c.globalAlpha=alpha*.33;
 const cloud= c.createLinearGradient(0,0,0,141);
 cloud.addColorStop(0,'#5a88d647');cloud.addColorStop(1,'#37539200');
 c.fillStyle=cloud;
 const haze=35*Math.sin(t*.17);
 c.beginPath();c.ellipse(350+haze,36,350,46,-.05,0,Math.PI*2);c.fill();
 c.restore();
}

export function animateHighway(c,t){
 const a=[[745,403],[668,428],[693,461],[744,501],[891,629],[1004,740]];
 c.save();c.globalAlpha*=.66;
 for(let i=0;i<4;i++){
  const u=(t*.088+i*.263)%1;
  if(u>.38)continue;
  const p=linkedPoint(a,u);
  box(c,p[0],p[1],4,1.8,i%2?'#fff3c9':'#f68fa0');
 }
 c.restore();
}

export function drawContinuousCity(renderer,m){
 const side=renderer.reg.image('neotokyo-side');
 const aerial=renderer.reg.image('neo-tokyo-aerial');
 const front=renderer.reg.image('neo-tokyo-highway');
 const controls=m.environment??{};
 if(!side||!aerial||!front)return false;
 const c=renderer.c,v=m.view,heading=Math.atan2(v.forward[0],v.forward[2]);
 const horizon=v.horizon;
 const lateral=smooth(.53,.83,Math.abs(v.forward[0]));
 if(m.ending)return false;
 const base=c.globalAlpha,distance=m.route.distance;
 c.save();
 const farShift=Math.sin(heading)*128*(controls.parallax??1);
 c.globalAlpha*=.92;
 c.drawImage(aerial,0,0,aerial.width,410,-230+farShift,horizon-385,2080,500);
 c.globalAlpha=base;
 const lower=horizon+84;
 box(c,0,lower-35,W,H-lower+35,gradient(c,lower-35,H,[[0,'#132c3b00'],[.42,'#09253d'],[1,'#091326']]));
 if(lateral<.99){
  c.save();
  c.globalAlpha*=.62*(1-lateral);
  c.drawImage(aerial,370,338,1080,540,-235+farShift*.75,lower-5,2070,H-lower+170);
  box(c,0,lower-4,W,H-lower+4,gradient(c,lower-4,H,[[0,'#11253925'],[.4,'#0d243c70'],[1,'#061123df']]));
  c.restore();
  // Only the architecture above the painted roadway is sampled for axial cameras.
  c.save();
  c.globalAlpha*=1-lateral;
  if(!renderer.axialBackdrop){
   const layer=renderer.makeSurface(1600,435),local=layer.getContext('2d');
   local.drawImage(front,0,0,front.width,368,0,0,1600,435);
   local.globalCompositeOperation='destination-in';
   box(local,0,0,1600,435,gradient(local,0,435,[[0,'#ffffff'],[.76,'#ffffff'],[1,'#ffffff00']]));
   renderer.axialBackdrop=layer;
  }
  c.drawImage(renderer.axialBackdrop,-90+farShift*.34,horizon-294,1780,435);
  c.restore();
 }
 if(lateral>.01){
  c.save();c.globalAlpha*=lateral;
  const bandWidth=2200;
  const shift=300+250*Math.sin(distance*.00045+Math.sign(heading)*1.04)*(controls.parallax??1);
  c.drawImage(side,-shift,horizon-340,bandWidth,734);
  c.restore();
 }
 if(controls.lighting!==false){
  for(const edge of [-1,1]){
   const baseLane=6.2*edge,outer=10.5*edge,far=130*v.direction;
   const surface=projectPolygon(v,[[baseLane,-far,-1.3],[outer,-far,-1.3],[outer,far,-1.3],[baseLane,far,-1.3]]);
   if(surface.length>=3)path(c,surface,'#11263bcb');
   const lip=projectPolygon(v,[[baseLane,-far,-1.27],[baseLane+edge*.14,-far,-1.27],[baseLane+edge*.14,far,-1.27],[baseLane,far,-1.27]]);
   if(lip.length>=3)path(c,lip,edge>0?'#2a719a91':'#69509395');
   const step=8;
   for(let z=Math.ceil((distance-105)/step)*step-distance;z<105;z+=step){
    const p=projectRoad(v,baseLane,z,-1.15);
    if(!p.visible||p.depth<4||p.x<0||p.x>W||p.y<0||p.y>H)continue;
    box(c,p.x,p.y,Math.max(1,p.s*6),Math.max(1,p.s*1.85),edge>0?'#79cae8a8':'#d399d6a8');
   }
  }
 }
 c.restore();
 return true;
}
