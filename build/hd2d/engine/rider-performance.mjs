import {clamp,mix,smooth} from './timeline.mjs';

// Authored body impulses in plate pixels, ordered head, chest, hip and knee.
// Direction and phase are resolved once for the actor, then projected by each rig.
export const ridingStates=Object.freeze({
 'starting-grid': [0,2,0,0],
 'ready':[-3,5,-2,2],
 'initial-acceleration':[-11,-9,-4,7],
 'high-speed-acceleration':[-15,-12,-5,10],
 'cruising':[0,-1,0,0],
 'braking':[10,8,4,-8],
 'corner-left':[-5,-5,2,12],
 'corner-right':[-5,-5,2,12],
 'autopilot':[-3,-1,1,-2],
 'riding-idle':[0,0,0,0],
 'card-selection':[2,4,1,-4],
 'activation':[-5,-6,2,7],
 'chain-response':[-7,-8,3,9],
 'synchro-declaration':[-11,-7,-2,8],
 'emotional-reaction':[6,3,2,-5],
 'recovery':[2,4,1,-4]
});

export const ridingTransitions=Object.freeze([
 ['starting-grid','ready'],['ready','initial-acceleration'],['initial-acceleration','high-speed-acceleration'],
 ['high-speed-acceleration','cruising'],['cruising','corner-left'],['cruising','corner-right'],
 ['corner-left','cruising'],['corner-right','cruising'],['cruising','braking'],['cruising','autopilot'],
 ['autopilot','riding-idle'],['riding-idle','card-selection'],['card-selection','activation'],
 ['activation','chain-response'],['activation','synchro-declaration'],['activation','recovery'],
 ['chain-response','recovery'],['recovery','riding-idle'],['riding-idle','emotional-reaction'],
 ['emotional-reaction','card-selection'],['emotional-reaction','recovery']
]);

export function createEmotionClock(episode){
 const draws=episode.draws;
 // Duel progression comes from successful draws, the empty Deck and the
 // canonical failed-draw / result cues. Smooth segments avoid expression pops.
 const events=[
  [0,'arrogance'],[episode.shots[19].start,'confidence'],
  [draws[2].arrival,'amusement'],[draws[8].arrival,'greed'],
  [draws[15].arrival,'irritation'],[draws[23].arrival,'doubt'],
  [draws[28].arrival,'anxiety'],[draws[32].arrival,'fear'],
  [draws.at(-1).arrival,'realization'],[episode.resultAt,'defeat']
 ];
 return time=>{
  const index=Math.max(0,events.findLastIndex(([at])=>at<=time));
  const [at,name]=events[index];
  const amount=index?smooth(at,at+(name==='defeat'?1.45:.95),time):1;
  const tension=clamp((index-1+amount)/(events.length-1));
  return {name,from:events[Math.max(0,index-1)][1],amount,tension};
 };
}

function speechWeight(line,t,owner){
 if(line?.speaker?.toUpperCase()!==(owner==='y'?'YUKIRA':'AGONI'))return 0;
 return smooth(line.at-.05,line.at+.24,t)*(1-smooth(line.end-.24,line.end,t));
}

export function bodyPerformance(model,owner){
 const t=model.t,route=model.route,speed=clamp(route.speed/38);
 const g=owner==='a'?1.14:1;
 const tension=owner==='a'?model.emotion?.tension??0:0;
 const drive=smooth(.2,3,model.acceleration??0);
 const brake=smooth(.18,2.9,-(model.acceleration??0));
 const banking=clamp(route.curve??0,-1,1);
 const bank=smooth(.08,.70,Math.abs(banking));
 const track=model.presentation?.track;
 const selected=track?.owner===owner;
 const standardStage=model.hudState?.stage;
 const stable=standardStage==='duel'||standardStage==='pilot'||standardStage==='selection';
 const ready=route.route==='STARTING GRID'&&model.progress>.45;
 const hand=model.hands?.[owner];
 const reach=hand?.weight??0;
 const action=selected&&reach>.01;
 const spoken=speechWeight(model.dialogue,t,owner);
 const reaction=owner==='y'&&model.presentation?.resolving?.cue.cid===11708
  ?Math.sin(Math.PI*clamp((t-model.presentation.resolving.resolve)/.8)):0;
 const stress=owner==='a'?tension*(.32+.68*spoken):reaction;
 const actionState=track?.sequence?'synchro-declaration':
  track?.reference||track?.kind==='handtrap'?'chain-response':'activation';
 const actionBlend=smooth(.06,.98,hand?.extension??0);
 const a=mix(ridingStates['card-selection'][1],ridingStates[actionState][1],actionBlend)*reach;
 const k=mix(ridingStates['card-selection'][3],ridingStates[actionState][3],actionBlend)*reach;
 const launchMix=smooth(.25,.75,speed);
 const push=drive*mix(ridingStates['initial-acceleration'][1],ridingStates['high-speed-acceleration'][1],launchMix);
 const load=push+brake*ridingStates.braking[1]-bank*5+a-4*stress;
 const varied=.70*Math.sin(t*.99+(owner==='a'?.92:0))+
  .3*Math.sin(t*1.386+Math.sin(t*.311)*.62);
 const breath=(1.2+.8*tension)*varied;
 const ripple=speed*(.4*Math.sin((route.distance??t)*.217)+.26*Math.sin(t*8.61));
 const label=action?(hand?.phase==='recovery'?'recovery':actionBlend>.35?actionState:'card-selection'):
  stress>.23?'emotional-reaction':brake>.13?'braking':drive>.11?(launchMix>.5?'high-speed-acceleration':'initial-acceleration'):
  bank>.22?(banking<0?'corner-right':'corner-left'):ready?'ready':route.route==='STARTING GRID'?'starting-grid':
  standardStage==='pilot'?'autopilot':stable?'riding-idle':'cruising';
 return {
  state:label,tension,bank:banking,
  headX:g*(5.5*banking+2.5*stress+.7*varied),
  headY:g*(load*.72-1.9*breath+5*spoken*tension+ripple),
  chestX:g*(8*banking+1.1*varied+2*stress),
  chestY:g*(load+breath+ripple),
  hipX:g*(4.1*banking+1.95*reach),
  hipY:g*(2.6*brake-3.1*drive+breath*.54),
  kneeX:g*(4.4*banking+.42*k),
  kneeY:g*(7.5*drive-6.8*brake+bank*4+k+1.2*stress+ripple),
  hairX:g*(Math.sin(t*3.25+.41*Math.sin(t*.91))*.91+banking*2.1)*speed,
  hairY:g*(Math.sin(t*2.16+.61)*1.23+.41*load)*speed
 };
}
