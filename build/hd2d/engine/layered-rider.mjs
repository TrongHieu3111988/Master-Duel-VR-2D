import {ridingPerformance} from './character-performance.mjs';
import {smooth} from './timeline.mjs';
import {createPoseSurface} from './pose-surface.mjs';

export const idlePeriod=4;
const rigs={
 'a-y':{headEnd:225,hair:[459,808],seat:[540,401],feet:[[638,596]],knee:[581,441],
  leg:[[544,376],[587,383],[612,423],[640,510],[635,553],[614,552],[585,490],[558,457]]},
 'b-y':{headEnd:216,hair:[1,340],seat:[381,346],feet:[[494,586]],knee:[501,406],
  leg:[[363,303],[429,303],[472,327],[521,372],[527,419],[508,482],[496,531],[472,517],[485,445],[475,410],[425,382],[370,371]]},
 'a-a':{headEnd:188,hair:[282,510],seat:[537,423],feet:[[489,704]],knee:[545,469],
  leg:[[529,413],[579,402],[601,428],[586,492],[555,569],[527,636],[507,626],[520,538],[524,487]]},
 'b-a':{headEnd:159,hair:[264,487],seat:[335,375],feet:[[192,585]],knee:[265,411],
  leg:[[275,356],[341,351],[373,375],[325,417],[284,456],[243,530],[211,556],[189,544],[213,489],[237,428]]}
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
 const {seat,feet,knee}=rigs[key];
 return {seat,pelvis:[seat[0],seat[1]-23],feet,knee,attachment:'Seat and foot contacts on registered vehicle plate'};
}

const legShader=`
 uniform vec2 size, hip, knee, hipBias, kneeBias;
 vec2 pose(vec2 uv){
  vec2 p=uv*size;
  float weight=1.-smoothstep(5.,55.,distance(p,knee));
  float load=1.-smoothstep(4.,60.,distance(p,hip));
  vec2 edge=min(p,size-p);
  float lock=smoothstep(1.,16.,min(edge.x,edge.y));
  return uv-(weight*kneeBias+load*hipBias)*lock/size;
 }
`;

function legPatch(renderer,key,sprite){
 renderer.legPatches??=new Map();
 if(renderer.legPatches.has(key))return renderer.legPatches.get(key);
 const {leg,knee,seat}=rigs[key];
 const x=Math.min(...leg.map(a=>a[0]))-16,y=Math.min(...leg.map(a=>a[1]))-16;
 const width=Math.max(...leg.map(a=>a[0]))-x+16,height=Math.max(...leg.map(a=>a[1]))-y+16;
 const plate=renderer.makeSurface(width,height);
 plate.getContext('2d').drawImage(sprite,x,y,width,height,0,0,width,height);
 const patch={x,y,width,height,plate,leg,knee:[knee[0]-x,knee[1]-y],hip:[seat[0]-x,seat[1]-y]};
 renderer.legPatches.set(key,patch);
 return patch;
}

export function drawLockedLayers(renderer,g,drive,reuse=false){
 const c=renderer.c;
 c.drawImage(g.sprite,g.left,g.top,g.width,g.height);
 if(!drive)return;
 if(renderer.riderLegSurface===undefined){
  try{
   renderer.riderLegSurface=createPoseSurface(renderer.makeSurface,224,280,legShader,
    ['size','hip','knee','hipBias','kneeBias'],renderer.poseTextureLimit);
  }catch(error){console.warn('Rider leg pose unavailable:',error.message);renderer.riderLegSurface=null;}
 }
 if(!renderer.riderLegSurface)return;
 const patch=legPatch(renderer,g.key,g.sprite);
 const side=g.key[0]==='a'?1:-1;
 const offsets=[side*drive.hipX,drive.hipY,side*drive.kneeX,drive.kneeY];
 // Quantize at a half source pixel for the local cloth/knee patch. Feet,
 // pelvis and the original chassis are independently drawn at native precision.
 const precise=reuse?offsets.map(value=>Math.round(value*2)*.5):offsets;
 const key=precise.join(',');
 let cached=null;
 if(reuse){
  patch.cache??=renderer.makeSurface(224,280);
  if(key===patch.poseKey)cached=patch.cache;
 }
 if(!cached){
  const surface=renderer.riderLegSurface.render(patch.plate,[
   [patch.width,patch.height],patch.hip,patch.knee,precise.slice(0,2),precise.slice(2)
  ]);
  if(!surface)return;
  cached=surface;
  if(reuse){
   patch.cache.getContext('2d').globalCompositeOperation='copy';
   patch.cache.getContext('2d').drawImage(surface,0,0);
   patch.poseKey=key;
   cached=patch.cache;
  }
 }
 const k=g.height/g.sprite.height;
 c.save();c.translate(g.left,g.top);c.scale(k,k);
 c.beginPath();patch.leg.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 c.drawImage(cached,patch.x,patch.y,patch.width,patch.height);
 c.restore();
}

const bodyShader=`
 uniform vec2 size, shoulder, grip, shift, chest, chestMotion, headMotion, leftGrip;
 uniform float coordinated;
 uniform float head;
 vec2 pose(vec2 uv){
  vec2 p=uv*size;
  float torso=1.-smoothstep(8.,146.,distance(p,shoulder));
  float locked=smoothstep(17.,74.,distance(p,grip));
  float neck=1.-smoothstep(shoulder.y-65.,shoulder.y-12.,p.y);
  vec2 lean=shift*torso+vec2(shift.x*.22,head)*neck;
  if(coordinated>0.){
   float free=smoothstep(14.,55.,distance(p,leftGrip));
   float join=1.-smoothstep(shoulder.y+45.,size.y-1.,p.y);
   float spread=(1.-smoothstep(20.,180.,distance(p,chest)))*join;
   vec2 body=chestMotion*spread+headMotion*neck;
   lean+=body*free*(1.-torso*.9);
  }
  return uv-lean*locked/size;
 }
`;

export function drawTorsoPose(renderer,image,pose,rig,drive){
 if(renderer.riderTorsoSurface===undefined){
  try{
   renderer.riderTorsoSurface=createPoseSurface(renderer.makeSurface,640,320,bodyShader,
    ['size','shoulder','grip','shift','head','chest','chestMotion','headMotion','leftGrip','coordinated'],renderer.poseTextureLimit);
  }catch(error){
   console.warn('Shoulder pose surface unavailable:',error.message);
   renderer.riderTorsoSurface=null;
  }
 }
 const shoulder=pose?.local[0]??rig.joints[0],k=drive?1:0;
 const direction=(pose?.view??rig.view)==='b'?-1:1;
 const surface=renderer.riderTorsoSurface?.render(image,[
  [image.width,image.height],shoulder,rig.right,pose?.body.shift??[0,0],pose?.body.head??0,
  [(shoulder[0]+rig.right[0])*.5,shoulder[1]+31],
  [direction*(drive?.chestX??0),drive?.chestY??0],
  [direction*((drive?.headX??0)+(drive?.hairX??0)*.35),(drive?.headY??0)+(drive?.hairY??0)*.27],
  rig.joints[2],k
 ]);
 if(!surface)return false;
 renderer.c.drawImage(surface,0,0,image.width,image.height);
 return true;
}

export function drawCoordinatedUpper(renderer,image,key,rig,drive){
 renderer.ridingUpperPlates??=new Map();
 if(!renderer.ridingUpperPlates.has(key)){
  const plate=renderer.makeSurface(image.width,Math.min(435,image.height));
  plate.getContext('2d').drawImage(image,0,0);
  renderer.ridingUpperPlates.set(key,plate);
 }
 return drawTorsoPose(renderer,renderer.ridingUpperPlates.get(key),null,{...rig,view:key[0]},drive);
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
