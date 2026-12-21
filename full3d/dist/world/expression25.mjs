import {T} from './parts.mjs'
const {clamp,smoothstep}=T.MathUtils
// anger, tension, smile, worry, surprise, dropped eyelid, mouth aperture
const moods={
 neutral:[0,0,0,0,0,0,0], focused:[.42,.24,0,0,0,.04,0],
 confident:[.19,.25,.64,0,0,0,0], determined:[.74,.3,0,0,0,.08,.14],
 triumphant:[0,0,.87,0,0,.07,.15], surprised:[0,0,0,.14,.67,0,.35],
 concerned:[0,0,0,.68,.18,.07,0], angry:[.95,.51,0,0,0,.04,.43],
 frustrated:[.41,.11,0,.54,0,.26,0], shocked:[0,0,0,.19,.95,0,.68],
 defeated:[0,0,0,.88,0,.77,.06]
}
// Normalized acting beats for unvoiced barks. Override with aligned
// [eventPhase, viseme, aperture] cues when a recording is available.
export const speech={
 start:[[.04,'LTD',.56],[.08,'E',.54],[.23,'I',.32],[.31,'rest',0],[.34,'LTD',.53],[.39,'U',.42],[.58,'E',.78],[.75,'U',.29]],
 synchro:[[.085,'I',.48],[.14,'E',.22],[.205,'O',.65],[.25,'rest',0],[.315,'A',.69],[.353,'MBP',.85],[.43,'U',.61],[.53,'I',.21],[.62,'rest',0]],
 fusion:[[.04,'FV',.74],[.085,'U',.42],[.145,'I',.23],[.19,'O',.44],[.25,'rest',0],[.32,'A',.68],[.38,'MBP',.78],[.45,'U',.55],[.55,'rest',0]],
 xyz:[[.064,'E',.51],[.115,'I',.25],[.19,'I',.47],[.27,'E',.25],[.32,'A',.67],[.39,'MBP',.8],[.475,'U',.56],[.55,'rest',0]],
 ritual:[[.065,'I',.48],[.113,'LTD',.47],[.187,'U',.47],[.245,'LTD',.58],[.336,'A',.66],[.384,'MBP',.88],[.46,'U',.53],[.55,'rest',0]],
 pendulum:[[.035,'MBP',.7],[.084,'E',.49],[.137,'LTD',.57],[.188,'U',.4],[.22,'LTD',.65],[.265,'MBP',.68],[.338,'A',.69],[.4,'MBP',.83],[.48,'U',.53],[.55,'rest',0]],
 link:[[.056,'LTD',.73],[.131,'I',.59],[.201,'E',.21],[.25,'rest',0],[.31,'A',.7],[.375,'MBP',.8],[.45,'U',.54],[.55,'rest',0]],
 negate:[[.12,'O',.28],[.27,'rest',0],[.39,'E',.55],[.48,'I',.31],[.56,'rest',0]],
 attack:[[.12,'A',.35],[.27,'LTD',.86],[.41,'A',.83],[.54,'E',.51],[.7,'rest',0]],
 activate:[[.07,'A',.33],[.16,'I',.3],[.23,'A',.48],[.246,'LTD',.74],[.3,'I',.22],[.355,'FV',.73],[.45,'E',.66],[.56,'I',.21],[.61,'rest',0],[.68,'A',.47],[.76,'FV',.69],[.83,'E',.53]],
 summon:[[.105,'E',.36],[.2,'I',.45],[.25,'rest',0],[.36,'A',.76],[.41,'MBP',.8],[.52,'U',.54],[.61,'rest',0]]
}
function mouths(cues,p,amount){
 const output={}
 let a=[0,'rest',0],b
 for(const next of cues){
  if(next[0]>p){b=next;break}
  a=next
 }
 b??=[1,'rest',0]
 const f=smoothstep(p,a[0],b[0])
 output[a[1]]=a[2]*(1-f)*amount
 output[b[1]]=(output[b[1]]||0)+b[2]*f*amount
 return output
}
export function facePose(faces,t,s,control={},blend=1){
 const {hit,down,grin,effort,chant,action,progress,stamp}=s
 const mood=down?'defeated':action==='negate'?'frustrated':hit?'shocked':action==='victory'?'triumphant':
   grin?'confident':action==='attack'?'angry':chant?'determined':'focused'
 const manual=moods[control.expression]
 const m=manual||moods[mood],strength=clamp(control.strength??1,0,1)
 const amount=manual?strength:Math.max(hit,down,grin,effort),weights=m.map((v,i)=>v*amount+(manual?0:moods.focused[i]*(1-amount)))
 const [angry,tense,smile,worry,surprise,close,open]=weights
 // The closing lid moves faster than the opening lid. Reserve the apex of a gesture for eye contact.
 const phase=(t+.54+.07*Math.sin(t*1.2)+(s.rival?.93:0))%3.87
 const lid=smoothstep(phase,0,.055)*(1-smoothstep(phase,.078,.202))
 const recoil=action==='negate'?effort*smoothstep(progress,.085,.17)*(1-smoothstep(progress,.175,.33)):0
 const focus=effort*smoothstep(progress,.18,.29)*(1-smoothstep(progress,.31,.44))
 const follow=s.lidFollow||0
 const lower=clamp(close+.38*recoil+.083*focus+Math.max(0,follow)*.85,0,.86)
 const blink=control.blink!=null?clamp(control.blink,0,1):lower+(1-lower)*lid*(1-.96*stamp)*(1-.77*surprise)
 const accent=smoothstep(progress,.04,.17)*(1-smoothstep(progress,.3,.62))
 const arch=accent*(s.rival?.26:.11)*effort
 const smirk=s.rival&&!hit&&!down&&action!=='attack'?(1-effort)*.21+.15*accent:0
 const cues=control.cues||speech[action]||(['spell','trap','handtrap','chain'].includes(action)?speech.activate:speech.summon)
 const explicit=control.viseme&&control.viseme!=='auto'
 const lip=explicit?{[control.viseme]:.73*strength}:control.cues||!manual&&chant>0?
  mouths(cues,progress,control.cues?1:Math.min(1,effort*1.7)):surprise?{O:open}:{A:open}
 const rest=1-clamp(Object.values(lip).reduce((a,b)=>a+b,0),0,1)
 // Coarticulate consonants from the supplied vowel, neutral and lip
 // tension channels. No synthesized teeth or sampled voice data.
 const fv=lip.FV||0,stop=lip.LTD||0,press=lip.MBP||0
 lip.I=(lip.I||0)+.23*fv+.079*stop
 lip.U=(lip.U||0)+.12*fv
 lip.E=(lip.E||0)+.31*stop
 lip.A=(lip.A||0)+.086*stop
 for(const [a,keys] of faces){
  for(const [k,i] of keys){
   let w=0
   if(/eye_def_c$|eye_close1[rl]$|blink$/.test(k))w=blink
   else if(/blw_ang1|brw_ang[rl]/.test(k))w=clamp(angry+.16*stamp*effort+.14*focus,0,1)
   else if(/eye_ang1/.test(k))w=(tense+.15*focus)*(1-blink)
   else if(/eye_conf|eye_open[rl]/.test(k))w=(surprise*.68+.12*stamp*effort+Math.max(0,-follow)*1.32)*(1-blink)
   else if(/blw_sap|brw_sad[rl]/.test(k))w=worry
   else if(/blw_conf|brw_sup[rl]/.test(k))w=Math.min(1,surprise*.74+arch+.21*recoil)
   else if(/mth_smile1|mth_r1/.test(k))w=Math.min(.93,smile+smirk)*rest
   else if(/mth_[aiueo]$/.test(k))w=Math.min(.61,(lip[k.at(-1).toUpperCase()]||0)*(k.endsWith("_a")?.78:.89))
   else if(/eye_smile1|eye_lgh[rl]$/.test(k))w=smile*.48*(1-blink)
   else if(/blw_smile1/.test(k))w=smile*.38
   else if(/mth_sap$/.test(k))w=worry*.73*rest
   else if(/mth_ang1$/.test(k))w=angry*.29*rest+.16*fv+.12*press
   else if(/mth_n$/.test(k))w=.44*press+.15*fv
   a[i]+=blend*(w-a[i])
  }
 }
}

// Eye control in the head frame. Agoni's two weighted eye joints have
// different rest rotations, so the common gaze is applied before each bind
// rotation. Yukira's supplied iris patches are rigidly bound to Head. Set
// the pivot behind the patch, leaving lids, lashes and sclera on Head.
const targets={
 road:[0,0,0],left:[.155,0,0],right:[-.155,0,0],up:[0,-.093,0],down:[0,.093,0],
 opponent:[-.132,-.022,.012],card:[.073,.096,.033],materials:[.082,-.047,.014],
 hologram:[.038,-.104,.007],attack:[-.118,-.041,.007]
}
export function bindEyes(model,id){
 const y=id==='y',head=model.getObjectByName('Character1_Head'),sides=[]
 if(!head)return
 for(const [name,key,sign] of [['Left','L',1],['Right','R',-1]]){
  const joint=model.getObjectByName(y?'Character1_'+name+'Eye':'eyeBase_'+key)
  const patch=model.getObjectByName(y?'eye_'+key+'_old':'Eyeball')
  if(!joint||!patch?.isSkinnedMesh)continue
  const skin=patch.skeleton,index=skin.bones.indexOf(joint)
  if(index<0)continue
  if(y&&!joint.userData.iris27){
   const pivot=new T.Vector3(.024*sign,.084,.057)
   const delta=joint.position.clone().sub(pivot)
   const inverse=skin.boneInverses[index].clone().premultiply(new T.Matrix4().makeTranslation(...delta.toArray()))
   joint.position.copy(pivot)
   // Copy on bind so another rider's reference skeleton and source geometry
   // remain valid even in a studio with several model instances.
   const weights=patch.geometry.clone()
   const {skinWeight,skinIndex}=weights.attributes
   for(let i=0;i<skinIndex.count;i++){
    skinIndex.setXYZW(i,index,0,0,0);skinWeight.setXYZW(i,1,0,0,0)
   }
   patch.geometry=weights
   const inv=[...skin.boneInverses];inv[index]=inverse
   patch.bind(new T.Skeleton(skin.bones,inv),patch.bindMatrix)
   joint.userData.iris27=true
  }
  sides.push({sign,name,joint,bind:joint.quaternion.clone(),yaw:0,pitch:0})
 }
 const dir=new T.Vector3(),view=new T.Quaternion(),angles=new T.Euler()
 return (t,s,control={},blend=1)=>{
  const {progress:p,action,effort,focus,stamp,hit,down}=s
  const follow=smoothstep(p,.16,.285)*(1-smoothstep(p,.69,.92))
  const track=['synchro','xyz','ritual','link','fusion','pendulum','normal','special'].includes(action)
  const seek=track?follow:0
  const attention=action==='attack'?.095*effort:action==='victory'?.085:0
  const x=-s.look*.34+.008*Math.sin(t*3.6)+s.side*(.119*focus-.048*stamp)+.052*seek-.078*hit-attention
  const y=.099*focus-.069*stamp+.075*down-.055*seek+.033*hit
  let elevation=0
  for(const eye of sides){
   const key=control['eye'+eye.name]??control.eyeTarget
   let [yaw,pitch,vergence]=targets[key]??[x,y,.026*focus+.01*seek]
   if(key?.isVector3){
    head.worldToLocal(dir.copy(key)).sub(eye.joint.position)
    yaw=Math.atan2(dir.x,dir.z)
    pitch=-Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
    vergence=0
   }
   eye.yaw+=blend*(clamp(yaw-vergence*eye.sign,-.163,.163)-eye.yaw)
   eye.pitch+=blend*(clamp(pitch,-.107,.107)-eye.pitch)
   const scale=id==='y'?.61:1
   eye.joint.quaternion.copy(view.setFromEuler(angles.set(eye.pitch*scale,eye.yaw*scale,0,'YXZ'))).multiply(eye.bind)
   elevation+=eye.pitch
  }
  s.lidFollow=elevation/Math.max(1,sides.length)
 }
}
