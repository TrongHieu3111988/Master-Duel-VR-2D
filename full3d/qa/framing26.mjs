import {canvas,model} from './head.mjs'
import fs from 'node:fs'
import {scene} from '../dist/world/scene.mjs'
import {measure,overlap,reference} from '../dist/world/framing26.mjs'
const out=process.env.OUT
fs.mkdirSync(out,{recursive:true})
const c=canvas(960,540)
const opts={capture:true,cut:true}
const s=scene(c,960,540,opts,model);await s.ready
for(const angle of ['A','B']){
 s.render(1/30,{angle,mode:'duel',speed:151,distance:131,previewTime:1.8})
 const m=measure(s.camera,s.riders,'y',angle,s.stage)
 console.log(angle,JSON.stringify(m,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
 fs.writeFileSync(out+'/'+angle+'.jpg',c.capture().toBuffer('image/jpeg',95))
}
