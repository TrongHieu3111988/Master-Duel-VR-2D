import {W,H,box,path,oval,label,random,gradient} from './canvas-art.mjs';
import {clamp,mix,smooth} from './timeline.mjs';

export function roadView(m) {
 const camera=m.camera;
 const rear=camera==='rearY'||camera==='rearA'||camera==='rear chase';
 const low=camera==='wheelY';
 const bend=m.route.curve;
 return {
  rear, low,
  horizon:low?404:rear?302:m.ending?519:m.cold?409:385,
  center:800+88*bend,
  bend,
  offset:low?15:0,
  direction:rear?-1:1
 };
}

// All actors, props, rails, shadows and cards share this road-space projection.
export function projectRoad(view,lane,z,elevation=0) {
 const depth=Math.max(7.5,z);
 const q=15/depth;
 const vanishing=view.center+view.bend*255*(1-q)**2/(1+Math.abs(1-q));
 return {x:vanishing+lane*q*142,y:view.horizon+(489+view.offset)*q-elevation*q*103,s:q};
}

export function riderAnchor(m,owner) {
 if(m.ending)return {lane:-1.0,z:21};
 const rear=m.view.rear;
 const gap=clamp(m.route.lead,-8,5);
 const z=owner==='y'?16:17+gap*(rear?.32:-.32);
 const lane=owner==='y'?-1.55+m.route.laneY*.8:1.65+m.route.laneA*.4;
 return {lane,z};
}

function ribbon(c,rows,a,b,fill) {
 path(c,[...rows.map(r=>[r.x+r.s*a,r.y]),...rows.slice().reverse().map(r=>[r.x+r.s*b,r.y])],fill);
}
function stripe(c,rows,offset,color,width) {
 path(c,rows.map(r=>[r.x+r.s*offset,r.y]),color,width);
}
function segment(c,v,lane,z,len,width,color) {
 const a=projectRoad(v,lane-width,z),b=projectRoad(v,lane+width,z);
 const d=projectRoad(v,lane-width,z+len),e=projectRoad(v,lane+width,z+len);
 path(c,[[a.x,a.y],[b.x,b.y],[e.x,e.y],[d.x,d.y]],color);
}

export function renderRoad(renderer,m) {
 const c=renderer.c,v=m.view,d=m.route.distance,rows=[];
 const rowCount=m.quality==='low'?20:30;
 for(let i=0;i<=rowCount;i++) rows.push(projectRoad(v,0,12+(1-i/rowCount)**2*220));
 ribbon(c,rows,-675,675,gradient(c,v.horizon,H,[[0,'#172834'],[.33,'#283440'],[1,'#111b28']]));
 ribbon(c,rows,-576,576,gradient(c,v.horizon,H,[[0,'#394454'],[.23,'#233947'],[1,'#17212e']]));
 ribbon(c,rows,-579,-553,'#4a5360');
 ribbon(c,rows,553,579,'#4a5360');
 for(const side of [-1,1]) {
  stripe(c,rows,side*554,'#bdc7bd',1.6);
  stripe(c,rows,side*625,'#263846',10);
  stripe(c,rows,side*629,'#9dc6c9',1.8);
 }
 const shoulders=[-1,1];
 for(const side of shoulders){
  const edges=rows.map(r=>[r.x+side*r.s*646,r.y]);
  const outer=side<0?-160:W+160;
  c.save();
  c.beginPath();
  c.moveTo(...edges[0]);
  for(const edge of edges.slice(1))c.lineTo(...edge);
  c.lineTo(outer,H+90);c.lineTo(outer,v.horizon);c.closePath();
  c.clip();
  const city=aerialCache(renderer);
  const scroll=((d*.52)%500+500)%500;
  c.drawImage(city,side<0?230+scroll:870+scroll,540,900,650,side<0?-200:800,v.horizon-45,1020,H-v.horizon+135);
  box(c,side<0?-200:790,v.horizon-50,1020,H-v.horizon+155,'#1024328c');
  c.restore();
  for(let i=0;i<rows.length-1;i++){
   const r=rows[i],f=rows[i+1];
   path(c,[[r.x+side*r.s*626,r.y-13*r.s],[f.x+side*f.s*626,f.y-13*f.s],[f.x+side*f.s*638,f.y],[r.x+side*r.s*638,r.y]],'#253b48');
  }
  stripe(c,rows,side*624,'#5b838f',2);
 }
 const motion=d*v.direction;
 const tick=((motion%14)+14)%14;
 for(let z=250-tick;z>10;z-=14) {
  for(const lane of [-1.36,1.36]) segment(c,v,lane,z,5,.024,'#96a5aa');
  if(z<105) {
   segment(c,v,0,z,1,.68,'#c0e7ef12');
   for(const side of [-1,1]) {
    const a=projectRoad(v,side*4.45,z),b=projectRoad(v,side*4.45,z,0.55);
    const k=projectRoad(v,side*4.45,z+5,0.55);
    path(c,[[a.x,a.y],[b.x,b.y],[k.x,k.y]],'#57717d',Math.max(1,3*a.s));
    segment(c,v,side*3.75,z,8,.045,side>0?'#c596655e':'#62d5da65');
   }
  }
 }
 for(const side of shoulders){
  const phase=((motion%43)+43)%43;
  for(let z=171-phase;z>15;z-=43){
   const a=projectRoad(v,side*4.62,z),b=projectRoad(v,side*4.62,z,2.75);
   const arm=projectRoad(v,side*3.62,z,2.75);
   if(!m.ending){
    path(c,[[a.x,a.y],[b.x,b.y],[arm.x,arm.y]],'#203440',Math.max(2,12*a.s));
    path(c,[[b.x,b.y],[arm.x,arm.y]],'#465962',Math.max(1,5*a.s));
    path(c,[[arm.x,arm.y],[arm.x+side*13*a.s,arm.y]],side===1?'#ffc695':'#a0f3ff',Math.max(1,4*a.s));
    renderer.light(arm.x,arm.y,75*a.s,side===1?'#ffc695':'#71bbdf',.33);
    segment(c,v,side*3.1,z-2,12,.27,side===1?'#eec18b28':'#77ccdd27');
   }
  }
 }
 if(m.route.route==='STARTING GRID') {
  for(let i=0;i<12;i++)segment(c,v,(i-5.5)*.61,21,1.45,.26,i%2?'#132434':'#bcd5d8');
  for(const lane of [-1.55,1.55]) {
   segment(c,v,lane-0.78,13,9,.025,'#91d7db81');
   segment(c,v,lane+0.78,13,9,.025,'#91d7db81');
  }
 }
 if(m.route.traffic) for(let i=0;i<4;i++) {
  const z=26+((i*20+d*.35)%100),p=projectRoad(v,(i%2?1:-1)*3,z),s=p.s;
  path(c,[[p.x-53*s,p.y],[p.x-45*s,p.y-35*s],[p.x+34*s,p.y-39*s],[p.x+52*s,p.y]],'#263949');
  box(c,p.x-40*s,p.y-13*s,16*s,5*s,'#f36f7a');
  box(c,p.x+24*s,p.y-13*s,16*s,5*s,'#f36f7a');
 }
 if(m.route.speed>13) {
  const streaks=m.quality==='low'?10:20;
  for(let i=0;i<streaks;i++) {
   const z=14+((i*31+motion*.95)%114+114)%114;
   const lane=(i%2?1:-1)*(3.3+random(i)*1.6);
   const a=projectRoad(v,lane,z),b=projectRoad(v,lane,z+8+m.route.speed*.31);
   path(c,[[a.x,a.y],[b.x,b.y]],i%3?'#7ac9d343':'#e3b27955',Math.max(.7,2.2*a.s));
  }
 }
}

function building(c,x,base,w,h,seed,far) {
 const cap=14+random(seed+19)*30,roof=base-h;
 const dark=far?'#223346':'#1a3041',lit=far?'#2a4050':'#2f4d60';
 path(c,[[x,base],[x,roof+cap],[x+w*.2,roof],[x+w*.75,roof],[x+w,roof+cap*.6],[x+w,base]],dark);
 path(c,[[x+w*.72,roof],[x+w,roof+cap*.6],[x+w,base],[x+w*.72,base]],lit);
 if(seed%5===0) {
  path(c,[[x+w*.46,roof],[x+w*.46,roof-25]],'#6b8e9d',1.2);
  oval(c,x+w*.46,roof-25,2,2,'#f8a17b');
 }
 for(let yy=roof+cap+12,j=0;yy<base-4;yy+=far?13:17,j++){
  for(let xx=x+6,k=0;xx<x+w-8;xx+=far?8:11,k++) {
   const n=random(seed*71+j*37+k*13);
   if(n>.45) box(c,xx,yy,far?3:5,far?2:3,n>.88?'#e8b47b':n>.61?'#648d9c':'#3f6575');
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
   const h=35+random(seed+8)*(layer===2?300:layer===1?172:108);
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
 const c=renderer.c,v=m.view,d=m.route.distance*v.direction;
 const bands=skylineCache(renderer,m.sunrise>.25);
 for(let i=0;i<bands.length;i++){
  const img=bands[i],speed=[.04,.17,.46][i],x=((d*speed-v.bend*70*i)%img.width+img.width)%img.width;
  c.globalAlpha=[.48,.66,.79][i];
  c.drawImage(img,-x-100,v.horizon-430+i*35,2400,490);
  c.drawImage(img,2300-x,v.horizon-430+i*35,2400,490);
 }
 c.globalAlpha=1;
 // The modular facades advance at foreground speed instead of filling every depth band.
 const spacing=510,travel=d*.37+v.bend*135;
 const phase=Math.floor(travel/spacing);
 for(let i=phase-1;i<phase+5;i++) {
  const x=i*spacing-travel,seed=i+179;
  if(Math.abs(x-v.center)<320)continue;
  const asset=Math.floor(random(seed*47)*8);
  const ground=v.horizon+167;
  renderer.light(x,ground-115,155,asset%3===0?'#ffae78':'#6abddb',.19);
  renderer.atlas('city',asset,x,ground,410+random(seed*17)*245,.85);
 }
 if(!m.ending){
  const high=m.route.route==='ELEVATED DUEL BRANCH';
  const x=high?1350:270;
  path(c,[[x-145,v.horizon+45],[x+170,v.horizon-17],[x+385,v.horizon-51]],'#182735',18);
  path(c,[[x-145,v.horizon+37],[x+170,v.horizon-25],[x+385,v.horizon-59]],'#77c9d3',2);
  for(const xx of [x-112,x+152,x+336])box(c,xx,v.horizon-18,8,130,'#253845');
 }
}

export function drawAtmosphere(renderer,m) {
 const c=renderer.c,u=m.sunrise;
 const night=gradient(c,0,H,[[0,'#081120'],[.24,'#16283e'],[.50,'#42616d'],[1,'#132e3d']]);
 box(c,0,0,W,H,night);
 if(u>0){
  c.globalAlpha=u;box(c,0,0,W,H,gradient(c,0,H,[[0,'#3a4665'],[.24,'#b1818f'],[.48,'#ffc596'],[1,'#705b6c']]));c.globalAlpha=1;
 }
 const x=m.ending?1130:1170,y=m.ending?378:147;
 renderer.light(x,y,m.ending?230:125,m.ending?'#ffb783':'#a8d7ed',m.ending?.62*u:.27);
 oval(c,x,y,m.ending?43:28,m.ending?43:28,m.ending?'#ffdeb1':'#d1e3ec');
 c.globalAlpha=(1-u)*.6;
 for(let i=0;i<36;i++)box(c,random(i+14)*W,random(i+51)*280,1+random(i)*1.1,1.3,'#c9e3ed');
 c.globalAlpha=1;
}

function aerialCache(renderer){
 if(!renderer.aerialCity){
  const image=renderer.makeSurface(2300,1280),p=image.getContext('2d');
  box(p,0,0,2300,1280,'#0c1d2c');
  const iso=(x,y)=>[1050+x*1.32-y*.68,220+x*.32+y*.53];
  const quad=(x,y,w,h)=>[iso(x,y),iso(x+w,y),iso(x+w,y+h),iso(x,y+h)];
  path(p,[[15,785],[905,525],[1700,768],[2280,375],[2300,621],[1705,950],[993,747],[0,1001]],'#183f52');
  for(let j=-4;j<18;j++)for(let i=-10;i<17;i++){
   const x=i*100,y=j*100,n=i*79+j*43;
   if(random(n)<.14)continue;
   path(p,quad(x,y,90,89),'#243647');
   for(let k=0;k<3;k++){
    const w=17+random(n+k)*21,h=24+random(n-k*7)*24,b=quad(x+k*28+3,y+12+random(n*k+9)*24,w,h);
    const z=9+random(n+k*79)**2*(140+((i+10)%4)*12);
    const top=b.map(([xx,yy])=>[xx,yy-z]);
    path(p,[top[1],top[2],b[2],b[1]],'#273f50');
    path(p,[top[2],top[3],b[3],b[2]],'#152939');
    path(p,top,z>69?(i%3?'#597689':'#466072'):(j%4?'#344d60':'#274858'));
    if(z>52&&random(n+7)>.65){
     path(p,[top[1],top[2]],n%3?'#80d8f6':'#ffc895',1.8);
     box(p,top[1][0]-1,top[1][1]-4,2.3,2.3,'#f0c498');
    }
    for(let level=7;level<z-2;level+=9){
     const a=top[1],edge=top[2];
     for(let u=.14;u<.95;u+=.24)box(p,mix(a[0],edge[0],u),mix(a[1],edge[1],u)+level,2.8,1.7,random(n+level+Math.round(u*100))>.65?'#8acbd8':'#ca9b65');
    }
   }
  }
  const route=[[0,907],[529,753],[830,735],[1100,670],[1380,681],[1690,594],[2070,423],[2300,410]];
  path(p,route,'#0a121c',27);
  path(p,route,'#607d8c',12);
  path(p,route,'#a6e5ee',2);
  for(let i=1;i<route.length;i++){
   const [x,y]=route[i],old=route[i-1];
   for(let q=.08;q<1;q+=.12){
    const xx=mix(old[0],x,q),yy=mix(old[1],y,q);
    oval(p,xx,yy-4,2.3,1.6,i%2?'#f8b988':'#9ef5fc');
   }
  }
  renderer.aerialCity=image;
 }
 return renderer.aerialCity;
}

export function mapView(renderer,m) {
 const c=renderer.c,t=m.t,dive=smooth(5,22,t);
 const image=aerialCache(renderer);
 const scale=mix(.78,3.05,dive),targetX=mix(1150,1380,dive),targetY=mix(670,681,dive);
 c.save();c.translate(800,420);c.scale(scale,scale);
 c.drawImage(image,-targetX,-targetY);
 oval(c,1380-targetX,681-targetY,17+Math.sin(t*2)*4,10,'#bde8f5',1.4);
 c.restore();
 const scan=150+(t*55)%720;
 box(c,0,scan,W,1,'#a5e5ff44');
 const titleAlpha=1-smooth(14,20,t);
 c.globalAlpha=titleAlpha;
 box(c,74,96,5,96,'#9deafd');
 label(c,'NEO-TOKYO',99,119,55,'#f2faff','left',800);
 label(c,'ELEVATED DUEL NETWORK',101,179,18,'#9cbdc9');
 c.globalAlpha=1;
}
