import {mix,smooth} from './timeline.mjs';
import {voicePoses} from './voice-poses.mjs';

const open=new Set(['aa','ae','ah','ay','aw','ao']);
const round=new Set(['ow','uw','uh','oy','w']);
const closed=new Set(['m','b','p','s','z','t','d','k','g']);
const calm=[0,3,1,5];
const declaration=[0,3,2,5];
const agoniMoods={
 arrogance:[0,1,4,4],smirk:[0,1,4,4],aggressive:[1,1,2,4],
 irritation:[1,1,2,4],anxiety:[4,4,2,4],fear:[3,3,3,3],defeat:[5,5,5,5]
};

// Measured against the archived mix, with the reference clip aligned at 51.335.
// Boundaries within the two spoken syllables are animator estimates.
const opening={
 from:51.57,to:52.47,track:[
  [51.735,0],[51.769,1],[51.855,2],[51.927,1],[51.996,0],
  [52.050,1],[52.219,3],[52.275,2],[52.335,1],[52.47,0]
 ]
};
const openingLine={at:51.735,end:52.47,speaker:'YUKIRA',text:"Let's Duel."};

export function pilotDialogue(t,line){
 if(t>=openingLine.at&&t<openingLine.end)return openingLine;
 return line?.speaker==='YUKIRA'&&line.text===openingLine.text?null:line;
}

export function openingActing(t){
 if(t<opening.from||t>=opening.to)return null;
 const shape=opening.track.find(([end])=>t<end)[1];
 return {frame:calm[shape],opacity:smooth(opening.from,51.73,t)*(1-smooth(52.34,opening.to,t))};
}

function agoniExpression(mood,track){
 if(mood==='defeat')return 'defeat';
 if(mood==='fear'||mood==='realization')return 'fear';
 if(mood==='anxiety'||mood==='doubt')return 'anxiety';
 if(mood==='irritation')return 'irritation';
 if(track.kind==='handtrap')return 'aggressive';
 return ['greed','enjoyment'].includes(mood)?'smirk':'arrogance';
}

export function pilotCutInFrame(track,mood,line,t,blink,fallback){
 const level=track.owner==='y'?(track.sequence?'declaration':line?'speaking':'focused'):agoniExpression(mood,track);
 const frames=track.owner==='y'?(track.sequence?declaration:calm):agoniMoods[level];
 const cue=line&&voicePoses.get(Math.round(line.at*1000));
 if(!line)return {expression:level,frame:blink&&track.owner==='y'?4:frames[0]};
 if(!cue)return {expression:level,frame:fallback};
 const phoneme=cue.find(([end])=>end>t-line.at)?.[1]??'pau';
 const shape=phoneme==='pau'?0:open.has(phoneme)?2:round.has(phoneme)?3:closed.has(phoneme)?1:2;
 return {expression:level,frame:blink&&track.owner==='y'&&shape===0?4:frames[shape]};
}

export function pilotGesture(track,t,rig){
 const handtrap=track.kind==='handtrap';
 const chain=handtrap||track.kind==='summon-resolution';
 const selection=smooth(track.select,track.at-(chain ? .18 : .11),t);
 const preparation=track.sequence?track.sequence.reveal:track.at+(chain ? .23 : .37);
 const extension=smooth(track.at-(chain ? .14 : .085),preparation,t);
 const holdEnd=track.sequence?track.sequence.summon:track.at+(chain ? .55 : .81);
 const recovery=smooth(Math.min(holdEnd,track.poseEnd-.34),track.poseEnd,t);
 const follow=smooth(preparation,Math.max(holdEnd,preparation+.15),t);
 const targets=track.sequence?rig.chant:rig.reach;
 const snap=chain?7:12;
 return {
  weight:selection*(1-recovery),extension,recovery,follow,
  points:targets.map((point,i)=>{
   const start=rig.anticipation[i];
   const lift=(i===0?1:1.65)*snap*Math.sin(Math.PI*extension);
   const settle=(i===0?3:6)*follow;
   return [mix(start[0],point[0],extension),mix(start[1],point[1],extension)-lift+settle];
  })
 };
}
