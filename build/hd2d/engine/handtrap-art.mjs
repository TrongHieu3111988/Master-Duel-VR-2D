import {screenPoint,viewPoint} from './race-space.mjs';
import {path,oval,label} from './canvas-art.mjs';
import {clamp,mix,smooth,stateAt} from './timeline.mjs';

const profiles = {
 20500:{effect:'draw-deck-extra',target:'deck-or-extra-deck-summon',color:'#91d8ff',signal:'FUWALOS'},
 9455:{effect:'draw-special',target:'special-summon',color:'#f2cb73',signal:'MAXX “C”'},
 11708:{effect:'destroy',target:22523,color:'#d5f9ff',signal:'REGINA'},
 12950:{effect:'negate-effect',target:'patron-graveyard-search',color:'#ffa5c2',signal:'SEARCH SUPPRESSED'},
 13587:{effect:'negate-activation',target:'strelitzia-graveyard-effect',color:'#cdb2ff',signal:'GRAVEYARD EFFECT SEALED'},
 17762:{effect:'banish',target:'stardust-synchron-in-graveyard',color:'#e98968',signal:'STARDUST SYNCHRON'},
 21355:{effect:'fusion-attempt',target:'own-fusion-effect',color:'#8fcbff',signal:'FUSION EFFECT'}
};

const timing = {
 11708:{finish:'ogreAt'},
 12950:{finish:'E18'},
 13587:{finish:'E31',offset:-.42},
 17762:{finish:'E31',offset:.20}
};

export function handtrapEvents(episode){
 return episode.cues.filter(c=>c.kind==='handtrap'&&profiles[c.cid]).map(cue=>{
  const profile=profiles[cue.cid],rule=timing[cue.cid];
  const resolve=rule?.finish==='ogreAt'?episode.ogreAt:
   rule?episode.cues.find(c=>c.event===rule.finish)?.at+(rule.offset??0):cue.at+2.43;
  return {...profile,cue,resolve};
 });
}

export function handtrapTarget(renderer,m,event){
 switch(event.target){
 case 22523: {
  const prior=m.t>=event.resolve?{...m,state:stateAt(renderer.e,event.resolve-.001)}:m;
  const card=renderer.reg.resolve(event.target);
  const field=renderer.monsterSlot(prior,card,'y');
  if(m.golden)return screenPointWithWorld(m.view,[field.world[0],field.world[1]+.53,field.world[2]]);
  return {...field,y:field.y-124*field.s};
 }
 case 'strelitzia-graveyard-effect': {
  const field=renderer.monsterSlot(m,renderer.reg.resolve(22143),'y');
  return {...field,y:field.y-75*field.s};
 }
 case 'stardust-synchron-in-graveyard':return renderer.project('y',-.86,-.52,1.1,m);
 case 'patron-graveyard-search':return renderer.project('y',.76,.44,1.74,m);
 case 'own-fusion-effect':return renderer.project('a',-.66,2.5,2.0,m);
 default:return renderer.project('y',.07,2.3,1.25,m);
 }
}

function screenPointWithWorld(view,world){
 return {...screenPoint(view,viewPoint(view,world)),world};
}

export function handtrapTrajectory(m,origin,target,u,height){
 if(m.golden&&origin.world&&target.world){
  const world=origin.world.map((x,i)=>mix(x,target.world[i],u));
  world[1]+=Math.sin(Math.PI*u)*height/205;
  return screenPointWithWorld(m.view,world);
 }
 return {x:mix(origin.x,target.x,u),y:mix(origin.y,target.y,u)-Math.sin(Math.PI*u)*height,s:mix(origin.s,target.s,u)};
}

function impact(renderer,m,event,target,age){
 const {color,effect}=event,c=renderer.c;
 const u=clamp(age/.94),r=27+u*116*target.s;
 c.save();c.globalAlpha*=1-u;
 renderer.light(target.x,target.y,165*target.s,color,.76);
 if(effect==='negate-effect'||effect==='negate-activation'){
  const cross=effect==='negate-effect'?1:.68;
  oval(c,target.x,target.y,r,r*cross,color,2.8);
  path(c,[[target.x-r*.55,target.y+r*.43],[target.x+r*.55,target.y-r*.43]],color,4);
 }else if(effect==='banish'||effect==='fusion-attempt'){
  renderer.circle(target.x,target.y,r,m,color,.86);
  path(c,[[target.x,target.y-r],[target.x+r*.52,target.y],[target.x,target.y+r],[target.x-r*.52,target.y]],color,1.8);
 }else{
  oval(c,target.x,target.y,r,r*.42,color,2.6);
  const count=effect==='destroy'?28:13;
  for(let i=0;i<count;i++){
   const a=i*Math.PI*2/count,spread=r*(.45+(i%5)*.24),x=target.x+Math.cos(a)*spread,y=target.y+Math.sin(a)*spread;
   if(effect==='destroy')path(c,[[x,y-8],[x+5,y+2],[x-4,y+4]],i%4?'#a8dff6':'#fff0c8');
   else oval(c,x,y,2.6,2.6,color);
  }
 }
 if(!event.signal.startsWith('FUWALOS')&&!event.signal.startsWith('MAXX'))
  label(c,event.signal,target.x,target.y+24,15,color,'center',750);
 c.restore();
}

export function drawHandtraps(renderer,m){
 if(m.cold||m.ending)return;
 const events=renderer.handtrapTracks??=handtrapEvents(renderer.e);
 for(const event of events){
  const {cue,resolve,color}=event;
  const activationAge=m.t-cue.at,age=m.t-resolve;
  if(activationAge<.58||age>1.06)continue;
  const start=m.golden?renderer.project(cue.owner,.35,.48,1.76,m):renderer.project('a',-.92,.72,1.62,m);
  const localBadge=m.golden&&['draw-deck-extra','draw-special'].includes(event.effect);
  const target=localBadge?start:handtrapTarget(renderer,m,event);
  if(!start.visible||!target.visible)continue;
  const windup=smooth(.58,1.11,activationAge);
  const travel=localBadge?0:smooth(m.golden?-1.18:-.86,0,age);
  const hold=resolve-cue.at>3?1-smooth(2.1,2.7,activationAge):1;
  const arrival=smooth(-1.48,-.78,age);
  const alpha=Math.max(windup*hold,arrival)*(1-smooth(.09,.86,age));
  const arc=event.effect==='destroy'?115:event.effect==='negate-activation'?93:62;
  if(alpha>.015){
   const p=handtrapTrajectory(m,start,target,travel,arc),c=renderer.c;
   if(travel>0&&age<.17){
    c.save();c.globalAlpha*=alpha;
    const tail=Array.from({length:7},(_,i)=>{const q=handtrapTrajectory(m,start,target,Math.max(0,travel-(6-i)*.045),arc);return [q.x,q.y];});
    path(c,tail,color+'50',16);
    path(c,tail,color,3);
    c.restore();
   }else if(age<0)renderer.circle(p.x,p.y+15,39*p.s,m,color,alpha*.8);
   const art=renderer.reg.hologram(cue.cid);
   if(art)renderer.monster(cue.cid,{...p,y:p.y+70*p.s},m,(event.effect==='destroy'?216:167)*p.s,alpha);
   else {
    renderer.light(p.x,p.y,93*p.s,color,alpha*.77);
    oval(renderer.c,p.x,p.y,22*p.s,38*p.s,color,2,1.1);
   }
  }
  if(age>=0&&age<1)impact(renderer,m,event,target,age);
 }
}

export function activeDrawEffects(episode,m){
 if(m.cold||m.ending)return [];
 const start=episode.events[0].at;
 const second=episode.cues.find(c=>c.cid===9455&&c.kind==='handtrap')?.at??Infinity;
 const effects=[];
 if(m.t>=start)effects.push({label:'FUWALOS ×2',color:'#94d8ff'});
 if(m.t>=second+2.43)effects.push({label:'MAXX “C”',color:'#f3cc87'});
 return effects;
}
