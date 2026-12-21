import {model} from '../../qa/head.mjs'
import {V,group} from '../../dist/world/parts.mjs'
import {rig,saddle} from '../../dist/world/rider.mjs'
import {keyPose} from '../../dist/world/acting.mjs'
for(const id of ['y','a']){
 const m=await model('models/'+(id==='a'?'yuji-rider':'Yukira_v8')+'.glb'),mount=group(null),move=rig(m,id,mount)
 const get=k=>m.getObjectByName('Character1_'+k).getWorldPosition(V())
 for(let action of ['ride','activate','synchro','fusion','xyz','pendulum','ritual','link','attack','damage','victory','defeat','negate','brake','acceleration','corner']){
  let hand=0,foot=0,hip=0
  for(let i=0;i<21;i++){
   const p=i/20,t=3*p,g=['ride','brake','acceleration','corner'].includes(action)?0:Math.sin(p*Math.PI),bank=action==='corner'?.4*Math.cos(2*Math.PI*p):0
   const e=keyPose(action,p,g,t,42,bank,id)
   move(t,g,bank,action,p,42,true)
   for(const sign of [1,-1]){
    const side=sign===1?'Left':'Right',contact=e.contact.clone();contact.x*=sign
    if(!e.stretch||e.side!==sign)hand=Math.max(hand,get(side+'Hand').distanceTo(contact))
    foot=Math.max(foot,get(side+'Foot').distanceTo(V(sign*.258,.345,-.31)))
   }
   hip=Math.max(hip,get('Hips').distanceTo(saddle(id)))
  }
  console.log(id,action,...[hand,foot,hip].map(x=>Math.round(x*1000)))
 }
}
