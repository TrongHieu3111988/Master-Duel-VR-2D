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
 start:[[.08,'E',.54],[.23,'I',.32],[.31,'rest',0],[.39,'U',.42],[.58,'E',.78],[.75,'U',.29]],
 synchro:[[.085,'I',.48],[.14,'E',.22],[.205,'O',.65],[.25,'rest',0],[.315,'A',.69],[.353,'rest',0],[.43,'U',.61],[.53,'I',.21],[.62,'rest',0]],
 fusion:[[.085,'U',.42],[.145,'I',.23],[.19,'O',.44],[.25,'rest',0],[.32,'A',.68],[.38,'rest',0],[.45,'U',.55],[.55,'rest',0]],
 attack:[[.12,'A',.35],[.27,'rest',0],[.41,'A',.83],[.54,'E',.51],[.7,'rest',0]],
 activate:[[.07,'A',.33],[.16,'I',.3],[.23,'A',.48],[.3,'I',.22],[.45,'E',.66],[.56,'I',.21],[.61,'rest',0],[.68,'A',.47],[.76,'I',.31],[.83,'E',.53]],
 summon:[[.105,'E',.36],[.2,'I',.45],[.25,'rest',0],[.36,'A',.76],[.41,'rest',0],[.52,'U',.54],[.61,'rest',0]]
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
 const blink=Math.max(lid*(1-.94*stamp)*(1-.77*surprise),close)
 const accent=smoothstep(progress,.04,.17)*(1-smoothstep(progress,.3,.62))
 const arch=accent*(s.rival?.26:.11)*effort
 const smirk=s.rival&&!hit&&!down&&action!=='attack'?(1-effort)*.21+.15*accent:0
 const cues=control.cues||speech[action]||(['spell','trap','chain'].includes(action)?speech.activate:speech.summon)
 const explicit=control.viseme&&control.viseme!=='auto'
 const lip=explicit?{[control.viseme]:.73*strength}:control.cues||!manual&&chant>0?
  mouths(cues,progress,control.cues?1:Math.min(1,effort*1.7)):surprise?{O:open}:{A:open}
 const rest=1-clamp(Object.values(lip).reduce((a,b)=>a+b,0),0,1)
 for(const [a,keys] of faces){
  for(const [k,i] of keys){
   let w=0
   if(/eye_def_c$|eye_close1[rl]$|blink$/.test(k))w=blink
   else if(/blw_ang1|brw_ang[rl]/.test(k))w=clamp(angry+.16*stamp,0,1)
   else if(/eye_ang1/.test(k))w=tense*(1-blink)
   else if(/eye_conf|eye_open[rl]/.test(k))w=surprise*(1-blink)*.68
   else if(/blw_sap|brw_sad[rl]/.test(k))w=worry
   else if(/blw_conf|brw_sup[rl]/.test(k))w=surprise*.74+arch
   else if(/mth_smile1|mth_r1/.test(k))w=Math.min(.93,smile+smirk)*rest
   else if(/mth_[aiueo]$/.test(k))w=Math.min(.61,(lip[k.at(-1).toUpperCase()]||0)*(k.endsWith("_a")?.78:.89))
   else if(/eye_smile1|eye_lgh[rl]$/.test(k))w=smile*.48*(1-blink)
   else if(/blw_smile1/.test(k))w=smile*.38
   else if(/mth_sap$/.test(k))w=worry*.73*rest
   else if(/mth_ang1$/.test(k))w=angry*.29*rest
   a[i]+=blend*(w-a[i])
  }
 }
}
