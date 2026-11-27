import {W,H,path,random} from './canvas-art.mjs';
import {goldenCameras} from './golden-space.mjs';
import {clamp,routeAt,smooth} from './timeline.mjs';

const geometry={
 a:{direction:-1,vx:.778,vy:.379,straight:-.28,bend:-.19,span:.30,
  overhead:[[.21,.141],[.43,.171],[.61,.310],[.75,.359],[.83,.304],[1,.099]],
  rails:[[.026,.391,.37,.389,.642,.380],[.997,.556,.870,.463,.827,.399]]},
 b:{direction:1,vx:.437,vy:.391,straight:-.051,bend:.196,span:.37,
  overhead:[[.284,.350],[.436,.256],[.590,.165],[.758,.092],[.998,.013]],
  rails:[[.014,.466,.256,.416,.416,.396],[.981,.475,.66,.422,.49,.399]]}
};
const laneColors={'-1':'#e0ecff','0':'#e8f5ff','1':'#eef1ff'};
const reflections=['#70e8ff','#ed5dfa','#805cfa','#fbb769','#4f94ff'];
const near=8,far=180;

export function buildTravelClock(episode,last){
 const dt=.125,values=new Float64Array(Math.ceil(last/dt)+2);
 let speed=routeAt(episode,0).speed;
 for(let i=1;i<values.length;i++){
  const next=routeAt(episode,i*dt).speed;
  values[i]=values[i-1]+(speed+next)*dt/2;
  speed=next;
 }
 return t=>{
  const n=clamp(t/dt,0,values.length-2),i=Math.floor(n);
  return values[i]+(values[i+1]-values[i])*(n-i);
 };
}

export function roadDirection(camera){return geometry[camera].direction;}

export function roadProjection(camera,z,lane,bend=0){
 const g=geometry[camera],u=near/Math.max(near*.74,z);
 const center=g.vx+g.straight*u+(g.bend+bend*.036)*u*u;
 return {x:(center+lane*g.span*u)*W,y:(g.vy+(1-g.vy)*u)*H,p:u};
}

function section(c,view){
 c.beginPath();
 goldenCameras[view].roadMask.forEach(([x,y],i)=>i?c.lineTo(x*W,y*H):c.moveTo(x*W,y*H));
 c.closePath();c.clip();
}
function track(m,spacing,z0,z1,draw){
 const d=m.travel*roadDirection(m.golden),first=Math.ceil((d+z0)/spacing),last=Math.floor((d+z1)/spacing);
 for(let id=last;id>=first;id--)draw(id,id*spacing-d);
}

function paintMark(c,m,lane,z,length,width,color){
 if(z<near*.88)return;
 const points=[[lane-width,z],[lane+width,z],[lane+width,z+length],[lane-width,z+length]]
  .map(([x,depth])=>roadProjection(m.golden,depth,x,m.route.curve))
  .map(({x,y})=>[x,y]);
 path(c,points,color);
}
function roadSurface(renderer,m){
 const c=renderer.c,view=m.golden,speed=clamp(m.route.speed/42),forwards=geometry[view].direction;
 c.save();section(c,view);
 track(m,10,near*.88,far,(id,z)=>{
  const taper=clamp((far-z)/54);
  c.globalAlpha=taper*.91;
  for(const lane of (view==='a'?[-1,0,1]:[0])){
   paintMark(c,m,lane,z,4.15,.025,laneColors[lane]);
  }
 });
 c.globalCompositeOperation='screen';
 track(m,1.65,near*.88,far-15,(id,z)=>{
  const n=random(id*327+725),lateral=(random(id*41+91)-.50)*3.79;
  const p=roadProjection(view,z,lateral,m.route.curve);
  const q=roadProjection(view,z+forwards*(.18+n*1.23)*(1+speed*.82),lateral,m.route.curve);
  c.globalAlpha=.11+.29*n*speed;
  path(c,[[p.x,p.y],[q.x,q.y]],reflections[Math.floor(n*reflections.length)],Math.max(.5,p.p*(1.1+n*4.6)));
 });
 // Texture grain in world cells, independently of the fixed albedo plate.
 c.globalCompositeOperation='source-over';
 track(m,.89,near*.88,119,(id,z)=>{
  const k=random(id*194+47),lat=(random(id*611+89)-.46)*3.7;
  const p=roadProjection(view,z,lat,m.route.curve);
  const q=roadProjection(view,z+.07+k*.64,lat,m.route.curve);
  c.globalAlpha=.13+.13*k;
  path(c,[[p.x,p.y],[q.x,q.y]],id%3===0?'#697cab':'#081523',.6+3.6*p.p);
 });
 c.globalCompositeOperation='screen';
 track(m,4.75,near*.88,136,(id,z)=>{
  const n=random(id*97+181),lane=(n-.44)*3.05,p=roadProjection(view,z,lane,m.route.curve);
  const q=roadProjection(view,z+1.2+speed*3.7,lane,m.route.curve);
  c.globalAlpha=.16*p.p;
  path(c,[[p.x,p.y],[q.x,q.y]],reflections[id%5<0?5+id%5:id%5],3.4+10.8*p.p);
 });
 c.restore();
}

function quad(t,x0,y0,x1,y1,x2,y2){
 const u=1-t;
 return {x:W*(u*u*x0+2*u*t*x1+t*t*x2),y:H*(u*u*y0+2*u*t*y1+t*t*y2)};
}
function infrastructure(renderer,m){
 const c=renderer.c,g=geometry[m.golden],speed=clamp(m.route.speed/42);
 c.save();c.globalCompositeOperation='screen';
 for(const [r,rail] of g.rails.entries()){
  track(m,6.35,near,141,(id,z)=>{
   const u=near/z,p=quad(1-u,...rail);
   const q=quad(1-near/(z+.36+speed*1.7),...rail);
   const color=r===0?'#56dfff':'#e864ff';
   const depthAlpha=smooth(0,.26,u);
   c.globalAlpha=depthAlpha*(.15+speed*.35);
   path(c,[[p.x,p.y],[q.x,q.y]],color,2+8*u);
   renderer.light(p.x,p.y,10+27*u,color,.27);
   if(u>.43)path(c,[[p.x,p.y+2],[p.x,p.y+2+13*u]],'#f1f4fa',1.4+u*3.4);
  });
 }
 const points=g.overhead;
 track(m,11,16,193,(id,z)=>{
  const n=clamp((185-z)/175,0,.9999)*(points.length-1),i=Math.floor(n),r=n-i;
  const [x,y]=points[i],[a,b]=points[i+1];
  const px=(x+(a-x)*r)*W,py=(y+(b-y)*r)*H;
  c.globalAlpha=(.13+speed*.58)*(1-z/210);
  renderer.light(px,py,8+215/z,id%3===0?'#f7c065':'#6aefff',.58);
 });
 for(let i=0;i<11;i++){
  const u=random(i*729+16),v=random(i*135+4);
  const x=(.1+u*.83)*W,y=(.051+v*.29)*H;
  const glow=(1+Math.sin(m.travel/(286+i*29)+i))*speed;
  c.globalAlpha=.24;
  renderer.light(x,y,34+v*99,i%3===0?'#bd4eff':'#5789ff',glow*.17);
 }
 c.restore();
}

function depthPlates(renderer,m){
 const c=renderer.c,view=m.golden,direction=roadDirection(view);
 const vanishing=geometry[view].vx*W;
 c.save();
 for(const layer of m.cityLayers?.[view]??[]){
  const image=renderer.reg.image(layer.key);
  if(!image)continue;
  const [x,y,w,h]=layer.rect;
  // The plate anchors preserve the camera framing. Their drift falls off
  // with depth and reverses on the opposite side of the formation.
  const phase=m.travel/(223+layer.depth*.075);
  const factor=1+direction*Math.sin(phase)*.245/layer.depth;
  const drift=(m.route.curve*.177+Math.sin(phase+.32)*.11)*W/layer.depth;
  const dx=vanishing+(x*W-vanishing)*factor+direction*drift;
  c.globalAlpha=.88;
  c.drawImage(image,dx,y*H,w*W*factor,h*H);
 }
 c.restore();
}

export function drawRacingEnvironment(renderer,m){
 const c=renderer.c,base=renderer.reg.image('road-bed-'+m.golden);
 c.drawImage(base,0,0,W,H);
 depthPlates(renderer,m);
 roadSurface(renderer,m);
 infrastructure(renderer,m);
}
