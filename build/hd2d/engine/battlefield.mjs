import {W,H,label,oval} from './canvas-art.mjs';
import {frame,overlap} from './duel-composition.mjs';
import {projectedPiece} from './duel-formation.mjs';
import {smooth} from './timeline.mjs';

// Manually registered mattes of the matching printed artwork, in 300 px crop coordinates.
const mattes={
 21904:'M7 0 L19 4 55 54 58 47 72 48 82 41 98 27 116 42 Q122 44 125 34 Q143 0 173 4 Q200 4 206 28 L204 39 Q216 54 204 75 L198 93 217 103 Q240 94 255 108 L271 128 278 96 Q283 80 293 87 L297 103 283 127 288 138 274 149 268 181 258 184 259 167 266 143 260 141 Q246 166 216 160 L200 159 193 181 189 198 208 193 212 209 Q215 260 176 300 L90 300 Q74 280 79 248 L92 219 101 214 99 180 Q88 164 104 149 L68 127 Q40 122 40 88 L21 89 16 81 37 70 Z M90 139 Q67 148 62 171 Q57 187 80 190 L99 178 102 164 88 158 56 145 54 151 69 171 53 193 47 196 46 181 52 164 47 152 49 145 76 147 Z',
 22310:'M0 75 L53 0 61 0 61 28 42 54 55 64 73 32 99 40 103 65 121 77 131 48 151 54 157 66 169 58 187 61 195 52 203 62 202 69 208 83 220 86 217 64 203 53 237 34 251 54 258 45 221 12 216 0 232 0 300 75 300 108 279 147 291 206 283 209 228 153 228 169 236 196 226 202 209 192 205 203 202 228 207 240 173 211 167 208 160 232 180 279 182 300 167 300 136 237 127 254 117 237 114 217 127 213 124 191 111 171 112 151 106 164 116 186 111 200 94 191 76 248 64 251 50 194 6 222 0 211 18 133 0 154 Z M60 84 L73 71 69 109 54 127 51 105 Z M224 103 L238 111 252 144 239 137 Z'
};

export function createBattlefield(renderer,manifest){
 const roster=manifest.cards.map(entry=>({...entry,card:renderer.reg.resolve(entry.cid),owner:'y',kind:'monster',key:'fixture:y:'+entry.cid}));
 for(const item of roster.filter(entry=>entry.provisional)){
  const front=renderer.reg.front(item.cid);
  if(!front)throw Error('Workshop card art unavailable '+item.cid);
  const sprite=renderer.makeSurface(300,300),ctx=sprite.getContext('2d');
  ctx.clip(new Path2D(mattes[item.cid]),'evenodd');
  ctx.drawImage(front,front.width*.117,front.height*.188,front.width*.766,front.height*.507,0,0,300,300);
  renderer.reg.images.set('holo:'+item.cid,sprite);
 }
 const move=manifest.reflow;
 const sample=m=>roster.map(item=>{
  const phase=item.cid===move.cid?smooth(move.from,move.arrive,m.t)*(1-smooth(move.release,move.recover,m.t)):0;
  const slot=item.slot.map((v,j)=>v+move.offset[j]*phase);
  return {...projectedPiece(renderer,m,item,slot),animation:phase>0&&phase<1?'reflow':'field'};
 });
 return {roster,sample};
}

export const fixtureTrack=Object.freeze({
 id:'workshop-activation',owner:'y',cid:22159,kind:'spell',select:114.1,at:115,revealAt:115.29,
 manifestAt:116.95,end:118.13,poseEnd:117.54,cutEnd:117.85
});

const hit=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
function alphaPicker(renderer,card){
 renderer.alphaPickers??=new Map();
 if(renderer.alphaPickers.has(card.id))return renderer.alphaPickers.get(card.id);
 const image=renderer.reg.hologram(card.id);
 if(!image)return ()=>false;
 const s=58,canvas=renderer.makeSurface(s,s),ctx=canvas.getContext('2d',{willReadFrequently:true});
 const b=card.alphaBounds??[0,0,image.width,image.height];
 ctx.drawImage(image,b[0],b[1],b[2]-b[0],b[3]-b[1],0,0,s,s);
 const data=ctx.getImageData(0,0,s,s).data;
 const pick=(u,v)=>u>=0&&u<1&&v>=0&&v<1&&data[(Math.floor(v*s)*s+Math.floor(u*s))*4+3]>72;
 renderer.alphaPickers.set(card.id,pick);
 return pick;
}
function silhouette(renderer,p,x,y){
 const b=p.bounds;
 return hit(b,x,y)&&alphaPicker(renderer,p.card)((x-b.x)/b.w,(y-b.y)/b.h);
}

export function pickHologram(renderer,m,x,y){
 if([...(m.workshop?m.composition.idleHull:m.composition.hull),...m.composition.essential].some(r=>hit(r,x,y)))return null;
 if(m.presentation.reveal&&hit(m.presentation.reveal.face,x,y))return null;
 return m.formation.filter(p=>p.kind==='monster'&&silhouette(renderer,p,x,y)).sort((a,b)=>a.depth-b.depth)[0]?.card.id??null;
}

export function measureBattlefield(renderer,m,panels={},resolution=46){
 const solids=m.composition.idleHull,essential=m.composition.essential;
 const optional=[...(panels.info?[m.composition.left]:[]),...(panels.history?[m.composition.history]:[])];
 return m.formation.map(piece=>{
  const b=piece.bounds,opaque=alphaPicker(renderer,piece.card);
  const nearer=m.formation.filter(other=>other!==piece&&other.depth<piece.depth&&overlap(b,other.bounds)>0);
  let samples=0,offscreen=0,riders=0,monsters=0,ui=0,baseUi=0;
  for(let i=0;i<resolution;i++)for(let j=0;j<resolution;j++){
   const u=(i+.5)/resolution,v=(j+.5)/resolution;
   if(!opaque(u,v))continue;
   samples++;
   const x=b.x+u*b.w,y=b.y+v*b.h;
   if(!hit(frame,x,y))offscreen++;
   else if(solids.some(r=>hit(r,x,y)))riders++;
   else if(essential.some(r=>hit(r,x,y)))baseUi++;
   else if(nearer.some(other=>silhouette(renderer,other,x,y)))monsters++;
   else if(optional.some(r=>hit(r,x,y)))ui++;
  }
  const ratio=n=>+(n/Math.max(1,samples)).toFixed(3);
  return {cid:piece.card.id,name:piece.card.name,provisional:!!piece.provisional,slot:piece.slot,
   px:Math.round(piece.height),projectedAlphaArea:Math.round(b.w*W*b.h*H*samples/(resolution*resolution)),
   visible:samples?ratio(samples-offscreen-riders-monsters-ui-baseUi):0,
   monsters:ratio(monsters),riders:ratio(riders),optionalUI:ratio(ui),essentialUI:ratio(baseUi),offscreen:ratio(offscreen)};
 });
}

export function labelBattlefield(c,m){
 const markers=[];
 for(const [i,{bounds:b}] of m.formation.entries()){
  const x=Math.max(18,Math.min(W-18,(b.x+b.w*(i===1?.53:.48))*W));
  let y=Math.max(165,(b.y+b.h*(i===1?.40:.30))*H);
  while(markers.some(p=>Math.hypot(p.x-x,p.y-y)<34))y+=34;
  markers.push({x,y});
  oval(c,x,y,13,13,'#072335');
  oval(c,x,y,13,13,'#b5fcff',1.7);
  label(c,String(i+1),x,y+2,15,'#efffff','center');
 }
}

// Offline QA compares candidate world slots without moving the runtime scene.
export function refineBattlefield(renderer,models){
 const initial=models[0].formation.map(p=>p.slot.slice());
 function score(slots,resolution){
  const evaluations=models.map(m=>{
   const formation=m.formation.map((p,i)=>projectedPiece(renderer,m,p,slots[i]));
   if(formation.some((p,i)=>p.height<(i<2?158:52)||!p.pos.visible||p.depth<2.55))return null;
   return measureBattlefield(renderer,{...m,formation},{},resolution);
  });
  if(evaluations.some(e=>!e))return -100;
  return evaluations.flatMap(e=>e).reduce((v,p,i)=>{
   const boss=i%6<2;
   const target=boss?.84:.90;
   return v-Math.max(0,target-p.visible)**2*(boss?8:6)+p.visible*.07
    -(boss?Math.max(0,204-p.px)/204*.09:0);
  },0)-slots.reduce((v,p,i)=>v+Math.hypot(p[0]-initial[i][0],p[1]-initial[i][1])*.0004,0);
 }
 let slots=initial.map(p=>p.slice()),best=score(slots,20);
 for(const index of [1,0,4,5,1,0]){
  const base=slots[index].slice(),options=[];
  for(let lateral=-7;lateral<=7;lateral+=.8)for(let along=-7;along<=7;along+=.75)for(let lift=-1.8;lift<=2.25;lift+=.42){
   const candidate=[Math.round((base[0]+lateral)*100)/100,Math.round((base[1]+along)*100)/100,Math.max(.15,Math.round((base[2]+lift)*100)/100)];
   const sample=slots.slice();sample[index]=candidate;
   options.push({candidate,score:score(sample,10)});
  }
  for(const {candidate} of options.sort((a,b)=>b.score-a.score).slice(0,28)){
   const sample=slots.slice();sample[index]=candidate;
   const rating=score(sample,20);
   if(rating>best){best=rating;slots=sample;}
  }
 }
 return {slots,score:score(slots,46),initial:score(initial,46),views:models.map(m=>measureBattlefield(renderer,{...m,
  formation:m.formation.map((p,i)=>projectedPiece(renderer,m,p,slots[i]))}))};
}
