import {canvas,model} from './head.mjs'
import {rig} from '../dist/world/rider.mjs'
import {T,V,group} from '../dist/world/parts.mjs'
import {createStudio} from '../dist/studio.mjs'
import fs from 'node:fs'
const dir=process.env.OUT
fs.mkdirSync(dir,{recursive:true})
const c=canvas(960,540),studio=createStudio(c,960,540,model)
studio.root.background=new T.Color(0x192338)
const rows=[]
for(const id of ['y','a']){
 const m=await model('models/'+(id==='a'?'yuji-rider':'Yukira_v8')+'.glb'),mount=group(null),move=rig(m,id,mount)
 const get=k=>m.getObjectByName('Character1_'+k).getWorldPosition(V())
 for(const action of ['ride','corner','acceleration','brake','synchro','activate','attack']){
  const values=[]
  for(let i=0;i<=60;i++){
   const p=i/60,t=3*p,g=['ride','brake','acceleration','corner'].includes(action)?0:Math.sin(p*Math.PI)
   move(t,g,action==='corner'?.3*Math.sin(2*Math.PI*p):0,action,p,42,true)
   const k=action==='attack'?'Left':'Right'
   const a=get(k+'Arm'),b=get(k+'ForeArm'),h=get(k+'Hand')
   const elbow=T.MathUtils.radToDeg(a.clone().sub(b).angleTo(h.clone().sub(b)))
   values.push(elbow)
   if(i===10&&action==='ride')console.log(id,'arm/elbow/wrist',...[a,b,h].map(v=>v.toArray().map(n=>+n.toFixed(3))))
  }
  rows.push({id,action,min:+Math.min(...values).toFixed(1),max:+Math.max(...values).toFixed(1)})
 }
 await studio.select(id)
 for(const v of ['side','three','front']){studio.preset(v);studio.draw('ride',.25,{});fs.writeFileSync(dir+'/'+id+v+'.jpg',c.capture().toBuffer('image/jpeg',96))}
}
console.table(rows)
fs.writeFileSync(dir+'/angles.json',JSON.stringify(rows,null,1))
