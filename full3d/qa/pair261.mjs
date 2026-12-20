// Execute from the candidate and V26 roots separately, sharing identical QA inputs.
import {canvas,model} from './head.mjs'
import fs from 'node:fs'
import {scene} from '../dist/world/scene.mjs'
import {env} from './core-env.mjs'
import {observe} from '../dist/core/observe.mjs'
import {requestArt} from '../dist/world/artwork.mjs'
import {loadImage} from '@napi-rs/canvas'
const out=process.env.OUT
fs.mkdirSync(out,{recursive:true})
const c=canvas(1280,720),gl=c.getContext(),s=scene(c,1280,720,{capture:true,cut:true,quality:'High',cityArt:{atlas:await loadImage('dist/art/atlas.webp')}},model)
await s.ready
const z=observe(env,'stardust','Full',5)
await Promise.all(Object.values(z.view.players).flatMap(p=>p.field.filter(m=>m.face&&m.key).map(m=>requestArt(m.key))))
const info=[]
for(const angle of ['A','B'])for(const [shape,d] of [['straight',337],['left',1183],['right',805]]){
 const ms=[]
 for(let i=-6;i<18;i++){
  const state={...z,angle,fx:null,distance:d+.7*i,previewTime:1.8+i/60}
  const a=performance.now()
  s.render(1/60,state)
  gl.finish()
  if(i===-6)await s.flush?.()
  if(i>=0)ms.push(performance.now()-a)
  if(i===0){
   const {road,vanish,boxes}=s.composition('y',angle)
   info.push({angle,shape,d,road,vanish,boxes,calls:s.renderer.info.render.calls,tris:s.renderer.info.render.triangles,ms})
   fs.writeFileSync(out+'/'+shape+angle+'.jpg',c.capture().toBuffer('image/jpeg',95))
  }
 }
 if(gl.getError())throw Error('GL failure')
}
console.log({renderer:gl.getParameter(gl.RENDERER),programs:s.renderer.info.programs.length,version:gl.getParameter(gl.VERSION)})
fs.writeFileSync(out+'/metrics.json',JSON.stringify(info))
s.dispose()
