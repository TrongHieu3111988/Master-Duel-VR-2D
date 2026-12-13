import {T,V} from './parts.mjs'
const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export function acting(p,fx,state,bank){
 const e=fx?.event,progress=fx?.progress||0
 const action=state.view?.result?.winner?(state.view.result.winner===p?'victory':'defeat'):
  e?.player===p?({summon:e.kind,activate:'activate',draw:'draw','attack-impact':'attack',damage:'damage','negate-summon':'negate',negate:'negate'}[e.type]||'ride'):
  state.braking?'brake':state.accelerating?'acceleration':Math.abs(bank)>.065?'corner':'ride'
 const pose=action==='victory'||action==='defeat'?1:fx?.major&&e?.player===p?
  ramp(progress,0,.2)*(1-ramp(progress,.38,.86)):['ride','brake','acceleration','corner'].includes(action)?0:Math.sin(Math.PI*progress)
 return [pose,action,progress]
}
export function stageSummon(C,L,fx,b,settings){
 if(!fx?.major||fx.event.type!=='summon'||settings.reduce)return 0
 const t=fx.progress,k=fx.event.kind,swivel=({xyz:1,fusion:-1,link:.34,ritual:.08,synchro:.5,pendulum:-.58})[k]??0
 const lift=ramp(t,.02,.31)*(1-ramp(t,.86,1)),launch=ramp(t,.27,.53)
 const interval=(t-.61)*swivel,far=b>.5
 const run=ramp(t,.22,.47)*(1-ramp(t,.52,.76))
 const drive=k==='synchro'?1.32*run:k==='fusion'?.58*run:k==='xyz'?-.74*run:0
 const x=1.6+interval*2-drive*.32,z=(far?-5:0)+(far?-1:1)*(5.2+2.08*launch-drive)
 C.lerp(V(x,k==='ritual'?1.68:.97+Math.cos(t*5)*.18,z),lift)
 L.lerp(V(-.81+interval,1.65+.38*launch+.22*drive,-2.25),lift)
 return lift
}
export function riderBounds(camera,bikes){
 const projected={}
 for(const id of ['y','a']){
  const b=bikes[id].base
  const points=[[0,1.41,.19],[0,.03,.76],[0,.03,-.76]].map(p=>{
   const u=b.localToWorld(V(...p)).project(camera)
   return [Math.round((1+u.x)*500)/1000,Math.round((1-u.y)*500)/1000]
  })
  const [x,y]=points[0]
  projected[id]={points,safe:x>.184&&x<.816&&y>.142&&y<.749}
 }
 return projected
}
