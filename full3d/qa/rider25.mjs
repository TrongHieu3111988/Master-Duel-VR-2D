// Run from either V2.3 or V2.5 game root to obtain matching frames.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const get=p=>import(pathToFileURL(resolve(p)))
const {canvas,model}=await get('qa/head.mjs')
const {T,V}=await get('dist/world/parts.mjs')
const {bike}=await get('dist/world/rider.mjs')
const {bake}=await get('dist/world/holo.mjs')
const dst=process.env.OUT||'evidence/rider'
fs.mkdirSync(dst,{recursive:true})
const c=canvas(924,594),gl=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true}),cam=new T.PerspectiveCamera(29,924/594,.01,12)
const R=new T.Scene()
R.background=new T.Color(0x192338)
const key=new T.DirectionalLight(0xfff3ed,1.85),sky=new T.HemisphereLight(0xdeeaff,0xa989e2,1.55),rim=new T.DirectionalLight(0x77eaff,2.15)
key.position.set(2,5,4);rim.position.set(-4,2,-6);R.add(key,sky,rim)
let failed=false
gl.debug.onShaderError=(gl,program,vertex,fragment)=>{failed=true;console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment))}
for(const id of ['y','a']){
 const m=await model('models/'+(id==='y'?'Yukira_v8':'yuji-rider')+'.glb')
 const b=bike(R,id)
 for(const w of b.body.children.filter(c=>c.isGroup))bake(w)
 bake(b.body)
 b.bind(m);b.update(.2,0,42,.004,0,'ride',.1);R.updateMatrixWorld()
 const head=m.getObjectByName('Character1_Head').getWorldPosition(V())
 const shot=(name,eye,aim)=>{
  cam.position.copy(eye);cam.lookAt(aim);gl.render(R,cam)
  if(failed)throw Error('GLSL compile error')
  fs.writeFileSync(dst+'/'+id+'-'+name+'.jpg',c.capture().toBuffer('image/jpeg',95))
  console.log(id,name,gl.info.render.calls,gl.info.render.triangles)
 }
 const eye=(x,y,z)=>head.clone().add(V(x,y,z))
 shot('face',eye(.09,.17,.762),eye(0,.082,.04))
 shot('side',eye(.53,.17,.61),eye(0,.07,.04))
 shot('riding',V(1.9,1.41,2.93),V(0,.795,.05))
 shot('rear',V(-2,1.25,-2.88),V(0,.79,-.14))
 shot('motor',V(.88,.92,1.989),V(0,.798,.656))
 shot('wheel',V(1.39,.474,1.28),V(0,.44,.756))
 shot('fairing',V(2.02,.71,-.19),V(0,.65,-.15))
 if(process.argv.includes('--inspect')){
  const skel=new T.SkeletonHelper(m);skel.material.depthTest=false;skel.renderOrder=3;R.add(skel)
  shot('skeleton',V(2.66,1.4,1.95),V(0,.82,0));R.remove(skel)
  const materials=[]
  R.traverse(o=>{if(o.isMesh){materials.push([o,o.material]);o.material=new T.MeshNormalMaterial({side:T.DoubleSide})}})
  shot('normal',V(1.9,1.41,2.93),V(0,.795,.05));shot('normalhead',eye(.09,.17,.762),eye(0,.082,.04))
  for(const [o] of materials)o.material.wireframe=true
  shot('wireframe',V(1.9,1.41,2.93),V(0,.795,.05));shot('wirehead',eye(.09,.17,.762),eye(0,.082,.04))
  for(const [o,mat] of materials){o.material.dispose();o.material=mat}
  rim.visible=false;sky.color.set(0xffffff);sky.groundColor.set(0xffffff);key.color.set(0xffffff)
  shot('neutral',eye(.42,.14,.63),eye(0,.08,.04))
  rim.visible=true;sky.color.set(0xdeeaff);sky.groundColor.set(0xa989e2);key.color.set(0xfff3ed)
  m.traverse(o=>{if(o.isMesh&&!/hair/i.test(o.material.name))o.visible=false})
  shot('hair',eye(.52,.27,.71),eye(0,.1,.04))
  m.traverse(o=>{if(o.isMesh)o.visible=true})
 }
 b.update(1.4,0,42,.06,1,'synchro',.35)
 shot('summon',V(1.11,1.6,1.47),V(0,1.27,.14))
 R.remove(b.base)
}
