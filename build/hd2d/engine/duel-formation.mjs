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
const authoredHomes={
 22119:[5.7,.12,2.71],
 22523:[5.6,1.0,.82],
 16386:[10.25,.58,4.9],
 20500:[2.95,-.8,1.89]
};

export function projectedPiece(renderer,m,piece,slot){
 const pos=projectRider(m,piece.owner,...slot);
 const height=piece.kind==='status'?pos.pixels*(piece.card.cinematicScale?.fieldHeight??badge):piece.kind==='spell'?pos.pixels*.46:goldenFieldHeight(piece.card,pos);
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
 ].filter(at=>at<=(choreography.limit??benchmarkLimit));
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
  if(piece.kind!=='spell'){
   const close=piece.owner==='y'?views.a:views.b,far=piece.owner==='y'?views.b:views.a;
   visibility+=Math.max(0,1.42-close.pos.pixels/far.pos.pixels)*8;
   const documentedFloor=(piece.card.cinematicScale?.worldHeight??2.3)>5.5?44:74;
   visibility+=Math.max(0,1-close.pos.pixels/documentedFloor)*5.5;
  }
  for(const cam of cameras){
   const layout=layouts[cam],p=views[cam],b=pad(p.bounds,.004,.006),s=area(b);
   if(!p.pos.visible||p.pos.depth<2.15){conflict+=4;continue;}
   conflict+=overlapsRiders(b,layout)/s;
   const occluded=layout.essential.reduce((n,r)=>n+overlap(b,r),0);
   if(reserve)reveal+=overlap(b,pad(layout.reveal,.009))/s;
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
  const list=[],home=authoredHomes[piece.card.id];
  function add(slot){
   const [lat,z,h]=slot,views=measurements(piece,slot);
   if(cameras.some(v=>{
    const p=views[v],b=p.bounds;
    return !p.pos.visible||p.pos.depth<2.15||overlap(b,frame)<area(b)*.48;
   }))return;
   const metrics=protectedBy(piece,views,false,[]);
   if(metrics.conflict>.000005)return;
   const distance=home?Math.min(17,meters(slot,home))*([22523,20500].includes(piece.card.id)?2.8:.72):0;
   const penalty=metrics.visibility+Math.abs(lat)*.055+Math.abs(z)*.034+Math.abs(h-1.65)*.027;
   list.push({slot,views,penalty:penalty+distance});
  }
  if(home){
   for(const dl of [-1.4,-.8,0,.6,1.2,1.8])
    for(const dz of [-1,-.5,0,.5,1])
     for(const dh of [-.85,-.48,-.20,0,.25,.55,.95,1.55])add([home[0]+dl,home[1]+dz,home[2]+dh]);
  }
  for(const lat of [-15,-12.5,-11,-8.65,-6.7,-5.6,-4.7,-3.8,-3,-2.05,-1.25,-.4,.4,1.2,2,2.95,3.9,4.8,5.7,6.8,8.45,10.7,13.2,16,19,23])
   for(const z of [-15.5,-13,-11,-9.45,-7.4,-5.8,-4.45,-3.35,-2.5,-1.56,-.80,.12,1,2.15,3.1,4.6,6.75,8.8,10.9,13.3,16])
    for(const h of [.46,.80,1.16,1.52,1.89,2.26,2.68,3.10,3.62,4.29,5.12,5.94,6.75,7.45,8.8,10.2])add([lat,z,h]);
  cache.set(piece.key,list);return list;
 }
 function pick(piece,placed,{entry=false,reserve=true,from,interactive=false}={}){
  const ranked=[];
  for(const candidate of candidates(piece)){
   const {views,slot,penalty}=candidate;
   const checks=protectedBy(piece,views,reserve,placed);
   if(reserve&&checks.reveal>.00005)continue;
   let score=penalty+checks.crowd*1.65;
   for(const cam of cameras){
    const p=views[cam],layout=layouts[cam],mid=center(p.bounds);
    if(interactive){
     const bounds=pad(p.bounds,.008,.014),size=area(bounds);
     const safe=rect(.016,.126,.968,.567);
     score+=58*(1-overlap(bounds,safe)/size)+60*layout.essential.reduce((n,r)=>n+overlap(bounds,r),0)/size;
     score+=.8*Math.abs(mid.x-.5);
    }
    const wants=entry?center(layout.reveal):piece.kind==='monster'?{x:piece.owner==='y'?(cam==='a'?.34:.28):(cam==='a'?.76:.84),y:.28}:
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
     if(slot[2]<.42||slot[2]>10.4)continue;
     const views=measurements(piece,slot);
     if(cameras.some(cam=>overlap(views[cam].bounds,frame)<area(views[cam].bounds)*.82))continue;
     const m=protectedBy(piece,views,true,occupied);
     if(m.conflict>1e-6||m.reveal>=previousOverlap*.38)continue;
     precise.push({slot,views,score:m.reveal*8+meters(from,slot)*.56+m.visibility*.36+m.crowd*.15});
    }
  const ranked=precise.sort((a,b)=>a.score-b.score);
  return ranked.slice(0,70).find(item=>pathSafe(piece,from,item.slot))??pick(piece,occupied,{from});
 }
 function reserveSummonVolume(piece,from,views,incoming,placed){
  const footprint=(a,b)=>overlap(pad(a,.062,.08),pad(b,.045,.055))/Math.min(area(a),area(b));
  const pressure=next=>cameras.reduce((sum,cam)=>sum+footprint(next[cam].bounds,incoming.views[cam].bounds),0);
  const initial=pressure(views),options=[];
  // Authored clearance for Patron when Regina joins the same formation.
  const paired=incoming.piece.card.id===22523&&piece.card.id===22119;
  if(initial<.06&&!paired)return null;
  for(const dl of [-1.24,-.61,0,.66,1.3])
   for(const dz of [-.94,-.42,0,.42,.94])
    for(const dh of [-.62,-.36,.44,.78,1.1]){
     const slot=[from[0]+dl,from[1]+dz,from[2]+dh];
     if(slot[2]<.43||slot[2]>9||Math.abs(slot[0])>24)continue;
     const next=measurements(piece,slot),checks=protectedBy(piece,next,true,placed);
     if(checks.conflict>1e-6||checks.reveal>1e-6)continue;
     const load=pressure(next);
     if(!paired&&load>initial*.84)continue;
     const authored=paired?Math.abs(dh-.78)*.18:0;
     options.push({slot,views:next,score:load*8+meters(slot,from)*.62+checks.visibility*.15+authored});
    }
  return options.sort((a,b)=>a.score-b.score).slice(0,42).find(candidate=>pathSafe(piece,from,candidate.slot));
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
  const entrant=newActivation?.arrival&&!active.some(piece=>piece.card.id===newActivation.cid)
   ?{key:piecesKey('monster',newActivation.owner,newActivation.cid),owner:newActivation.owner,kind:'monster',card:renderer.reg.resolve(newActivation.cid)}
   :null;
  const incoming=entrant&&pick(entrant,[],{entry:true,reserve:false});
  if(incoming)incoming.piece=entrant;
  const prior=active.filter(piece=>slotAt(timeline.get(piece.key),at));
  const add=active.filter(piece=>!slotAt(timeline.get(piece.key),at));
  for(const piece of prior){
   const records=timeline.get(piece.key),from=slotAt(records,at),views=measurements(piece,from);
   const conflict=protectedBy(piece,views,!!newActivation,occupied);
   const isImpactSubject=newActivation?.trap?.target===piece.card.id;
   const corridor=newActivation&&conflict.reveal>.00005&&!isImpactSubject;
   const settle=incoming&&piece.kind==='monster'&&piece.owner===entrant.owner;
   const best=(corridor&&clearCorridor(piece,from,occupied,conflict.reveal))
    ||(settle&&reserveSummonVolume(piece,from,views,incoming,occupied));
   if(best){
    records.push({at,end:at+1.16,from,slot:best.slot});
    reflows.push({key:piece.key,at,end:at+1.16,from,to:best.slot});
    occupied.push({views:best.views});
    continue;
   }
   occupied.push({views});
  }
  for(const piece of add){
   const entering=piece.kind==='monster'&&arrivals.some(({cid,event})=>piece.card.id===cid&&Math.abs(at-event.at)<.12);
   const best=pick(piece,occupied,{entry:entering,reserve:!entering})??pick(piece,occupied,{reserve:false});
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
  roster,
  place(roster,previous=[]){
   const placed=previous.filter(slot=>roster.some(p=>p.id===slot.id&&p.cid===slot.piece.card.id&&p.owner===slot.piece.owner));
   for(const {cid,owner,id} of roster){
    if(placed.some(item=>item.id===id))continue;
    const piece={key:piecesKey('monster',owner,cid),owner,kind:'monster',card:renderer.reg.resolve(cid)};
    const best=pick(piece,placed,{interactive:true})??pick(piece,placed,{reserve:false,interactive:true});
    if(best)placed.push({...best,piece,id});
   }
   return placed;
  },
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

export function assignReveal(composition,formation,gestures=[]){
 const corridor=composition.candidates.filter(r=>gestures.every(guard=>overlap(r,guard)<.000001));
 return corridor.find(r=>formation.every(piece=>overlap(pad(r,.005),piece.bounds)<.000001))??corridor[0]??composition.reveal;
}
