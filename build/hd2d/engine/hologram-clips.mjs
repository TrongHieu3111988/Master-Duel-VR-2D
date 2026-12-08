import {clamp,mix,smooth} from './timeline.mjs';

export const hologramClips=Object.freeze({
 summon:{label:'Summon',duration:1.35,markers:{SummonBegin:0,MaterializationBegin:.13,MaterializationComplete:1.35}},
 hero:{label:'Hero Pose Appear',duration:1.20,markers:{HeroPosePeak:.53,HeroPoseComplete:1.20}},
 idle:{label:'Flying Pose Idle',duration:3.60,loop:true,markers:{IdleLoop:0}},
 effect:{label:'Activate Effect',duration:1.52,markers:{EffectCharge:.25,EffectRelease:.90,EffectComplete:1.52}},
 attack:{label:'Attack',duration:1.64,markers:{AttackStart:0,AttackRelease:.58,AttackImpact:.91,AttackComplete:1.64}},
 destroyed:{label:'Destroyed',duration:1.18,markers:{DestroyImpact:0,DisintegrationStart:.38,RemoveEntity:1.18}}
});

const fallback={attack:'pulse',tint:'#8deeff',joints:[[.5,.31,.52,.38],[.57,.55,.40,.50]],power:[.7,.4],cadence:1};
export const pilotHolograms=Object.freeze({
 13868:{attack:'charge',tint:'#64ddff',joints:[[.38,.32,.34,.39],[.63,.24,.40,.33]],power:[.78,1],cadence:2},
 16386:{attack:'strike',tint:'#ffc188',joints:[[.40,.42,.43,.42],[.76,.36,.36,.40]],power:[.80,.72],cadence:1},
 8732:{attack:'beam',tint:'#9dc6ff',joints:[[.17,.52,.38,.56],[.83,.52,.38,.56]],power:[1.1,1.1],cadence:1}
});
export const pilotIds=Object.keys(pilotHolograms).map(Number);
export const hologramProfile=cid=>pilotHolograms[cid]??fallback;
export const hologramMarker=(clip,marker)=>hologramClips[clip].markers[marker];

// Body poses run from the same phase as the gameplay markers. Units stay
// registered at their root, with local movement tapered toward the body.
const poses={
 summon:[[0,-.42,-.30,0],[.40,-.25,-.40,0],[.72,.38,.49,.28],[1,0,0,0]],
 hero:[[0,0,0,0],[.23,-.36,-.24,0],[.46,1,.90,.45],[.76,.34,.49,.20],[1,0,0,0]],
 effect:[[0,0,0,0],[.32,-.48,-.44,-.22],[.60,.89,.65,.30],[.83,.26,.29,.10],[1,0,0,0]],
 attack:[[0,0,0,0],[.25,-.55,-.39,-.16],[.58,1,.68,.44],[.74,.43,.36,.21],[1,0,0,0]],
 destroyed:[[0,0,0,0],[.15,-.92,-.42,-.26],[.36,.37,.16,.16],[1,-.37,-.31,-.40]]
};
function keyPose(clip,u){
 const keys=poses[clip];
 if(!keys)return [0,0,0];
 const index=keys.findIndex(k=>k[0]>=u);
 if(index<=0)return keys[Math.max(0,index)].slice(1);
 const a=keys[index-1],b=keys[index],alpha=smooth(a[0],b[0],u);
 return a.slice(1).map((v,i)=>mix(v,b[i+1],alpha));
}

export function hologramPose(cid,clip,age,idleAge=age){
 const desc=hologramClips[clip],profile=hologramProfile(cid);
 const u=desc.loop?((age/desc.duration)%1+1)%1:clamp(age/desc.duration);
 const cycle=((idleAge/desc.duration)%1+1)%1;
 const phase=2*Math.PI*(desc.loop?u:idleAge/hologramClips.idle.duration);
 const [one,two,root]=keyPose(clip,u);
 const a=Math.sin(phase*profile.cadence),b=Math.sin(phase+1.3);
 const flyer=profile.attack==='beam';
 const direction=profile.attack==='strike'?-1:1;
 const moving=clip==='attack'?smooth(.25,.54,u)*(1-smooth(.61,.99,u)):0;
 return {clip,age,u,cycle,
  alpha:clip==='summon'?smooth(.07,.29,u):clip==='destroyed'?1-smooth(.70,1,u):1,
  dissolve:clip==='destroyed'?smooth(.29,.97,u):0,
  build:clip==='summon'?smooth(.03,.82,u):1,
  rootX:(root*.047+moving*.035)*direction,
  rootY:(clip==='summon'?.12*(1-smooth(0,1,u)):0)-root*.040+a*(flyer?.013:.006),
  left:[(one*.036+a*.009)*profile.power[0]*direction,(-one*.091+a*(flyer?.043:.013))*profile.power[0]],
  right:[(two*.048+b*.009)*profile.power[1],(-two*.075+(flyer?a:b)*(flyer?.040:.011))*profile.power[1]]
 };
}

// A clip can be derived at any time from its event start. Direction and
// renderer resolution are deliberately absent from the clip clock.
export function hologramStateAt({summonedAt,action},time){
 const during=action&&time>=action.at&&time<action.at+hologramClips[action.clip].duration;
 if(during)return {clip:action.clip,at:action.at};
 const heroAt=summonedAt+hologramClips.summon.duration;
 const idleAt=heroAt+hologramClips.hero.duration;
 const clip=time<heroAt?'summon':time<idleAt?'hero':'idle';
 return {clip,at:clip==='summon'?summonedAt:clip==='hero'?heroAt:idleAt};
}

export function completeHologramSequence(pause=.9){
 return ['summon','hero','idle','effect','idle','attack','idle','destroyed'].reduce((segments,clip)=>{
  const at=segments.at(-1)?.end??0;
  segments.push({clip,at,end:at+(clip==='idle'?pause:hologramClips[clip].duration)});
  return segments;
 },[]);
}

export function episodeHologramInventory(episode,registry){
 const uses=new Map();
 function add(cid,role){
  if(registry.resolve(cid).type!=='Monster')return;
  if(!uses.has(cid))uses.set(cid,new Set());
  uses.get(cid).add(role);
 }
 for(const event of [...episode.events,...episode.normalEvents])for(const cid of event.cards)add(cid,'Summoned');
 for(const row of episode.states)for(const {cid} of row.field)add(cid,'Battlefield');
 for(const cue of episode.cues)if(cue.kind==='handtrap'||cue.kind==='effect')add(cue.cid,'Effect response');
 return Array.from(uses,([cid,roles])=>{
  const card=registry.resolve(cid);
  return {cid,name:card.name,source:card.hologram,rights:card.rights,approval:card.approval,
   scale:card.cinematicScale?.fieldHeight??card.scaleH,pivot:card.pivot,
   directions:card.hologram?[{view:'source cutout',azimuth:null}]:[],
   clips:Object.keys(hologramClips),motion:pilotHolograms[cid]?'Part-motion pilot':card.hologram?'Existing 2D preview':'Art proxy',
   review:'Private development',roles:[...roles],attack:hologramProfile(cid).attack};
 });
}
