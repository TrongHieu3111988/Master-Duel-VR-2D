import fs from 'node:fs'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const {canvas,model}=await import(resolve('qa/head.mjs'))
const {loadImage}=createRequire(resolve('qa/head.mjs'))('@napi-rs/canvas')
const {scene}=await import(resolve('dist/world/scene.mjs'))
fs.mkdirSync(process.env.OUT,{recursive:true})
const w=960,h=540,c=canvas(w,h)
const s=scene(c,w,h,{cityArt:{atlas:await loadImage('dist/art/atlas.webp')},capture:true,cut:true,flash:.7,low:false},model)
await s.ready
const gl=c.getContext('webgl2')
for(const [angle,distance,mode] of [['A',131],['B',131],['A',131,'aerial'],['A',286,'district'],['A',373],['B',216],['A',37],['A',260],['B',475],['A',1632],['A',770],['B',870],['A',1234]]){
 s.render(1/30,{distance,mode,angle,radius:100,elevation:42,azimuth:3.02,aim:36,speed:161,previewTime:1.8})
 fs.writeFileSync(process.env.OUT+'/'+angle+distance+(mode||'')+'.jpg',c.capture().toBuffer('image/jpeg',97))
 console.log(distance,angle,mode||'',s.renderer.info.render.calls,s.renderer.info.render.triangles,gl.getError(),s.camera.position.toArray().map(Math.round),s.stage.position.toArray().map(Math.round))
}
console.log(s.road.len)
