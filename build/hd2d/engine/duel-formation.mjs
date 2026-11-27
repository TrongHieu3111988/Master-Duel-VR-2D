import {W,H} from './canvas-art.mjs';
import {area,overlap,pad,rect,frame,center} from './duel-composition.mjs';
import {goldenView} from './golden-space.mjs';
import {goldenFieldHeight} from './golden-art.mjs';
import {projectRider} from './race-space.mjs';
import {mix,smooth,stateAt} from './timeline.mjs';
import {benchmarkLimit} from './duel-choreography.mjs';

const cameras=['a','b'];
const perView=Object.fromEntries(cameras.map(golden=>[golden,{golden,view:goldenView(golden)}]));
const piecesKey=(kind,owner,cid)=>kind+':'+owner+':'+cid;
const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const meters=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const badge=.82;

export function projectedPiece(renderer,m,piece,slot){
 const pos=projectRider(m,piece.owner,...slot);
 const height=piece.kind==='status'?pos.pixels*badge:piece.kind==='spell'?pos.pixels*.46:piece.kind==='temporary'?pos.pixels*.91:goldenFieldHeight(piece.card,pos);
 const im=renderer.reg.hologram(piece.card.id),b=piece.card.alphaBounds;
 const ratio=piece.kind==='spell'?.69:b?(b[2]-b[0])/(b[3]-b[1]):im?im.width/im.height:.72;
 const w=height*ratio, bounds=rect((pos.x-w*.5)/W,(pos.y-height)/H,w/W,height/H);
 return {...piece,slot,pos,height,bounds,depth:pos.depth,animation:m.t==null?'idle':'field'};
}

function overlapsRiders(box,layout){
 return layout.hull.reduce((n,r)=>n+overlap(box,r),0);
}
export function createFormation(renderer,layouts,choreography){
 const episode=renderer.e,traps=choreography.traps;
 const timeline=new Map(),cache=new Map(),fallbacks=new Map(),reflows=[];
 const spellCue=episode.cues.find(c=>c.cid===22159&&c.kind==='spell');
 const statusCue=episode.events[0];
 const setCue=episode.cues.find(c=>c.cid===22173&&c.kind==='trap');
 const fieldCuts=[
  ...episode.events.map(e=>e.at),...episode.normalEvents.map(e=>e.at),...episode.states.map(e=>e.at),
  episode.ogreAt,spellCue.at+2.5,statusCue.at,
  ...choreography.tracks.map(t=>t.select-.66)
 ].filter(at=>at<=benchmarkLimit);
 const arrivals=choreography.arrivals;
 const atTimes=[...new Set(fieldCuts)].sort((a,b)=>a-b);
 const roster=t=>{
  const s=stateAt(episode,t+.00002);
  const list=s.field.map(f=>({...f,kind:'monster'}));
  if(t>=spellCue.at+2.5)list.push({cid:22159,owner:'y',kind:'spell'});
  if(s.trap===22173)list.push({cid:22173,owner:'y',kind:'spell'});
  if(t>=statusCue.at)list.push({cid:20500,owner:'a',kind:'status'});
  return list.map(({cid,owner,kind})=>({key:piecesKey(kind,owner,cid),owner,kind,card:renderer.reg.resolve(cid)}));
 };
 function measurements(piece,slot){
  return Object.fromEntries(cameras.map(golden=>[golden,projectedPiece(renderer,perView[golden],piece,slot)]));
 }
 function protectedBy(piece,views,reserve,placed){
  let conflict=0,reveal=0,crowd=0,visibility=0;
  for(const cam of cameras){
   const layout=layouts[cam],p=views[cam],b=pad(p.bounds,.004,.006),s=area(b);
   if(!p.pos.visible||p.pos.depth<2.15){conflict+=4;continue;}
   conflict+=overlapsRiders(b,layout)/s;
   const occluded=layout.essential.reduce((n,r)=>n+overlap(b,r),0);
   if(reserve)reveal+=overlap(b,pad(layout.reveal,.007))/s;
   visibility+=(1-overlap(b,frame)/s)*12+occluded/s*1.65;
   if(piece.kind==='monster')visibility+=.38*(overlap(b,layout.left)+overlap(b,layout.history))/s;
   for(const prior of placed){
    const other=prior.views[cam].bounds;
    crowd+=overlap(b,pad(other,.007))/Math.min(area(other),s);
   }
  }
  return {conflict,reveal,crowd,visibility};
 }
 function candidates(piece){
  if(cache.has(piece.key))return cache.get(piece.key);
  const list=[];
  for(const lat of [-11,-8.65,-6.7,-5.6,-4.7,-3.8,-3,-2.05,-1.25,-.4,.4,1.2,2,2.95,3.9,4.8,5.7,6.8,8.45,10.7,13.2,16])
   for(const z of [-13,-11,-9.45,-7.4,-5.8,-4.45,-3.35,-2.5,-1.56,-.80,.12,1,2.15,3.1,4.6,6.75,8.8,10.9])
    for(const h of [.46,.80,1.16,1.52,1.89,2.26,2.68,3.10,3.62,4.29,5.12,5.94,6.75]){
     const slot=[lat,z,h],views=measurements(piece,slot);
     if(cameras.some(v=>{
      const p=views[v],b=p.bounds;
      return !p.pos.visible||p.pos.depth<2.15||overlap(b,frame)<area(b)*.53;
     }))continue;
     const metrics=protectedBy(piece,views,false,[]);
     if(metrics.conflict>.000005)continue;
     const penalty=metrics.visibility+Math.abs(lat)*.012+Math.abs(z)*.011+Math.abs(h-1.65)*.027;
     list.push({slot,views,penalty});
    }
  cache.set(piece.key,list);return list;
 }
 function pick(piece,placed,{entry=false,reserve=true,from}={}){
  const ranked=[];
  for(const candidate of candidates(piece)){
   const {views,slot,penalty}=candidate;
   const checks=protectedBy(piece,views,reserve,placed);
   if(checks.reveal>.00005)continue;
   let score=penalty+checks.crowd*1.65;
   for(const cam of cameras){
    const p=views[cam],layout=layouts[cam],mid=center(p.bounds);
    const wants=entry?center(layout.reveal):piece.kind==='monster'?{x:cam==='a'?.34:.29,y:.27}:
     center(piece.kind==='spell'?layout.left:layout.history);
    const desired=Math.hypot(mid.x-wants.x,(mid.y-wants.y)*(entry?.8:.43));
    score+=desired*(entry?.94:.25);
    if(entry)score-=overlap(p.bounds,layout.reveal)/area(p.bounds)*.76;
    // The effect cue appears behind the side UI but can be read when hidden.
    if(piece.kind!=='monster')score-=Math.min(.67,(overlap(p.bounds,piece.owner==='y'?layout.left:layout.history)/area(p.bounds)))*.16;
   }
   if(from)score+=meters(slot,from)*.075;
   ranked.push({candidate,score});
  }
  ranked.sort((a,b)=>a.score-b.score);
  if(!from)return ranked[0]?.candidate;
  return ranked.slice(0,100).find(({candidate})=>pathSafe(piece,from,candidate.slot))?.candidate;

 }
 function pathSafe(piece,from,to){
  for(let i=0;i<=12;i++){
   const views=measurements(piece,between(from,to,i/12));
   if(cameras.some(cam=>overlapsRiders(pad(views[cam].bounds,.004,.006),layouts[cam])>1e-7||
      !views[cam].pos.visible))return false;
  }
  return true;
 }
 function clearCorridor(piece,from,occupied,previousOverlap){
  const precise=[];
  // Prefer a short in-place drift over handing a projected monster a new
  // screen-space home. Positions are rechecked in both views at every test.
  for(const dz of [0,-.42,.42,-.85,.85,-1.35,1.35])
   for(const dl of [0,-.32,.32,-.67,.67,-1.06,1.06])
    for(const dh of [.18,-.18,.34,-.34,.57,-.57,.79,-.79,1.1,-1.1,1.5,-1.5]){
     const slot=[from[0]+dl,from[1]+dz,from[2]+dh];
     if(slot[2]<.42||slot[2]>6.9)continue;
     const views=measurements(piece,slot);
     if(cameras.some(cam=>overlap(views[cam].bounds,frame)<area(views[cam].bounds)*.82))continue;
     const m=protectedBy(piece,views,true,occupied);
     if(m.conflict>1e-6||m.reveal>=previousOverlap*.38)continue;
     precise.push({slot,views,score:m.reveal*8+meters(from,slot)*.56+m.visibility*.36+m.crowd*.15});
    }
  const ranked=precise.sort((a,b)=>a.score-b.score);
  return ranked.slice(0,70).find(item=>pathSafe(piece,from,item.slot))??pick(piece,occupied,{from});
 }
 function slotAt(records,t){
  const r=records?.findLast(row=>row.at<=t);
  if(!r)return null;
  if(!r.from||t>=r.end)return r.slot;
  const u=smooth(r.at,r.end,t);
  return between(r.from,r.slot,u);
 }
 for(const at of atTimes){
  const active=roster(at),occupied=[];
  const newActivation=choreography.tracks.find(track=>Math.abs(track.select-.66-at)<.0001);
  const prior=active.filter(piece=>slotAt(timeline.get(piece.key),at));
  const add=active.filter(piece=>!slotAt(timeline.get(piece.key),at));
  for(const piece of prior){
   const records=timeline.get(piece.key),from=slotAt(records,at),views=measurements(piece,from);
   const conflict=protectedBy(piece,views,!!newActivation,occupied);
   const isImpactSubject=newActivation?.trap?.target===piece.card.id;
   if(newActivation&&conflict.reveal>.00005&&!isImpactSubject){
    const best=clearCorridor(piece,from,occupied,conflict.reveal);
    if(best){
     records.push({at,end:at+.97,from,slot:best.slot});
     reflows.push({key:piece.key,at,end:at+.97,from,to:best.slot});
     occupied.push({views:best.views});
     continue;
    }
   }
   occupied.push({views});
  }
  for(const piece of add){
   const entering=piece.kind==='monster'&&arrivals.some(({cid,event})=>piece.card.id===cid&&Math.abs(at-event.at)<.12);
   const best=pick(piece,occupied,{entry:entering,reserve:!entering});
   if(!best)continue;
   timeline.set(piece.key,[{at,slot:best.slot}]);
   occupied.push(best);
  }
 }
 function predict(piece,t){
  const slot=slotAt(timeline.get(piece.key),t);
  if(slot)return slot;
  if(!fallbacks.has(piece.key))fallbacks.set(piece.key,pick(piece,[],{reserve:false})?.slot??null);
  return fallbacks.get(piece.key);
 }
 return {
  reflows,
  lookup(m,cid,owner,kind='monster',time=m.t){
   const piece={key:piecesKey(kind,owner,cid),owner,kind,card:renderer.reg.resolve(cid)};
   const slot=predict(piece,time);
   return slot&&projectedPiece(renderer,m,piece,slot);
  },
  sample(m){
   return roster(m.t).flatMap(piece=>{
    const slot=predict(piece,m.t);
    if(!slot)return [];
    const projected=projectedPiece(renderer,m,piece,slot);
    projected.animation=reflows.some(r=>r.key===piece.key&&m.t>=r.at&&m.t<r.end)?'reflow':'field';
    projected.faceDown=piece.card.id===22173&&m.t<(setCue?.at??Infinity);
    return [projected];
   });
  }
 };
}

export function assignReveal(composition,formation){
 const best=composition.candidates.find(r=>formation.every(piece=>overlap(pad(r,.005),piece.bounds)<1e-7));
 return best??composition.reveal;
}
