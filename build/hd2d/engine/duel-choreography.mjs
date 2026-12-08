import {clamp,smooth} from './timeline.mjs';
import {fitCard,rect} from './duel-composition.mjs';
import {handtrapEvents} from './handtrap-art.mjs';

export const benchmarks=Object.freeze({
 duel:Object.freeze({start:214.5,end:241.5}),
 activation:Object.freeze({start:190.8,end:214.5}),
 formation:Object.freeze({start:173,end:213.8}),
 panels:Object.freeze({start:211,end:222}),
 ogre:Object.freeze({start:221.5,end:236.2}),
 race:Object.freeze({start:99.5,end:122}),
 roadstudy:Object.freeze({start:94,end:125}),
 scales:Object.freeze({start:219.5,end:226.5}),
 synchro:Object.freeze({start:269,end:305.5}),
 battlefield:Object.freeze({start:103,end:127}),
 combo:Object.freeze({start:209,end:251})
});
export const benchmarkLimit=Math.max(...Object.values(benchmarks).map(window=>window.end));
const kinds=new Set(['spell','trap','handtrap','effect','level','normal','special','synchro']);

// Insets are calibrated on the recovered standard-frame cards used in the
// benchmarks. The coordinate is relative to the full printed face, including frame.
const artworkInsets=Object.freeze({
 22119:[.117,.188,.766,.507],22523:[.117,.188,.766,.505],22116:[.116,.189,.768,.505],
 11708:[.117,.188,.766,.506],20500:[.116,.188,.766,.506],9455:[.117,.188,.767,.507],
 22159:[.116,.188,.768,.506],16386:[.117,.188,.767,.507]
});
const standardArt=[.117,.188,.766,.507];
export function artworkRect(cid,face){
 const [x,y,w,h]=artworkInsets[cid]??standardArt;
 return rect(face.x+x*face.w,face.y+y*face.h,w*face.w,h*face.h);
}

function activationTrack(cue,trap,arrival){
 const start=cue.at,manifestAt=start+(cue.kind==='handtrap'?2.15:1.95);
 return {id:'cue-'+cue.shot+'-'+start,cid:cue.cid,owner:cue.owner,kind:cue.kind,
  select:start-.90,at:start,revealAt:start+.29,manifestAt,
  end:cue.cid===11708&&trap?trap.resolve+.80:start+(cue.kind==='handtrap'?3.38:3.13),trap,arrival,
  poseEnd:start+2.54,cutEnd:start+2.85,reference:cue};
}

export function createChoreography(episode,limit=benchmarkLimit){
 const traps=handtrapEvents(episode);
 const arrivals=[...episode.events,...episode.normalEvents]
  .filter(e=>e.at<=limit&&!episode.sequences.some(s=>s.id===e.cards[0]))
  .flatMap(event=>event.cards.map(cid=>({cid,event})));
 const cues=episode.cues.filter(cue=>cue.at<=limit&&kinds.has(cue.kind));
 const tracks=cues.map(cue=>activationTrack(cue,traps.find(t=>t.cue===cue),
  arrivals.find(({cid,event})=>cid===cue.cid&&event.at>=cue.at-.25&&event.at-cue.at<4)));
 for(const arrival of arrivals){
  if(tracks.some(track=>track.arrival===arrival))continue;
  const {cid,event}=arrival;
  const previous=cues.findLast(cue=>cue.cid===cid&&cue.at<event.at);
  // Chain resolutions get a release of their own at the ledger's summon time.
  // Earlier activation and chain declaration remain at their authored times.
  const start=event.at-2.05;
  tracks.push({id:'summon-'+event.id+'-'+cid,cid,owner:'y',kind:'summon-resolution',
   select:start-.42,at:start,revealAt:start+.20,manifestAt:event.at-.23,
   end:event.at+1.35,poseEnd:event.at+.52,cutEnd:event.at+.63,arrival,reference:previous});
 }
 for(const sequence of episode.sequences.filter(s=>s.from<=limit)){
  const start=sequence.from-3.10;
  tracks.push({id:'chant-'+sequence.id,cid:sequence.id,owner:'y',kind:'synchro-chant',
   select:start-.50,at:start,revealAt:Infinity,manifestAt:Infinity,cutEnd:sequence.summon+.9,
   poseEnd:sequence.summon+.7,end:sequence.end,sequence});
 }
 return {tracks:tracks.sort((a,b)=>a.select-b.select),traps,arrivals,limit};
}

export function presentationAt(choreography,t,composition,registry){
 const track=choreography.tracks.findLast(p=>p.select<=t&&t<p.end);
 let state='RIDING_IDLE',reveal=null,cutIn=null,gesture=null;
 if(track){
  const age=t-track.at;
  state=t<track.at?'CARD_SELECTED':age<.13?'ACTIVATE_EFFECT':
   t<track.revealAt?'CUT_IN_AND_GESTURE':
   t<track.manifestAt?'CARD_REVEAL':t<track.end-.30?'MANIFESTATION_OR_EFFECT':'RESOLUTION';
  if(t>=track.at&&t<track.cutEnd)cutIn={...track,age};
  if(t>=track.at-.12&&t<track.poseEnd)gesture={
   owner:track.owner,
   power:smooth(-.12,.43,age)*(1-smooth(track.poseEnd-track.at-.53,track.poseEnd-track.at,age)),
   chant:!!track.sequence||track.kind==='synchro'
  };
  if(t>=track.revealAt&&t<track.manifestAt+1.40&&track.kind!=='synchro-chant'){
   const image=registry.front(track.cid);
   const face=fitCard(composition.reveal,image?image.width/image.height:59/86);
   const age=t-track.revealAt,until=t-track.manifestAt;
   const flip=smooth(0,.42,age);
   reveal={face,art:artworkRect(track.cid,face),flip:Math.cos((1-flip)*Math.PI),glow:smooth(-.54,.13,until),
    scale:registry.resolve(track.cid).cinematicScale?.emergenceHeight,
    alpha:smooth(0,.17,age)*(1-smooth(.13,.90,until)),cid:track.cid,owner:track.owner};
  }
 }
 const resolving=choreography.traps.find(x=>t>=x.resolve&&t<x.resolve+.80);
 if(resolving)state='RESOLUTION';
 return {state,track,reveal,cutIn,gesture,resolving,highlight:track?.cid??null};
}

export function manifestationProgress(track,t){
 if(!track||t<track.manifestAt)return null;
 if(track.arrival){
  const end=track.arrival.event.presentationEnd??Math.max(track.arrival.event.at,track.manifestAt)+1;
  return t<=end?clamp((t-track.manifestAt)/(end-track.manifestAt)):null;
 }
 if(track.trap)return t<track.manifestAt+1.18?clamp((t-track.manifestAt)/1.18):null;
 return null;
}
