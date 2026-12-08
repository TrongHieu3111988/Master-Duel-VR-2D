import {W,H,path,label} from './canvas-art.mjs';
import {goldenView} from './golden-space.mjs';
import {goldenRiderGeometry} from './golden-art.mjs';
import {projectRider} from './race-space.mjs';

export const rect=(x,y,w,h)=>({x,y,w,h});
export const right=r=>r.x+r.w;
export const bottom=r=>r.y+r.h;
export const area=r=>r.w*r.h;
export const overlap=(a,b)=>Math.max(0,Math.min(right(a),right(b))-Math.max(a.x,b.x))*
 Math.max(0,Math.min(bottom(a),bottom(b))-Math.max(a.y,b.y));
export const pad=(r,x,y=x)=>rect(r.x-x,r.y-y,r.w+2*x,r.h+2*y);
const union=(a,b)=>rect(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(right(a),right(b))-Math.min(a.x,b.x),
 Math.max(bottom(a),bottom(b))-Math.min(a.y,b.y));
export const frame=rect(0,0,1,1);
export const center=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
export const framePoint=(x,y)=>({x:x*W,y:y*H});
const normalized=(x,y,w,h)=>rect(x/W,y/H,w/W,h/H);
const ui={
 a:{left:rect(.0078,.1295,.176,.5905),history:rect(.8147,.1295,.1775,.54),
  yukira:rect(.0042,.008,.225,.095),agoni:rect(.7845,.008,.21,.095),turn:rect(.3755,.008,.249,.0815),windshield:rect(0,.708,1,.292)},
 b:{left:rect(.0078,.1725,.191,.56),history:rect(.8117,.1725,.1805,.56),
  yukira:rect(.0103,.012,.235,.108),agoni:rect(.7495,.012,.2435,.108),turn:rect(.3865,.002,.227,.1165),windshield:rect(0,.727,1,.273)}
};
for(const config of Object.values(ui)){
 config.captions=rect(.235,.127,.53,.043);
 config.essential=[config.yukira,config.agoni,config.turn,config.windshield,config.captions];
}

function riderSafe(renderer,model,owner){
 const g=goldenRiderGeometry(renderer,model,owner,projectRider(model,owner));
 const {left,top,width,height,sprite,key}=g;
 const scale=height/sprite.height,base=normalized(left,top,width,height);
 const poses=['idle','prep','gesture','accel','chant','bank-left','bank-right',...(owner==='a'?['reaction']:[])]
  .map(p=>{
   const asset=key+'-'+p;
   return {img:renderer.reg.image(asset),box:renderer.reg.metadata.get(asset)?.rect,pose:p};
  }).filter(({box})=>box);
 const envelope=poses.reduce((bounds,{box:[x,y,w,h]})=>union(bounds,normalized(left+x*scale,top+y*scale,w*scale,h*scale)),base);
 const bounds=pad(envelope,.010,.013);
 const bike={img:sprite,box:[0,0,sprite.width,sprite.height],pose:'bike'};
 const variants=[bike,...poses.filter(({img})=>img)].map(({img,box,pose})=>{
  const [x,y,w,h]=box,sw=Math.ceil(w/5),sh=Math.ceil(h/5);
  const c=renderer.makeSurface(sw,sh).getContext('2d',{willReadFrequently:true});
  c.drawImage(img,0,0,sw,sh);
  return {data:c.getImageData(0,0,sw,sh).data,sw,sh,x,y,w,h,pose};
 });
 // The non-overlapping bands preserve the visible outline and room for
 // casting hands and hair. The enclosing rectangle reserves the card lane.
 function bands(samples){
  const sections=[],count=12;
  for(let step=0;step<count;step++){
   const y0=bounds.y+bounds.h*step/count,y1=bounds.y+bounds.h*(step+1)/count;
   let x0=1,x1=0;
   for(const item of samples){
    const {data,sw,sh,x,y,w,h}=item;
    for(let j=0;j<sh;j++){
     const py=(top+(y+j*h/sh)*scale)/H;
     if(py<y0-.013||py>y1+.013)continue;
     for(let i=0;i<sw;i++){
      if(data[(j*sw+i)*4+3]<58)continue;
      const px=(left+(x+i*w/sw)*scale)/W;
      x0=Math.min(x0,px);x1=Math.max(x1,px);
     }
    }
   }
   if(x1>x0)sections.push(rect(x0-.010,y0,x1-x0+.020,y1-y0));
  }
  return sections;
 }
 return {bounds,sections:bands(variants),idle:bands(variants.filter(v=>v.pose==='bike'||v.pose==='idle'))};
}

function revealCandidates(config,riders){
 const safe=rect(right(config.left)+.012,.181,config.history.x-right(config.left)-.024,config.windshield.y-.188);
 const blocked=[...Object.values(riders),...config.essential].map(r=>pad(r,.005));
 const [one,two]=Object.values(riders).sort((a,b)=>a.x-b.x);
 const preferredX=(right(one)+two.x)/2;
 const spots=new Set([preferredX]);
 for(let i=0;i<=72;i++)spots.add(safe.x+safe.w*i/72);
 const available=[];
 for(const h of [.255,.236,.212,.194,.176,.155]){
  // Card frames have a 59:86 ratio, projected into the 16:9 stage.
  const w=h*59/86*H/W;
  for(const x of spots)for(const y of [.435,.502,.365,.302,.240,.550,.606]){
   const r=rect(x-w/2,y-h/2,w,h);
   if(overlap(safe,r)<area(r)-.000001||blocked.some(b=>overlap(r,b)>1e-7))continue;
   available.push({rect:r,priority:Math.abs(x-preferredX)*2.8+Math.abs(y-.42)*.85+(1-h/.255)*.23});
  }
 }
 return available.sort((a,b)=>a.priority-b.priority).map(s=>s.rect);
}

export function createComposition(renderer,foregroundScale){
 return Object.fromEntries(['a','b'].map(view=>{
  const m={golden:view,view:goldenView(view),foregroundScale};
  const geometry=Object.fromEntries(['y','a'].map(owner=>[owner,riderSafe(renderer,m,owner)]));
  const riders=Object.fromEntries(Object.entries(geometry).map(([owner,g])=>[owner,g.bounds]));
  const hull=Object.values(geometry).flatMap(g=>g.sections);
  const idleHull=Object.values(geometry).flatMap(g=>g.idle);
  const candidates=revealCandidates(ui[view],riders);
  if(!candidates.length)throw new Error('No safe Card Reveal zone for Camera '+view.toUpperCase());
  return [view,{...ui[view],riders,hull,idleHull,candidates,reveal:candidates[0]}];
 }));
}

export function fitCard(slot,aspect){
 const w=Math.min(slot.w,slot.h*aspect*H/W),h=w/aspect*W/H;
 const {x,y}=center(slot);
 return rect(x-w*.5,y-h*.5,w,h);
}

export function applyComposition(stage,config){
 for(const [name,key] of [['left','left'],['history','history'],['captions','captions'],['windshield','windshield'],
  ['yukira','yukira'],['agoni','agoni'],['turn','turn']]){
  const r=config[key];
  for(const [part,value] of Object.entries(r))stage.style.setProperty('--'+name+'-'+part,String(value*100)+'%');
 }
}

export function drawCompositionGuides(c,m){
 const s=m.composition;
 const boxes=[
  ['YUKIRA SAFE',s.riders.y,'#64f5ff'],['AGONI SAFE',s.riders.a,'#ea99ff'],
  ['LEFT PANEL',s.left,'#81ead3'],['HISTORY',s.history,'#81ead3'],
  ['REVEAL',m.revealRect??s.reveal,'#ffd15f'],
  ...m.formation.map(piece=>[piece.kind==='status'?'DRAW STATUS':piece.card.name,piece.bounds,'#baff8e'])
 ];
 c.save();c.setLineDash([9,6]);
 for(const [name,r,color] of boxes){
  c.strokeStyle=color;c.lineWidth=2;
  c.strokeRect(r.x*W,r.y*H,r.w*W,r.h*H);
  if(!m.workshop||color!=='#baff8e')label(c,name,r.x*W+4,Math.max(20,r.y*H-11),14,color);
 }
 c.setLineDash([]);
 if(m.presentation.reveal?.art){
  const {x,y}=center(m.presentation.reveal.art);
  path(c,[[x*W-9,y*H],[x*W+9,y*H]],'#ffe483',2);
  path(c,[[x*W,y*H-9],[x*W,y*H+9]],'#ffe483',2);
 }
 c.restore();
}
