import {cards} from '../core/presentation.mjs'
function activation(e,state){
 const k=cards[e.key]?.type
 if(k==='trap'||k==='spell')return e.chain>1?'chain':k
 if(state.before?.player===e.player&&state.before.hand?.some(c=>c.key===e.key)&&e.chain>1)return 'handtrap'
 return e.chain>1?'chain':'activate'
}
import {T,V} from './parts.mjs'
const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export function acting(p,fx,state,bank){
 const e=fx?.event,progress=fx?.progress||0
 const action=state.view?.result?.winner?(state.view.result.winner===p?'victory':'defeat'):
  e?.player===p?({summon:e.kind,activate:e.type==='activate'?activation(e,state):'activate',draw:'draw','attack-impact':'attack',damage:'damage','negate-summon':'negate',negate:'negate'}[e.type]||'ride'):
  state.braking?'brake':state.accelerating?'acceleration':Math.abs(bank)>.065?'corner':'ride'
 const pose=action==='victory'||action==='defeat'?1:fx?.major&&e?.player===p?
  ramp(progress,0,.133)*(1-ramp(progress,.38,.86)):['ride','brake','acceleration','corner'].includes(action)?0:Math.sin(Math.PI*progress)
 return [pose,action,progress]
}
export function stageSummon(C,L,fx,b,settings,riders){
 if(!fx?.major||fx.event.type!=='summon'||settings.reduce)return 0
 const t=fx.progress,k=fx.event.kind,swivel=({xyz:1,fusion:-1,link:.34,ritual:.08,synchro:.5,pendulum:-.58})[k]??0
 const lift=ramp(t,.02,.31)*(1-ramp(t,.86,1)),launch=ramp(t,.27,.53)
 const interval=(t-.61)*swivel,far=b>.5
 const run=ramp(t,.22,.47)*(1-ramp(t,.52,.76))
 const drive=k==='synchro'?1.32*run:k==='fusion'?.58*run:k==='xyz'?-.74*run:0
 const x=1.6+interval*2-drive*.32,z=(far?-5:0)+(far?-1:1)*(5.2+2.08*launch-drive)
 C.lerp(V(x,k==='ritual'?1.68:.97+Math.cos(t*5)*.18,z),lift)
 L.lerp(V(-.81+interval,1.65+.38*launch+.22*drive,-2.25),lift)
 // Camera moves on the same side of the route as the selected composition.
 // In shared play the physical seat may be swapped, so resolve the subject
 // from the current bike, never from a fixed Player 1 / Player 2 assumption.
 const unit=riders?.[fx.event.player]
 const rider=unit?.base?.position
 const hold=ramp(t,0,.079)*(1-ramp(t,.185,.323))
 if(rider&&hold>0){
   const side=far?-1:1,reach=ramp(t,.03,.21)
   const offset=far?-1:1
   const focal=V(rider.x+.435*offset,1.347,rider.z+.19)
   const dolly=V(rider.x+offset*(1.32-.48*reach),1.31+.16*reach,rider.z+side*(1.94-.37*reach))
   // The rider stays on the right of the action cel framing.
   focal.x-=.83*offset
   if(k==='synchro'&&unit.body){
    const head=unit.body.getObjectByName('Character1_Head'),hand=unit.body.getObjectByName('Character1_LeftHand')
    if(head&&hand){
     const local=o=>unit.base.parent.worldToLocal(o.getWorldPosition(V()))
     const reach=ramp(t,.093,.237),face=local(head),palm=local(hand)
     focal.copy(face).lerp(palm,.38*reach)
     focal.x-=.288
     focal.y-=.056
     dolly.copy(face).add(V(.47+.60*reach,.24-.31*reach,1.15+.455*reach))
     if(far)dolly.x+=1.62*Math.sin(Math.PI*hold)
    }
   }
   const visibility=ramp(Math.abs(b-.5),.32,.48)
   C.lerp(dolly,hold*visibility)
   L.lerp(focal,hold*visibility)
 }
 if(k==='synchro'){
   const charge=ramp(t,.342,.575)*(1-ramp(t,.582,.683))
   const settle=ramp(t,.50,.656)*(1-ramp(t,.78,.987))
   const sweep=(far?-1:1)
   C.x+=sweep*(-1.07*charge+1.08*settle)
   C.z+=sweep*(-1.60*charge+.67*settle)
   C.y+=.28*charge+.31*settle
   L.y-=.32*charge+.34*settle
   L.x+=.28*sweep*charge
   const sweepOut=ramp(t,.578,.690)*(1-ramp(t,.798,.992))
   C.lerp(V(3.63,.79,far?-11.86:6.06),sweepOut)
   L.lerp(V(far?.39:-.78,1.93,-2.37),sweepOut)
 }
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
