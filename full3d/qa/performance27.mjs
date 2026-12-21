// Run from either checkout with OUT set to a distinct directory.
// Offline frame stepping, NOT a runtime performance test.
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {canvas,model}=await import(resolve('qa/head.mjs'))
const {T}=await import(resolve('dist/world/parts.mjs'))
const {createStudio}=await import(resolve('dist/studio.mjs'))
const c=canvas(640,360),studio=createStudio(c,640,360,model)
studio.root.background=new T.Color(0x152439)
const dest=process.env.OUT,sample=process.argv.includes('--sample')
const schedule=[['ride','side',48],['ride','face',96],['activate','three',62],['synchro','three',65],['synchro','face',41]]
for(const id of ['y','a']){
 await studio.select(id)
 const mount=studio.root.getObjectByName('Suspended chassis')
 let n=0
 fs.mkdirSync(dest+'/'+id,{recursive:true})
 for(const [action,view,N] of schedule){
  studio.preset(view)
  if(view==='face')studio.orbit(-.23,0,.65)
  if(view==='three')studio.orbit(-.14,-.054,.985)
  for(let j=0;j<N;j++,n++){
   if(sample&&![0,Math.floor(N*.31),Math.floor(N*.48),Math.floor(N*.86)].includes(j))continue
   const p=j/N,face=view==='face'&&action==='ride'
   const eyeTarget=face?['left','right','card','hologram'][Math.floor(j/24)]:'auto'
   mount.userData.performance25.blink=face?Math.max(0,1-Math.abs((j%48)-23)/3):undefined
   mount.userData.performance25.eyeTarget=eyeTarget
   const viseme=face?['rest','A','E','I','O','U','MBP','FV','LTD','rest'][Math.floor(10*p)]:'auto'
   const expression=face?(j<48?'focused':'confident'):'auto'
   studio.draw(action,action==='ride'?j/96:p,{eyeTarget,viseme,expression})
   assert.equal(c.getContext().getError(),0)
   fs.writeFileSync(dest+'/'+id+'/'+String(n).padStart(4,'0')+'.jpg',c.capture().toBuffer('image/jpeg',95))
  }
 }
 console.log(id,n)
}
