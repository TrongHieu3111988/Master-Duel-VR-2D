// Private DCC review copies only. Preserve the supplied textures and morph targets.
// Runtime remains driven by gameplay, IK and the original lossless sources.
import {model} from './head.mjs'
import {T,group} from '../dist/world/parts.mjs'
import {rig} from '../dist/world/rider.mjs'
import {GLTFLoader} from '../dist/vendor/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const v27=process.argv.includes('--v27'),out=process.env.OUT
assert(out)
fs.mkdirSync(out,{recursive:true})
for(const [id,src,who] of [['y','Yukira_v8','Yukira'],['a','yuji-rider','Agoni']]){
 const f='models/'+src+'.glb',m=await model(f),file=fs.readFileSync('dist/'+f)
 const end=20+file.readUInt32LE(12),g=JSON.parse(file.subarray(20,end))
 const bin=[file.subarray(end+8)],nodes=new Map()
 m.traverse(o=>{if(o.name)nodes.set(o.name,o);if(o.userData.name)nodes.set(o.userData.name,o)})
 const move=rig(m,id,group(null))
 let bytes=bin[0].length
 function append(data,type,n=1,bounds=false){
  const array=data instanceof Uint16Array?data:new Float32Array(data)
  const bufferView=g.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:array.byteLength})-1
  const accessor={bufferView,componentType:array instanceof Uint16Array?5123:5126,count:array.length/n,type}
  for(let j=0;j<array.length;j++)assert(Number.isFinite(array[j]))
  if(bounds){
   accessor.min=[];accessor.max=[]
   for(let j=0;j<n;j++){
    let min=Infinity,max=-Infinity
    for(let k=j;k<array.length;k+=n){min=Math.min(min,array[k]);max=Math.max(max,array[k])}
    accessor.min.push(min);accessor.max.push(max)
   }
  }
  const pad=(-array.byteLength)&3
  bin.push(Buffer.from(array.buffer,array.byteOffset,array.byteLength),Buffer.alloc(pad));bytes+=array.byteLength+pad
  return g.accessors.push(accessor)-1
 }
 function attach(parent,def){
  const k=g.nodes.findIndex(o=>o.name===parent)
  assert(k>=0,parent)
  const idx=g.nodes.push(def)-1
  ;(g.nodes[k].children??=[]).push(idx)
  return idx
 }
 if(id==='y'){
  const body=m.getObjectByName('Yukira_Body'),skin=structuredClone(g.skins[0]),{skinIndex,skinWeight}=body.geometry.attributes
  for(const b of body.skeleton.bones.slice(skin.joints.length)){
   nodes.set(b.name,b)
   skin.joints.push(attach(b.parent.name,{name:b.name,translation:b.position.toArray()}))
  }
  assert.equal(skin.joints.length,69)
  for(let i=0;i<skinWeight.count;i++)assert(Math.abs(new T.Vector4().fromBufferAttribute(skinWeight,i).manhattanLength()-1)<.0002)
  skin.name='Yukira • glove deformation'
  skin.inverseBindMatrices=append(body.skeleton.boneInverses.flatMap(x=>x.toArray()),'MAT4',16)
  const node=g.nodes.find(x=>x.name===body.name)
  node.skin=g.skins.push(skin)-1
  const a=g.meshes[node.mesh].primitives[0].attributes
  a.JOINTS_0=append(new Uint16Array(skinIndex.array),'VEC4',4)
  a.WEIGHTS_0=append(skinWeight.array,'VEC4',4)
 }else{
  // Write the same rest positions used in play. The original morph targets
  // are relative, so they remain valid for the retouched nose and chin.
  const face=m.getObjectByName('head_Def'),node=g.nodes.find(x=>g.meshes[x.mesh]?.name===face.name)
  assert(node&&g.meshes[node.mesh].primitives[0].targets?.length,'missing face blendshapes')
  g.meshes[node.mesh].primitives[0].attributes.POSITION=append(face.geometry.attributes.position.array,'VEC3',3,true)
  const l=m.getObjectByName('Agoni swept locks'),a=l.geometry.attributes
  const attributes={POSITION:append(a.position.array,'VEC3',3,true),NORMAL:append(a.normal.array,'VEC3',3),COLOR_0:append(a.color.array,'VEC3',3)}
  const material=g.materials.push({name:'Violet hair • vertex pigment',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.74}})-1
  const mesh=g.meshes.push({name:l.name,primitives:[{attributes,material}]})-1
  attach(l.parent.name,{name:l.name,mesh})
 }
 if(v27&&id==='y'){
  // Bind the two small iris meshes to their new individual pivots.
  for(const [side,suffix] of [['Left','L'],['Right','R']]){
   const joint=nodes.get('Character1_'+side+'Eye'),patch=nodes.get('eye_'+suffix+'_old')
   assert(joint?.userData.iris27&&patch)
   const node=g.nodes.find(n=>n.name===patch.name)
   const pivot=g.nodes.find(n=>n.name===joint.name)
   pivot.translation=joint.position.toArray()
   const skin=structuredClone(g.skins[node.skin])
   skin.inverseBindMatrices=append(patch.skeleton.boneInverses.flatMap(x=>x.toArray()),'MAT4',16)
   skin.name='Iris • '+side
   node.skin=g.skins.push(skin)-1
   const {skinIndex,skinWeight}=patch.geometry.attributes
   const a=g.meshes[node.mesh].primitives[0].attributes
   a.JOINTS_0=append(new Uint16Array(skinIndex.array),'VEC4',4)
   a.WEIGHTS_0=append(skinWeight.array,'VEC4',4)
  }
 }
 const tracks=[]
 g.nodes.forEach(({name},node)=>{
  const o=nodes.get(name)
  if(!o)return
  if(o.isBone||/^Character1_|^J_|^Hair_/.test(name))tracks.push({node,o,path:'rotation'})
  // GLTFLoader places blendshapes on child primitives, whereas glTF
  // weight channels target their shared parent. Preserve the source name.
  if(g.meshes[g.nodes[node].mesh]?.primitives[0].targets){
   const driver=o.morphTargetInfluences?o:o.children.find(c=>c.morphTargetInfluences)
   assert(driver,name)
   tracks.push({node,o:driver,path:'weights'})
  }
 })
 assert.equal(tracks.filter(t=>t.path==='weights').length,id==='y'?4:1)
 g.animations=[]
 for(const action of ['ride','corner','acceleration','brake','draw','select','activate','spell','trap','normal','special','chain','synchro','fusion','ritual','link','xyz','pendulum','negate','attack','damage','victory','defeat']){
  const cycle=['ride','corner','acceleration','brake'].includes(action)
  const seconds=v27&&action==='synchro'?6.5:action==='ride'?4:cycle?3:action==='draw'?1.5:2.6,n=Math.round(seconds*24)
  const input=append(Array.from({length:n+1},(_,i)=>i*seconds/n),'SCALAR',1,true)
  const anim={name:action,channels:[],samplers:[]}
  for(const track of tracks)track.keys=[]
  for(let i=0;i<=n;i++){
   const p=i/n,t=p*seconds
   move(t,cycle?0:v27&&action==='synchro'?T.MathUtils.smoothstep(p,0,.133)*(1-T.MathUtils.smoothstep(p,.38,.86)):Math.sin(p*Math.PI),action==='corner'?.37*Math.sin(p*2*Math.PI):0,action,p,action==='brake'?59*(1-p):action==='acceleration'?4+55*p:36,true)
   for(const {o,keys,path} of tracks){
    const q=path==='rotation'?o.quaternion.clone().normalize().toArray():[...o.morphTargetInfluences]
    if(path==='rotation'&&i&&q.reduce((a,v,k)=>a+v*keys[i-1][k],0)<0)for(let k=0;k<4;k++)q[k]*=-1
    keys.push(q)
   }
  }
  for(const {node,keys,path} of tracks){
   const rotation=path==='rotation'
   if(!keys.some(q=>q.some((v,k)=>Math.abs(v-keys[0][k])>1e-6))&&keys[0].every((v,k)=>Math.abs(v-(g.nodes[node].rotation?.[k]??(rotation&&k===3?1:0)))<1e-6))continue
   if(['ride','corner'].includes(action)){
    for(let i=n-7;i<=n;i++){
     const p=T.MathUtils.smoothstep(i,n-7,n)
     keys[i]=rotation?new T.Quaternion(...keys[i]).slerp(new T.Quaternion(...keys[0]),p).toArray():keys[i].map((v,k)=>v+(keys[0][k]-v)*p)
    }
   }
   const output=append(keys.flat(),rotation?'VEC4':'SCALAR',rotation?4:1)
   anim.channels.push({sampler:anim.samplers.push({input,output,interpolation:'LINEAR'})-1,target:{node,path}})
  }
  if(action==='synchro')assert(anim.channels.some(c=>c.target.path==='weights'))
  g.animations.push(anim)
 }
 g.buffers[0].byteLength=bytes
 const json=Buffer.from(JSON.stringify(g)),pad=Buffer.alloc((-json.length)&3,32),size=json.length+pad.length
 const header=Buffer.alloc(20),chunk=Buffer.alloc(8)
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+size+bytes,8);header.writeUInt32LE(size,12);header.write('JSON',16)
 chunk.writeUInt32LE(bytes);chunk.write('BIN\0',4)
 const result=Buffer.concat([header,json,pad,chunk,...bin])
 const restored=await new GLTFLoader().parseAsync(result.buffer.slice(result.byteOffset,result.byteOffset+result.length),'')
 assert.equal(restored.animations.length,23)
 const mixer=new T.AnimationMixer(restored.scene)
 for(const animation of restored.animations){
  assert(animation.validate());mixer.clipAction(animation).play();mixer.update(.87);restored.scene.updateMatrixWorld(true)
  restored.scene.traverse(b=>assert(b.matrixWorld.elements.every(Number.isFinite)))
  mixer.stopAllAction()
 }
 if(v27){
  for(const eye of id==='a'?['eyeBase_L','eyeBase_R']:['Character1_LeftEye','Character1_RightEye']){
   const clip=restored.animations.find(a=>a.name==='synchro')
   const track=clip.tracks.find(t=>t.name===eye+'.quaternion')
   assert(track&&track.values.some((x,i)=>Math.abs(x-track.values[i%4])>.001),eye)
  }
 }
 fs.writeFileSync(out+'/'+who+(v27?'-27.glb':'-25.glb'),result)
 console.log(who,result.length,g.skins.map(x=>x.joints.length),g.animations.map(a=>[a.name,a.channels.length]))
}
