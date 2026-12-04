import {ridingPerformance} from './character-performance.mjs';
import {smooth} from './timeline.mjs';

export const idlePeriod=4;
const rigs={
 'a-y':{headEnd:225,hair:[459,808],seat:[540,401],feet:[[638,596]],leg:[[500,362],[581,367],[620,415],[674,564],[666,627],[600,635],[575,538],[543,485]]},
 'b-y':{headEnd:216,hair:[1,340],seat:[381,346],feet:[[494,586]],leg:[[306,266],[407,271],[472,318],[553,406],[528,484],[530,625],[474,634],[451,565],[456,467],[383,390],[312,373]]},
 'a-a':{headEnd:188,hair:[282,510],seat:[537,423],feet:[[489,704]],leg:[[515,392],[610,376],[652,427],[607,550],[562,662],[531,736],[477,752],[450,729],[496,626],[528,521]]},
 'b-a':{headEnd:159,hair:[264,487],seat:[335,375],feet:[[192,585]],leg:[[253,337],[324,324],[385,350],[405,395],[322,460],[272,506],[234,578],[179,624],[151,609],[164,554],[211,469]]}
};

export function idleSample(time,key){
 const angle=2*Math.PI*((time%idlePeriod+idlePeriod)%idlePeriod)/idlePeriod+(key.endsWith('a') ? .68 : 0);
 return {
  headX:1.55*Math.sin(angle+.3),headY:-2.65*Math.sin(angle-.2),
  breathe:-1.64*Math.sin(angle),hairX:3.7*Math.sin(angle-.64)+1.05*Math.sin(2*angle+.17),
  hairY:2.35*Math.sin(angle-.42),period:idlePeriod
 };
}

export function anatomy(key){
 const {seat,feet}=rigs[key];
 return {seat,pelvis:[seat[0],seat[1]-23],feet,attachment:'stationary on original V9.5 plate'};
}

function trace(ctx,polygon){
 ctx.beginPath();
 polygon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();
}

function separated(renderer,key,sprite){
 renderer.layeredVehicles??=new Map();
 if(!renderer.layeredVehicles.has(key)){
  const bike=renderer.makeSurface(sprite.width,sprite.height);
  const lower=renderer.makeSurface(sprite.width,sprite.height);
  const b=bike.getContext('2d'),l=lower.getContext('2d');
  // Pixel-aligned binary mask prevents a semitransparent seam when the two
  // locked layers are composited against a moving road.
  const m=renderer.makeSurface(sprite.width,sprite.height);
  const mask=m.getContext('2d',{willReadFrequently:true});
  trace(mask,rigs[key].leg);mask.fill();
  const pixels=mask.getImageData(0,0,m.width,m.height);
  for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>=128?255:0;
  mask.putImageData(pixels,0,0);
  l.drawImage(sprite,0,0);l.globalCompositeOperation='destination-in';l.drawImage(m,0,0);
  b.drawImage(sprite,0,0);b.globalCompositeOperation='destination-out';b.drawImage(m,0,0);
  const combined=renderer.makeSurface(sprite.width,sprite.height);
  const c=combined.getContext('2d');
  c.drawImage(bike,0,0);c.drawImage(lower,0,0);
  renderer.layeredVehicles.set(key,{bike,lower,combined});
 }
 return renderer.layeredVehicles.get(key);
}

export function drawLockedLayers(renderer,g){
 const {combined}=separated(renderer,g.key,g.sprite);
 renderer.c.drawImage(combined,g.left,g.top,g.width,g.height);
}

export function drawLayeredUpper(ctx,image,key,time,amplitude=1,model){
 const rig=rigs[key];
 const m=model?.v10?ridingPerformance(model,key.endsWith('y')?'y':'a'):idleSample(time,key);
 // Keep the deformation above the grips and shoulder seams used by the arm rig.
 const end=rig.headEnd+14;
 const cut=Math.min(end,image.height);
 // Both gloves lie below this deformation field. The lower torso, hip and
 // grips stay in their original native cel coordinates.
 const yShift=y=>(m.headY*(1-smooth(end*.53,end,y))+m.breathe*Math.sin(Math.PI*Math.min(y,end)/end))*amplitude;
 const u=Math.round(rig.hair[0]),v=Math.min(image.width,Math.round(rig.hair[1]));
 for(let y=0;y<cut;y+=12){
  const h=Math.min(12,cut-y);
  const head=(1-smooth(end*.46,end,y))*amplitude;
  const x=m.headX*head,dy=yShift(y),dh=yShift(y+h)-dy;
  const yWind=model?.v10?m.hairY*head:0;
  const [left,mid,right]=[u,v-u,image.width-v];
  // Extend or contract only the outer hair region. Pin its inner edge to
  // the same transformed head to avoid drawing a duplicate silhouette.
  const wind=(m.hairX+yWind*.25)*head,outerLeft=key==='b-y';
  const hairWidth=Math.max(1,mid+(outerLeft?-wind:wind));
  if(left)ctx.drawImage(image,0,y,left,h,x,y+dy,left,h+dh);
  if(mid)ctx.drawImage(image,u,y,mid,h,u+x+(outerLeft?wind:0),y+dy,hairWidth,h+dh);
  if(right)ctx.drawImage(image,v,y,right,h,v+x+(outerLeft?0:wind),y+dy,right,h+dh);
 }
 if(cut<image.height)ctx.drawImage(image,0,cut,image.width,image.height-cut,0,cut,image.width,image.height-cut);
}
