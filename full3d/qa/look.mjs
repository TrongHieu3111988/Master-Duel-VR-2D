import {model,canvas} from './head.mjs'
import {scene} from '../dist/world/scene.mjs'
import fs from 'node:fs'
const c=canvas(960,540),s=scene(c,960,540,{capture:true,cut:true},model)
await s.ready
for(let name of ['title','A','B','aerial']){
 s.render(.1,{angle:name,mode:name,distance:37});fs.writeFileSync('/tmp/'+name+'.jpg',c.capture().toBuffer('image/jpeg',91));console.log(s.renderer.info.render)
}
