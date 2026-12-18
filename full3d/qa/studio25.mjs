import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {canvas,model}=await import(resolve('qa/head.mjs'))
const {createStudio}=await import(resolve('dist/studio.mjs'))
const c=canvas(640,396),studio=createStudio(c,640,396,model)
const out=process.env.Q
import {mkdirSync} from 'node:fs'
mkdirSync(out+'/inspect',{recursive:true})
function save(k){writeFileSync(out+'/inspect/'+k+'.jpg',c.capture().toBuffer('image/jpeg',91))}
for(const id of ['y','a']){
 const info=await studio.select(id)
 studio.preset('face')
 for(const pass of ['beauty','albedo','normal','weights']){
  studio.draw('ride',.12,{pass,joint:'Head',expression:'determined',viseme:'A',strength:1})
  save(id+pass)
 }
 studio.preset('three')
 const palm=studio.root.getObjectByName("Character1_LeftHand")
 const a=palm.getWorldPosition(palm.position.clone())
 studio.draw('synchro',.43,{contacts:true})
 assert(palm.getWorldPosition(palm.position.clone()).distanceTo(a)>.12)
 assert(Object.keys(studio.contacts()).length>=4)
 console.log(id,JSON.stringify(studio.contacts()),info.meshes)
 save(id+'pose')
 studio.inspect({skeleton:true,wire:true})
 studio.draw('ride',.1)
 save(id+'skeleton')
 studio.inspect({bikeOnly:true})
 studio.draw('ride',.1,{focus:info.materials[1].uuid})
 save(id+'iso')
 await studio.select(id,id,0,true,true)
 studio.preset('face')
 studio.draw('ride',.1)
 save(id+'source')
}
await studio.select('stardust')
studio.draw('reveal',.75,{pass:'weights',contacts:true})
assert.equal(studio.contacts(),null)
save('monster')
