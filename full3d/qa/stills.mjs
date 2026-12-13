import {canvas,model} from './head.mjs'
import {createStudio} from '../dist/studio.mjs'
import fs from 'node:fs'
fs.mkdirSync('evidence',{recursive:true})
const c=canvas(1200,840),s=createStudio(c,1200,840,model)
for(const [id,preset,action,name] of [['baronne','front','idle','baronne'],['stardust','front','idle','hero'],['y','face','synchro','yukira-close'],['a','face','activate','agoni-close'],['y','three','corner','bank'],['a','side','ride','bike']]){
 await s.select(id,id==='a'?'a':'y');s.preset(preset);s.draw(action,.35)
 const pic=c.capture()
 fs.writeFileSync('evidence/'+name+'.jpg',pic.toBuffer('image/jpeg',95))
}
