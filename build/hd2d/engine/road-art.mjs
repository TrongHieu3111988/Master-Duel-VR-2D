import {animateAerial,animateHighway,drawContinuousCity} from './city-motion.mjs';
import {W,H,box,path,oval,label,random,gradient} from './canvas-art.mjs';
import {clamp,mix,smooth} from './timeline.mjs';

import {projectRoad,projectPolygon,wheelbase} from './race-space.mjs';

const roadEdge=4.8;
const railEdge=5.2;
const litColors=['#6df6ff','#ffc079','#d48aff'];

function quad(c,v,laneA,laneB,z0,z1,h,color){
 const points=projectPolygon(v,[[laneA,z0,h],[laneB,z0,h],[laneB,z1,h],[laneA,z1,h]]);
 if(points.length>=3)path(c,points,color);
}

export function traceRoad(c,points,color,width){
 const visible=points.filter(p=>p.visible!==false);
 if(visible.length>1)path(c,visible.map(p=>[p.x,p.y]),color,width);
}

function stripes(c,v,lane,z0,z1,width,color){
 quad(c,v,lane-width,lane+width,z0,z1,.013,color);
}
function rail(c,v,side,z0,z1,h,thickness,color){
 const a=side*railEdge,b=side*(railEdge+thickness);
 quad(c,v,a,b,z0,z1,h,color);
}
function visible(p){
 return p.visible&&p.x>-240&&p.x<W+240&&p.y>-170&&p.y<H+170;
}

export function renderRoad(renderer,m){
 const c=renderer.c,v=m.view,d=m.route.distance;
 const night=1-m.sunrise;
 const radius=m.quality==='low'?94:126;
 const start=v.direction===1?-radius:-radius*.42,end=v.direction===1?radius*.45:radius;
 const nearBands=[-25,-16,-12,-9,-7,-5,-3,0,3,5,7,9,12,16,25];
 const farBands=[start,-94,-72,-54,-40,40,54,72,94,end];
 const cuts=[...new Set([...nearBands,...farBands])].filter(x=>x>=start&&x<=end).sort((a,b)=>a-b);
 const sections=cuts.slice(1).map((z,i)=>[cuts[i],z]);
 sections.sort((a,b)=>projectRoad(v,0,(b[0]+b[1])/2).depth-projectRoad(v,0,(a[0]+a[1])/2).depth);
 const asphalt=gradient(c,v.horizon,H,[[0,'#27364f'],[.48,'#192d47'],[1,'#090f21']]);
 for(const [z0,z1] of sections){
  quad(c,v,-5.5,5.5,z0,z1,-.28,'#0b1829');
  quad(c,v,-railEdge,railEdge,z0,z1,0,asphalt);
  for(const side of [-1,1]){
   stripes(c,v,side*roadEdge,z0,z1,.25,'#2d405b');
   stripes(c,v,side*(roadEdge-.23),z0,z1,.024,'#afbed5');
   rail(c,v,side,z0,z1,.50,.17,'#30405b');
   rail(c,v,side,z0,z1,.545,.026,side>0?'#61d7f9':'#d190f8');
  }
 }
 if(night>.12){
  c.save();c.globalAlpha*=night;
  const step=13,first=Math.floor((d+start)/step)*step-d;
  for(let z=first;z<end;z+=step){
   for(const side of [-1,1]){
    const aim=projectRoad(v,side*3.95,z,0);
    if(!visible(aim)||aim.depth>84)continue;
    const key=Math.round((d+z)/step);
    const tint=litColors[((key+side*2)%3+3)%3];
    for(let band=0;band<4;band++){
     const lane=side*(4.28-band*.30);
     const spread=2.3+band*.5+(key%4)*.4;
     stripes(c,v,lane,z-spread,z+spread,.31-band*.04,tint+['44','29','19','0d'][band]);
     stripes(c,v,lane-side*.15,z-spread*.81,z+spread*.83,.023,tint+'66');
    }
    const emitter=projectRoad(v,side*railEdge,z,.57);
    if(visible(emitter)){
     renderer.light(emitter.x,emitter.y,39*emitter.s,tint,.38);
     traceRoad(c,[emitter,projectRoad(v,side*railEdge,z+.78,.57)],tint,Math.max(1,3.4*emitter.s));
    }
    if(key%3===0&&aim.depth<38){
     const base=projectRoad(v,side*railEdge,z,.43),head=projectRoad(v,side*railEdge,z,2.9);
     const light=projectRoad(v,side*(railEdge-.78),z,2.9);
     traceRoad(c,[base,head,light],'#344f72',Math.max(1.2,4*aim.s));
     if(visible(light))renderer.light(light.x,light.y,54*aim.s,tint,.33);
     traceRoad(c,[head,light],tint,Math.max(1,2.6*aim.s));
    }
   }
  }
  c.restore();
 }
 const startDash=Math.ceil((d+start)/6)*6-d;
 for(let z=startDash;z<end;z+=6){
  for(const lane of [-1.59,1.59]){
   stripes(c,v,lane,z,z+2.3,.037,'#c0d2e5');
   if(m.route.speed>10)stripes(c,v,lane+.05,z-1.4,z+2.3,.025,'#67cfff46');
  }
 }
 if(Math.abs(m.route.curve)>.2){
  const side=m.route.curve>0?1:-1;
  for(let z=Math.ceil((d+start)/4)*4-d;z<end;z+=4){
   const p=projectRoad(v,side*5.13,z,.68);
   if(!visible(p)||p.depth>60)continue;
   const shape=[[side*5.12,z-.55,.43],[side*5.12,z,.69],[side*5.12,z-.55,.95]];
   const pts=shape.map(([l,zz,h])=>projectRoad(v,l,zz,h));
   traceRoad(c,pts,side<0?'#ffbe80':'#da91ff',Math.max(1,4*p.s));
  }
 }
 if(d<46){
  for(let i=0;i<19;i++)stripes(c,v,(i-9)*.5,3.5-d,4.2-d,.23,i%2?'#37546c':'#c9e1ee');
  for(const lane of [-1.7,1.7]){
   stripes(c,v,lane-.80,-2-d,2.1-d,.05,'#88d2e3');
   stripes(c,v,lane+.80,-2-d,2.1-d,.05,'#88d2e3');
  }
 }
 const gate=m.route.checkpointOffset;
 if(Math.abs(gate)<92){
  for(let i=0;i<16;i++)stripes(c,v,(i-7.5)*.59,gate-.7,gate+.1,.27,i%2?'#376e82':'#bef7ff');
  const uprights=[-4.87,4.87].map(lane=>[projectRoad(v,lane,gate,.15),projectRoad(v,lane,gate,4.7)]);
  for(const [base,top] of uprights){
   if(!top.visible)continue;
   traceRoad(c,[base,top],'#153a50',13*top.s);
   traceRoad(c,[base,top],'#8fe8fa',3.2*top.s);
  }
  const [left,right]=uprights.map(points=>points[1]);
  if(left.visible&&right.visible){
   const center=projectRoad(v,0,gate,4.7),scale=center.s;
   traceRoad(c,[left,right],'#142e46',26*scale);
   traceRoad(c,[left,right],'#8fe8fa',2.5*scale);
   if(visible(center)&&scale>.25)label(c,'CHECKPOINT',center.x,center.y,18*scale,'#e5fdff','center',800);
  }
 }
 const traffic=m.route.scriptedHazards??(m.route.traffic?Array.from({length:4},(_,i)=>({
  z:24+((i*22+d*.28)%76),lane:(i%2?1:-1)*3.6,type:'traffic'
 })):[]);
 for(const {z,lane,type} of traffic){
  const p=projectRoad(v,lane,z);
  if(!visible(p))continue;
  const body=projectPolygon(v,[[lane-.62,z,0],[lane+.62,z,0],[lane+.55,z,.55],[lane-.40,z,.72]]);
  if(body.length>=3)path(c,body,type==='barrier'?'#765231':'#293d61');
  if(type==='barrier'){
   traceRoad(c,[projectRoad(v,lane-.59,z,.5),projectRoad(v,lane+.59,z,.5)],'#ffc15a',Math.max(1,5*p.s));
  }
  for(const side of [-1,1]){
   const lamp=projectRoad(v,lane+side*.44,z,.21);
   box(c,lamp.x-6*p.s,lamp.y-2*p.s,12*p.s,4*p.s,v.rear?'#ff697d':'#c6edff');
  }
 }
 if(m.route.speed>14){
  for(let i=0,n=m.quality==='low'?10:23;i<n;i++){
   const z=start+((i*31+d*.89)%(end-start)+(end-start))%(end-start);
   const lane=(i%2?1:-1)*(3.6+random(i)*1.53);
   const a=projectRoad(v,lane,z,.04),b=projectRoad(v,lane,z+m.route.speed*.14,.05);
   if(visible(a)&&visible(b))traceRoad(c,[a,b],i%3?'#8bcdf967':'#ecacbd71',Math.max(.7,1.55*a.s));
  }
 }
}

export function wheelWake(renderer,m,owner,anchor){
 if(m.route.speed<9)return;
 const v=m.view,c=renderer.c,tint=owner==='y'?'#49efff':'#d282ff';
 const start=anchor.z-wheelbase/2,len=m.route.speed*.30;
 const count=m.quality==='low'?9:16;
 for(let i=count-1;i>=0;i--){
  const u=i/count,f=(i+1)/count;
  const z0=start-len*u,z1=start-len*f;
  const p=projectRoad(v,anchor.lane,z0,.025),q=projectRoad(v,anchor.lane,z1,.025);
  if(!visible(p)||!q.visible)continue;
  const alpha=(1-u)**1.3;
  c.save();c.globalAlpha*=alpha;
  traceRoad(c,[p,q],tint+'22',Math.max(1,32*p.s*(1+u)));
  traceRoad(c,[p,q],tint+'66',Math.max(1,12*p.s));
  traceRoad(c,[p,q],tint,Math.max(.8,3.6*p.s));
  for(const side of [-1,1]){
   const drift=side*(.11+u*.21);
   traceRoad(c,[projectRoad(v,anchor.lane+drift,z0,.040),projectRoad(v,anchor.lane+drift,z1,.045)],tint+'85',Math.max(.65,1.7*p.s));
  }
  for(let j=0;j<2;j++){
   const k=random(i*38+j*231+Math.floor(m.route.distance*.22));
   const spark=projectRoad(v,anchor.lane+(k-.5)*(.31+u*.8),z0+k*.65,k*.16);
   if(spark.visible)box(c,spark.x,spark.y,Math.max(1,3*p.s*(1-k)),Math.max(1,2*p.s),'#e5fbff');
  }
  c.restore();
 }
 const source=projectRoad(v,anchor.lane,start,.01);
 if(visible(source))renderer.light(source.x,source.y,77*source.s,tint,.58);
}

function building(c,x,base,w,h,seed,far) {
 const cap=14+random(seed+19)*30,roof=base-h;
 const dark=far?'#152540':'#152745',lit=far?'#253854':'#293d5f';
 path(c,[[x,base],[x,roof+cap],[x+w*.2,roof],[x+w*.75,roof],[x+w,roof+cap*.6],[x+w,base]],dark);
 path(c,[[x+w*.72,roof],[x+w,roof+cap*.6],[x+w,base],[x+w*.72,base]],lit);
 if(seed%5===0) {
  path(c,[[x+w*.46,roof],[x+w*.46,roof-25]],'#6b8e9d',1.2);
  oval(c,x+w*.46,roof-25,2,2,'#f8a17b');
 }
 for(let yy=roof+cap+12,j=0;yy<base-4;yy+=far?13:17,j++){
  for(let xx=x+6,k=0;xx<x+w-8;xx+=far?8:11,k++) {
   const n=random(seed*71+j*37+k*13);
   if(n>.45) box(c,xx,yy,far?3:5,far?2:4,n>.88?'#ffd28b':n>.72?'#77caff':n>.61?'#9b74c9':'#4c678b');
  }
 }
}

export function skylineCache(renderer,dawn) {
 renderer.cityBands??={};
 const key=dawn?'dawn':'night';
 if(renderer.cityBands[key])return renderer.cityBands[key];
 renderer.cityBands[key]=[0,1,2].map(layer=>{
  const surf=renderer.makeSurface(2400,660);
  const c=surf.getContext('2d');
  let x=-10,index=0;
  while(x<2430) {
   const seed=index*37+layer*353,w=27+random(seed+1)*(layer===2?96:62);
   const h=53+random(seed+8)*(layer===2?398:layer===1?239:129);
   building(c,x,620,w,h,seed,layer===0);
   x+=w+5+random(seed+4)*14;
   index++;
  }
  if(dawn){c.globalCompositeOperation='source-atop';box(c,0,0,2400,660,'#dc90655a');}
  return surf;
 });
 return renderer.cityBands[key];
}

export function drawSkyline(renderer,m) {
 if(drawContinuousCity(renderer,m))return;
 const c=renderer.c,v=m.view,d=m.route.distance*v.direction;
 const alpha=c.globalAlpha,horizon=Math.max(145,v.horizon);
 const angle=Math.atan2(v.forward[0],v.forward[2]);
 const plate=renderer.reg.image('neo-tokyo-aerial');
 if(plate&&!m.ending){
  if(!renderer.neonSkyline){
   const layer=renderer.makeSurface(1560,374),context=layer.getContext('2d');
   context.drawImage(plate,0,0,plate.width,382,0,0,layer.width,layer.height);
   context.globalCompositeOperation='destination-in';
   box(context,0,0,layer.width,layer.height,gradient(context,0,layer.height,[[0,'#ffffffff'],[.70,'#ffffffff'],[1,'#ffffff00']]));
   renderer.neonSkyline=layer;
  }
  c.globalAlpha*=.93;
  const x=-180+Math.sin(angle)*134+Math.sin(d*.0028)*25;
  const y=Math.min(-3,horizon-255);
  c.drawImage(renderer.neonSkyline,x,y,1960,374);
 }else{
  const bands=skylineCache(renderer,m.sunrise>.25);
  for(let i=0;i<bands.length;i++){
   const img=bands[i],speed=[.028,.09,.20][i],x=((d*speed+angle*(335+i*80))%img.width+img.width)%img.width;
   c.globalAlpha=alpha*[.50,.64,.82][i];
   c.drawImage(img,-x-100,horizon-362+i*33,2400,486);
   c.drawImage(img,2300-x,horizon-362+i*33,2400,486);
  }
 }
 c.globalAlpha=alpha;
 const floor=aerialCache(renderer);
 c.save();c.globalAlpha*=.51*(1-m.sunrise*.30);
 const y0=horizon+124;
 const floorOffset=((d*.17+angle*500)%700+700)%700;
 c.drawImage(floor,350+floorOffset,375,1350,790,-310,y0,2220,470);
 c.restore();
 box(c,0,y0,W,470,gradient(c,y0,y0+470,[[0,'#0e1d32bf'],[.36,'#0c1a2d79'],[1,'#061021ca']]));
 const assets=renderer.reg.metadata.get('city-modules');
 const step=16,position=m.route.distance;
 const neighborhood=[];
 for(let z=Math.floor((position-99)/step)*step-position;z<100;z+=step){
  const n=Math.round((position+z)/step);
  for(const side of [-1,1]){
   const seed=n*143+side*41;
   const off=8+random(seed*19)*9;
   const anchor=projectRoad(v,side*off,z,-2.6);
   if(!anchor.visible||anchor.depth<5||anchor.depth>99||anchor.x< -470||anchor.x>W+470)continue;
   const index=Math.floor(random(seed)* (assets?.frames.length||8));
   const size=(5.5+random(seed+700)*5.2)*anchor.pixels;
   neighborhood.push({anchor,index,size});
  }
 }
 neighborhood.sort((a,b)=>b.anchor.depth-a.anchor.depth);
 for(const {anchor,index,size} of neighborhood){
  const tint=litColors[index%litColors.length];
  renderer.light(anchor.x,anchor.y-size*.53,size*.52,tint,(1-m.sunrise)*.22);
  const key=assets?'city-modules':'city';
  renderer.atlas(key,index,anchor.x,anchor.y,size,.93,assets?.frames[index].pivot);
 }
 if(!m.ending){
  for(const [lane,z] of [[-12,-30],[17,35]]){
   const points=projectPolygon(v,[[lane-25,z,3.8],[lane+25,z,3.8],[lane+25,z+2.2,3.8],[lane-25,z+2.2,3.8]]);
   if(points.length<3)continue;
   path(c,points,'#132541');
   const lamps=[-28,-16,-4,8,20].map(x=>projectRoad(v,lane+x,z+1.5,4.1));
   traceRoad(c,lamps,z>0?'#a287dd':'#83cfff',1.4);
  }
 }
}

export function drawAtmosphere(renderer,m) {
 const c=renderer.c,u=m.sunrise;
 const alpha=c.globalAlpha;
 const night=gradient(c,0,H,[[0,'#081120'],[.24,'#16283e'],[.50,'#42616d'],[1,'#132e3d']]);
 box(c,0,0,W,H,night);
 if(u>0){
  c.globalAlpha=alpha*u;box(c,0,0,W,H,gradient(c,0,H,[[0,'#3a4665'],[.24,'#b1818f'],[.48,'#ffc596'],[1,'#705b6c']]));c.globalAlpha=alpha;
 }
 const x=m.ending?1130:1170,y=m.ending?378:147;
 if(m.ending||!renderer.reg.image('neo-tokyo-aerial')){
  renderer.light(x,y,m.ending?230:125,m.ending?'#ffb783':'#a8d7ed',m.ending?.62*u:.27);
  oval(c,x,y,m.ending?43:28,m.ending?43:28,m.ending?'#ffdeb1':'#d1e3ec');
 }
 c.globalAlpha=alpha*(1-u)*.6;
 for(let i=0;i<36;i++)box(c,random(i+14)*W,random(i+51)*280,1+random(i)*1.1,1.3,'#c9e3ed');
 c.globalAlpha=alpha;
}

const cityTarget=[1464,753];
const mainHighway=[[0,1100],[231,1046],[454,910],[684,838],[964,835],[1208,774],cityTarget,[1724,683],[1941,540],[2166,514],[2450,508]];
const cityNetwork=[
 mainHighway,
 [[0,681],[334,698],[566,649],[731,661],[897,755],[1113,893],[1369,953],[1590,910],[1776,822],[1999,830],[2450,710]],
 [[0,1247],[323,1198],[591,1160],[874,1040],[960,835],[1039,646],[1181,497],[1398,458],[1638,367],[1894,278],[2450,257]],
 [[1328,1266],[1454,1140],[1526,994],[1548,884],[1519,805],cityTarget,[1372,692],[1208,774]],
 [[1776,822],[1866,759],[1927,652],[1941,540],[1934,422],[2044,296],[2270,188]]
].map(curvedRoute);

function curvedRoute(route){
 const result=[route[0]];
 for(let i=1;i<route.length-1;i++){
  const before=route[i-1],corner=route[i],after=route[i+1];
  for(let j=0;j<7;j++){
   const t=j/6,v=1-t;
   result.push([0,1].map(k=>v*v*mix(before[k],corner[k],.72)+2*v*t*corner[k]+t*t*mix(corner[k],after[k],.28)));
  }
 }
 result.push(route.at(-1));
 return result;
}

function drawAerialBridges(c){
 cityNetwork.forEach((route,i)=>{
  const high=i===0,palette=high?'#7deaff':i%2?'#c784ff':'#74aaff';
  const shifted=route.map(([x,y])=>[x,y+19]);
  path(c,shifted,'#020719a0',high?47:33);
  for(const [x,y] of route.filter((_,index)=>index>0&&index%8===1)){
   path(c,[[x,y+1],[x,y+39]],'#19203c',high?13:8);
   path(c,[[x+3,y+2],[x+3,y+37]],'#5c6186',2);
  }
  c.lineJoin='round';
  path(c,route,'#3b4966',high?37:23);
  path(c,route,'#101c37',high?28:17);
  path(c,route,palette+'40',high?24:14);
  path(c,route,palette+'a5',1.8);
  c.lineJoin='miter';
 });
}

function aerialCache(renderer){
 if(renderer.aerialCity)return renderer.aerialCity;
 const image=renderer.makeSurface(2450,1420),c=image.getContext('2d');
 const original=renderer.c;
 renderer.c=c;
 try{
  box(c,0,0,2450,1420,gradient(c,0,1420,[[0,'#0a1532'],[.6,'#13204a'],[1,'#182344']]));
  const channel=[[0,930],[290,863],[600,724],[928,712],[1210,850],[1520,1050],[1780,1111],[2100,1044],[2450,828]];
  path(c,channel,'#242b56',202);
  path(c,channel,'#0a2148',169);
  path(c,channel,'#123660',140);
  path(c,channel,'#26669d33',87);
  for(let j=0;j<channel.length-1;j++){
   const [x,y]=channel[j],[ex,ey]=channel[j+1];
   for(let i=0;i<23;i++){
    const it=random(i+j*95),x0=mix(x,ex,it)+random(i+j)*38;
    const y0=mix(y,ey,it)+(random(i*21+j)-.5)*128;
    box(c,x0,y0,1+random(i+j)*25,1+random(i*27+j)*2.8,litColors[(i+j)%3]+'46');
   }
  }
  const riverY=x=>{
   let i=1;while(i<channel.length-1&&channel[i][0]<x)i++;
   const [xl,yl]=channel[i-1],[xr,yr]=channel[i];
   return mix(yl,yr,clamp((x-xl)/(xr-xl)));
  };
  const positions=[];
  for(let row=-1;row<10;row++){
   for(let col=-1;col<12;col++){
    const n=row*79+col*1437;
    const x=col*238+(row%2)*119+(random(n)-.5)*37;
    const y=row*161+125+(random(n+14)-.5)*30;
    if(Math.abs(y-riverY(x))<128||random(n+79)<.075)continue;
    const size=154+random(n+135)*52;
    let kind=[1,3,5,4,1,3][Math.floor(random(n+22)*6)];
    if(row===3&&col===7)kind=0;
    if((row===2&&col===9)||(row===6&&col===2))kind=2;
    positions.push([x,y,size,kind]);
   }
  }
  positions.sort((a,b)=>a[1]-b[1]);
  const meta=renderer.reg.metadata.get('city-districts');
  if(meta){
   for(const [x,y,h,kind] of positions){
    const size=kind===0?h*1.64:kind===2?h*1.23:h;
    const brightness=clamp(.53+y*.00034,.42,.99);
    renderer.atlas('city-districts',kind,x,y,size,brightness,meta.frames[kind].pivot);
   }
  }else {
   for(const [x,y,h,kind] of positions)building(c,x,y,h*.64,h*.72,x*17+kind,false);
  }
  drawAerialBridges(c);
  renderer.aerialCity=image;
 }finally{renderer.c=original;}
 return image;
}

function mapTraffic(renderer,t){
 const c=renderer.c;
 for(let track=0;track<cityNetwork.length;track++){
  const route=cityNetwork[track];
  for(let n=0;n<19;n++){
   const scalar=(n/19+(track%2?-1:1)*t*(.016+track*.003)+2)%1*(route.length-1);
   const i=Math.floor(scalar),u=scalar-i;
   const [x0,y0]=route[i],[x1,y1]=route[i+1];
   const x=mix(x0,x1,u),y=mix(y0,y1,u)+(n%2?2.7:-2.7);
   const distance=Math.hypot(x1-x0,y1-y0);
   const len=(track===0?11:7)/distance;
   path(c,[[x,y],[x+(x1-x0)*len,y+(y1-y0)*len]],n%3?'#c0f4ff':'#ffb586',track===0?2.1:1.5);
  }
 }
}

export function mapView(renderer,m) {
 const c=renderer.c,t=m.t,dive=smooth(4.5,22,t);
 const aerial=renderer.reg.image('neo-tokyo-aerial');
 const highway=renderer.reg.image('neo-tokyo-highway');
 if(aerial&&highway){
  const descend=smooth(6,14.8,t);
  const merge=smooth(10.8,14.2,t);
  const follow=smooth(13,20.9,t);
  const scale=1.015+descend*.39;
  // The opaque highway plate fills the logical canvas once the merge ends.
  // During the following city-to-duel fade, both plates contribute again.
  if(merge<1||c.globalAlpha<1){
   drawPlate(c,aerial,scale,.58+descend*.058,.48+descend*.24,m.environment?.water===false?null:()=>animateAerial(c,aerial,t,m.quality));
  }
  if(merge>0){
   c.save();
   c.globalAlpha*=merge;
   drawPlate(c,highway,1.03+follow*.27,.58-follow*.066,.58+follow*.065,()=>animateHighway(c,t));
   c.restore();
  }
  return;
 }
 const image=aerialCache(renderer);
 const scale=mix(.63,5.35,dive),targetX=mix(1220,cityTarget[0],dive),targetY=mix(675,cityTarget[1],dive);
 c.save();c.translate(800,445);c.scale(scale,scale);
 c.drawImage(image,-targetX,-targetY);
 c.translate(-targetX,-targetY);
 mapTraffic(renderer,t);
 const [x,y]=cityTarget,u=smooth(2.4,5.6,t),pulse=(t*.75)%1;
 if(u>.02){
  c.save();c.globalAlpha*=u;
  renderer.light(x,y,60,'#76f5ff',.59);
  oval(c,x,y,19+pulse*21,11+pulse*14,'#8cfaff',1.25);
  path(c,[[x-25,y],[x+25,y]],'#b8ffffb0',.7);
  path(c,[[x,y-16],[x,y+16]],'#b8ffffb0',.7);
  c.restore();
 }
 c.restore();
 c.save();c.globalAlpha*=1-smooth(12,19,t);
 for(let i=0;i<15;i++){
  const scan=140+i*53+(t*19)%54;
  box(c,0,scan,W,1,'#9de9ff1c');
 }
 box(c,73,91,4,97,'#76e7ff');
 panelCityTitle(c,t);
 c.restore();
}

function drawPlate(c,image,scale,focusX,focusY,motion){
 const height=Math.max(H,W*image.height/image.width)*scale;
 const width=height*image.width/image.height;
 const x=-(width-W)*focusX,y=-(height-H)*focusY;
 c.drawImage(image,x,y,width,height);
 if(motion){
  c.save();c.translate(x,y);c.scale(width/image.width,height/image.height);motion();c.restore();
 }
}

function panelCityTitle(c,t){
 const fill=c.createLinearGradient(73,0,641,0);
 fill.addColorStop(0,'#050e20ef');fill.addColorStop(1,'#0e1a3a00');
 box(c,77,91,564,97,fill);
 label(c,'NEO-TOKYO',102,120,51,'#e5f6ff','left',850);
 label(c,t<4.5?'ELEVATED DUEL NETWORK':'DUEL HIGHWAY  /  TARGET ACQUIRED',103,165,17,'#9cecff');
}
