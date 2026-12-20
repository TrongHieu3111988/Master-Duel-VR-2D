import {canvas,model} from './head.mjs'
import {scene} from '../dist/world/scene.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const c=canvas(384,216),s=scene(c,384,216,{capture:true,cut:true,quality:'High'},model)
await s.ready
const loops=[],gl=c.getContext()
for(let lap=0;lap<3;lap++){
 let rows=[]
 for(let i=0;i<48;i++){
  const distance=s.road.len*i/48
  s.render(.033,{angle:'B',distance,speed:150});await s.flush()
  const stats=s.stats()
  rows.push({distance,...stats.station,...s.renderer.info.memory,calls:s.renderer.info.render.calls,gl:gl.getError()})
 }
 loops.push(rows)
 console.log(rows.at(-1))
}
fs.writeFileSync(process.env.OUT+'/stream.json',JSON.stringify(loops,null,1))
assert(loops.at(-1).at(-1).evictions>=3)
assert(loops.flat().every(r=>!r.gl&&!r.failures))
assert(loops[2].at(-1).geometries<=loops[1].at(-1).geometries+1)
s.dispose()
