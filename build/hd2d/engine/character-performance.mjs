import {clamp, mix, smooth} from './timeline.mjs';

const styles = {
 y:{breath:1.45, head:1.05, wind:3.2, anticipation:.18, settle:3.2},
 a:{breath:1.9, head:1.45, wind:2.1, anticipation:.12, settle:5}
};

export const loopPeriod = 4;

export function ridingPerformance(model, owner) {
 const style = styles[owner];
 const time = model.t;
 const breath = time * Math.PI * 2 / loopPeriod + (owner === 'a' ? .68 : 0);
 const speed = clamp(model.route.speed / 38);
 const acceleration = clamp((model.acceleration ?? 0) / 5, -1, 1);
 const corner = clamp(model.route.curve, -1, 1);
 const impact = model.presentation?.resolving;
 const recoil = owner==='y' && impact?.cue.cid===11708
  ? Math.sin(Math.PI * clamp((time-impact.resolve)/.8)) : 0;
 const deck = model.state.deck;
 const tension = owner === 'a' ? 1 - smooth(0, 35, deck) : .15;
 const speech = model.dialogue?.speaker?.toUpperCase() === (owner === 'y' ? 'YUKIRA' : 'AGONI')
  ? smooth(model.dialogue.at,model.dialogue.at+.2,time) * (1-smooth(model.dialogue.end-.2,model.dialogue.end,time)) : 0;
 return {
  headX:style.head*Math.sin(breath+.21)+corner*4.6,
  headY:-style.breath*Math.sin(breath)+acceleration*8+recoil*4+speech*Math.sin(breath*2)*1.2,
  breathe:-style.breath*Math.sin(breath-.3)*(1-.35*tension)+acceleration*3.5,
  hairX:style.wind*speed*(Math.sin(breath*2-.7)+.2*Math.sin(breath*3+.4))+corner*.9,
  hairY:style.wind*.42*speed*Math.sin(breath*2-.3),
  tension
 };
}

export function solveArm(shoulder, target, upperLength, lowerLength, bend) {
 const dx = target[0]-shoulder[0], dy = target[1]-shoulder[1];
 const rawDistance = Math.hypot(dx,dy);
 const distance = clamp(rawDistance, Math.abs(upperLength-lowerLength)+.01, upperLength+lowerLength-.01);
 const ux = rawDistance > .000001 ? dx/rawDistance : 1;
 const uy = rawDistance > .000001 ? dy/rawDistance : 0;
 const along = (upperLength**2-lowerLength**2+distance**2)/(2*distance);
 const height = Math.sqrt(Math.max(0,upperLength**2-along**2)) * (bend < 0 ? -1 : 1);
 return {
  elbow:[shoulder[0]+ux*along-uy*height, shoulder[1]+uy*along+ux*height],
  wrist:[shoulder[0]+ux*distance, shoulder[1]+uy*distance],
  unreachable:Math.abs(distance-rawDistance)
 };
}

// Normalized action time, shoulder load, shoulder lift, wrist lead, chin.
// The release and recovery timestamps still come from the existing cue.
export const activationKeys={
 y:[
  [0,0,0,0,0],[.24,-1,1,2,-1],[.53,-4,3,1,2],
  [.72,6,-4,11,-4],[1,9,-4,0,-5],[1.24,6,0,3,-2],[1.72,2,1,0,0]
 ],
 a:[
  [0,0,0,0,0],[.19,-3,2,3,-2],[.5,-7,6,0,4],
  [.72,8,-8,20,-6],[1,13,-7,0,-8],[1.2,9,1,10,-3],[1.65,4,2,0,0]
 ]
};

function bodyAction(track,time,rig,release,recovery){
 const keys=activationKeys[track.owner];
 const phase=time<=release?clamp((time-track.select)/Math.max(.001,release-track.select)):
  1+clamp((time-release)/.9,0,.72);
 const next=keys.findIndex(key=>key[0]>phase);
 const [a,b]=next>0?[keys[next-1],keys[next]]:[keys.at(-1),keys.at(-1)];
 const progress=smooth(a[0],b[0]+.000001,phase);
 const direction=Math.sign((track.sequence?rig.chant:rig.reach)[1][0]-rig.joints[0][0]);
 const [x,y,lead,head]=a.slice(1).map((v,i)=>mix(v,b[i+1],progress)*(1-recovery));
 return {shift:[direction*x,y],lead,head};
}

export function activationPerformance(track, time, rig, authored=false) {
 const [shoulder, elbow, wrist] = rig.joints;
 const style = styles[track.owner];
 const anticipation = Math.max(track.select+.05,track.at-.22);
 const release = track.sequence?.reveal ?? track.revealAt;
 const extension = smooth(track.at-style.anticipation,release,time);
 const recoveryStart = Math.max(release+.18,track.poseEnd-.78);
 const recovery = smooth(Math.min(recoveryStart,track.poseEnd-.15),track.poseEnd,time);
 const engagement = smooth(track.select,anticipation,time);
 const weight = engagement*(1-recovery);
 const prep = rig.anticipation[1];
 const target = (track.sequence ? rig.chant : rig.reach)[1];
 const body=authored?bodyAction(track,time,rig,release,recovery):null;
 const arc = (track.owner==='a' ? 17 : 11)*Math.sin(Math.PI*extension)+(body?.lead??0);
 const follow = smooth(release+.12,release+.57,time);
 const requested = [
  mix(wrist[0],mix(prep[0],target[0],extension),weight),
  mix(wrist[1],mix(prep[1],target[1],extension)-arc+style.settle*follow,weight)
 ];
 const upperLength = Math.hypot(elbow[0]-shoulder[0],elbow[1]-shoulder[1]);
 const lowerLength = Math.hypot(wrist[0]-elbow[0],wrist[1]-elbow[1]);
 const bend = (wrist[0]-shoulder[0])*(elbow[1]-shoulder[1])-
  (wrist[1]-shoulder[1])*(elbow[0]-shoulder[0]);
 const pivot=body?[shoulder[0]+body.shift[0],shoulder[1]+body.shift[1]]:shoulder;
 const solved = solveArm(pivot,requested,upperLength,lowerLength,bend);
 let phase = 'intent';
 if(recovery > 0)phase = 'recovery';
 else if(time > release+.25)phase = 'follow-through';
 else if(time >= release)phase = 'declaration';
 else if(extension > 0)phase = 'extension';
 else if(time >= anticipation)phase = 'anticipation';
 else if(engagement > .58)phase = 'selection';
 else if(engagement > .05)phase = 'left-hand release';
 return {...solved,weight,extension,recovery,phase,upperLength,lowerLength,pivot,body};
}
