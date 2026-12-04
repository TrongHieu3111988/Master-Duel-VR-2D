import {smooth} from './timeline.mjs';

function motion(m,owner){
 // V10 drives routine riding, acceleration, cornering and reaction from
 // one registered cel. Older independent action plates remain in their QA routes.
 if(m.v10)return ['idle','idle',0];
 if(m.layeredIdleStudy)return ['idle','idle',0];
 const action=m.hands?null:m.presentation?.gesture;
 if(action&&(action.owner==null||action.owner===owner)){
  const weight=action.power??action.weight??0;
  if(action.chant&&owner==='y')return ['idle','chant',weight];
  return weight<.42?['idle','prep',weight/.42]:['prep','gesture',(weight-.42)/.58];
 }
 const impact=m.presentation?.resolving;
 if(owner==='y'&&impact?.cue.cid===11708){
  const dt=m.t-impact.resolve;
  return ['idle','reaction',smooth(0,.17,dt)*(1-smooth(.37,.77,dt))];
 }
 if(owner==='a'&&m.t>=238.28&&m.t<239.48)
  return ['idle','reaction',smooth(238.28,238.64,m.t)*(1-smooth(239.02,239.48,m.t))];
 if(m.t<130){
  const drive=[
   ['accel',smooth(.15,1.20,m.acceleration)],['brake',smooth(.15,1.20,-m.acceleration)],
   ['bank-left',smooth(.16,.75,m.route.curve)],['bank-right',smooth(.16,.75,-m.route.curve)]
  ].sort((a,b)=>b[1]-a[1]);
  return ['idle',drive[0][0],drive[0][1]*smooth(.01,.31,drive[0][1]-drive[1][1])];
 }
 if(m.dialogue&&m.dialogue.speaker.toUpperCase()==='AGONI'&&owner==='a'){
  const line=m.dialogue;
  const from=line.from??line.start??line.at??m.t-.4;
  const to=line.end??line.to??m.t+.5;
  return ['idle','talk',smooth(from,from+.42,m.t)*(1-smooth(to-.36,to,m.t))];
 }
 return ['idle','idle',0];
}

export function ridingCel(renderer,m,owner,key){
 const [start,end,weight]=motion(m,owner);
 const sheet=renderer.reg.image(key+'-transitions'),metadata=renderer.reg.metadata.get(key+'-transitions');
 const column=metadata?.frames.findIndex((t,i)=>weight<(t+(metadata.frames[i+1]??.99))*.5);
 const row=metadata?.rows[start+':'+end];
 if(sheet&&row!=null&&weight>.09&&weight<.89&&column>=0){
  const [w,h]=metadata.cell;
  return {image:sheet,rect:metadata.bounds,crop:[column*w,row*h,w,h],pose:start+':'+end+':'+column};
 }
 let phase=weight<.54?start:end;
 if(!renderer.reg.image(key+'-'+phase))phase='idle';
 const pose=key+'-'+phase;
 return {image:renderer.reg.image(pose),rect:renderer.reg.metadata.get(pose)?.rect,crop:null,pose:phase};
}
