import {resolve} from 'node:path'
import fs from 'node:fs'
const {canvas,model}=await import(resolve('qa/head.mjs'))
const {T}=await import(resolve('dist/world/parts.mjs'))
const {createStudio}=await import(resolve('dist/studio.mjs'))
const c=canvas(640,360),studio=createStudio(c,640,360,model)
studio.root.background=new T.Color(0x192338)
const dst=process.env.OUT
fs.mkdirSync(dst,{recursive:true})
let i=0
for(const [id,action,n,view] of [['y','ride',48],['a','corner',36],['y','activate',31],['a','synchro',31],['y','synchro',31,'face'],['a','damage',31,'face']]){
 await studio.select(id)
 studio.preset(view||'three')
 for(let j=0;j<n;j++){
  studio.draw(action,j/n,{})
  fs.writeFileSync(dst+'/'+String(i++).padStart(4,'0')+'.jpg',c.capture().toBuffer('image/jpeg',96))
 }
 console.log(id,action,i)
}
