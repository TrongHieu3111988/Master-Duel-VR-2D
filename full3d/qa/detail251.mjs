import {canvas,model} from './head.mjs'
import {createStudio} from '../dist/studio.mjs'
import fs from 'node:fs'
const c=canvas(864,540),studio=createStudio(c,864,540,model)
const out=process.env.OUT
fs.mkdirSync(out,{recursive:true})
for(const rider of ['y','a']){
 await studio.select(rider)
 for(const k of ['boot','grip','fork','face']){
  studio.preset(k)
  studio.draw('ride',.11,{})
  fs.writeFileSync(out+'/'+rider+'-'+k+'.jpg',c.capture().toBuffer('image/jpeg',97))
 }
}
