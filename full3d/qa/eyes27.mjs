import {canvas,model} from './head.mjs'
import {T,V} from '../dist/world/parts.mjs'
import {createStudio} from '../dist/studio.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.OUT,c=canvas(640,384),studio=createStudio(c,640,384,model)
fs.mkdirSync(dir,{recursive:true})
studio.root.background=new T.Color(0x152439)
const shifts={}
for(const id of ['y','a']){
 await studio.select(id)
 const eyes=(id==='y'?['Character1_LeftEye','Character1_RightEye']:['eyeBase_L','eyeBase_R']).map(k=>studio.root.getObjectByName(k))
 const mount=studio.root.getObjectByName('Suspended chassis')
 const centers=[]
 function get(j,k){
  const iris=studio.root.getObjectByName(id==='a'?'Eyeball':k?'eye_R_old':'eye_L_old')
  const index=iris.skeleton.bones.indexOf(j),{skinIndex,skinWeight}=iris.geometry.attributes
  const p=V(),sum=V()
  let count=0
  for(let i=0;i<skinIndex.count;i++){
   if(skinIndex.getX(i)!==index||skinWeight.getX(i)<.5)continue
   iris.getVertexPosition(i,p).applyMatrix4(iris.matrixWorld)
   sum.add(p);count++
  }
  assert(count>0)
  return sum.multiplyScalar(1/count)
 }
 for(const key of ['left','right','up','down','card','hologram','blink','half','A','E','I','O','U','MBP','FV','LTD']){
  const vowel=/^[A-Z]/.test(key)
  mount.userData.performance25.blink=key==='blink'?1:key==='half'?.5:0
  for(const angle of vowel?[0,1]:[0]){
   studio.preset('face');studio.orbit(angle?1.15:-.31,0,.47)
   studio.draw('ride',.34,{eyeTarget:vowel?'road':key,viseme:vowel?key:'rest'})
   if(['left','right'].includes(key))centers.push(eyes.map(get))
   assert.equal(c.getContext().getError(),0)
   fs.writeFileSync(dir+'/'+id+'-'+key+(angle?'-side':'')+'.jpg',c.capture().toBuffer('image/jpeg',96))
  }
 }
 shifts[id]=centers[0].map((p,i)=>1000*p.distanceTo(centers[1][i]))
 assert(shifts[id].every(x=>x>.15&&x<12))
}
console.log(shifts)
fs.writeFileSync(dir+'/shifts.json',JSON.stringify(shifts))
